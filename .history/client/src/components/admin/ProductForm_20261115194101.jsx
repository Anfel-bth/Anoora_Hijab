import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, X } from "lucide-react";
import { saveProduct } from "../../api/admin";
import { imageUrl } from "../../utils/imageUrl";

const MAX_IMAGES = 8;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB, same as the server

const inputClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-blush";

const newRow = (base = {}) => ({
  key: crypto.randomUUID(),
  color_name: base.color_name || "",
  color_hex: base.color_hex || "#e8a0a8",
  size: "",
  stock: "0",
});

function Field({ label, error, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-wine">{error}</p>}
    </div>
  );
}

// product = the row being edited (from /products/admin/:id), or null to add
function ProductForm({ product, categories }) {
  const navigate = useNavigate();
  const isEdit = Boolean(product);

  const [name, setName] = useState(product?.name || "");
  const [description, setDescription] = useState(product?.description || "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [categoryId, setCategoryId] = useState(
    product?.category_id ? String(product.category_id) : "",
  );
  const [status, setStatus] = useState(product?.status || "draft");
  const [isNew, setIsNew] = useState(product?.is_new || false);
  const [isBestSeller, setIsBestSeller] = useState(
    product?.is_best_seller || false,
  );

  // Images: existing ones (already saved) and new ones (chosen files)
  const [existing, setExisting] = useState(
    product
      ? product.images.map((i) => ({ id: i.id, url: imageUrl(i.image_url) }))
      : [],
  );
  const [added, setAdded] = useState([]); // { key, file, previewUrl }
  const previewUrls = useRef(new Set());
  const fileInput = useRef(null);

  // Variants
  const [variants, setVariants] = useState(
    product && product.variants.length > 0
      ? product.variants.map((v) => ({
          key: crypto.randomUUID(),
          color_name: v.color_name,
          color_hex: v.color_hex,
          size: v.size,
          stock: String(v.stock),
        }))
      : [],
  );

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Free every temporary preview address when the form closes
  useEffect(() => {
    const urls = previewUrls.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const imageCount = existing.length + added.length;

  // ---- Images ----
  function handleFiles(e) {
    const files = Array.from(e.target.files);
    e.target.value = ""; // lets the same file be chosen again
    if (files.length === 0) return;

    let problem = "";
    const accepted = [];
    for (const file of files) {
      if (!ALLOWED.includes(file.type)) {
        problem = "Only JPG, PNG or WEBP images";
      } else if (file.size > MAX_SIZE) {
        problem = "Each image must be 5 MB or less";
      } else if (imageCount + accepted.length >= MAX_IMAGES) {
        problem = `A product can have at most ${MAX_IMAGES} images`;
      } else {
        const previewUrl = URL.createObjectURL(file);
        previewUrls.current.add(previewUrl);
        accepted.push({ key: crypto.randomUUID(), file, previewUrl });
      }
    }
    setErrors((prev) => ({ ...prev, images: problem }));
    if (accepted.length > 0) setAdded((prev) => [...prev, ...accepted]);
  }

  function removeExisting(id) {
    setExisting((prev) => prev.filter((i) => i.id !== id));
  }

  function removeAdded(key) {
    const item = added.find((a) => a.key === key);
    URL.revokeObjectURL(item.previewUrl);
    previewUrls.current.delete(item.previewUrl);
    setAdded((prev) => prev.filter((a) => a.key !== key));
  }

  function makeMainExisting(id) {
    setExisting((prev) => [
      prev.find((i) => i.id === id),
      ...prev.filter((i) => i.id !== id),
    ]);
  }

  function makeMainAdded(key) {
    setAdded((prev) => [
      prev.find((a) => a.key === key),
      ...prev.filter((a) => a.key !== key),
    ]);
  }

  // ---- Variants ----
  function addVariant() {
    const last = variants[variants.length - 1];
    setVariants((prev) => [...prev, newRow(last)]);
  }

  function updateVariant(key, field, value) {
    setVariants((prev) =>
      prev.map((v) => (v.key === key ? { ...v, [field]: value } : v)),
    );
    if (errors.variants) setErrors((prev) => ({ ...prev, variants: "" }));
  }

  function removeVariant(key) {
    setVariants((prev) => prev.filter((v) => v.key !== key));
  }

  // ---- Save ----
  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setFormError("");

    const found = {};
    if (!name.trim()) found.name = "Product name is required";
    if (!/^\d+$/.test(price.trim())) found.price = "Enter a valid price in DA";
    if (status === "active" && variants.length === 0) {
      found.variants = "Add at least one color and size before publishing";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError("Please check the highlighted fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("price", price.trim());
    formData.append("category_id", categoryId);
    formData.append("status", status);
    formData.append("is_new", String(isNew));
    formData.append("is_best_seller", String(isBestSeller));
    formData.append(
      "variants",
      JSON.stringify(
        variants.map((v) => ({
          color_name: v.color_name,
          color_hex: v.color_hex,
          size: v.size,
          stock: v.stock,
        })),
      ),
    );
    if (isEdit) {
      formData.append(
        "keepImageIds",
        JSON.stringify(existing.map((i) => i.id)),
      );
    }
    added.forEach((a) => formData.append("images", a.file));

    setSaving(true);
    try {
      await saveProduct(product?.id ?? null, formData);
      navigate("/admin/products");
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(data?.message || "Could not save. Please try again.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      setSaving(false);
    }
  }

  const tiles = [
    ...existing.map((i) => ({
      key: `e${i.id}`,
      src: i.url,
      canMakeMain: i.id !== existing[0].id,
      makeMain: () => makeMainExisting(i.id),
      remove: () => removeExisting(i.id),
    })),
    ...added.map((a, index) => ({
      key: a.key,
      src: a.previewUrl,
      canMakeMain: existing.length === 0 && index > 0,
      makeMain: () => makeMainAdded(a.key),
      remove: () => removeAdded(a.key),
    })),
  ];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {formError && (
        <div className="rounded-xl bg-blush-soft px-4 py-3 text-sm text-wine">
          {formError}
        </div>
      )}

      {/* Basic info */}
      <section className="space-y-5 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-semibold">Details</h2>

        <Field label="Name *" error={errors.name}>
          <input
            type="text"
            value={name}
            maxLength={150}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="Description" error={errors.description}>
          <textarea
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Price (DA) *" error={errors.price}>
            <input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Category" error={errors.category_id}>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={inputClass}
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.is_active ? "" : " (hidden)"}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Status" error={errors.status}>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputClass}
            >
              <option value="active">Active (visible in store)</option>
              <option value="draft">Draft (hidden)</option>
              <option value="out_of_stock">Out of stock</option>
            </select>
          </Field>
        </div>

        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isNew}
              onChange={(e) => setIsNew(e.target.checked)}
              className="h-4 w-4 accent-blush"
            />
            Show "New" badge
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isBestSeller}
              onChange={(e) => setIsBestSeller(e.target.checked)}
              className="h-4 w-4 accent-blush"
            />
            Show "Best seller" badge
          </label>
        </div>

        {isEdit && (
          <p className="text-xs text-muted">
            Store link: /product/{product.slug} (it never changes when you
            rename the product)
          </p>
        )}
      </section>

      {/* Images */}
      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">
            Images{" "}
            <span className="text-xs font-normal text-muted">
              ({imageCount}/{MAX_IMAGES})
            </span>
          </h2>
          <button
            type="button"
            onClick={() => fileInput.current.click()}
            disabled={imageCount >= MAX_IMAGES}
            className="rounded-full bg-blush-soft px-4 py-1.5 text-xs font-semibold text-wine hover:bg-blush disabled:opacity-50"
          >
            + Add images
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFiles}
          className="hidden"
        />

        {tiles.length === 0 ? (
          <button
            type="button"
            onClick={() => fileInput.current.click()}
            className="mt-4 flex h-36 w-full items-center justify-center rounded-2xl border border-dashed border-blush bg-canvas text-sm text-wine hover:bg-blush-soft"
          >
            Upload images · the first one is the main image
          </button>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {tiles.map((tile, index) => (
              <div key={tile.key}>
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-canvas">
                  <img
                    src={tile.src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-white px-2.5 py-0.5 text-[11px]">
                      Main
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={tile.remove}
                    aria-label="Remove image"
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow hover:bg-blush-soft"
                  >
                    <X size={14} />
                  </button>
                </div>
                {tile.canMakeMain && (
                  <button
                    type="button"
                    onClick={tile.makeMain}
                    className="mt-1.5 text-xs font-semibold text-berry"
                  >
                    Make main
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {errors.images && (
          <p className="mt-2 text-xs text-wine">{errors.images}</p>
        )}
      </section>

      {/* Variants */}
      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Colors, sizes and stock</h2>
          <button
            type="button"
            onClick={addVariant}
            className="flex items-center gap-1 rounded-full bg-blush-soft px-4 py-1.5 text-xs font-semibold text-wine hover:bg-blush"
          >
            <Plus size={13} /> Add row
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">
          One row per color and size. Customers can only buy what has stock.
        </p>

        {variants.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            No variants yet. Add a row to set colors, sizes and stock.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="hidden grid-cols-[48px_1fr_90px_100px_36px] gap-3 px-1 text-xs text-muted sm:grid">
              <span>Color</span>
              <span>Color name</span>
              <span>Size</span>
              <span>Stock</span>
              <span />
            </div>
            {variants.map((v) => (
              <div
                key={v.key}
                className="grid grid-cols-[48px_1fr_36px] items-center gap-3 sm:grid-cols-[48px_1fr_90px_100px_36px]"
              >
                <input
                  type="color"
                  value={v.color_hex}
                  onChange={(e) =>
                    updateVariant(v.key, "color_hex", e.target.value)
                  }
                  aria-label="Color"
                  className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-white p-1"
                />
                <input
                  type="text"
                  value={v.color_name}
                  maxLength={50}
                  onChange={(e) =>
                    updateVariant(v.key, "color_name", e.target.value)
                  }
                  placeholder="e.g. Blush"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => removeVariant(v.key)}
                  aria-label="Remove row"
                  className="flex h-9 w-9 items-center justify-center text-muted hover:text-wine sm:order-last"
                >
                  <Trash2 size={15} />
                </button>
                <input
                  type="text"
                  list="size-options"
                  value={v.size}
                  maxLength={10}
                  onChange={(e) => updateVariant(v.key, "size", e.target.value)}
                  placeholder="Size"
                  className={`${inputClass} uppercase`}
                />
                <input
                  type="number"
                  min="0"
                  value={v.stock}
                  onChange={(e) =>
                    updateVariant(v.key, "stock", e.target.value)
                  }
                  placeholder="Stock"
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        )}
        <datalist id="size-options">
          <option value="S" />
          <option value="M" />
          <option value="L" />
          <option value="XL" />
        </datalist>
        {errors.variants && (
          <p className="mt-3 text-xs text-wine">{errors.variants}</p>
        )}
      </section>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-blush px-8 py-3 text-sm font-semibold disabled:opacity-60"
        >
          {saving ? "Saving..." : isEdit ? "Save changes" : "Create product"}
        </button>
        <button
          type="button"
          onClick={() => navigate("/admin/products")}
          disabled={saving}
          className="rounded-full bg-canvas px-8 py-3 text-sm font-semibold hover:bg-blush-soft"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default ProductForm;
