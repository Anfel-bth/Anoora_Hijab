import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCategories, fetchProducts } from "../../api/store";
import CategoryCard from "../../components/store/CategoryCard";
import ProductCard from "../../components/store/ProductCard";

function Home() {
  const [categories, setCategories] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Both requests start together instead of one after the other
    Promise.all([fetchCategories(), fetchProducts({ tag: "new", limit: 4 })])
      .then(([categoriesData, productsData]) => {
        setCategories(categoriesData.slice(0, 4));
        setNewArrivals(productsData.products);
      })
      .catch(() => setError("Could not load the store. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="grid bg-canvas md:grid-cols-2">
        <div className="flex flex-col justify-center px-6 py-16 md:px-14">
          <p className="mb-4 text-xs tracking-widest text-berry">
            NEW COLLECTION
          </p>
          <h1 className="font-display text-5xl leading-tight font-medium md:text-6xl">
            Softly worn,
            <br />
            beautifully modest.
          </h1>
          <p className="mt-6 max-w-sm text-muted">
            Hijabs in fluid fabrics and gentle colors, made for every day.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="rounded-full bg-blush px-7 py-3 text-sm font-semibold"
            >
              Shop now
            </Link>
            <a
              href="#categories"
              className="rounded-full border border-blush px-7 py-3 text-sm"
            >
              Browse categories
            </a>
          </div>
        </div>

        {/* Replace this panel with your real hero photo later */}
        <div className="flex min-h-72 items-center justify-center bg-blush-deep text-sm text-wine">
          [HERO PHOTO – model in hijab]
        </div>
      </section>

      {loading && <p className="px-6 py-16 text-center">Loading...</p>}
      {error && <p className="px-6 py-16 text-center text-wine">{error}</p>}

      {!loading && !error && (
        <div className="mx-auto max-w-6xl px-6">
          {/* Shop by category */}
          <section id="categories" className="py-16">
            <h2 className="mb-8 text-center font-display text-3xl">
              Shop by category
            </h2>
            {categories.length === 0 ? (
              <p className="text-center text-muted">No categories yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {categories.map((c) => (
                  <CategoryCard key={c.id} category={c} />
                ))}
              </div>
            )}
          </section>

          {/* New arrivals */}
          <section className="pb-8">
            <div className="mb-6 flex items-end justify-between">
              <h2 className="font-display text-3xl">New arrivals</h2>
              <Link to="/shop" className="text-sm font-semibold text-berry">
                View all
              </Link>
            </div>
            {newArrivals.length === 0 ? (
              <p className="text-muted">No new arrivals right now.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {newArrivals.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default Home;
