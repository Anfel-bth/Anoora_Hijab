import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchCategories, fetchProducts } from "../../api/store";
import ProductCard from "../../components/store/ProductCard";
import Pagination from "../../components/ui/Pagination";
import useDebounce from "../../hooks/useDebounce";

const PAGE_SIZE = 6;
const SIZES = ["S", "M", "L"];

function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  // The URL is the source of truth for every filter
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const size = searchParams.get("size") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(parseInt(searchParams.get("page"), 10) || 1, 1);

  // Text inputs keep a local copy so typing feels instant,
  // then the debounced value is written to the URL
  const [searchText, setSearchText] = useState(search);
  const [minText, setMinText] = useState(minPrice);
  const [maxText, setMaxText] = useState(maxPrice);
  const debouncedSearch = useDebounce(searchText);
  const debouncedMin = useDebounce(minText);
  const debouncedMax = useDebounce(maxText);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Change some URL params. Empty values remove the param.
  // Any filter change goes back to page 1, unless we set the page itself.
  function updateParams(changes, { replace = false } = {}) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          if (value === "" || value == null) next.delete(key);
          else next.set(key, value);
        });
        if (!("page" in changes)) next.delete("page");
        return next;
      },
      { replace },
    );
  }

  // Debounced text inputs -> URL
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (debouncedSearch !== search) {
      updateParams({ search: debouncedSearch.trim() }, { replace: true });
    }
  }, [debouncedSearch]);

  useEffect(() => {
    if (debouncedMin !== minPrice) {
      updateParams({ minPrice: debouncedMin }, { replace: true });
    }
  }, [debouncedMin]);

  useEffect(() => {
    if (debouncedMax !== maxPrice) {
      updateParams({ maxPrice: debouncedMax }, { replace: true });
    }
  }, [debouncedMax]);
  /* eslint-enable react-hooks/exhaustive-deps */

  // Category chips load once
  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  // Products reload whenever the URL's query string changes
  const query = searchParams.toString();
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    const params = Object.fromEntries(new URLSearchParams(query));
    params.limit = PAGE_SIZE;

    fetchProducts(params)
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        setPagination(data.pagination);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load products. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // If the filters change before this response arrives, ignore it
    return () => {
      cancelled = true;
    };
  }, [query]);

  function clearFilters() {
    setSearchText("");
    setMinText("");
    setMaxText("");
    setSearchParams({});
  }

  function changePage(n) {
    updateParams({ page: n === 1 ? "" : n });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const hasFilters = search || category || minPrice || maxPrice || size;

  const chip = (active) =>
    `rounded-full border px-3 py-1 text-xs ${
      active
        ? "border-blush bg-blush-soft font-semibold"
        : "border-line hover:bg-canvas"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <p className="text-xs text-muted">
        <Link to="/" className="hover:text-berry">
          Home
        </Link>{" "}
        / Shop
      </p>

      <div className="mt-2 mb-8 flex items-end justify-between gap-4">
        <h1 className="font-display text-5xl">Shop all</h1>
        <select
          value={sort}
          onChange={(e) =>
            updateParams({
              sort: e.target.value === "newest" ? "" : e.target.value,
            })
          }
          className="rounded-xl border border-line bg-white px-4 py-2 text-sm outline-none focus:border-blush"
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="popular">Most popular</option>
        </select>
      </div>

      <div className="grid gap-8 md:grid-cols-[220px_1fr]">
        {/* Filters */}
        <aside className="space-y-6">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search products"
            className="w-full rounded-xl border border-line px-4 py-2.5 text-sm outline-none focus:border-blush"
          />

          <div>
            <h3 className="mb-3 text-sm font-semibold">Category</h3>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() =>
                    updateParams({
                      category: category === c.slug ? "" : c.slug,
                    })
                  }
                  className={chip(category === c.slug)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold">Price (DA)</h3>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                value={minText}
                onChange={(e) => setMinText(e.target.value)}
                placeholder="Min"
                className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-blush"
              />
              <input
                type="number"
                min="0"
                value={maxText}
                onChange={(e) => setMaxText(e.target.value)}
                placeholder="Max"
                className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-blush"
              />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold">Size</h3>
            <div className="flex gap-2">
              {SIZES.map((s) => (
                <button
                  key={s}
                  onClick={() => updateParams({ size: size === s ? "" : s })}
                  className={`${chip(size === s)} h-9 w-9 px-0 text-sm`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-sm font-semibold text-berry"
            >
              Clear filters
            </button>
          )}
        </aside>

        {/* Results */}
        <section>
          {error && <p className="py-16 text-center text-wine">{error}</p>}

          {!error && loading && products.length === 0 && (
            <p className="py-16 text-center">Loading...</p>
          )}

          {!error && !loading && products.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-muted">No products match your filters.</p>
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="mt-3 text-sm font-semibold text-berry"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {!error && products.length > 0 && (
            <>
              <p className="mb-4 text-sm text-muted">
                {pagination.total} product{pagination.total === 1 ? "" : "s"}
              </p>
              <div
                className={`grid grid-cols-2 gap-4 transition-opacity lg:grid-cols-3 ${
                  loading ? "opacity-50" : ""
                }`}
              >
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} showColors />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={pagination.totalPages}
                onChange={changePage}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default Shop;
