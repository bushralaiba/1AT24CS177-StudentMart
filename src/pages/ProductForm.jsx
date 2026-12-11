import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, Save, Upload, X } from "lucide-react";
import api from "../api";
import { useProducts } from "../context/ProductContext";
import { useToast } from "../context/ToastContext";
import { PRODUCT_CATEGORIES, formatCurrency, getImageUrl, getOriginalMrp } from "../utils/helpers";

export default function ProductForm({ editing = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addProduct, updateProduct } = useProducts();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    stock: "",
    discountPercent: "0",
    isFeatured: false,
    isEssential: false,
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [oldImage, setOldImage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(editing);

  useEffect(() => {
    if (!editing) return;
    let active = true;
    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setForm({
          name: data.name || "",
          description: data.description || "",
          price: data.price ?? "",
          category: data.category || "",
          stock: data.stock ?? "",
          discountPercent: data.discountPercent ?? 0,
          isFeatured: Boolean(data.isFeatured),
          isEssential: Boolean(data.isEssential),
        });
        setOldImage(data.imageUrl || "");
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || "Unable to load product.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editing, id]);

  useEffect(() => {
    if (!image) return undefined;
    const url = URL.createObjectURL(image);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const change = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageSelect = (file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG, and WEBP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setError("");
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const clearSelectedImage = () => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(null);
    setPreview("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.description.trim() || !form.category || form.price === "" || form.stock === "") {
      return setError("Please complete all required product fields.");
    }

    if (!Number.isFinite(Number(form.price)) || Number(form.price) < 0) {
      return setError("Please enter a valid non-negative price.");
    }

    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) {
      return setError("Please enter a valid whole-number stock quantity.");
    }

    const disc = Number(form.discountPercent || 0);
    if (!Number.isFinite(disc) || disc < 0 || disc > 90) {
      return setError("Discount percentage must be between 0 and 90.");
    }

    const fd = new FormData();
    fd.append("name", form.name.trim());
    fd.append("description", form.description.trim());
    fd.append("price", form.price);
    fd.append("category", form.category);
    fd.append("stock", form.stock);
    fd.append("discountPercent", String(Math.round(disc)));
    fd.append("isFeatured", String(Boolean(form.isFeatured)));
    fd.append("isEssential", String(Boolean(form.isEssential)));
    if (image) fd.append("image", image);

    setBusy(true);
    try {
      if (editing) {
        await updateProduct(id, fd);
        showToast("Product updated successfully.");
      } else {
        await addProduct(fd);
        showToast("Product added to marketplace.");
      }
      navigate("/admin/products");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save product.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="page-loading">Loading product...</div>;

  const activePreview = preview || getImageUrl(oldImage);
  const previewMrp = getOriginalMrp(form.price, form.discountPercent);

  return (
    <div className="form-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ADMIN INVENTORY</span>
          <h1>{editing ? "Edit Product" : "Add New Product"}</h1>
          <p>
            {editing
              ? "Update pricing, stock levels, badges, or product image."
              : "Create a new listing for the StudentMart marketplace."}
          </p>
        </div>
        <Link to="/admin/products" className="back-button">
          <ArrowLeft size={16} /> Back to Products
        </Link>
      </div>

      <form className="product-form" onSubmit={submit}>
        <section className="form-section">
          <div className="form-section-title">
            <div className="form-icon">
              <ImagePlus size={20} />
            </div>
            <div>
              <h2>Product Details</h2>
              <p>Provide accurate pricing, stock, and category details.</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field full-width">
              <label htmlFor="pf-name">Product Name *</label>
              <input
                id="pf-name"
                name="name"
                value={form.name}
                onChange={change}
                placeholder="e.g., Spiral Notebook Set (Pack of 4)"
                required
                maxLength={120}
              />
            </div>

            <div className="form-field full-width">
              <label htmlFor="pf-desc">Description *</label>
              <textarea
                id="pf-desc"
                name="description"
                value={form.description}
                onChange={change}
                placeholder="Describe specifications, size, or student benefits..."
                rows="4"
                required
                maxLength={2000}
              />
            </div>

            <div className="form-field">
              <label htmlFor="pf-price">Selling Price (₹) *</label>
              <input
                id="pf-price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={change}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="pf-stock">Available Stock *</label>
              <input
                id="pf-stock"
                name="stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={change}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="pf-category">Category *</label>
              <select
                id="pf-category"
                name="category"
                value={form.category}
                onChange={change}
                required
              >
                <option value="">Select category</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="pf-discount">Discount Badge (%)</label>
              <input
                id="pf-discount"
                name="discountPercent"
                type="number"
                min="0"
                max="90"
                step="1"
                value={form.discountPercent}
                onChange={change}
              />
              {previewMrp && (
                <small className="form-hint-inline">
                  Displays {form.discountPercent}% OFF (MRP {formatCurrency(previewMrp)})
                </small>
              )}
            </div>

            <div className="form-field full-width">
              <label>Storefront Highlights</label>
              <div className="checkbox-pill-row">
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    name="isFeatured"
                    checked={form.isFeatured}
                    onChange={change}
                  />
                  <span>Featured Product</span>
                </label>

                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    name="isEssential"
                    checked={form.isEssential}
                    onChange={change}
                  />
                  <span>Student Essential</span>
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-title">
            <div className="form-icon">
              <Upload size={20} />
            </div>
            <div>
              <h2>Product Image &amp; Preview</h2>
              <p>Upload a JPG, PNG, or WEBP image up to 5 MB.</p>
            </div>
          </div>

          <label className="image-upload-area" htmlFor="product-image-input">
            {activePreview ? (
              <div className="image-preview-wrap">
                <img
                  className="image-preview"
                  src={activePreview}
                  alt="Product preview"
                />
                <span>
                  {image
                    ? `Selected: ${image.name} (click to replace)`
                    : "Current product image (click to replace)"}
                </span>
              </div>
            ) : (
              <>
                <Upload size={30} />
                <strong>Click to choose a product image</strong>
                <span>JPG, PNG or WEBP · Maximum 5 MB</span>
              </>
            )}
          </label>

          <input
            id="product-image-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              handleImageSelect(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {image && (
            <button
              type="button"
              className="clear-preview-btn"
              onClick={clearSelectedImage}
            >
              <X size={15} /> Discard newly selected image
            </button>
          )}
        </section>

        {error && <div className="form-error">{error}</div>}

        <div className="form-actions">
          <Link to="/admin/products" className="cancel-button">
            Cancel
          </Link>
          <button className="save-product-button" disabled={busy}>
            <Save size={16} />
            {busy ? "Saving..." : editing ? "Update Product" : "Publish Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
