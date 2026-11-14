import { useEffect, useState } from "react";
import { fetchCategories } from "../../api/store";

function Home() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCategories()
      .then((data) => setCategories(data))
      .catch(() => setError("Could not load categories"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="px-6 py-16 text-center">Loading...</p>;
  if (error) return <p className="px-6 py-16 text-center text-wine">{error}</p>;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="mb-6 font-display text-4xl">
        Categories from the database
      </h1>
      <ul className="space-y-2">
        {categories.map((c) => (
          <li key={c.id}>
            {c.name}: {c.product_count} products
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Home;
