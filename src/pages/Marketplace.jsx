import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Flame,
  Heart,
  Package,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useProducts } from "../context/ProductContext";
import { useToast } from "../context/ToastContext";
import {
  FEATURED_CATEGORIES,
  PRODUCT_CATEGORIES,
  formatCurrency,
  getImageUrl,
  getOriginalMrp,
} from "../utils/helpers";
import "./Marketplace.css";

function ProductModal({ product, soldCount, onClose }) {
  const { cartItems, addToCart, increaseQuantity, decreaseQuantity } = useCart();
  const { wishlistIds, toggleWishlist } = useAuth();
  const { showToast } = useToast();
  const [imgError, setImgError] = useState(false);

  if (!product) return null;

  const stock = Math.max(0, Number(product.stock || 0));
  const cartProduct = cartItems.find((item) => item._id === product._id);
  const qty = cartProduct ? Number(cartProduct.quantity) : 0;
  const wishlisted = wishlistIds.has(String(product._id));
  const imgSrc = getImageUrl(product.imageUrl);
  const mrp = getOriginalMrp(product.price, product.discountPercent);

  const handleAdd = () => {
    try {
      addToCart(product);
      showToast(`${product.name} added to cart.`);
    } catch (err) {
      showToast(err.message || "Unable to add product.", "error");
    }
  };

  const handleWishlist = async () => {
    try {
      const res = await toggleWishlist(product._id);
      showToast(res.message, "info");
    } catch {
      showToast("Unable to update wishlist.", "error");
    }
  };

  return (
    <div className="sm-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sm-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="sm-modal-close"
          onClick={onClose}
          aria-label="Close product details"
        >
          <X size={20} />
        </button>

        <div className="sm-modal-grid">
          <div className="sm-modal-media">
            {imgSrc && !imgError ? (
              <img src={imgSrc} alt={product.name} onError={() => setImgError(true)} />
            ) : (
              <div className="product-image-fallback">
                <Package size={54} />
                <span>Image unavailable</span>
              </div>
            )}
            {Number(product.discountPercent) > 0 && (
              <span className="discount-badge">{product.discountPercent}% OFF</span>
            )}
          </div>

          <div className="sm-modal-info">
            <div className="sm-modal-badges">
              <span className="product-category">{product.category}</span>
              <span
                className={`stock-pill-inline ${
                  stock > 5 ? "stock-good" : stock > 0 ? "stock-low" : "stock-out"
                }`}
              >
                {stock > 0 ? `${stock} in stock` : "Out of stock"}
              </span>
              {soldCount > 0 && (
                <span className="sold-pill-inline">{soldCount} sold</span>
              )}
            </div>

            <h2>{product.name}</h2>
            <p className="sm-modal-desc">{product.description}</p>

            <div className="sm-modal-price-block">
              <strong>{formatCurrency(product.price)}</strong>
              {mrp && <del>{formatCurrency(mrp)}</del>}
              {Number(product.discountPercent) > 0 && (
                <span className="save-tag">Save {product.discountPercent}%</span>
              )}
            </div>

            <div className="sm-modal-actions">
              {qty > 0 ? (
                <div className="product-quantity-control modal-qty">
                  <button
                    type="button"
                    className="quantity-btn"
                    onClick={() => decreaseQuantity(product._id)}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="quantity-number">{qty} in cart</span>
                  <button
                    type="button"
                    className="quantity-btn"
                    disabled={qty >= stock}
                    onClick={() => increaseQuantity(product._id)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="add-cart-button"
                  disabled={stock <= 0}
                  onClick={handleAdd}
                >
                  <ShoppingCart size={16} />
                  {stock <= 0 ? "Out of Stock" : "Add to Cart"}
                </button>
              )}

              <button
                type="button"
                className={`wishlist-modal-btn ${wishlisted ? "active" : ""}`}
                onClick={handleWishlist}
              >
                <Heart size={17} fill={wishlisted ? "currentColor" : "none"} />
                {wishlisted ? "Wishlisted" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductCard({ product, soldCount = 0, onInspect }) {
  const { cartItems, addToCart, increaseQuantity, decreaseQuantity } = useCart();
  const { wishlistIds, toggleWishlist } = useAuth();
  const { showToast } = useToast();

  const [imageError, setImageError] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const cartProduct = cartItems.find((item) => item._id === product._id);
  const quantity = cartProduct ? Number(cartProduct.quantity) : 0;
  const stock = Math.max(0, Number(product.stock || 0));
  const imageSrc = getImageUrl(product.imageUrl);
  const wishlisted = wishlistIds.has(String(product._id));
  const mrp = getOriginalMrp(product.price, product.discountPercent);

  const handleAdd = () => {
    try {
      addToCart(product);
      showToast(`${product.name} added to cart.`);
    } catch (error) {
      showToast(error.message || "Unable to add product.", "error");
    }
  };

  const handleIncrease = () => {
    if (quantity >= stock) {
      showToast("Maximum available stock reached.", "info");
      return;
    }
    increaseQuantity(product._id);
  };

  const handleDecrease = () => {
    decreaseQuantity(product._id);
  };

  const handleToggleWishlist = async (e) => {
    e.stopPropagation();
    if (wishlistBusy) return;
    setWishlistBusy(true);
    try {
      const res = await toggleWishlist(product._id);
      showToast(res.message, "info");
    } catch {
      showToast("Unable to update wishlist.", "error");
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <article className="product-card">
      <div
        className="product-image-wrap"
        onClick={() => onInspect?.(product)}
        style={{ cursor: onInspect ? "pointer" : "default" }}
      >
        {imageSrc && !imageError ? (
          <img
            src={imageSrc}
            alt={product.name}
            className="product-image"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="product-image-fallback">
            <Package size={42} />
            <span>Image unavailable</span>
          </div>
        )}

        <div className="card-badges-top-left">
          {Number(product.discountPercent) > 0 && (
            <span className="discount-badge">{product.discountPercent}% OFF</span>
          )}
          {soldCount > 0 && (
            <span className="trending-mini-badge">
              <Flame size={11} /> {soldCount} sold
            </span>
          )}
        </div>

        <button
          type="button"
          className={`wishlist-heart-btn ${wishlisted ? "active" : ""}`}
          onClick={handleToggleWishlist}
          disabled={wishlistBusy}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          title={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
        >
          <Heart size={16} fill={wishlisted ? "currentColor" : "none"} />
        </button>

        <span
          className={`stock-badge ${
            stock > 5 ? "stock-good" : stock > 0 ? "stock-low" : "stock-out"
          }`}
        >
          {stock > 5 ? "In stock" : stock > 0 ? `Only ${stock} left` : "Out of stock"}
        </span>
      </div>

      <div className="product-card-content">
        <div className="product-card-meta">
          <span className="product-category">{product.category}</span>
          {product.isEssential && <span className="essential-tag">Essential</span>}
        </div>

        <h3
          onClick={() => onInspect?.(product)}
          style={{ cursor: onInspect ? "pointer" : "default" }}
        >
          {product.name}
        </h3>

        <p className="product-description">{product.description}</p>

        <div className="product-price-row">
          <div className="price-stack">
            <strong>{formatCurrency(product.price)}</strong>
            {mrp && <del>{formatCurrency(mrp)}</del>}
          </div>
          <span>{stock} available</span>
        </div>

        <div className="product-cart-actions">
          <button
            type="button"
            className="add-cart-button"
            disabled={stock <= 0 || quantity >= stock}
            onClick={handleAdd}
          >
            {stock <= 0 ? (
              "Out of Stock"
            ) : quantity > 0 ? (
              <>
                <Check size={15} /> In Cart ({quantity})
              </>
            ) : (
              "Add to Cart"
            )}
          </button>

          <div className="product-quantity-control">
            <button
              type="button"
              className="quantity-btn"
              onClick={handleDecrease}
              disabled={quantity <= 0}
              aria-label="Decrease quantity"
            >
              −
            </button>

            <span className="quantity-number">{quantity}</span>

            <button
              type="button"
              className="quantity-btn"
              onClick={handleIncrease}
              disabled={stock <= 0 || quantity >= stock}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products = [], salesByProduct = {}, onInspect }) {
  return (
    <div className="products-grid">
      {products.map((product) => (
        <ProductCard
          key={product._id}
          product={product}
          soldCount={salesByProduct[product._id] || 0}
          onInspect={onInspect}
        />
      ))}
    </div>
  );
}

// ==========================================
// CUSTOMER DASHBOARD
// ==========================================
export function ShopDashboard() {
  const { user, wishlistIds } = useAuth();
  const { products, trendingIds, salesByProduct, loading, error } = useProducts();
  const { cartCount } = useCart();
  const [orderCount, setOrderCount] = useState(0);
  const [inspected, setInspected] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get("/orders/mine")
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setOrderCount(res.data.length);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = useMemo(() => {
    const flagged = products.filter((p) => p.isFeatured);
    if (flagged.length >= 4) return flagged.slice(0, 4);
    const ids = new Set(flagged.map((p) => p._id));
    return [...flagged, ...products.filter((p) => !ids.has(p._id))].slice(0, 4);
  }, [products]);

  const trendingProducts = useMemo(() => {
    const productMap = new Map(products.map((p) => [p._id, p]));
    const fromSales = trendingIds.map((id) => productMap.get(id)).filter(Boolean);
    if (fromSales.length >= 4) return fromSales.slice(0, 4);
    const used = new Set(fromSales.map((p) => p._id));
    const fill = products.filter((p) => !used.has(p._id) && p.stock > 0);
    return [...fromSales, ...fill].slice(0, 4);
  }, [products, trendingIds]);

  const studentEssentials = useMemo(() => {
    const flagged = products.filter((p) => p.isEssential);
    if (flagged.length >= 4) return flagged.slice(0, 4);
    const ids = new Set(flagged.map((p) => p._id));
    const core = products.filter(
      (p) => !ids.has(p._id) && ["Stationery", "Books", "Bags"].includes(p.category)
    );
    return [...flagged, ...core, ...products.filter((p) => !ids.has(p._id))].slice(0, 4);
  }, [products]);

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span>STUDENTMART MARKETPLACE</span>
          <h1>Welcome back, {user?.name?.split(" ")[0] || "Student"}!</h1>
          <p>
            Discover curated stationery, tech gear, books, and campus bags — ready for fast Cash on Delivery.
          </p>

          <div className="welcome-actions-row">
            <Link className="welcome-action" to="/shop/products">
              Explore Marketplace <ArrowRight size={16} />
            </Link>
            <Link className="welcome-secondary-action" to="/shop/orders">
              Track My Orders
            </Link>
          </div>
        </div>
      </section>

      <div className="dashboard-stats-grid user-stats">
        <div className="dashboard-stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <Package size={19} />
            </div>
            Catalog Products
          </div>
          <strong>{loading ? "..." : products.length}</strong>
          <p>Live items in marketplace</p>
        </div>

        <div className="dashboard-stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <Heart size={19} />
            </div>
            Saved Wishlist
          </div>
          <strong>{wishlistIds.size}</strong>
          <p>Items saved for later</p>
        </div>

        <div className="dashboard-stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <ShoppingCart size={19} />
            </div>
            Cart Items
          </div>
          <strong>{cartCount}</strong>
          <p>Ready for checkout</p>
        </div>

        <div className="dashboard-stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <Tag size={19} />
            </div>
            My Orders
          </div>
          <strong>{orderCount}</strong>
          <p>Total placed orders</p>
        </div>
      </div>

      <section className="shop-categories-strip">
        <div className="dashboard-section-heading">
          <div>
            <h2>Shop by Category</h2>
            <p>Jump directly into student essentials</p>
          </div>
          <Link to="/shop/products">
            View all <ArrowRight size={15} />
          </Link>
        </div>
        <div className="shop-category-pills">
          {FEATURED_CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to={`/shop/products?category=${encodeURIComponent(cat.name)}`}
              className="shop-category-card"
            >
              <strong>{cat.name}</strong>
              <span>{cat.subtitle}</span>
            </Link>
          ))}
        </div>
      </section>

      {error && <div className="form-error">{error}</div>}

      <section>
        <div className="dashboard-section-heading">
          <div>
            <h2>
              <Sparkles size={17} /> Featured Products
            </h2>
            <p>Handpicked items highlighted for this semester</p>
          </div>
          <Link to="/shop/products">
            Browse all <ArrowRight size={15} />
          </Link>
        </div>
        {loading ? (
          <div className="products-empty">Loading featured products...</div>
        ) : (
          <ProductGrid
            products={featuredProducts}
            salesByProduct={salesByProduct}
            onInspect={setInspected}
          />
        )}
      </section>

      <section>
        <div className="dashboard-section-heading">
          <div>
            <h2>
              <Flame size={17} /> Trending on Campus
            </h2>
            <p>Most popular items based on recent student orders</p>
          </div>
          <Link to="/shop/products?sort=popular">
            See trending <ArrowRight size={15} />
          </Link>
        </div>
        {loading ? (
          <div className="products-empty">Loading trending items...</div>
        ) : (
          <ProductGrid
            products={trendingProducts}
            salesByProduct={salesByProduct}
            onInspect={setInspected}
          />
        )}
      </section>

      <section>
        <div className="dashboard-section-heading">
          <div>
            <h2>Student Essentials</h2>
            <p>Everyday supplies for classes, labs, and study sessions</p>
          </div>
          <Link to="/shop/products?category=Stationery">
            Shop essentials <ArrowRight size={15} />
          </Link>
        </div>
        {loading ? (
          <div className="products-empty">Loading essentials...</div>
        ) : (
          <ProductGrid
            products={studentEssentials}
            salesByProduct={salesByProduct}
            onInspect={setInspected}
          />
        )}
      </section>

      {inspected && (
        <ProductModal
          product={inspected}
          soldCount={salesByProduct[inspected._id] || 0}
          onClose={() => setInspected(null)}
        />
      )}
    </div>
  );
}

// ==========================================
// ALL PRODUCTS CATALOG
// ==========================================
export function ShopProducts() {
  const { products, salesByProduct, loading, error, fetchProducts } = useProducts();
  const { cartCount } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get("category") || "All";
  const search = searchParams.get("search") || "";
  const sortBy = searchParams.get("sort") || "newest";
  const [inStockOnly, setInStockOnly] = useState(false);
  const [inspected, setInspected] = useState(null);

  const categories = ["All", ...PRODUCT_CATEGORIES];

  const updateParam = (key, value, defaultVal = "") => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultVal) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const updateCategory = (nextCat) => updateParam("category", nextCat, "All");
  const setSearch = (val) => updateParam("search", val, "");
  const setSortBy = (val) => updateParam("sort", val, "newest");

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesCategory = category === "All" || product.category === category;
      const matchesSearch =
        !q ||
        `${product.name} ${product.description} ${product.category}`
          .toLowerCase()
          .includes(q);
      const matchesStock = !inStockOnly || Number(product.stock) > 0;
      return matchesCategory && matchesSearch && matchesStock;
    });

    const sorted = [...filtered];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === "popular") {
      sorted.sort(
        (a, b) => (salesByProduct[b._id] || 0) - (salesByProduct[a._id] || 0)
      );
    } else if (sortBy === "discount") {
      sorted.sort(
        (a, b) => Number(b.discountPercent || 0) - Number(a.discountPercent || 0)
      );
    }
    return sorted;
  }, [products, category, search, inStockOnly, sortBy, salesByProduct]);

  const clearFilters = () => {
    setInStockOnly(false);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="products-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">CAMPUS MARKETPLACE</span>
          <h1>Browse Products</h1>
          <p>
            Showing {shown.length} of {products.length} curated student items.
          </p>
        </div>

        <Link to="/shop/cart" className="primary-action">
          <ShoppingCart size={17} /> View Cart ({cartCount})
        </Link>
      </div>

      <div className="category-chip-bar" role="tablist" aria-label="Product categories">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={`category-chip ${category === item ? "active" : ""}`}
            onClick={() => updateCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={18} />
          <input
            placeholder="Search by product name, description, or category..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="category-filter">
          <SlidersHorizontal size={16} />
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort products"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="popular">Most Popular</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>

        <button
          type="button"
          className={`stock-toggle-btn ${inStockOnly ? "active" : ""}`}
          onClick={() => setInStockOnly((v) => !v)}
        >
          In Stock Only
        </button>
      </div>

      {loading ? (
        <div className="products-empty">
          <Package size={32} />
          <h3>Loading marketplace...</h3>
        </div>
      ) : error ? (
        <div className="products-error">
          <p>{error}</p>
          <button type="button" onClick={fetchProducts}>
            Retry
          </button>
        </div>
      ) : shown.length > 0 ? (
        <ProductGrid
          products={shown}
          salesByProduct={salesByProduct}
          onInspect={setInspected}
        />
      ) : (
        <div className="products-empty">
          <Package size={40} />
          <h3>No products match your filters</h3>
          <p>Try clearing your search or selecting another category.</p>
          <button type="button" className="primary-action" onClick={clearFilters}>
            Reset Filters
          </button>
        </div>
      )}

      {inspected && (
        <ProductModal
          product={inspected}
          soldCount={salesByProduct[inspected._id] || 0}
          onClose={() => setInspected(null)}
        />
      )}
    </div>
  );
}

