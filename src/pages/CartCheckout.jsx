import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Minus,
  Plus,
  Trash2,
  ArrowLeft,
  ShoppingCart,
  MapPin
} from "lucide-react";

import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import api, { API_BASE } from "../api";

// SHOPPING CART

export function CartPage() {
  const {
    cartItems,
    cartCount,
    cartTotal,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart
  } = useCart();

  const navigate = useNavigate();

  if (!cartItems.length) {
    return (
      <div className="cart-page">
        <div className="cart-empty">
          <ShoppingCart size={40} />
          <h2>Your cart is empty</h2>

          <Link className="primary-action" to="/shop/products">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">
            YOUR MARKETPLACE
          </span>
          <h1>Shopping Cart</h1>
          <p>Review your selected products.</p>
        </div>

        <Link to="/shop/products" className="back-button">
          <ArrowLeft size={17} /> Continue Shopping
        </Link>
      </div>

      <div className="cart-layout">

        <section className="cart-items-panel">

          <div className="cart-panel-heading">
            <h2>Cart Items</h2>
            <span>{cartCount} items</span>
          </div>

          {cartItems.map(item => (
            <div className="cart-item" key={item._id}>

              <div className="cart-item-placeholder">
                {item.imageUrl ? (
                  <img
                    src={
                      /^https?:\/\//i.test(item.imageUrl)
                        ? item.imageUrl
                        : `${API_BASE}/${item.imageUrl.replace(/^\/+/, "")}`
                    }
                    alt={item.name}
                  />
                ) : "📦"}
              </div>

              <div className="cart-item-details">
                <span>{item.category}</span>
                <h3>{item.name}</h3>

                <strong>
                  ₹{Number(item.price).toLocaleString("en-IN")}
                </strong>

                <div className="quantity-control">

                  <button
                    onClick={() => decreaseQuantity(item._id)}
                  >
                    <Minus size={15} />
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    disabled={item.quantity >= item.stock}
                    onClick={() => increaseQuantity(item._id)}
                  >
                    <Plus size={15} />
                  </button>

                </div>
              </div>

              <div className="cart-item-end">

                <strong>
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </strong>

                <button
                  className="remove-cart-item"
                  onClick={() => removeFromCart(item._id)}
                >
                  <Trash2 size={15} /> Remove
                </button>

              </div>
            </div>
          ))}

        </section>

        <aside className="cart-summary-panel">

          <h2>Order Summary</h2>

          <div className="summary-line">
            <span>Total Items</span>
            <strong>{cartCount}</strong>
          </div>

          <div className="summary-line">
            <span>Subtotal</span>
            <strong>
              ₹{cartTotal.toLocaleString("en-IN")}
            </strong>
          </div>

          <div className="summary-line">
            <span>Payment</span>
            <strong>Cash on Delivery</strong>
          </div>

          <div className="summary-total">
            <span>Total</span>
            <strong>
              ₹{cartTotal.toLocaleString("en-IN")}
            </strong>
          </div>

          <button
            className="checkout-button"
            onClick={() => navigate("/shop/checkout")}
          >
            Proceed to Checkout
          </button>

        </aside>
      </div>
    </div>
  );
}

// CHECKOUT PAGE WITH CURRENT LOCATION

export function CheckoutPage() {

  const { cartItems, clearCart, cartTotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: user?.name || "",
    phone: user?.phone || "",
    addressLine: "",
    city: "",
    state: "Karnataka",
    pincode: ""
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  const update = e => {
    setAddress(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  // DETECT CURRENT LOCATION

  const detectLocation = () => {

    setError("");
    setLocationMessage("");

    if (!navigator.geolocation) {
      setError("Your browser does not support location.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(

      async position => {

        const { latitude, longitude } = position.coords;

        try {

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=en`
          );

          if (!response.ok) {
            throw new Error("Address lookup failed");
          }

          const data = await response.json();
          const a = data.address || {};

          if (!data.display_name) {
            throw new Error("Address unavailable");
          }

          setAddress(prev => ({
            ...prev,
            addressLine: data.display_name.slice(0, 200),
            city: a.city || a.town || a.village || a.county || "",
            state: a.state || "",
            pincode: a.postcode || ""
          }));

          setLocationMessage(
            "Location detected successfully! Please verify your address and add your house number."
          );

        } catch (err) {

          setError(
            "Unable to find your address. Please enter it manually."
          );

        } finally {

          setLocating(false);

        }
      },

      () => {

        setError(
          "Unable to access location. Please allow location permission or enter your address manually."
        );

        setLocating(false);

      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  };

  // PLACE ORDER

  const submit = async e => {

    e.preventDefault();
    setError("");

    if (!cartItems.length) {
      return setError("Your cart is empty.");
    }

    setBusy(true);

    try {

      const { data } = await api.post("/orders", {
        items: cartItems.map(i => ({
          productId: i._id,
          quantity: i.quantity
        })),
        shippingAddress: address
      });

      clearCart();

      navigate(`/shop/orders?placed=${data._id}`);

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to place order."
      );

    } finally {

      setBusy(false);

    }
  };

  return (
    <div className="form-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">
            SECURE CHECKOUT
          </span>

          <h1>Delivery Details</h1>

          <p>
            Your campus essentials, delivered to your doorstep.
          </p>
        </div>
      </div>

      <form className="product-form" onSubmit={submit}>

        <section className="form-section">

          <div className="form-section-title">

            <div className="form-icon">
              <MapPin />
            </div>

            <div>
              <h2>Shipping Address</h2>
              <p>Choose your delivery location.</p>
            </div>

          </div>

          <button
            type="button"
            onClick={detectLocation}
            disabled={locating || busy}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px",
              width: "100%",
              padding: "16px",
              margin: "20px 0",
              background: "#f3e7d9",
              color: "#795548",
              border: "1px dashed #b89b82",
              borderRadius: "14px",
              fontSize: "15px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            <MapPin size={20} />

            {locating
              ? "Detecting your location..."
              : "Use My Current Location"}
          </button>

          <p style={{ fontSize: "12px", color: "#795548" }}>
            Location coordinates are sent to OpenStreetMap
            to find your delivery address.
          </p>

          {locationMessage && (
            <div style={{
              background: "#edf4e8",
              color: "#47633d",
              padding: "14px",
              borderRadius: "10px",
              marginBottom: "20px"
            }}>
              {locationMessage}
            </div>
          )}

          <div className="form-grid">

            {[
              ["fullName", "Full name"],
              ["phone", "Phone number"],
              ["addressLine", "Delivery address"],
              ["city", "City"],
              ["state", "State"],
              ["pincode", "PIN code"]
            ].map(([name, label]) => (

              <div className="form-field" key={name}>

                <label>{label}</label>

                <input
                  name={name}
                  value={address[name]}
                  onChange={update}
                  required
                  maxLength={name === "addressLine" ? 200 : 80}
                />

              </div>

            ))}

          </div>

        </section>

        <div className="cart-summary-panel">

          <h2>Payment Method</h2>
          <p>Cash on Delivery</p>

          <div className="summary-total">
            <span>Order total</span>

            <strong>
              ₹{cartTotal.toLocaleString("en-IN")}
            </strong>
          </div>

        </div>

        {error && (
          <div className="form-error">
            {error}
          </div>
        )}

        <div className="form-actions">

          <button
            className="save-product-button"
            disabled={busy || locating || !cartItems.length}
          >
            {busy ? "Placing order..." : "Place COD Order"}
          </button>

        </div>

      </form>
    </div>
  );
}