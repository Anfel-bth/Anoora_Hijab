import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchOverview } from "../../api/admin";

const TZ = "Africa/Algiers";

// ---- Date helpers (days are Algeria days, like the server) ----
function todayText() {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
}

function daysAgo(n) {
  const d = new Date(`${todayText()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function formatBucket(bucket, group) {
  const d = new Date(`${bucket}T00:00:00Z`);
  if (group === "month") {
    return d.toLocaleDateString("en-GB", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

const PRESETS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "custom", label: "Custom" },
];

const GROUPS = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];

const STATUS_STYLES = {
  pending: { label: "Pending", className: "bg-cream text-amber-800" },
  confirmed: { label: "Confirmed", className: "bg-sage text-green-800" },
  cancelled: { label: "Cancelled", className: "bg-blush-soft text-wine" },
};

const fieldClass =
  "rounded-2xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-blush";

function StatCard({ label, value, className = "bg-white border border-line" }) {
  return (
    <div className={`rounded-2xl p-5 ${className}`}>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function Panel({ title, children, className = "" }) {
  return (
    <div className={`rounded-3xl border border-line bg-white p-6 ${className}`}>
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Overview() {
  const [preset, setPreset] = useState("30");
  const [from, setFrom] = useState(() => daysAgo(29));
  const [to, setTo] = useState(() => todayText());
  const [group, setGroup] = useState("day");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const rangeInvalid = from > to;

  useEffect(() => {
    if (rangeInvalid) return;
    let cancelled = false;
    setLoading(true);

    fetchOverview({ from, to, group })
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Could not load the statistics.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [from, to, group, rangeInvalid]);

  function choosePreset(value) {
    setPreset(value);
    if (value !== "custom") {
      setFrom(daysAgo(Number(value) - 1));
      setTo(todayText());
    }
  }

  function changeDate(setter, value) {
    if (!value) return; // the browser sends '' when the field is cleared
    setter(value);
    setPreset("custom");
  }

  const t = data?.totals;
  const chartData = (data?.salesOverTime || []).map((row) => ({
    ...row,
    label: formatBucket(row.bucket, data.range.group),
  }));
  const hasSales = chartData.some((row) => row.revenue > 0);

  return (
    <div className="pt-2">
      <p className="text-xs text-muted">Admin / Overview & Analytics</p>

      <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl">Overview & Analytics</h1>
        <div className="flex flex-wrap gap-3">
          <select
            value={preset}
            onChange={(e) => choosePreset(e.target.value)}
            className={fieldClass}
          >
            {PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => changeDate(setFrom, e.target.value)}
            aria-label="From date"
            className={fieldClass}
          />
          <input
            type="date"
            value={to}
            min={from}
            onChange={(e) => changeDate(setTo, e.target.value)}
            aria-label="To date"
            className={fieldClass}
          />
        </div>
      </div>

      {rangeInvalid && (
        <p className="mt-3 text-xs text-wine">
          The "from" date is after the "to" date.
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-blush-soft px-4 py-3 text-sm text-wine">
          {error}
        </p>
      )}

      {!data && loading && <p className="py-16 text-center">Loading...</p>}

      {data && (
        <div className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
          {/* Cards, row 1 */}
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard
              label="Total orders"
              value={t.total}
              className="bg-blush-soft"
            />
            <StatCard
              label="New orders"
              value={t.pending}
              className="bg-peach"
            />
            <StatCard
              label="Confirmed"
              value={t.confirmed}
              className="bg-sage"
            />
            <StatCard
              label="Cancelled"
              value={t.cancelled}
              className="bg-blush-soft"
            />
            <StatCard
              label="Revenue (DA)"
              value={t.revenue}
              className="bg-cream"
            />
          </div>

          {/* Cards, row 2 */}
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Average order value (DA)"
              value={data.averageOrderValue}
            />
            <StatCard
              label="Confirmation rate"
              value={
                data.confirmationRate === null
                  ? "—"
                  : `${data.confirmationRate}%`
              }
            />
            <StatCard label="Orders per day" value={data.ordersPerDay} />
          </div>

          {/* Chart + popular categories */}
          <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Panel title="Sales over time">
              <div className="-mt-10 mb-2 flex justify-end gap-2">
                {GROUPS.map((g) => (
                  <button
                    key={g.value}
                    onClick={() => setGroup(g.value)}
                    className={`rounded-full border px-4 py-1 text-xs ${
                      group === g.value
                        ? "border-blush bg-blush font-semibold"
                        : "border-line hover:bg-canvas"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {/* ResponsiveContainer needs a parent with a fixed height */}
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid vertical={false} stroke="#efdadd" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={16}
                      tick={{ fontSize: 11, fill: "#6b6266" }}
                    />
                    <YAxis
                      width={48}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#6b6266" }}
                    />
                    <Tooltip
                      cursor={{ fill: "#faf3f2" }}
                      formatter={(value) => [`${value} DA`, "Revenue"]}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #efdadd",
                      }}
                    />
                    <Bar
                      dataKey="revenue"
                      fill="#e8a0a8"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {!hasSales && (
                <p className="mt-2 text-center text-xs text-muted">
                  No confirmed sales in this period.
                </p>
              )}
            </Panel>

            <Panel title="Popular categories">
              {data.popularCategories.length === 0 ? (
                <p className="text-sm text-muted">
                  No confirmed sales in this period.
                </p>
              ) : (
                <ul className="space-y-4">
                  {data.popularCategories.map((c) => (
                    <li key={c.name}>
                      <div className="flex justify-between text-sm">
                        <span>{c.name}</span>
                        <span className="text-muted">{c.percent}%</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-canvas">
                        <div
                          className="h-2 rounded-full bg-blush"
                          style={{ width: `${c.percent}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {/* Best sellers + recent orders */}
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_2fr]">
            <Panel title="Best sellers">
              {data.bestSellers.length === 0 ? (
                <p className="text-sm text-muted">
                  No confirmed sales in this period.
                </p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {data.bestSellers.map((p) => (
                    <li key={p.name} className="flex justify-between gap-3">
                      <span>{p.name}</span>
                      <span className="shrink-0 text-muted">{p.sold} sold</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Recent orders">
              {data.recentOrders.length === 0 ? (
                <p className="text-sm text-muted">No orders yet.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {data.recentOrders.map((o) => {
                    const badge = STATUS_STYLES[o.status];
                    return (
                      <li
                        key={o.id}
                        className="flex flex-wrap items-center gap-x-3 gap-y-1"
                      >
                        <span className="font-semibold">{o.reference}</span>
                        <span className="text-muted">{o.customer_name}</span>
                        <span>{o.total} DA</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

export default Overview;
