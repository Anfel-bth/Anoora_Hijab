import { Link } from "react-router-dom";
import { imageUrl } from "../../utils/imageUrl";
import { tintFor } from "../../utils/tints";

function ProductCard({ product, showColors = false }) {
  const image = imageUrl(product.image_url);

  // Your design shows one badge: "Best seller" wins over "New"
  const badge = product.is_best_seller
    ? "Best seller"
    : product.is_new
      ? "New"
      : null;

  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <div
        className={`relative aspect-[3/4] overflow-hidden rounded-3xl ${tintFor(product.id)}`}
      >
        {image && (
          <img
            src={image}
            alt={product.name}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        )}
        {badge && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-[11px]">
            {badge}
          </span>
        )}
      </div>

      <p className="mt-3 text-sm">{product.name}</p>
      <p className="text-sm font-semibold text-berry">{product.price} DA</p>

      {showColors && (
        <div className="mt-1.5 flex gap-1.5">
          {product.colors.map((c) => (
            <span
              key={c.name}
              title={c.name}
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      )}
    </Link>
  );
}

export default ProductCard;
