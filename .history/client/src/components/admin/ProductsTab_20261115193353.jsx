import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  deleteProduct,
  fetchAdminCategories,
  fetchAdminProducts,
} from "../../api/admin";
import { imageUrl } from "../../utils/imageUrl";
import { tintFor } from "../../utils/tints";
import useDebounce from "../../hooks/useDebounce";
import ConfirmDialog from "../ui/ConfirmDialog";

const STATUS_STYLES = {
  active: { label: "Active", className: "bg-sage text-green-800" },
  out_of_stock: { label: "Out of stock", className: "bg-blush-soft text-wine" },
  draft: { label: "Draft", className: "bg-cream text-amber-800" },
};

const selectClass =
  "rounded-2xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-blush";

function ProductsTab() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [searchText, setSearchText] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const search = useDebounce(searchText);

  const [reload, setReload] = useState(0); // bump it to fetch again

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Category dropdown options (once)
  useEffect(() => {
    fetchAdminCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  // Reload the list whenever a filter changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchAdminProducts({
      search: search.trim() || undefined,
      category: category || undefined,
      status: status || undefined,
    })
      .then((data) => {
        if (cancelled) return;
        setProducts(data);
        setError("");
      })
      .catch(() => {
        if (!cancelled) setError("Could not load products. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, category, status, reload]);

  async function confirmDelete() {
    setDeleting(true);
    try {
      await deleteProduct(toDelete.id);
      setNotice(`"${toDelete.name}" deleted.`);
      setToDelete(null);
      setReload((n) => n + 1);
    } catch (err) {
      setToDelete(null);
      setError(err.response?.data?.message || "Could not delete the product.");
    } finally {
      setDeleting(false);
    }
  }

  const hasFilters = searchText || category || status;

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search"
          className="min-w-48 flex-1 rounded-2xl border border-line bg-white px-5 py-3 text-sm outline-none focus:border-blush"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={selectClass}
        >
          <option value="">Category: All</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={selectClass}
        >
          <option value="">Status: All</option>
          <option value="active">Active</option>
          <option value="out_of_stock">Out of stock</option>
          <option value="draft">Draft</option>
        </select>
        <Link
          to="/admin/products/new"
          className="rounded-full bg-blush px-6 py-3 text-sm font-semibold"
        >
          + Add product
        </Link>
      </div>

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
        className={`mt-6 space-y-3 transition-opacity ${
          loading && products.length > 0 ? "opacity-50" : ""
        }`}
      >
        {loading && products.length === 0 ? (
          <p className="py-10 text-center">Loading...</p>
        ) : products.length === 0 ? (
          <div className="py-10 text-center text-muted">
            <p>
              {hasFilters
                ? "No products match your filters."
                : "No products yet. Add your first one."}
            </p>
            {hasFilters && (
              <button
                onClick={() => {
                  setSearchText("");
                  setCategory("");
                  setStatus("");
                }}
                className="mt-3 text-sm font-semibold text-berry"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          products.map((p) => {
            const image = imageUrl(p.image_url);
            const badge = STATUS_STYLES[p.status];
            return (
              <div
                key={p.id}
                className="flex items-center gap-4 rounded-2xl border border-line bg-white px-4 py-3"
              >
                <div
                  className={`h-14 w-12 shrink-0 overflow-hidden rounded-xl ${tintFor(p.id)}`}
                >
                  {image && (
                    <img
                      src={image}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-xs text-muted md:hidden">
                    {p.category_name || "No category"} · {p.price} DA ·{" "}
                    {p.total_stock} in stock
                  </p>
                </div>

                <p className="hidden w-36 truncate text-sm md:block">
                  {p.category_name || (
                    <span className="text-muted">No category</span>
                  )}
                </p>
                <p className="hidden w-24 text-sm md:block">{p.price} DA</p>
                <p
                  title="Total stock (all colors and sizes)"
                  className="hidden w-12 text-sm md:block"
                >
                  {p.total_stock}
                </p>

                <span
                  className={`w-24 shrink-0 rounded-full px-3 py-1 text-center text-xs font-semibold ${badge.className}`}
                >
                  {badge.label}
                </span>

                <div className="flex shrink-0 gap-2">
                  <Link
                    to={`/admin/products/${p.id}/edit`}
                    className="rounded-full bg-blush-soft px-4 py-1.5 text-xs font-semibold text-wine hover:bg-blush"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => {
                      setNotice("");
                      setToDelete(p);
                    }}
                    className="rounded-full bg-blush-soft px-4 py-1.5 text-xs font-semibold text-wine hover:bg-blush"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        danger
        busy={deleting}
        title="Delete product?"
        message={
          toDelete
            ? `"${toDelete.name}", its images and its stock will be deleted. Past orders keep their details. This cannot be undone. To just hide it from the store, set it to Draft instead.`
            : ""
        }
        confirmLabel="Yes, delete"
        cancelLabel="Keep it"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

export default ProductsTab;