// ==========================================
// WISHLIST PAGE
// ==========================================
export function WishlistPage() {
  const { wishlistIds } = useAuth();
  const { products, salesByProduct, loading } = useProducts();
  const [inspected, setInspected] = useState(null);

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.has(String(p._id))),
    [products, wishlistIds]
  );

  return (
    <div className="products-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">SAVED ITEMS</span>
          <h1>My Wishlist</h1>
          <p>
            {wishlistProducts.length} saved{" "}
            {wishlistProducts.length === 1 ? "product" : "products"} ready whenever you are.
          </p>
        </div>

        <Link to="/shop/products" className="primary-action">
          Browse Marketplace <ArrowRight size={16} />
        </Link>
      </div>

      {loading ? (
        <div className="products-empty">Loading your wishlist...</div>
      ) : wishlistProducts.length === 0 ? (
        <div className="products-empty">
          <Heart size={42} />
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart icon on any product to save it here for later.</p>
          <Link to="/shop/products" className="primary-action">
            Discover Products
          </Link>
        </div>
      ) : (
        <ProductGrid
          products={wishlistProducts}
          salesByProduct={salesByProduct}
          onInspect={setInspected}
        />
      )}

      {inspected && (
        <ProductModal
          product={inspected}
          soldCount={salesByProduct[inspected._id] || 0}
          onClose={() => setInspected(null)}
        />
      )}
    </div>
  );
}
