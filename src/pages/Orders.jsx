import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle,
  ClipboardList,
  Download,
  MapPin,
  Package,
  Printer,
  Search,
  XCircle,
} from "lucide-react";
import { jsPDF } from "jspdf";
import api from "../api";
import { useToast } from "../context/ToastContext";
import { formatCurrency, getImageUrl } from "../utils/helpers";

const TRACKING_STEPS = ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];

const STATUS_LABELS = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

function OrderTracker({ status }) {
  if (status === "CANCELLED") {
    return (
      <div className="order-tracker-cancelled">
        <XCircle size={16} />
        <span>This order was cancelled and any reserved stock was restored.</span>
      </div>
    );
  }

  const currentIdx = TRACKING_STEPS.indexOf(status);

  return (
    <div className="order-tracker" aria-label={`Order status: ${status}`}>
      {TRACKING_STEPS.map((step, idx) => {
        const done = idx <= currentIdx;
        const current = idx === currentIdx;
        return (
          <div
            key={step}
            className={`tracker-step ${done ? "done" : ""} ${current ? "current" : ""}`}
          >
            <div className="tracker-dot">{done ? "✓" : idx + 1}</div>
            <span>{STATUS_LABELS[step]}</span>
          </div>
        );
      })}
    </div>
  );
}

