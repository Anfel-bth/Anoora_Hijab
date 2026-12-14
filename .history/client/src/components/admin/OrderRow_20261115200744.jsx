const STATUS_STYLES = {
  pending: { label: "Pending", className: "bg-cream text-amber-800" },
  confirmed: { label: "Confirmed", className: "bg-sage text-green-800" },
  cancelled: { label: "Cancelled", className: "bg-blush-soft text-wine" },
};

const DELIVERY_STYLES = {
  home: { label: "Home delivery", className: "bg-lavender text-purple-900" },
  desk: {
    label: "Desktop / Office delivery",
    className: "bg-sky-100 text-sky-900",
  },
};

function formatDate(value) {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function OrderRow({ order, onConfirm, onCancel }) {
  const badge = STATUS_STYLES[order.status];
  const delivery = DELIVERY_STYLES[order.delivery_type];

  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <div className="grid gap-4 lg:grid-cols-[150px_1.3fr_1.5fr_110px_100px] lg:items-start">
        {/* Reference + date */}
        <div>
          <p className="font-semibold">{order.reference}</p>
          <p className="text-xs text-muted">{formatDate(order.created_at)}</p>
        </div>

        {/* Customer */}
        <div className="min-w-0 text-sm">
          <p className="font-semibold">{order.customer_name}</p>
          <p className="text-muted">
            {order.phone} · {order.wilaya}, {order.commune}
          </p>
          <p className="text-muted">{order.address}</p>
          <span
            className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${delivery.className}`}
          >
            {delivery.label}
          </span>
        </div>

        {/* Items (one line per product) */}
        <div className="space-y-1 text-sm text-muted">
          {order.items.map((item, i) => (
            <p key={i}>
              {item.product_name} · {item.color} · {item.size} × {item.quantity}
            </p>
          ))}
          {order.notes && (
            <p className="pt-1 text-xs italic">Note: {order.notes}</p>
          )}
        </div>

        {/* Total */}
        <div className="text-sm">
          <p className="font-semibold">{order.total} DA</p>
          <p className="text-xs text-muted">
            {order.delivery_fee === 0
              ? "Free delivery"
              : `incl. ${order.delivery_fee} DA delivery`}
          </p>
        </div>

        {/* Status */}
        <div>
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>
      </div>

      {(order.status === "pending" || order.status === "confirmed") && (
        <div className="mt-4 flex gap-3">
          {order.status === "pending" && (
            <button
              onClick={() => onConfirm(order)}
              className="rounded-full bg-sage px-6 py-2 text-sm font-semibold text-green-900 hover:brightness-95"
            >
              Confirm
            </button>
          )}
          <button
            onClick={() => onCancel(order)}
            className="rounded-full bg-blush-soft px-6 py-2 text-sm font-semibold text-wine hover:bg-blush"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export default OrderRow;
