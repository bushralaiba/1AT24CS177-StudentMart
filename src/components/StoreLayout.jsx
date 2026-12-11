import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingCart,
  ClipboardList,
  UserRound,
  Settings,
  LogOut,
  Store,
  Users,
  Heart,
  Search,
  Menu,
  X,
  Grid2x2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";

const QUICK_CATEGORIES = ["Stationery", "Electronics", "Books", "Bags", "Accessories"];

const PAGE_TITLES = {
  "/admin": "Admin Overview",
  "/admin/products": "Manage Products",
  "/admin/products/add": "Add Product",
  "/admin/orders": "Customer Orders",
  "/admin/users": "Customers",
  "/settings": "Store Settings",
  "/shop": "Customer Dashboard",
  "/shop/products": "Browse Marketplace",
  "/shop/wishlist": "My Wishlist",
  "/shop/cart": "Shopping Cart",
  "/shop/checkout": "Checkout",
  "/shop/orders": "My Orders",
  "/profile": "My Profile",
};

export default function StoreLayout() {
  const { user, logout, wishlistIds } = useAuth();
  const { cartCount } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const admin = user?.role === "admin";

  const [mobileOpen, setMobileOpen] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const [catMenuOpen, setCatMenuOpen] = useState(false);

  const wishlistCount = wishlistIds.size;

  const pageTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.startsWith("/admin/products/edit/")
      ? "Edit Product"
      : admin
      ? "Admin Portal"
      : "Marketplace");

  const links = admin
    ? [
        { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
        { to: "/admin/products", label: "Products", icon: Package, end: true },
        { to: "/admin/products/add", label: "Add Product", icon: PlusCircle },
        { to: "/admin/orders", label: "Orders", icon: ClipboardList },
        { to: "/admin/users", label: "Customers", icon: Users },
      ]
    : [
        { to: "/shop", label: "Dashboard", icon: LayoutDashboard, end: true },
        { to: "/shop/products", label: "Browse Products", icon: Package },
        {
          to: "/shop/wishlist",
          label: "Wishlist",
          icon: Heart,
          badge: wishlistCount,
        },
        {
          to: "/shop/cart",
          label: "Shopping Cart",
          icon: ShoppingCart,
          badge: cartCount,
        },
        { to: "/shop/orders", label: "My Orders", icon: ClipboardList },
      ];

  const signOut = async () => {
    await logout();
    showToast("Signed out safely.", "info");
    navigate("/login", { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = navSearch.trim();
    const targetBase = admin ? "/admin/products" : "/shop/products";
    navigate(q ? `${targetBase}?search=${encodeURIComponent(q)}` : targetBase);
    setMobileOpen(false);
  };

  const handleCategorySelect = (category) => {
    setCatMenuOpen(false);
    setMobileOpen(false);
    if (category === "All") {
      navigate("/shop/products");
    } else {
      navigate(`/shop/products?category=${encodeURIComponent(category)}`);
    }
  };

  return (
    <div className="app-layout">
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-header-row">
          <Link to="/" className="sidebar-brand" onClick={() => setMobileOpen(false)}>
            <div className="brand-icon">
              <Store size={24} />
            </div>
            <div className="brand-details">
              <h2>StudentMart</h2>
              <span>Campus Marketplace</span>
            </div>
          </Link>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <p className="menu-heading">{admin ? "ADMINISTRATION" : "MARKETPLACE"}</p>

        <nav className="nav-menu">
          {links.map(({ to, label, icon: Icon, badge, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={18} />
              <span>{label}</span>
              {badge > 0 && <span className="sidebar-cart-count">{badge}</span>}
            </NavLink>
          ))}

          <p className="menu-heading menu-heading-spaced">ACCOUNT</p>

          <NavLink
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            <UserRound size={18} />
            <span>My Profile</span>
          </NavLink>

          {admin && (
            <NavLink
              to="/settings"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <Settings size={18} />
              <span>Settings</span>
            </NavLink>
          )}
        </nav>

        <div className="sidebar-support">
          <span className="role-pill">{user?.role?.toUpperCase()}</span>
          <h3>{user?.name}</h3>
          <p>{user?.email}</p>
        </div>

        <button type="button" className="sidebar-logout" onClick={signOut}>
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </aside>

      <main className="main-content">
        <header className="top-navbar">
          <div className="navbar-left">
            <button
              type="button"
              className="mobile-menu-trigger"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={21} />
            </button>
            <div className="breadcrumb">
              <Link to={admin ? "/admin" : "/shop"}>StudentMart</Link>
              <span>/</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>

          <div className="navbar-right">
            <form className="navbar-search" onSubmit={handleSearchSubmit}>
              <Search size={17} />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder={admin ? "Search inventory..." : "Search stationery, books, tech..."}
                aria-label="Search products"
              />
            </form>

            {!admin && (
              <div className="navbar-categories-wrap">
                <button
                  type="button"
                  className="navbar-category-btn"
                  onClick={() => setCatMenuOpen((o) => !o)}
                  aria-expanded={catMenuOpen}
                >
                  <Grid2x2 size={17} />
                  <span>Categories</span>
                </button>
                {catMenuOpen && (
                  <div className="navbar-category-dropdown">
                    <button type="button" onClick={() => handleCategorySelect("All")}>
                      All Products
                    </button>
                    {QUICK_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleCategorySelect(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!admin && (
              <>
                <Link
                  to="/shop/wishlist"
                  className="navbar-icon-link"
                  aria-label={`Wishlist, ${wishlistCount} items`}
                  title="Wishlist"
                >
                  <Heart size={19} />
                  {wishlistCount > 0 && (
                    <span className="navbar-cart-count">{wishlistCount}</span>
                  )}
                </Link>

                <Link
                  to="/shop/cart"
                  className="navbar-icon-link"
                  aria-label={`Shopping cart, ${cartCount} items`}
                  title="Shopping Cart"
                >
                  <ShoppingCart size={19} />
                  {cartCount > 0 && (
                    <span className="navbar-cart-count">{cartCount}</span>
                  )}
                </Link>
              </>
            )}

            <Link to="/profile" className="navbar-user" title="My Profile">
              <div className="user-avatar">
                {user?.name?.[0]?.toUpperCase() || "S"}
              </div>
              <div className="user-details">
                <strong>{user?.name}</strong>
                <span>{admin ? "Administrator" : "Student"}</span>
              </div>
            </Link>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
