import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Backpack,
  BookOpen,
  CheckCircle2,
  FileText,
  Headphones,
  Laptop,
  Menu,
  Package,
  PenTool,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useProducts } from "../context/ProductContext";
import { useCart } from "../context/CartContext";
import { formatCurrency, getImageUrl, getOriginalMrp } from "../utils/helpers";
import "./Home.css";

const HOME_CATEGORIES = [
  { name: "Stationery", icon: PenTool, desc: "Notebooks, pens & planners" },
  { name: "Electronics", icon: Laptop, desc: "Calculators, audio & gear" },
  { name: "Books", icon: BookOpen, desc: "Textbooks & study guides" },
  { name: "Bags", icon: Backpack, desc: "Backpacks & laptop sleeves" },
  { name: "Accessories", icon: Headphones, desc: "Organizers, lamps & bottles" },
];

export default function Home() {
  const { user } = useAuth();
  const { products, loading } = useProducts();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const dashboardPath = user?.role === "admin" ? "/admin" : "/shop";

  const goToCatalog = (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const target = user
      ? user.role === "admin"
        ? "/admin/products"
        : `/shop/products${qs ? `?${qs}` : ""}`
      : "/login";
    navigate(target);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    goToCatalog(q ? { search: q } : {});
  };

  const featuredProducts = products.slice(0, 4);
  const totalStock = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);

  return (
    <div className="home-page">
      <header className="home-nav-wrap">
        <nav className="home-nav">
          <Link to="/" className="home-brand">
            <span className="home-brand-icon">
              <Store size={20} />
            </span>
            <div>
              <strong>StudentMart</strong>
              <small>Campus Marketplace</small>
            </div>
          </Link>

          <form className="home-nav-search" onSubmit={handleSearch}>
            <Search size={16} />
            <input
              type="search"
              placeholder="Search notebooks, electronics, bags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search marketplace"
            />
          </form>

          <button
            type="button"
            className="home-mobile-toggle"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className={`home-nav-links ${menuOpen ? "open" : ""}`}>
            <a href="#categories" onClick={() => setMenuOpen(false)}>
              Categories
            </a>
            <a href="#featured" onClick={() => setMenuOpen(false)}>
              Featured
            </a>
            {user ? (
              <>
                {user.role === "user" && (
                  <Link to="/shop/cart" onClick={() => setMenuOpen(false)}>
                    Cart ({cartCount})
                  </Link>
                )}
                <Link
                  to={dashboardPath}
                  className="home-btn"
                  onClick={() => setMenuOpen(false)}
                >
                  {user.role === "admin" ? "Admin Portal" : "Open Store"}
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)}>
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="home-btn"
                  onClick={() => setMenuOpen(false)}
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <section className="home-hero">
        <div className="hero-inner">
          <div className="hero-content">
            <span className="hero-kicker">
              <Sparkles size={14} /> CURATED FOR CAMPUS LIFE
            </span>
            <h1>Thoughtful Essentials for Every Semester.</h1>
            <p>
              Discover curated stationery, reliable tech, academic books, and
              everyday student gear — priced fairly for campus budgets with
              instant order tracking and PDF invoices.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="home-btn hero-primary-cta"
                onClick={() => goToCatalog()}
              >
                {user ? "Explore Marketplace" : "Start Shopping"}
                <ArrowRight size={17} />
              </button>
              <a href="#categories" className="home-btn-outline">
                Browse Categories
              </a>
            </div>

            <div className="hero-metrics">
              <div>
                <strong>{loading ? "..." : products.length}</strong>
                <span>Curated Products</span>
              </div>
              <div>
                <strong>{loading ? "..." : totalStock}</strong>
                <span>Units Ready to Ship</span>
              </div>
              <div>
                <strong>COD</strong>
                <span>Campus Cash on Delivery</span>
              </div>
            </div>
          </div>

          <div className="hero-showcase-card">
            <div className="hero-showcase-header">
              <span>STUDENT PICK</span>
              <span className="hero-live-pill">Live Inventory</span>
            </div>
            {featuredProducts[0] ? (
              <div className="hero-featured-spotlight">
                <div className="hero-spotlight-img">
                  {getImageUrl(featuredProducts[0].imageUrl) ? (
                    <img
                      src={getImageUrl(featuredProducts[0].imageUrl)}
                      alt={featuredProducts[0].name}
                    />
                  ) : (
                    <ShoppingBag size={56} />
                  )}
                </div>
                <div className="hero-spotlight-meta">
                  <small>{featuredProducts[0].category}</small>
                  <h3>{featuredProducts[0].name}</h3>
                  <div className="hero-spotlight-price">
                    <strong>{formatCurrency(featuredProducts[0].price)}</strong>
                    <span>
                      {Number(featuredProducts[0].stock) > 0
                        ? `${featuredProducts[0].stock} in stock`
                        : "Out of stock"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="hero-spotlight-empty">
                <ShoppingBag size={52} />
                <h3>Campus Essentials</h3>
                <p>Stationery, Tech, Books &amp; Everyday Carry</p>
              </div>
            )}
            <div className="hero-trust-row">
              <span>
                <CheckCircle2 size={15} /> Verified Campus Gear
              </span>
              <span>
                <FileText size={15} /> Instant PDF Invoices
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="home-categories">
        <div className="home-section-head">
          <span>BROWSE BY CATEGORY</span>
          <h2>Everything Your Desk &amp; Backpack Need</h2>
          <p>Jump straight into the essentials crafted for lectures, labs, and dorm life.</p>
        </div>

        <div className="category-grid">
          {HOME_CATEGORIES.map(({ name, icon: Icon, desc }) => (
            <button
              type="button"
              className="category-card"
              key={name}
              onClick={() => goToCatalog({ category: name })}
            >
              <div className="category-card-icon">
                <Icon size={24} />
              </div>
              <h3>{name}</h3>
              <p>{desc}</p>
            </button>
          ))}
        </div>
      </section>

      <section id="featured" className="home-featured">
        <div className="home-section-head row">
          <div>
            <span>FRESH ARRIVALS</span>
            <h2>Featured from the Marketplace</h2>
          </div>
          <button
            type="button"
            className="home-link-btn"
            onClick={() => goToCatalog()}
          >
            View full catalog <ArrowRight size={16} />
          </button>
        </div>

        {loading ? (
          <div className="home-featured-empty">Loading marketplace highlights...</div>
        ) : featuredProducts.length === 0 ? (
          <div className="home-featured-empty">
            <Package size={32} />
            <p>New student essentials are being stocked soon.</p>
          </div>
        ) : (
          <div className="home-product-grid">
            {featuredProducts.map((product) => {
              const img = getImageUrl(product.imageUrl);
              const mrp = getOriginalMrp(product.price, product.discountPercent);
              return (
                <article
                  key={product._id}
                  className="home-product-card"
                  onClick={() => goToCatalog({ category: product.category })}
                >
                  <div className="home-product-thumb">
                    {img ? (
                      <img src={img} alt={product.name} />
                    ) : (
                      <Package size={36} />
                    )}
                    {Number(product.discountPercent) > 0 && (
                      <span className="home-discount-tag">
                        {product.discountPercent}% OFF
                      </span>
                    )}
                  </div>
                  <div className="home-product-body">
                    <span className="home-product-cat">{product.category}</span>
                    <h3>{product.name}</h3>
                    <div className="home-product-price">
                      <strong>{formatCurrency(product.price)}</strong>
                      {mrp && <del>{formatCurrency(mrp)}</del>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="home-benefits">
        <div className="benefit-pill">
          <ShieldCheck size={20} />
          <div>
            <strong>Secure Access</strong>
            <span>Protected student accounts</span>
          </div>
        </div>
        <div className="benefit-pill">
          <Truck size={20} />
          <div>
            <strong>Campus Delivery</strong>
            <span>Fast Cash on Delivery orders</span>
          </div>
        </div>
        <div className="benefit-pill">
          <FileText size={20} />
          <div>
            <strong>PDF Invoices</strong>
            <span>Instant receipt downloads</span>
          </div>
        </div>
        <div className="benefit-pill">
          <Sparkles size={20} />
          <div>
            <strong>Student Pricing</strong>
            <span>Honest everyday value</span>
          </div>
        </div>
      </section>

      <footer className="home-footer">
        <div className="home-footer-inner">
          <div>
            <h3>StudentMart</h3>
            <p>Your modern campus marketplace for everyday academic essentials.</p>
          </div>
          <div className="home-footer-links">
            <Link to="/login">Sign In</Link>
            <Link to="/register">Register</Link>
            <a href="#categories">Categories</a>
          </div>
        </div>
        <div className="home-footer-bottom">
          © {new Date().getFullYear()} StudentMart. Built for campus life.
        </div>
      </footer>
    </div>
  );
}
