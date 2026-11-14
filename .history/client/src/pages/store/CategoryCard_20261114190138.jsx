import { Link } from "react-router-dom";
import { imageUrl } from "../../utils/imageUrl";
import { tintFor } from "../../utils/tints";

function CategoryCard({ category }) {
  const image = imageUrl(category.image_url);

  return (
    <Link
      to={`/shop?category=${category.slug}`}
      className={`relative block h-44 overflow-hidden rounded-3xl ${tintFor(category.id)}`}
    >
      {image && (
        <>
          <img
            src={image}
            alt={category.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/40 to-transparent" />
        </>
      )}
      <span
        className={`absolute bottom-4 left-4 font-display text-lg ${
          image ? "text-white" : "text-ink"
        }`}
      >
        {category.name}
      </span>
    </Link>
  );
}

export default CategoryCard;
