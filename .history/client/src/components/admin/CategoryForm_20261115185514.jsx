import { useEffect, useRef, useState } from "react";
import { saveCategory } from "../../api/admin";
import { imageUrl } from "../../utils/imageUrl";

const inputClass =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-blush";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB, same as the server

// category = the row being edited, or null to add a new one.
// The parent changes `key` to reset this form, so initial state is enough.
function CategoryForm({ category, onSaved, onCancel }) {
  const [name, setName] = useState(category?.name || "");
  const [description, setDescription] = useState(category?.description || "");
  const [isActive, setIsActive] = useState(
    category ? category.is_active : true,
  );

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null); // local preview of a new file
  const [removeImage, setRemoveImage] = useState(false);

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef(null);

  // Free the temporary preview address when it changes or the form closes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const shownImage =
    previewUrl || (removeImage ? null : imageUrl(category?.image_url));

  function handleFile(e) {
    const chosen = e.target.files[0];
    e.target.value = ""; // lets the same file be chosen again later
    if (!chosen) return;

    if (!ALLOWED.includes(chosen.type)) {
      setErrors((prev) => ({ ...prev, image: "Only JPG, PNG or WEBP images" }));
      return;
    }
    if (chosen.size > MAX_SIZE) {
      setErrors((prev) => ({
        ...prev,
        image: "Image is too large (max 5 MB)",
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, image: "" }));
    setFile(chosen);
    setPreviewUrl(URL.createObjectURL(chosen));
    setRemoveImage(false);
  }

  function handleRemoveImage() {
    setFile(null);
    setPreviewUrl(null);
    setRemoveImage(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setFormError("");

    if (!name.trim()) {
      setErrors({ name: "Category name is required" });
      return;
    }
    setErrors({});

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("is_active", String(isActive));
    if (file) formData.append("image", file);
    else if (removeImage) formData.append("removeImage", "true");

    setSaving(true);
    try {
      const saved = await saveCategory(category?.id ?? null, formData);
      onSaved(saved, Boolean(category));
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(data?.message || "Could not save. Please try again.");
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="h-fit rounded-3xl border border-line bg-white p-6 lg:sticky lg:top-6"
    >
      <h2 className="font-semibold">
        {category ? "Edit category" : "Add category"}
      </h2>

      {formError && (
        <div className="mt-4 rounded-xl bg-blush-soft px-4 py-3 text-sm text-wine">
          {formError}
        </div>
      )}

      <div className="mt-5">
        <label className="mb-1.5 block text-sm font-semibold">Name *</label>
        <input
          type="text"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
        {errors.name && <p className="mt-1 text-xs text-wine">{errors.name}</p>}
      </div>

      <div className="mt-4">
        <label className="mb-1.5 block text-sm font-semibold">
          Description
        </label>
        <textarea
          rows={3}
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="mt-4">
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          className="hidden"
        />

        {shownImage ? (
          <div>
            <img
              src={shownImage}
              alt="Preview"
              className="h-36 w-full rounded-2xl object-cover"
            />
            <div className="mt-2 flex gap-4 text-sm font-semibold">
              <button
                type="button"
                onClick={() => fileInput.current.click()}
                className="text-berry"
              >
                Change image
              </button>
              <button
                type="button"
                onClick={handleRemoveImage}
                className="text-muted hover:text-wine"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInput.current.click()}
            className="flex h-36 w-full items-center justify-center rounded-2xl border border-dashed border-blush bg-canvas text-sm text-wine hover:bg-blush-soft"
          >
            Upload image · preview
          </button>
        )}
        {errors.image && (
          <p className="mt-1 text-xs text-wine">{errors.image}</p>
        )}
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-4 w-4 accent-blush"
        />
        Visible in store
      </label>

      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-blush px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-full bg-canvas px-6 py-2.5 text-sm font-semibold hover:bg-blush-soft"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default CategoryForm;
