import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchAdminCategories, fetchAdminProduct } from "../../api/admin";
import ProductForm from "../../components/admin/ProductForm";

function ProductEditor() {
  const { id } = useParams(); // undefined on /admin/products/new
  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setError("");

    Promise.all([
      fetchAdminCategories(),
      isEdit ? fetchAdminProduct(id) : Promise.resolve(null),
    ])
      .then(([cats, prod]) => {
        if (cancelled) return;
        setCategories(cats);
        setProduct(prod);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 404) setNotFound(true);
        else setError("Could not load this page. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  return (
    <div className="pt-2">
      <p className="text-xs text-muted">
        Admin /{" "}
        <Link to="/admin/products" className="hover:text-berry">
          Products & Categories
        </Link>{" "}
        / {isEdit ? "Edit product" : "Add product"}
      </p>
      <h1 className="mt-1 mb-8 font-display text-5xl">
        {isEdit ? "Edit product" : "Add product"}
      </h1>

      {loading && <p className="py-10 text-center">Loading...</p>}

      {notFound && (
        <div className="py-10 text-center">
          <p className="text-muted">This product does not exist.</p>
          <Link
            to="/admin/products"
            className="mt-3 inline-block font-semibold text-berry"
          >
            Back to products
          </Link>
        </div>
      )}

      {error && <p className="py-10 text-center text-wine">{error}</p>}

      {!loading && !notFound && !error && (
        <div className="max-w-3xl">
          <ProductForm
            key={id || "new"}
            product={product}
            categories={categories}
          />
        </div>
      )}
    </div>
  );
}

export default ProductEditor;