function generateInvoice(order, print = false) {
  const doc = new jsPDF();
  const address = order.shippingAddress || {};
  const invoiceNumber = order._id.slice(-8).toUpperCase();

  const money = (value) => "Rs. " + Number(value || 0).toLocaleString("en-IN");

  doc.setFillColor(121, 85, 72);
  doc.rect(0, 0, 210, 44, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(26);
  doc.text("StudentMart", 15, 20);

  doc.setFontSize(10.5);
  doc.text("Your Campus Marketplace", 15, 29);
  doc.setFontSize(13);
  doc.text("TAX / ORDER INVOICE", 195, 20, { align: "right" });
  doc.setFontSize(10);
  doc.text(`#SM-${invoiceNumber}`, 195, 29, { align: "right" });

  doc.setTextColor(59, 40, 30);
  doc.setFontSize(11);
  doc.text(`Invoice Number: SM-${invoiceNumber}`, 15, 56);
  doc.text(
    `Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })}`,
    15,
    63
  );
  doc.text(`Payment Method: ${order.paymentMethod || "COD"} (${order.paymentStatus || "PENDING"})`, 15, 70);
  doc.text(`Order Status: ${order.orderStatus}`, 15, 77);

  doc.setFillColor(250, 246, 240);
  doc.roundedRect(15, 86, 180, 34, 3, 3, "F");
  doc.setFontSize(12);
  doc.text("Delivery Details", 20, 95);
  doc.setFontSize(10);

  const addressText = [
    address.fullName,
    address.phone ? `Phone: ${address.phone}` : "",
    address.addressLine,
    [address.city, address.state, address.pincode].filter(Boolean).join(", "),
  ]
    .filter(Boolean)
    .join("  |  ");

  const addressLines = doc.splitTextToSize(addressText || "Address unavailable", 170);
  doc.text(addressLines, 20, 103);

  let y = 128;

  const tableHeader = () => {
    doc.setFillColor(232, 217, 201);
    doc.rect(15, y, 180, 11, "F");
    doc.setTextColor(59, 40, 30);
    doc.setFontSize(10);
    doc.text("Product", 20, y + 7.5);
    doc.text("Qty", 115, y + 7.5);
    doc.text("Unit Price", 154, y + 7.5, { align: "right" });
    doc.text("Amount", 190, y + 7.5, { align: "right" });
    y += 18;
  };

  tableHeader();

  order.items.forEach((item) => {
    const nameLines = doc.splitTextToSize(String(item.name || "Product"), 88);
    const rowHeight = Math.max(11, nameLines.length * 5 + 5);

    if (y + rowHeight > 260) {
      doc.addPage();
      y = 20;
      tableHeader();
    }

    doc.setFontSize(10);
    doc.setTextColor(59, 40, 30);
    doc.text(nameLines, 20, y);
    doc.text(String(item.quantity), 115, y);
    doc.text(money(item.price), 154, y, { align: "right" });
    doc.text(money(item.price * item.quantity), 190, y, { align: "right" });

    y += rowHeight;
    doc.setDrawColor(232, 217, 201);
    doc.line(15, y - 4, 195, y - 4);
  });

  if (y + 52 > 280) {
    doc.addPage();
    y = 20;
  }

  y += 6;
  doc.setFillColor(121, 85, 72);
  doc.rect(15, y, 180, 16, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text("Grand Total", 20, y + 10.5);
  doc.text(money(order.totalAmount), 190, y + 10.5, { align: "right" });

  doc.setTextColor(121, 85, 72);
  doc.setFontSize(11);
  doc.text("Thank you for shopping with StudentMart!", 105, y + 30, { align: "center" });
  doc.setFontSize(9.5);
  doc.text("This is a computer-generated campus marketplace invoice.", 105, y + 37, {
    align: "center",
  });

  if (print) {
    doc.autoPrint();
    window.open(doc.output("bloburl"), "_blank");
  } else {
    doc.save(`StudentMart-Invoice-${invoiceNumber}.pdf`);
  }
}

export function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");

  const [searchParams] = useSearchParams();
  const placedOrder = searchParams.get("placed");

  useEffect(() => {
    let active = true;
    api
      .get("/orders/mine")
      .then((r) => {
        if (active) setOrders(Array.isArray(r.data) ? r.data : []);
      })
      .catch((e) => {
        if (active) {
          setError(e.response?.data?.message || "Unable to load orders.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    if (filter === "ALL") return orders;
    if (filter === "ACTIVE") {
      return orders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.orderStatus));
    }
    return orders.filter((o) => o.orderStatus === filter);
  }, [orders, filter]);

  return (
    <div className="products-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">PURCHASE HISTORY</span>
          <h1>My Orders</h1>
          <p>Track delivery progress and download PDF invoices.</p>
        </div>

        <Link className="primary-action" to="/shop/products">
          Shop Products
        </Link>
      </div>

      {placedOrder && orders.some((o) => o._id === placedOrder) && (
        <div className="order-placed-banner">
          <CheckCircle size={26} />
          <div>
            <h2>Order Placed Successfully!</h2>
            <p>
              Thank you for shopping with StudentMart. Your order is confirmed for Cash on Delivery and your PDF invoice is ready below.
            </p>
          </div>
        </div>
      )}

      <div className="category-chip-bar">
        {[
          ["ALL", "All Orders"],
          ["ACTIVE", "In Progress"],
          ["DELIVERED", "Delivered"],
          ["CANCELLED", "Cancelled"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`category-chip ${filter === key ? "active" : ""}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <div className="products-empty">Loading your orders...</div>
      ) : filteredOrders.length === 0 && !error ? (
        <div className="products-empty">
          <ClipboardList size={40} />
          <h3>{orders.length ? "No orders in this filter" : "No orders yet"}</h3>
          <p>
            {orders.length
              ? "Try switching the status filter above."
              : "Your placed StudentMart orders will appear here."}
          </p>
          {!orders.length && (
            <Link to="/shop/products" className="primary-action">
              Start Shopping
            </Link>
          )}
        </div>
      ) : (
        <div className="order-list">
          {filteredOrders.map((o) => (
            <article className="order-card" key={o._id}>
              <div className="order-card-head">
                <div>
                  <strong>Order #{o._id.slice(-8).toUpperCase()}</strong>
                  <p className="order-meta-date">
                    {new Date(o.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <span className={`order-status-pill status-${o.orderStatus.toLowerCase()}`}>
                  {STATUS_LABELS[o.orderStatus] || o.orderStatus}
                </span>
              </div>

              <OrderTracker status={o.orderStatus} />

              <div className="order-items-block">
                {o.items.map((item, idx) => {
                  const img = getImageUrl(item.imageUrl);
                  return (
                    <div className="order-line" key={idx}>
                      <div className="order-line-product">
                        {img ? (
                          <img src={img} alt={item.name} />
                        ) : (
                          <span className="order-line-icon">
                            <Package size={15} />
                          </span>
                        )}
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                      </div>
                      <strong>{formatCurrency(item.price * item.quantity)}</strong>
                    </div>
                  );
                })}
              </div>

              {o.shippingAddress && (
                <div className="order-address-note">
                  <MapPin size={14} />
                  <span>
                    {o.shippingAddress.fullName} · {o.shippingAddress.addressLine},{" "}
                    {o.shippingAddress.city} {o.shippingAddress.pincode}
                  </span>
                </div>
              )}

              <div className="summary-total order-total-bar">
                <span>
                  {o.paymentMethod || "COD"} · {o.paymentStatus || "PENDING"}
                </span>
                <strong>{formatCurrency(o.totalAmount)}</strong>
              </div>

              <div className="order-invoice-actions">
                <button
                  type="button"
                  className="primary-action"
                  onClick={() => generateInvoice(o)}
                >
                  <Download size={16} />
                  Download Invoice
                </button>

                <button
                  type="button"
                  className="back-button"
                  onClick={() => generateInvoice(o, true)}
                >
                  <Printer size={16} />
                  Print Invoice
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const { showToast } = useToast();

  const load = async () => {
    try {
      const r = await api.get("/orders");
      setOrders(Array.isArray(r.data) ? r.data : []);
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get("/orders")
      .then((r) => {
        if (active) {
          setOrders(Array.isArray(r.data) ? r.data : []);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || "Unable to load orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = async (id, orderStatus) => {
    setUpdatingId(id);
    try {
      await api.patch(`/orders/${id}/status`, { orderStatus });
      showToast(`Order marked as ${STATUS_LABELS[orderStatus] || orderStatus}.`);
      await load();
    } catch (e) {
      const msg = e.response?.data?.message || "Update failed.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setUpdatingId("");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === "ALL" || o.orderStatus === statusFilter;
      const matchesQuery =
        !q ||
        o._id.toLowerCase().includes(q) ||
        String(o.user?.name || "").toLowerCase().includes(q) ||
        String(o.user?.email || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, search]);

  return (
    <div className="products-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ORDER MANAGEMENT</span>
          <h1>Customer Orders</h1>
          <p>Monitor incoming orders, update fulfillment status, and download invoices.</p>
        </div>
        <div className="customer-total-card">
          <ClipboardList size={21} />
          <div>
            <strong>{orders.length}</strong>
            <span>Total Orders</span>
          </div>
        </div>
      </div>

      <div className="category-chip-bar">
        {["ALL", "PLACED", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"].map(
          (st) => (
            <button
              key={st}
              type="button"
              className={`category-chip ${statusFilter === st ? "active" : ""}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === "ALL" ? "All Orders" : STATUS_LABELS[st]}
            </button>
          )
        )}
      </div>

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search by order ID, customer name, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <div className="products-empty">Loading customer orders...</div>
      ) : filtered.length === 0 ? (
        <div className="products-empty">
          <ClipboardList size={38} />
          <h3>No matching orders</h3>
          <p>Adjust your search or status filter.</p>
        </div>
      ) : (
        <div className="order-list">
          {filtered.map((o) => (
            <article className="order-card" key={o._id}>
              <div className="order-card-head">
                <div>
                  <strong>
                    #{o._id.slice(-8).toUpperCase()} · {o.user?.name || "Customer"}
                  </strong>
                  <p className="order-meta-date">
                    {o.user?.email} · {new Date(o.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>

                <span className={`order-status-pill status-${o.orderStatus.toLowerCase()}`}>
                  {STATUS_LABELS[o.orderStatus] || o.orderStatus}
                </span>
              </div>

              <div className="order-items-block">
                {o.items.map((i, n) => (
                  <div className="order-line" key={n}>
                    <span>
                      {i.name} × {i.quantity}
                    </span>
                    <strong>{formatCurrency(i.price * i.quantity)}</strong>
                  </div>
                ))}
              </div>

              {o.shippingAddress && (
                <div className="order-address-note">
                  <MapPin size={14} />
                  <span>
                    {o.shippingAddress.fullName} ({o.shippingAddress.phone}) —{" "}
                    {o.shippingAddress.addressLine}, {o.shippingAddress.city},{" "}
                    {o.shippingAddress.state} {o.shippingAddress.pincode}
                  </span>
                </div>
              )}

              <div className="order-card-foot">
                <strong>
                  {formatCurrency(o.totalAmount)} · {o.paymentMethod || "COD"} (
                  {o.paymentStatus || "PENDING"})
                </strong>

                <select
                  value={o.orderStatus}
                  onChange={(e) => update(o._id, e.target.value)}
                  disabled={
                    updatingId === o._id ||
                    ["DELIVERED", "CANCELLED"].includes(o.orderStatus)
                  }
                  aria-label={`Update status for order ${o._id.slice(-8)}`}
                >
                  <option value="PLACED" disabled>
                    Placed
                  </option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PACKED">Packed</option>
                  <option value="SHIPPED">Shipped</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="CANCELLED">Cancel Order</option>
                </select>
              </div>

              <div className="order-invoice-actions">
                <button
                  type="button"
                  className="primary-action"
                  onClick={() => generateInvoice(o)}
                >
                  <Download size={16} />
                  Download Invoice
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
