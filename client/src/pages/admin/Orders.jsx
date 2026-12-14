import { useEffect, useState } from "react";
import { fetchDelivery } from "../../api/store";
import {
  cancelOrderRequest,
  confirmOrderRequest,
  fetchAdminOrders,
  fetchOrderStats,
} from "../../api/admin";
import useDebounce from "../../hooks/useDebounce";
import OrderRow from "../../components/admin/OrderRow";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Pagination from "../../components/ui/Pagination";

const PAGE_SIZE = 10;

const fieldClass =
  "rounded-2xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-blush";

function StatCard({ label, value, className }) {
  return (
    <div className={`rounded-2xl p-5 ${className}`}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

// status: 'pending' | 'confirmed' | 'cancelled'
function Orders({ status, title }) {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [stats, setStats] = useState(null);
  const [wilayas, setWilayas] = useState([]);

  const [searchText, setSearchText] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebounce(searchText);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  // The order a dialog is about: { order, action: 'confirm' | 'cancel' }
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  // Wilaya dropdown options (once)
  useEffect(() => {
    fetchDelivery()
      .then((data) => setWilayas(data.wilayas))
      .catch(() => {});
  }, []);

  // Summary cards
  useEffect(() => {
    fetchOrderStats()
      .then(setStats)
      .catch(() => {});
  }, [reload]);

  // The list
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchAdminOrders({
      status,
      search: search.trim() || undefined,
      wilaya: wilaya || undefined,
      from: from || undefined,
      to: to || undefined,
      page,
      limit: PAGE_SIZE,
    })
      .then((data) => {
        if (cancelled) return;
        setOrders(data.orders);
        setPagination(data.pagination);
        setError("");
      })
      .catch(() => {
        if (!cancelled) setError("Could not load orders. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, search, wilaya, from, to, page, reload]);

  // Any filter change goes back to page 1
  function changeFilter(setter) {
    return (value) => {
      setter(value);
      setPage(1);
    };
  }

  async function runAction() {
    const { order, action } = pending;
    setBusy(true);
    try {
      if (action === "confirm") await confirmOrderRequest(order.id);
      else await cancelOrderRequest(order.id);
      setNotice(
        `Order ${order.reference} ${action === "confirm" ? "confirmed" : "cancelled"}.`,
      );
      setError("");
    } catch (err) {
      // e.g. 409: someone else already changed this order
      setNotice("");
      setError(err.response?.data?.message || "Could not update the order.");
    } finally {
      setBusy(false);
      setPending(null);
      setReload((n) => n + 1); // always refresh from the database
    }
  }

  const hasFilters = searchText || wilaya || from || to;
  const rangeInvalid = from && to && from > to;

  return (
    <div className="pt-2">
      <p className="text-xs text-muted">Orders / {title}</p>
      <h1 className="mt-1 font-display text-5xl">{title}</h1>

      {/* Summary cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="New orders"
          value={stats ? stats.pending : "..."}
          className="bg-peach"
        />
        <StatCard
          label="Confirmed"
          value={stats ? stats.confirmed : "..."}
          className="bg-sage"
        />
        <StatCard
          label="Cancelled"
          value={stats ? stats.cancelled : "..."}
          className="bg-blush-soft"
        />
        <StatCard
          label="Revenue"
          value={stats ? `${stats.revenue} DA` : "..."}
          className="bg-blush-deep/40"
        />
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap gap-3">
        <input
          type="text"
          value={searchText}
          onChange={(e) => {
            setSearchText(e.target.value);
            setPage(1);
          }}
          placeholder="Search by reference, name or phone"
          className={`${fieldClass} min-w-56 flex-1`}
        />
        <select
          value={wilaya}
          onChange={(e) => changeFilter(setWilaya)(e.target.value)}
          className={fieldClass}
        >
          <option value="">Wilaya: All</option>
          {wilayas.map((w) => (
            <option key={w.code} value={w.name}>
              {w.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => changeFilter(setFrom)(e.target.value)}
          aria-label="From date"
          className={fieldClass}
        />
        <input
          type="date"
          value={to}
          onChange={(e) => changeFilter(setTo)(e.target.value)}
          aria-label="To date"
          className={fieldClass}
        />
      </div>
      {rangeInvalid && (
        <p className="mt-2 text-xs text-wine">
          The "from" date is after the "to" date, so nothing can match.
        </p>
      )}

      {notice && (
        <p className="mt-4 rounded-xl bg-sage px-4 py-3 text-sm text-green-900">
          {notice}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-blush-soft px-4 py-3 text-sm text-wine">
          {error}
        </p>
      )}

      {/* List */}
      <div
        className={`mt-6 space-y-4 transition-opacity ${
          loading && orders.length > 0 ? "opacity-50" : ""
        }`}
      >
        {loading && orders.length === 0 ? (
          <p className="py-10 text-center">Loading...</p>
        ) : orders.length === 0 ? (
          <div className="py-10 text-center text-muted">
            <p>
              {hasFilters
                ? "No orders match your filters."
                : "No orders here yet."}
            </p>
            {hasFilters && (
              <button
                onClick={() => {
                  setSearchText("");
                  setWilaya("");
                  setFrom("");
                  setTo("");
                  setPage(1);
                }}
                className="mt-3 text-sm font-semibold text-berry"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              onConfirm={(o) => {
                setNotice("");
                setPending({ order: o, action: "confirm" });
              }}
              onCancel={(o) => {
                setNotice("");
                setPending({ order: o, action: "cancel" });
              }}
            />
          ))
        )}
      </div>

      <Pagination
        page={page}
        totalPages={pagination.totalPages}
        onChange={setPage}
      />

      {/* Dialogs */}
      <ConfirmDialog
        open={pending?.action === "confirm"}
        busy={busy}
        title="Confirm order?"
        message={
          pending
            ? `Confirm order ${pending.order.reference}? The customer will be marked as confirmed and the order moves to Confirmed orders.`
            : ""
        }
        confirmLabel="Yes, confirm"
        cancelLabel="Keep pending"
        onConfirm={runAction}
        onCancel={() => setPending(null)}
      />
      <ConfirmDialog
        open={pending?.action === "cancel"}
        danger
        busy={busy}
        title="Cancel order?"
        message={
          pending
            ? `Cancel order ${pending.order.reference}? The order moves to Cancelled orders and its items go back into stock. This cannot be undone.`
            : ""
        }
        confirmLabel="Yes, cancel order"
        cancelLabel="Keep order"
        onConfirm={runAction}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

export default Orders;
