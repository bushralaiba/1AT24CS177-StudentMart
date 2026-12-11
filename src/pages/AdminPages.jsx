import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import api from "../api";
import { useProducts } from "../context/ProductContext";
import { useToast } from "../context/ToastContext";
import {
  PRODUCT_CATEGORIES,
  formatCurrency,
  formatDate,
  getImageUrl,
} from "../utils/helpers";

function ProductThumbnail({ imageUrl, name }) {
  const [failed, setFailed] = useState(false);
  const imageSrc = getImageUrl(imageUrl);

  if (!imageSrc || failed) {
    return (
      <div className="admin-thumb-fallback">
        <Package size={20} />
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={name || "Product"}
      onError={() => setFailed(true)}
    />
  );
}

function RevenueTrendChart({ data = [] }) {
  const maxRevenue = Math.max(1, ...data.map((d) => Number(d.revenue || 0)));

  return (
    <div className="analytics-chart-card">
      <div className="panel-heading">
        <div>
          <h2>7-Day Sales Analytics</h2>
          <p>Daily revenue &amp; order volume from database records</p>
        </div>
        <BarChart3 size={20} className="panel-accent-icon" />
      </div>

      {data.every((d) => d.revenue === 0 && d.orders === 0) ? (
        <div className="chart-empty-state">
          <TrendingUp size={28} />
          <p>No orders recorded in the last 7 days yet. Orders placed will appear here live.</p>
        </div>
      ) : (
        <div className="svg-bar-chart" role="img" aria-label="7-day revenue bar chart">
          {data.map((day) => {
            const pct = Math.max(6, Math.round((Number(day.revenue || 0) / maxRevenue) * 100));
            return (
              <div className="chart-col" key={day.date}>
                <span className="chart-value">
                  {day.revenue > 0 ? formatCurrency(day.revenue) : "₹0"}
                </span>
                <div className="chart-bar-track">
                  <div
                    className="chart-bar-fill"
                    style={{ height: `${day.revenue > 0 ? pct : 4}%` }}
                    title={`${day.label}: ${formatCurrency(day.revenue)} (${day.orders} orders)`}
                  />
                </div>
                <strong className="chart-label">{day.label}</strong>
                <small className="chart-sub">{day.orders} ord</small>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CategorySalesChart({ categories = [] }) {
  const maxRev = Math.max(1, ...categories.map((c) => Number(c.revenue || 0)));

  return (
    <div className="analytics-chart-card">
      <div className="panel-heading">
        <div>
          <h2>Revenue by Category</h2>
          <p>Actual sales contribution across marketplace categories</p>
        </div>
        <TrendingUp size={20} className="panel-accent-icon" />
      </div>

      {categories.length === 0 ? (
        <div className="chart-empty-state">
          <Package size={28} />
          <p>Category breakdown will populate once customer orders are placed.</p>
        </div>
      ) : (
        <div className="category-bars-list">
          {categories.map((cat) => {
            const width = Math.max(8, Math.round((Number(cat.revenue || 0) / maxRev) * 100));
            return (
              <div className="category-bar-item" key={cat.category}>
                <div className="category-bar-head">
                  <strong>{cat.category}</strong>
                  <span>
                    {formatCurrency(cat.revenue)} · {cat.unitsSold} units
                  </span>
                </div>
                <div className="category-bar-track">
                  <div className="category-bar-fill" style={{ width: `${width}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminDashboard() {
  const { products, loading: productsLoading } = useProducts();

  const [stats, setStats] = useState({
    users: 0,
    orders: 0,
    orderValue: 0,
    totalProducts: 0,
    totalStock: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    statusBreakdown: {},
    revenueByCategory: [],
    dailyRevenue: [],
    topProducts: [],
    lowStockProducts: [],
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/admin/stats")
      .then((response) => {
        if (active && response.data) {
          setStats((prev) => ({ ...prev, ...response.data }));
        }
      })
      .catch((err) => {
        if (active) {
          setStatsError(err.response?.data?.message || "Unable to load analytics.");
        }
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stock = useMemo(
    () =>
      products.reduce((total, product) => total + Number(product.stock || 0), 0),
    [products]
  );

  const lowStockList = useMemo(() => {
    if (stats.lowStockProducts?.length) return stats.lowStockProducts;
    return products
      .filter((p) => Number(p.stock) <= 5)
      .sort((a, b) => Number(a.stock) - Number(b.stock));
  }, [stats.lowStockProducts, products]);

  const busy = productsLoading || statsLoading;

  const cards = [
    ["Total Products", products.length || stats.totalProducts, "Active catalog items", Package],
    ["Available Stock", stock || stats.totalStock, `${lowStockList.length} low-stock alerts`, Boxes],
    ["Customers", stats.users, "Registered accounts", Users],
    ["Total Orders", stats.orders, `${stats.statusBreakdown?.DELIVERED || 0} delivered`, ClipboardList],
    ["Total Revenue", formatCurrency(stats.orderValue), "Excludes cancelled orders", IndianRupee],
  ];

  const statuses = [
    ["PLACED", "Placed"],
    ["CONFIRMED", "Confirmed"],
    ["PACKED", "Packed"],
    ["SHIPPED", "Shipped"],
    ["DELIVERED", "Delivered"],
    ["CANCELLED", "Cancelled"],
  ];

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span>ADMINISTRATOR PORTAL</span>
          <h1>Store Operations &amp; Analytics</h1>
          <p>
            Live inventory levels, customer activity, order fulfillment, and sales insights powered by MongoDB.
          </p>

          <div className="welcome-actions-row">
            <Link className="welcome-action" to="/admin/products/add">
              <Plus size={16} /> Add New Product
            </Link>
            <Link className="welcome-secondary-action" to="/admin/orders">
              Manage Orders
            </Link>
          </div>
        </div>
      </section>

      {statsError && <div className="form-error">{statsError}</div>}

      <div className="dashboard-section-heading">
        <div>
          <h2>Store Overview</h2>
          <p>Real-time metrics aggregated from live database collections</p>
        </div>
      </div>

      <div className="dashboard-stats-grid admin-stats">
        {cards.map(([title, value, sub, Icon]) => (
          <div className="dashboard-stat-card" key={title}>
            <div className="stat-card-top">
              <div className="stat-icon">
                <Icon size={20} />
              </div>
              {title}
            </div>

            <strong>{busy ? "..." : value}</strong>
            <p>{sub}</p>
          </div>
        ))}
      </div>

      <div className="analytics-grid">
        <RevenueTrendChart data={stats.dailyRevenue} />
        <CategorySalesChart categories={stats.revenueByCategory} />
      </div>

      <div className="dashboard-content-grid">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Low-Stock Alerts</h2>
              <p>Products with 5 or fewer units remaining</p>
            </div>
            <AlertTriangle size={20} color="#a86518" />
          </div>

          {lowStockList.length === 0 ? (
            <div className="alert-empty">
              <span className="alert-check">
                <CheckCircle2 size={20} />
              </span>
              <h3>Inventory Healthy</h3>
              <p>All products currently have more than 5 units in stock.</p>
            </div>
          ) : (
            <div className="alerts-scroll">
              {lowStockList.map((product) => (
                <div className="inventory-alert-row" key={product._id}>
                  <div>
                    <strong>{product.name}</strong>
                    <span className={Number(product.stock) === 0 ? "alert-critical" : ""}>
                      {Number(product.stock) === 0
                        ? "Out of stock — restock urgently"
                        : `${product.stock} units remaining (${product.category})`}
                    </span>
                  </div>
                  <Link to={`/admin/products/edit/${product._id}`}>Restock</Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Order Pipeline &amp; Top Sellers</h2>
              <p>Fulfillment status breakdown and best-selling products</p>
            </div>
          </div>

          <div className="status-mini-grid">
            {statuses.map(([key, label]) => (
              <div className="status-mini-pill" key={key}>
                <span>{label}</span>
                <strong>{stats.statusBreakdown?.[key] || 0}</strong>
              </div>
            ))}
          </div>

          <div className="top-sellers-block">
            <h3>Top Selling Products</h3>
            {!stats.topProducts?.length ? (
              <p className="muted-caption">No completed sales data yet.</p>
            ) : (
              stats.topProducts.map((tp, index) => (
                <div className="recent-product-row" key={tp._id || index}>
                  <div className="top-rank-badge">#{index + 1}</div>
                  <div className="recent-product-info">
                    <strong>{tp.name}</strong>
                    <span>{tp.unitsSold} units sold</span>
                  </div>
                  <div className="recent-product-price">
                    <strong>{formatCurrency(tp.revenue)}</strong>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function AdminProducts() {
  const { products, loading, error, deleteProduct } = useProducts();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") || "";
  const setSearch = (val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set("search", val);
    else next.delete("search");
    setSearchParams(next, { replace: true });
  };
  const [category, setCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [deletingId, setDeletingId] = useState("");

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This action cannot be undone.`)) return;

    setDeletingId(product._id);
    try {
      await deleteProduct(product._id);
      showToast(`"${product.name}" deleted.`, "info");
    } catch (err) {
      showToast(err.response?.data?.message || "Delete failed.", "error");
    } finally {
      setDeletingId("");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = category === "All" || p.category === category;
      const matchesQuery =
        !q ||
        `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(q);
      const stockNum = Number(p.stock || 0);
      const matchesStock =
        stockFilter === "ALL" ||
        (stockFilter === "LOW" && stockNum > 0 && stockNum <= 5) ||
        (stockFilter === "OUT" && stockNum === 0);
      return matchesCat && matchesQuery && matchesStock;
    });
  }, [products, search, category, stockFilter]);

  const lowCount = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= 5).length;
  const outCount = products.filter((p) => Number(p.stock) === 0).length;

  return (
    <div className="products-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">INVENTORY CONTROL</span>
          <h1>Manage Products</h1>
          <p>Add, edit, restock, and organize marketplace listings.</p>
        </div>

        <Link className="primary-action" to="/admin/products/add">
          <Plus size={17} /> Add Product
        </Link>
      </div>

      <div className="product-summary">
        <div>
          <span>Total Products</span>
          <strong>{products.length}</strong>
        </div>
        <div>
          <span>Filtered View</span>
          <strong>{filtered.length}</strong>
        </div>
        <div>
          <span>Low Stock (≤ 5)</span>
          <strong>{lowCount}</strong>
        </div>
        <div>
          <span>Out of Stock</span>
          <strong>{outCount}</strong>
        </div>
      </div>

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search products by name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="category-filter">
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="All">All Categories</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="category-filter">
          <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
            <option value="ALL">All Stock Levels</option>
            <option value="LOW">Low Stock (1–5)</option>
            <option value="OUT">Out of Stock (0)</option>
          </select>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <div className="products-empty">Loading inventory...</div>
      ) : (
        <div className="admin-product-table-wrap">
          <table className="admin-product-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Tags</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((product) => {
                const stockNum = Number(product.stock || 0);
                return (
                  <tr key={product._id}>
                    <td>
                      <div className="admin-table-product">
                        <ProductThumbnail imageUrl={product.imageUrl} name={product.name} />
                        <div>
                          <strong>{product.name}</strong>
                          {Number(product.discountPercent) > 0 && (
                            <small className="table-discount-note">
                              {product.discountPercent}% OFF
                            </small>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>{product.category}</td>

                    <td>{formatCurrency(product.price)}</td>

                    <td>
                      <span
                        className={`stock-pill-inline ${
                          stockNum > 5
                            ? "stock-good"
                            : stockNum > 0
                            ? "stock-low"
                            : "stock-out"
                        }`}
                      >
                        {stockNum} units
                      </span>
                    </td>

                    <td>
                      <div className="table-tag-list">
                        {product.isFeatured && <span className="mini-tag">Featured</span>}
                        {product.isEssential && <span className="mini-tag">Essential</span>}
                        {!product.isFeatured && !product.isEssential && (
                          <span className="muted-caption">Standard</span>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="table-actions">
                        <Link to={`/admin/products/edit/${product._id}`}>
                          <Pencil size={14} /> Edit
                        </Link>

                        <button
                          type="button"
                          disabled={deletingId === product._id}
                          onClick={() => remove(product)}
                        >
                          <Trash2 size={14} />{" "}
                          {deletingId === product._id ? "..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan="6" className="customer-empty-cell">
                    {products.length === 0
                      ? "No products available yet. Click Add Product to create your first listing."
                      : "No products match your filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/admin/users")
      .then((response) => {
        if (active) {
          setUsers(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to load customer details."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.toLowerCase();
    return users.filter(
      (user) =>
        String(user.name || "").toLowerCase().includes(query) ||
        String(user.email || "").toLowerCase().includes(query) ||
        String(user.role || "user").toLowerCase().includes(query)
    );
  }, [users, search]);

  return (
    <div className="products-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">CUSTOMER MANAGEMENT</span>
          <h1>Customers</h1>
          <p>View registered student accounts and their order activity.</p>
        </div>

        <div className="customer-total-card">
          <Users size={22} />
          <div>
            <strong>{users.length}</strong>
            <span>Total Customers</span>
          </div>
        </div>
      </div>

      <div className="customer-toolbar">
        <div className="products-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search customers by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <div className="customers-message">Loading customer details...</div>
      ) : error ? null : (
        <div className="admin-product-table-wrap">
          <table className="admin-product-table customer-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email Address</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Joined Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user._id}>
                  <td>
                    <div className="customer-name-cell">
                      <div className="customer-avatar">
                        {String(user.name || "U")
                          .trim()
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                      <div>
                        <strong>{user.name || "Unnamed Customer"}</strong>
                        {user.phone && <small className="table-sub-text">{user.phone}</small>}
                      </div>
                    </div>
                  </td>

                  <td>{user.email || "No email available"}</td>

                  <td>{user.orderCount || 0}</td>

                  <td>
                    <strong>{formatCurrency(user.totalSpent || 0)}</strong>
                  </td>

                  <td>{formatDate(user.createdAt)}</td>

                  <td>
                    <span className="customer-status">Active</span>
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="6" className="customer-empty-cell">
                    {users.length === 0
                      ? "No customer accounts found."
                      : "No customers match your search."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
