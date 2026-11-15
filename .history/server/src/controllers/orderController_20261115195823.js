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
  const quantities = new Map();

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

// =====================================================================
// CUSTOMER
// =====================================================================

// POST /api/orders
export async function createOrder(req, res, next) {
  let client;

  try {
    const data = validateOrder(req.body);

    // Read-only lookups first, before we hold any locks
    const rateResult = await pool.query(
      `SELECT wilaya_name, home_fee, desk_fee
       FROM delivery_rates
       WHERE wilaya_code = $1`,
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

    // Transaction starts here
    client = await pool.connect();
    await client.query("BEGIN");

    // Lock variant rows, sorted by id to prevent deadlocks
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

    // Check availability and compute subtotal from DATABASE prices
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

    // Insert order. Retry if reference already exists.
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

    if (!order) {
      throw new Error("Could not generate an order reference");
    }

    // Save order lines and reduce stock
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

    res.status(201).json({
      reference: order.reference,
      status: order.status,
      subtotal,
      deliveryFee,
      total,
    });
  } catch (err) {
    // Undo everything if inside a transaction
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Connection already broken
      }
    }

    next(err);
  } finally {
    if (client) client.release();
  }
}

// =====================================================================
// ADMIN
// =====================================================================

const ORDER_STATUSES = ["pending", "confirmed", "cancelled"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function readId(req) {
  const id = parseInt(req.params.id, 10);

  if (!Number.isInteger(id)) {
    throw fail(400, "Invalid order id");
  }

  return id;
}

// GET /api/orders/admin/all
// Query: status, search, wilaya, from, to, page, limit
export async function getAdminOrders(req, res, next) {
  try {
    const { status, search, wilaya, from, to } = req.query;

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100,
    );

    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    const add = (value) => {
      params.push(value);
      return `$${params.length}`;
    };

    if (ORDER_STATUSES.includes(status)) {
      conditions.push(`o.status = ${add(status)}`);
    }

    if (search && search.trim()) {
      const like = add(`%${search.trim()}%`);

      conditions.push(
        `(o.reference ILIKE ${like} OR o.customer_name ILIKE ${like} OR o.phone ILIKE ${like})`,
      );
    }

    if (wilaya) {
      conditions.push(`o.wilaya = ${add(wilaya)}`);
    }

    if (DATE_RE.test(from || "")) {
      conditions.push(`o.created_at >= ${add(from)}::date`);
    }

    if (DATE_RE.test(to || "")) {
      // Include the entire last day
      conditions.push(`o.created_at < (${add(to)}::date + 1)`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM orders o ${where}`,
      params,
    );

    const total = countResult.rows[0].total;

    const { rows: orders } = await pool.query(
      `SELECT o.id, o.reference, o.customer_name, o.phone, o.wilaya,
              o.commune, o.address, o.delivery_type, o.notes,
              o.subtotal, o.delivery_fee, o.total, o.status, o.created_at
       FROM orders o
       ${where}
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );

    // Get items belonging to the selected orders
    const itemsByOrder = new Map();

    if (orders.length > 0) {
      const { rows: items } = await pool.query(
        `SELECT order_id, product_name, color, size, unit_price, quantity
         FROM order_items
         WHERE order_id = ANY($1::int[])
         ORDER BY id`,
        [orders.map((o) => o.id)],
      );

      for (const item of items) {
        if (!itemsByOrder.has(item.order_id)) {
          itemsByOrder.set(item.order_id, []);
        }

        itemsByOrder.get(item.order_id).push(item);
      }
    }

    res.json({
      orders: orders.map((o) => ({
        ...o,
        items: itemsByOrder.get(o.id) || [],
      })),

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/orders/admin/stats
export async function getAdminOrderStats(req, res, next) {
  try {
    const { rows } = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
        COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed,
        COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
        COALESCE(
          SUM(total) FILTER (WHERE status = 'confirmed'), 0
        )::int AS revenue
      FROM orders
    `);

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/orders/:id/confirm
export async function confirmOrder(req, res, next) {
  try {
    const id = readId(req);

    // Only pending orders can be confirmed
    const { rows } = await pool.query(
      `UPDATE orders SET status = 'confirmed'
       WHERE id = $1 AND status = 'pending'
       RETURNING id, reference, status`,
      [id],
    );

    if (rows.length === 0) {
      const current = await pool.query(
        "SELECT status FROM orders WHERE id = $1",
        [id],
      );

      if (current.rows.length === 0) {
        throw fail(404, "Order not found");
      }

      throw fail(409, `This order is already ${current.rows[0].status}`);
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/orders/:id/cancel
// Cancelling an order restores its product stock
export async function cancelOrder(req, res, next) {
  let client;

  try {
    const id = readId(req);

    client = await pool.connect();
    await client.query("BEGIN");

    // Lock order row
    const found = await client.query(
      `SELECT id, reference, status
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [id],
    );

    if (found.rows.length === 0) {
      throw fail(404, "Order not found");
    }

    if (found.rows[0].status === "cancelled") {
      throw fail(409, "This order is already cancelled");
    }

    const { rows: items } = await client.query(
      `SELECT variant_id, quantity
       FROM order_items
       WHERE order_id = $1 AND variant_id IS NOT NULL`,
      [id],
    );

    // Restore stock
    for (const item of items) {
      await client.query(
        `UPDATE product_variants
         SET stock = stock + $1
         WHERE id = $2`,
        [item.quantity, item.variant_id],
      );
    }

    await client.query("UPDATE orders SET status = 'cancelled' WHERE id = $1", [
      id,
    ]);

    await client.query("COMMIT");

    res.json({
      id,
      reference: found.rows[0].reference,
      status: "cancelled",
    });
  } catch (err) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Connection already broken
      }
    }

    next(err);
  } finally {
    if (client) client.release();
  }
}
