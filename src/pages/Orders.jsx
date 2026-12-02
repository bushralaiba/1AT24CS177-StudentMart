import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, Printer, CheckCircle } from "lucide-react";
import { jsPDF } from "jspdf";
import api from "../api";

// GENERATE INVOICE

function generateInvoice(order, print = false) {
  const doc = new jsPDF();
  const address = order.shippingAddress || {};
  const invoiceNumber = order._id.slice(-8).toUpperCase();

  const money = value =>
    "Rs. " + Number(value || 0).toLocaleString("en-IN");

  // Header
  doc.setFillColor(121, 85, 72);
  doc.rect(0, 0, 210, 43, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.text("StudentMart", 15, 19);

  doc.setFontSize(11);
  doc.text("Your Campus Marketplace", 15, 28);
  doc.text("ORDER INVOICE", 195, 19, { align: "right" });

  // Invoice information
  doc.setTextColor(73, 54, 44);
  doc.setFontSize(12);

  doc.text(`Invoice: SM-${invoiceNumber}`, 15, 55);

  doc.text(
    `Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`,
    15, 63
  );

  doc.text("Payment: Cash on Delivery", 15, 71);
  doc.text(`Status: ${order.orderStatus}`, 15, 79);

  // Customer information
  doc.setFontSize(15);
  doc.text("Delivery Details", 15, 92);

  doc.setFontSize(11);

  const addressText = [
    address.fullName,
    address.phone,
    address.addressLine,
    [address.city, address.state, address.pincode]
      .filter(Boolean).join(", ")
  ].filter(Boolean).join("\n");

  const addressLines = doc.splitTextToSize(
    addressText || "Address unavailable",
    180
  );

  doc.text(addressLines, 15, 101);

  let y = 101 + addressLines.length * 6 + 10;

  const tableHeader = () => {
    doc.setFillColor(232, 213, 196);
    doc.rect(15, y, 180, 12, "F");

    doc.setFontSize(10);
    doc.text("Product", 20, y + 8);
    doc.text("Qty", 112, y + 8);
    doc.text("Price", 155, y + 8, { align: "right" });
    doc.text("Total", 190, y + 8, { align: "right" });

    y += 20;
  };

  tableHeader();

  order.items.forEach(item => {

    const nameLines = doc.splitTextToSize(
      String(item.name || "Product"), 85
    );

    const rowHeight = Math.max(12, nameLines.length * 5 + 5);

    if (y + rowHeight > 265) {
      doc.addPage();
      y = 20;
      tableHeader();
    }

    doc.setFontSize(10);

    doc.text(nameLines, 20, y);
    doc.text(String(item.quantity), 112, y);

    doc.text(money(item.price), 155, y, {
      align: "right"
    });

    doc.text(
      money(item.price * item.quantity),
      190, y,
      { align: "right" }
    );

    y += rowHeight;

    doc.setDrawColor(225, 213, 201);
    doc.line(15, y - 4, 195, y - 4);
  });

  if (y + 55 > 280) {
    doc.addPage();
    y = 20;
  }

  y += 5;

  // Total amount
  doc.setFillColor(121, 85, 72);
  doc.rect(15, y, 180, 18, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);

  doc.text("Order Total", 20, y + 12);

  doc.text(
    money(order.totalAmount),
    190, y + 12,
    { align: "right" }
  );

  // Footer
  doc.setTextColor(121, 85, 72);
  doc.setFontSize(12);

  doc.text(
    "Thank you for shopping with StudentMart!",
    105, y + 32,
    { align: "center" }
  );

  doc.setFontSize(10);

  doc.text(
    "Payment method: Cash on Delivery",
    105, y + 40,
    { align: "center" }
  );

  if (print) {
    doc.autoPrint();
    window.open(doc.output("bloburl"), "_blank");
  } else {
    doc.save(`StudentMart-Invoice-${invoiceNumber}.pdf`);
  }
}

// CUSTOMER ORDERS

export function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [searchParams] = useSearchParams();
  const placedOrder = searchParams.get("placed");

  useEffect(() => {
    api.get("/orders/mine")
      .then(r => setOrders(r.data))
      .catch(e => setError(
        e.response?.data?.message || "Unable to load orders."
      ))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="products-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">
            PURCHASE HISTORY
          </span>
          <h1>My Orders</h1>
          <p>Track your StudentMart purchases.</p>
        </div>

        <Link className="primary-action" to="/shop/products">
          Shop Products
        </Link>
      </div>

      {placedOrder && orders.some(o => o._id === placedOrder) && (
        <div style={{
          background: "#edf4e8",
          color: "#47633d",
          padding: "25px",
          borderRadius: "18px",
          marginBottom: "25px"
        }}>
          <CheckCircle size={30} />
          <h2>Order Placed Successfully!</h2>
          <p>
            Thank you for shopping with StudentMart.
            Your invoice is ready to download.
          </p>
        </div>
      )}

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 && !error ? (
        <div className="products-empty">
          <h3>No orders yet</h3>
          <p>Your placed orders will appear here.</p>
        </div>
      ) : (
        <div className="order-list">

          {orders.map(o => (
            <article className="order-card" key={o._id}>

              <div className="order-card-head">
                <strong>
                  Order #{o._id.slice(-8).toUpperCase()}
                </strong>

                <span className="role-pill">
                  {o.orderStatus}
                </span>
              </div>

              <p>{new Date(o.createdAt).toLocaleString()}</p>

              {o.items.map((i, n) => (
                <div className="order-line" key={n}>
                  <span>{i.name} × {i.quantity}</span>
                  <strong>
                    ₹{(i.price * i.quantity).toLocaleString("en-IN")}
                  </strong>
                </div>
              ))}

              <div className="summary-total">
                <span>COD Total</span>
                <strong>
                  ₹{o.totalAmount.toLocaleString("en-IN")}
                </strong>
              </div>

              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "20px"
              }}>

                <button
                  className="primary-action"
                  onClick={() => generateInvoice(o)}
                  style={{ cursor: "pointer" }}
                >
                  <Download size={17} />
                  Download Invoice
                </button>

                <button
                  onClick={() => generateInvoice(o, true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "12px 18px",
                    background: "#f3e7d9",
                    color: "#795548",
                    border: "1px solid #b89b82",
                    borderRadius: "12px",
                    cursor: "pointer"
                  }}
                >
                  <Printer size={17} />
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

// ADMIN ORDERS

export function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/orders")
      .then(r => setOrders(r.data))
      .catch(e => setError(
        e.response?.data?.message || "Unable to load orders."
      ));

  useEffect(() => {
    load();
  }, []);

  const update = async (id, orderStatus) => {
    try {
      await api.patch(`/orders/${id}/status`, { orderStatus });
      load();
    } catch (e) {
      setError(
        e.response?.data?.message || "Update failed."
      );
    }
  };

  return (
    <div className="products-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ADMINISTRATION</span>
          <h1>Customer Orders</h1>
          <p>Review and update customer orders.</p>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="order-list">

        {orders.map(o => (
          <article className="order-card" key={o._id}>

            <div className="order-card-head">
              <strong>
                #{o._id.slice(-8).toUpperCase()}
                {" · "}
                {o.user?.name || "Customer"}
              </strong>

              <span className="role-pill">
                {o.orderStatus}
              </span>
            </div>

            <p>
              {o.user?.email} ·
              {new Date(o.createdAt).toLocaleString()}
            </p>

            {o.items.map((i, n) => (
              <div className="order-line" key={n}>
                <span>{i.name} × {i.quantity}</span>
                <strong>
                  ₹{(i.price * i.quantity).toLocaleString("en-IN")}
                </strong>
              </div>
            ))}

            <div className="order-card-foot">

              <strong>
                ₹{o.totalAmount.toLocaleString("en-IN")} · COD
              </strong>

              <select
                value={o.orderStatus}
                onChange={e => update(o._id, e.target.value)}
                disabled={
                  ["DELIVERED", "CANCELLED"].includes(o.orderStatus)
                }
              >
                <option value="PLACED">Placed</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="PACKED">Packed</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancel order</option>
              </select>

            </div>

            <button
              className="primary-action"
              onClick={() => generateInvoice(o)}
              style={{ marginTop: "15px", cursor: "pointer" }}
            >
              <Download size={17} />
              Download Invoice
            </button>

          </article>
        ))}

      </div>
    </div>
  );
}