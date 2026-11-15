import crypto from "crypto";
import pool from "../config/db.js";

// Builds an Error that errorHandler turns into a JSON response
function fail(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  if (errors) error.errors = errors;
  return error;
}

// "0555 12 34 56", "+213555123456" -> "0555123456"
function normalizePhone(raw) {
  let p = String(raw || "").replace(/[\s.\-()]/g, "");
  if (p.startsWith("+213")) p = "0" + p.slice(4);
  else if (p.startsWith("00213")) p = "0" + p.slice(5);
  return p;
}

// Checks the request body. Returns clean data, or throws a 400.
function validateOrder(body) {
  const errors = {};

  const customerName = String(body.customerName || "").trim();
  if (customerName.length < 2 || customerName.length > 150) {
    errors.customerName = "Please enter your full name";
  }

  const phone = normalizePhone(body.phone);
  if (!/^0[567]\d{8}$/.test(phone)) {
    errors.phone = "Please enter a valid phone number (05, 06 or 07 ...)";
  }

  const wilayaCode = parseInt(body.wilayaCode, 10);
  if (!Number.isInteger(wilayaCode) || wilayaCode < 1 || wilayaCode > 58) {
    errors.wilayaCode = "Please select your wilaya";
  }

  const commune = String(body.commune || "").trim();
  if (commune.length < 2 || commune.length > 120) {
    errors.commune = "Please enter your city or commune";
  }

  const address = String(body.address || "").trim();
  if (address.length < 5 || address.length > 300) {
    errors.address = "Please enter your delivery address";
  }

  const deliveryType = body.deliveryType;
  if (deliveryType !== "home" && deliveryType !== "desk") {
    errors.deliveryType = "Please choose a delivery type";
  }

  const notes =
    String(body.notes || "")
      .trim()
      .slice(0, 500) || null;

  // Items: merge duplicate variants, validate quantities
  const quantities = new Map(); // variantId -> quantity
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.items = "Your cart is empty";
  } else if (body.items.length > 30) {
    errors.items = "Too many items in the cart";
  } else {
    for (const item of body.items) {
      const variantId = parseInt(item?.variantId, 10);
      const quantity = parseInt(item?.quantity, 10);
      if (
        !Number.isInteger(variantId) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 20
      ) {
        errors.items = "Invalid cart item";
        break;
      }
      quantities.set(variantId, (quantities.get(variantId) || 0) + quantity);
    }
  }

  if (Object.keys(errors).length > 0) {
    throw fail(400, "Please check the highlighted fields", errors);
  }

  return {
    customerName,
    phone,
    wilayaCode,
    commune,
    address,
    deliveryType,
    notes,
    quantities,
  };
}

// ANO-7K2M9Q (no 0/O/1/I, which are easy to misread over the phone)
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeReference() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += REF_CHARS[crypto.randomInt(REF_CHARS.length)];
  }
  return `ANO-${code}`;
}

// POST /api/orders
export async function createOrder(req, res, next) {
  let client;
  try {
    const data = validateOrder(req.body);

    // Read-only lookups first, before we hold any locks
    const rateResult = await pool.query(
      `SELECT wilaya_name, home_fee, desk_fee
       FROM delivery_rates WHERE wilaya_code = $1`,
      [data.wilayaCode],
    );
    if (rateResult.rows.length === 0) {
      throw fail(400, "Please check the highlighted fields", {
        wilayaCode: "Please select your wilaya",
      });
    }
    const rate = rateResult.rows[0];

    const settingResult = await pool.query(
      "SELECT value FROM settings WHERE key = 'free_delivery_threshold'",
    );
    const parsedThreshold = parseInt(settingResult.rows[0]?.value, 10);
    const threshold = Number.isNaN(parsedThreshold) ? 0 : parsedThreshold;

    // ---- Transaction starts here ----
    client = await pool.connect();
    await client.query("BEGIN");

    // Lock the variant rows. Sorted by id so two orders can't deadlock each other.
    const variantIds = [...data.quantities.keys()].sort((a, b) => a - b);
    const { rows: variants } = await client.query(
      `SELECT v.id, v.product_id, v.color_name, v.size, v.stock,
              p.name, p.price, p.status
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.id = ANY($1::int[])
       ORDER BY v.id
       FOR UPDATE OF v`,
      [variantIds],
    );

    if (variants.length !== variantIds.length) {
      throw fail(409, "Some items in your cart are no longer available");
    }

    // Check availability and compute the subtotal from DATABASE prices
    let subtotal = 0;
    for (const v of variants) {
      const quantity = data.quantities.get(v.id);
      if (v.status !== "active") {
        throw fail(409, `"${v.name}" is no longer available`);
      }
      if (v.stock < quantity) {
        const left = v.stock > 0 ? `only ${v.stock} left` : "out of stock";
        throw fail(409, `"${v.name}" (${v.color_name}, ${v.size}): ${left}`);
      }
      subtotal += v.price * quantity;
    }

    const baseFee =
      data.deliveryType === "home" ? rate.home_fee : rate.desk_fee;
    const deliveryFee = threshold > 0 && subtotal >= threshold ? 0 : baseFee;
    const total = subtotal + deliveryFee;

    // Insert the order. If the random reference already exists, try another.
    let order = null;
    for (let attempt = 0; attempt < 5 && !order; attempt++) {
      const result = await client.query(
        `INSERT INTO orders
           (reference, customer_name, phone, wilaya, commune, address,
            delivery_type, notes, subtotal, delivery_fee, total)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (reference) DO NOTHING
         RETURNING id, reference, status, created_at`,
        [
          makeReference(),
          data.customerName,
          data.phone,
          rate.wilaya_name,
          data.commune,
          data.address,
          data.deliveryType,
          data.notes,
          subtotal,
          deliveryFee,
          total,
        ],
      );
      order = result.rows[0] || null;
    }
    if (!order) throw new Error("Could not generate an order reference");

    // Save each line (name, color, size, price are COPIED) and reduce stock
    for (const v of variants) {
      const quantity = data.quantities.get(v.id);

      await client.query(
        `INSERT INTO order_items
           (order_id, product_id, variant_id, product_name, color, size,
            unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          order.id,
          v.product_id,
          v.id,
          v.name,
          v.color_name,
          v.size,
          v.price,
          quantity,
        ],
      );

      await client.query(
        "UPDATE product_variants SET stock = stock - $1 WHERE id = $2",
        [quantity, v.id],
      );
    }

    await client.query("COMMIT");
    // ---- Transaction ends here ----

    res.status(201).json({
      reference: order.reference,
      status: order.status,
      subtotal,
      deliveryFee,
      total,
    });
  } catch (err) {
    // Undo everything if we were inside a transaction
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // connection already broken; nothing more to do
      }
    }
    next(err);
  } finally {
    if (client) client.release(); // ALWAYS give the connection back
  }
}
