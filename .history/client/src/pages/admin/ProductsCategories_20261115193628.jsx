
import { useSearchParams } from "react-router-dom";
import CategoriesTab from "../../components/admin/CategoriesTab";
import ProductsTab from "../../components/admin/ProductsTab";

const tabs = [
  { id: "products", label: "Products" },
  { id: "categories", label: "Categories" },
];

function ProductsCategories() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab =
    searchParams.get("tab") === "categories" ? "categories" : "products";
  const tabLabel = tabs.find((t) => t.id === tab).label;

  return (
    <div className="pt-2">
      <p className="text-xs text-muted">
        Admin / Products & Categories / {tabLabel}
      </p>

      <h1 className="mt-1 font-display text-5xl">
        Products & Categories
      </h1>

      <div className="mt-6 mb-6 flex gap-8 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() =>
              setSearchParams(t.id === "products" ? {} : { tab: t.id })
            }
            className={`-mb-px border-b-2 px-1 pb-3 text-sm ${
              tab === t.id
                ? "border-blush font-semibold"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "categories" ? <CategoriesTab /> : <ProductsTab />}
    </div>
  );
}

export default ProductsCategories;
