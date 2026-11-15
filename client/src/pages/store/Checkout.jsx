import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { createOrder, fetchDelivery } from "../../api/store";
import { useCart } from "../../context/CartContext";
import { imageUrl } from "../../utils/imageUrl";
import { tintFor } from "../../utils/tints";

const inputClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none placeholder:text-muted/60 focus:border-blush";

// A label, an input slot (children) and an error message
function Field({ label, required, error, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold">
        {label} {required && <span className="text-berry">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-wine">{error}</p>}
    </div>
  );
}

// Same phone rules as the server (the server is still the real judge)
function normalizePhone(raw) {
  let p = raw.replace(/[\s.\-()]/g, "");
  if (p.startsWith("+213")) p = "0" + p.slice(4);
  else if (p.startsWith("00213")) p = "0" + p.slice(5);
  return p;
}

function validate(form) {
  const errors = {};
  if (form.customerName.trim().length < 2)
    errors.customerName = "Please enter your full name";
  if (!/^0[567]\d{8}$/.test(normalizePhone(form.phone)))
    errors.phone = "Please enter a valid phone number (05, 06 or 07 ...)";
  if (!form.wilayaCode) errors.wilayaCode = "Please select your wilaya";
  if (form.commune.trim().length < 2)
    errors.commune = "Please enter your city or commune";
  if (form.address.trim().length < 5)
    errors.address = "Please enter your delivery address";
  return errors;
}

const emptyForm = {
  customerName: "",
  phone: "",
  wilayaCode: "",
  commune: "",
  address: "",
  deliveryType: "home",
  notes: "",
};

function Checkout() {
  const { items, subtotal, clearCart } = useCart();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  const [wilayas, setWilayas] = useState([]);
  const [threshold, setThreshold] = useState(0);
  const [deliveryError, setDeliveryError] = useState("");

  useEffect(() => {
    fetchDelivery()
      .then((data) => {
        setWilayas(data.wilayas);
        setThreshold(data.freeDeliveryThreshold);
      })
      .catch(() => setDeliveryError("Could not load delivery information."));
  }, []);

  // Update one field and clear its error message
  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  // ---- Live preview of the delivery fee (the server recalculates it) ----
  const selected = wilayas.find((w) => String(w.code) === form.wilayaCode);
  const baseFee = selected
    ? form.deliveryType === "home"
      ? selected.home_fee
      : selected.desk_fee
    : null;
  const deliveryFee =
    baseFee === null
      ? null
      : threshold > 0 && subtotal >= threshold
        ? 0
        : baseFee;
  const total = subtotal + (deliveryFee ?? 0);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError("Please check the highlighted fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrder({
        customerName: form.customerName.trim(),
        phone: form.phone,
        wilayaCode: Number(form.wilayaCode),
        commune: form.commune.trim(),
        address: form.address.trim(),
        deliveryType: form.deliveryType,
        notes: form.notes.trim(),
        // Only ids and quantities. Prices come from the database.
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      });
      clearCart();
      setPlacedOrder(order);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(
        data?.message || "Could not place your order. Please try again.",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  // ---- Success screen ----
  if (placedOrder) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sage">
          <Check size={26} />
        </div>
        <h1 className="mt-6 font-display text-5xl">Thank you!</h1>
        <p className="mt-3 text-muted">Your order has been received.</p>

        <div className="mt-8 rounded-3xl bg-canvas p-6">
          <p className="text-xs text-muted">Order reference</p>
          <p className="mt-1 text-2xl font-semibold tracking-wider">
            {placedOrder.reference}
          </p>
          <div className="mt-5 space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{placedOrder.subtotal} DA</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>
                {placedOrder.deliveryFee === 0
                  ? "Free"
                  : `${placedOrder.deliveryFee} DA`}
              </span>
            </div>
            <div className="flex justify-between pt-2 text-base font-semibold">
              <span>Total</span>
              <span>{placedOrder.total} DA</span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm text-muted">
          We will contact you by phone to confirm your order. Payment is made on
          delivery. Keep your reference number.
        </p>
        <Link
          to="/shop"
          className="mt-8 inline-block rounded-full bg-blush px-8 py-3 text-sm font-semibold"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  // ---- Empty cart ----
  if (items.length === 0) {
    return (
      <div className="px-6 py-20 text-center">
        <h1 className="font-display text-4xl">Your cart is empty</h1>
        <p className="mt-3 text-muted">Add something before checking out.</p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-blush px-8 py-3 text-sm font-semibold"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  // ---- The form ----
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="mb-8 font-display text-5xl">Checkout</h1>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && (
            <div className="rounded-xl bg-blush-soft px-4 py-3 text-sm text-wine">
              {formError}
            </div>
          )}
          {deliveryError && (
            <div className="rounded-xl bg-blush-soft px-4 py-3 text-sm text-wine">
              {deliveryError}
            </div>
          )}

          <Field label="Full name" required error={errors.customerName}>
            <input
              type="text"
              value={form.customerName}
              onChange={(e) => setField("customerName", e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              className={inputClass}
            />
          </Field>

          <Field label="Phone number" required error={errors.phone}>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setField("phone", e.target.value)}
              placeholder="05 / 06 / 07 ..."
              autoComplete="tel"
              className={inputClass}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Wilaya" required error={errors.wilayaCode}>
              <select
                value={form.wilayaCode}
                onChange={(e) => setField("wilayaCode", e.target.value)}
                className={inputClass}
              >
                <option value="">Select wilaya</option>
                {wilayas.map((w) => (
                  <option key={w.code} value={w.code}>
                    {String(w.code).padStart(2, "0")} - {w.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="City / commune" required error={errors.commune}>
              <input
                type="text"
                value={form.commune}
                onChange={(e) => setField("commune", e.target.value)}
                placeholder="Your commune"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Delivery address" required error={errors.address}>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
              placeholder="Street, building, landmark"
              autoComplete="street-address"
              className={inputClass}
            />
          </Field>

          <Field label="Delivery type" required error={errors.deliveryType}>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  value: "home",
                  title: "Home delivery",
                  text: "To your home address",
                },
                {
                  value: "desk",
                  title: "Desktop / Office delivery",
                  text: "To a desktop or office pickup point",
                },
              ].map((option) => (
                <button
                  type="button"
                  key={option.value}
                  onClick={() => setField("deliveryType", option.value)}
                  className={`rounded-xl border px-4 py-3 text-left ${
                    form.deliveryType === option.value
                      ? "border-blush bg-canvas ring-1 ring-blush"
                      : "border-line hover:bg-canvas"
                  }`}
                >
                  <span className="block text-sm font-semibold">
                    {option.title}
                  </span>
                  <span className="block text-xs text-muted">
                    {option.text}
                  </span>
                </button>
              ))}
            </div>
          </Field>

          <Field label="Additional notes (optional)">
            <textarea
              rows={4}
              maxLength={500}
              value={form.notes}
              onChange={(e) => setField("notes", e.target.value)}
              className={inputClass}
            />
          </Field>
        </form>

        {/* Order summary */}
        <aside className="h-fit rounded-3xl bg-canvas p-6 lg:sticky lg:top-6">
          <h2 className="font-display text-3xl">Order summary</h2>

          <ul className="mt-5 space-y-4">
            {items.map((item) => {
              const image = imageUrl(item.image);
              return (
                <li key={item.variantId} className="flex gap-3">
                  <div
                    className={`h-16 w-14 shrink-0 overflow-hidden rounded-xl ${tintFor(item.productId)}`}
                  >
                    {image && (
                      <img
                        src={image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 text-sm">
                    <p>{item.name}</p>
                    <p className="text-xs text-muted">
                      {item.color} · {item.size} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">
                    {item.unitPrice * item.quantity} DA
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{subtotal} DA</span>
            </div>
            <div className="flex justify-between">
              <span>
                Delivery ({form.deliveryType === "home" ? "Home" : "Desk"})
              </span>
              <span>
                {deliveryFee === null
                  ? "Select wilaya"
                  : deliveryFee === 0
                    ? "Free"
                    : `${deliveryFee} DA`}
              </span>
            </div>
          </div>

          <div className="mt-3 flex justify-between border-t border-line pt-4 text-lg font-semibold">
            <span>Total</span>
            <span>{total} DA</span>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || wilayas.length === 0}
            className="mt-5 w-full rounded-full bg-blush py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Placing order..." : "Place order"}
          </button>
        </aside>
      </div>
    </div>
  );
}

export default Checkout;
