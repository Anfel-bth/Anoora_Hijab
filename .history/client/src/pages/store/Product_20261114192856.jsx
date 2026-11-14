import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Minus, Plus } from "lucide-react";

import { fetchProduct } from "../../api/store";
import { imageUrl } from "../../utils/imageUrl";
import { tintFor } from "../../utils/tints";
import ProductCard from "../../components/store/ProductCard";
import { useCart } from "../../context/CartContext";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL"];

function Product() {
  const { slug } = useParams();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  // The customer's choices
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);

  // Reload whenever the slug changes
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setNotFound(false);
    setError("");

    window.scrollTo({ top: 0 });

    fetchProduct(slug)
      .then((data) => {
        if (cancelled) return;

        setProduct(data);

        // Start on the first variant that is in stock (or the first one)
        const first =
          data.variants.find((v) => v.stock > 0) || data.variants[0];

        setColor(first ? first.color_name : "");
        setSize(first ? first.size : "");
        setQuantity(1);
        setImageIndex(0);
      })
      .catch((err) => {
        if (cancelled) return;

        if (err.response?.status === 404) {
          setNotFound(true);
        } else {
          setError("Could not load this product. Please try again.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return <p className="px-6 py-16 text-center">Loading...</p>;
  }

  if (notFound) {
    return (
      <div className="px-6 py-16 text-center">
        <h1 className="font-display text-4xl">Product not found</h1>
        <Link to="/shop" className="mt-4 inline-block font-semibold text-berry">
          Back to the shop
        </Link>
      </div>
    );
  }

  if (error) {
    return <p className="px-6 py-16 text-center text-wine">{error}</p>;
  }

  // ---- Derived values ----
  const variants = product.variants;

  // Unique colors, in order of appearance
  const colors = [];
  variants.forEach((v) => {
    if (!colors.some((c) => c.name === v.color_name)) {
      colors.push({ name: v.color_name, hex: v.color_hex });
    }
  });

  // Unique sizes, sorted XS, S, M, L, XL
  const sizes = [...new Set(variants.map((v) => v.size))].sort(
    (a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b),
  );

  const variantFor = (colorName, sizeName) =>
    variants.find((v) => v.color_name === colorName && v.size === sizeName);

  const selectedVariant = variantFor(color, size);
  const stock = selectedVariant ? selectedVariant.stock : 0;

  const soldOut =
    product.status === "out_of_stock" || variants.every((v) => v.stock === 0);

  const images = product.images;

  const mainImage =
    images.length > 0 ? imageUrl(images[imageIndex]?.image_url) : null;

  // ---- Handlers ----
  function chooseColor(colorName) {
    setColor(colorName);

    // Keep current size if available in the new color
    if (!(variantFor(colorName, size)?.stock > 0)) {
      const available = variants.find(
        (v) => v.color_name === colorName && v.stock > 0,
      );

      if (available) {
        setSize(available.size);
      }
    }

    setQuantity(1);
  }

  function chooseSize(sizeName) {
    setSize(sizeName);
    setQuantity(1);
  }

  // Add the selected product to the real cart
  function handleAddToCart() {
    if (!selectedVariant || stock <= 0 || quantity > stock) return;

    addItem(
      {
        variantId: selectedVariant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        color,
        size,
        unitPrice: product.price,
        image: images[0]?.image_url || null,
        stock,
      },
      quantity,
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      {/* Breadcrumb */}
      <p className="text-xs text-muted">
        <Link to="/" className="hover:text-berry">
          Home
        </Link>{" "}
        /{" "}
        <Link to="/shop" className="hover:text-berry">
          Shop
        </Link>
        {product.category_name && (
          <>
            {" "}
            /{" "}
            <Link
              to={`/shop?category=${product.category_slug}`}
              className="hover:text-berry"
            >
              {product.category_name}
            </Link>
          </>
        )}{" "}
        / {product.name}
      </p>

      <div className="mt-6 grid gap-10 md:grid-cols-2">
        {/* Gallery */}
        <div className="flex gap-3">
          {images.length > 1 && (
            <div className="flex flex-col gap-3">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setImageIndex(i)}
                  className={`h-20 w-16 overflow-hidden rounded-xl border-2 ${
                    i === imageIndex ? "border-blush" : "border-transparent"
                  }`}
                >
                  <img
                    src={imageUrl(img.image_url)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div
            className={`aspect-[3/4] flex-1 overflow-hidden rounded-3xl ${tintFor(
              product.id,
            )}`}
          >
            {mainImage && (
              <img
                src={mainImage}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            )}
          </div>
        </div>

        {/* Details */}
        <div>
          <h1 className="font-display text-5xl leading-tight">
            {product.name}
          </h1>

          <p className="mt-4 text-2xl font-semibold text-berry">
            {product.price} DA
          </p>

          {product.description && (
            <p className="mt-4 text-muted">{product.description}</p>
          )}

          {variants.length > 0 && (
            <>
              {/* Color */}
              <p className="mt-8 text-sm font-semibold">Color: {color}</p>

              <div className="mt-3 flex gap-3">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => chooseColor(c.name)}
                    title={c.name}
                    aria-label={c.name}
                    className={`h-8 w-8 rounded-full ring-offset-2 ${
                      c.name === color
                        ? "ring-2 ring-ink"
                        : "hover:ring-2 hover:ring-line"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>

              {/* Size */}
              <p className="mt-6 text-sm font-semibold">Size</p>

              <div className="mt-3 flex gap-2">
                {sizes.map((s) => {
                  const available = variantFor(color, s)?.stock > 0;
                  const active = s === size;

                  return (
                    <button
                      key={s}
                      onClick={() => chooseSize(s)}
                      disabled={!available}
                      className={`h-10 min-w-10 rounded-full border px-4 text-sm ${
                        active
                          ? "border-ink bg-ink text-white"
                          : "border-line hover:bg-canvas"
                      } ${
                        !available
                          ? "cursor-not-allowed text-muted line-through opacity-40"
                          : ""
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              {/* Stock */}
              <p
                className={`mt-5 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                  stock > 0
                    ? "bg-sage text-green-800"
                    : "bg-blush-soft text-wine"
                }`}
              >
                {stock > 0 ? `In stock · ${stock} left` : "Out of stock"}
              </p>
            </>
          )}

          {/* Quantity + Add to cart */}
          <div className="mt-6 flex gap-3">
            <div className="flex items-center gap-4 rounded-full border border-line px-4">
              <button
                onClick={() => setQuantity((q) => Math.max(q - 1, 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="disabled:opacity-30"
              >
                <Minus size={14} />
              </button>

              <span className="w-4 text-center text-sm">{quantity}</span>

              <button
                onClick={() => setQuantity((q) => Math.min(q + 1, stock))}
                disabled={quantity >= stock}
                aria-label="Increase quantity"
                className="disabled:opacity-30"
              >
                <Plus size={14} />
              </button>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={soldOut || stock === 0 || !selectedVariant}
              className="flex-1 rounded-full bg-blush py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {soldOut || stock === 0 ? "Out of stock" : "Add to cart"}
            </button>
          </div>
        </div>
      </div>

      {/* Related products */}
      {product.related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-3xl">You may also like</h2>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {product.related.map((p) => (
              <ProductCard key={p.id} product={p} showColors />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default Product;
