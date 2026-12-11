import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { formatCurrency, getImageUrl, getOriginalMrp } from "../utils/helpers";

export function CartPage() {
  const {
    cartItems,
    cartCount,
    cartTotal,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!cartItems.length) {
    return (
      <div className="cart-page">
        <div className="cart-empty">
          <div className="cart-empty-icon">
            <ShoppingCart size={36} />
          </div>
          <h2>Your shopping cart is empty</h2>
          <p>Explore stationery, books, electronics, and bags for your semester.</p>
          <Link className="primary-action" to="/shop/products">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const totalSavings = cartItems.reduce((sum, item) => {
    const mrp = getOriginalMrp(item.price, item.discountPercent);
    return sum + (mrp ? (mrp - item.price) * item.quantity : 0);
  }, 0);

  return (
    <div className="cart-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">YOUR MARKETPLACE</span>
          <h1>Shopping Cart</h1>
          <p>Review quantities and proceed to Cash on Delivery checkout.</p>
        </div>

        <Link to="/shop/products" className="back-button">
          <ArrowLeft size={17} /> Continue Shopping
        </Link>
      </div>

      <div className="cart-layout">
        <section className="cart-items-panel">
          <div className="cart-panel-heading">
            <h2>Cart Items</h2>
            <span>
              {cartCount} {cartCount === 1 ? "item" : "items"}
            </span>
          </div>

          {cartItems.map((item) => {
            const img = getImageUrl(item.imageUrl);
            const mrp = getOriginalMrp(item.price, item.discountPercent);

            return (
              <div className="cart-item" key={item._id}>
                <div className="cart-item-placeholder">
                  {img ? <img src={img} alt={item.name} /> : <Package size={24} />}
                </div>

                <div className="cart-item-details">
                  <span>{item.category}</span>
                  <h3>{item.name}</h3>
                  <div className="cart-price-inline">
                    <strong>{formatCurrency(item.price)}</strong>
                    {mrp && <del>{formatCurrency(mrp)}</del>}
                  </div>

                  <div className="quantity-control">
                    <button
                      type="button"
                      onClick={() => decreaseQuantity(item._id)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      type="button"
                      disabled={item.quantity >= Number(item.stock)}
                      onClick={() => increaseQuantity(item._id)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div className="cart-item-end">
                  <strong>{formatCurrency(item.price * item.quantity)}</strong>

                  <button
                    type="button"
                    className="remove-cart-item"
                    onClick={() => {
                      removeFromCart(item._id);
                      showToast(`${item.name} removed from cart.`, "info");
                    }}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            className="clear-cart-button"
            onClick={() => {
              if (window.confirm("Remove all items from your cart?")) {
                clearCart();
                showToast("Cart cleared.", "info");
              }
            }}
          >
            Clear Cart
          </button>
        </section>

        <aside className="cart-summary-panel">
          <h2>Order Summary</h2>

          <div className="summary-line">
            <span>Total Items</span>
            <strong>{cartCount}</strong>
          </div>

          <div className="summary-line">
            <span>Subtotal</span>
            <strong>{formatCurrency(cartTotal)}</strong>
          </div>

          {totalSavings > 0 && (
            <div className="summary-line savings-line">
              <span>Student Discount Savings</span>
              <strong>−{formatCurrency(totalSavings)}</strong>
            </div>
          )}

          <div className="summary-line">
            <span>Campus Delivery</span>
            <strong className="free-delivery">Free</strong>
          </div>

          <div className="summary-line">
            <span>Payment</span>
            <strong>Cash on Delivery</strong>
          </div>

          <div className="summary-total">
            <span>Order Total</span>
            <strong>{formatCurrency(cartTotal)}</strong>
          </div>

          <button
            type="button"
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

export function CheckoutPage() {
  const { cartItems, clearCart, cartTotal, cartCount } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const saved = user?.defaultAddress || {};

  const [address, setAddress] = useState({
    fullName: saved.fullName || user?.name || "",
    phone: saved.phone || user?.phone || "",
    addressLine: saved.addressLine || "",
    city: saved.city || "",
    state: saved.state || "Karnataka",
    pincode: saved.pincode || "",
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  const update = (e) => {
    setAddress((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const detectLocation = () => {
    setError("");
    setLocationMessage("");

    if (!navigator.geolocation) {
      setError("Your browser does not support location detection.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=en`
          );

          if (!response.ok) throw new Error("Address lookup failed");
          const data = await response.json();
          const a = data.address || {};

          if (!data.display_name) throw new Error("Address unavailable");

          setAddress((prev) => ({
            ...prev,
            addressLine: data.display_name.slice(0, 200),
            city: a.city || a.town || a.village || a.county || "",
            state: a.state || prev.state || "",
            pincode: a.postcode || "",
          }));

          setLocationMessage(
            "Location detected! Please verify your address and add your room or house number."
          );
        } catch {
          setError("Unable to look up address. Please enter it manually.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setError(
          "Unable to access location. Please allow permission or enter your address manually."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!cartItems.length) {
      return setError("Your cart is empty.");
    }

    const phoneDigits = address.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      return setError("Please enter a valid 10-digit phone number.");
    }

    const pinDigits = address.pincode.replace(/\D/g, "");
    if (pinDigits.length < 5) {
      return setError("Please enter a valid PIN / postal code.");
    }

    setBusy(true);
    try {
      const { data } = await api.post("/orders", {
        items: cartItems.map((i) => ({
          productId: i._id,
          quantity: i.quantity,
        })),
        shippingAddress: address,
      });

      clearCart();
      showToast("Order placed successfully!");
      navigate(`/shop/orders?placed=${data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to place order.");
    } finally {
      setBusy(false);
    }
  };

  if (!cartItems.length) {
    return (
      <div className="cart-page">
        <div className="cart-empty">
          <ShoppingCart size={38} />
          <h2>No items ready for checkout</h2>
          <p>Add products to your cart before checking out.</p>
          <Link className="primary-action" to="/shop/products">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="form-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">SECURE CHECKOUT</span>
          <h1>Delivery Details</h1>
          <p>Your campus essentials, delivered straight to your doorstep.</p>
        </div>
        <Link to="/shop/cart" className="back-button">
          <ArrowLeft size={16} /> Back to Cart
        </Link>
      </div>

      <div className="cart-layout">
        <form className="product-form" onSubmit={submit}>
          <section className="form-section">
            <div className="form-section-title">
              <div className="form-icon">
                <MapPin size={20} />
              </div>
              <div>
                <h2>Shipping Address</h2>
                <p>Enter your hostel, dorm, or home delivery details.</p>
              </div>
            </div>

            <button
              type="button"
              className="detect-location-btn"
              onClick={detectLocation}
              disabled={locating || busy}
            >
              <MapPin size={18} />
              {locating ? "Detecting your location..." : "Use My Current Location"}
            </button>

            {locationMessage && (
              <div className="cart-success-message">
                <CheckCircle2 size={17} />
                <span>{locationMessage}</span>
              </div>
            )}

            <div className="form-grid">
              {[
                ["fullName", "Full Name", "Recipient name"],
                ["phone", "Phone Number", "10-digit mobile number"],
                ["addressLine", "Delivery Address", "Hostel, room, street address"],
                ["city", "City", "City"],
                ["state", "State", "State"],
                ["pincode", "PIN Code", "6-digit PIN code"],
              ].map(([name, label, placeholder]) => (
                <div
                  className={`form-field ${name === "addressLine" ? "full-width" : ""}`}
                  key={name}
                >
                  <label htmlFor={`checkout-${name}`}>{label}</label>
                  <input
                    id={`checkout-${name}`}
                    name={name}
                    value={address[name]}
                    onChange={update}
                    placeholder={placeholder}
                    required
                    maxLength={name === "addressLine" ? 200 : 80}
                  />
                </div>
              ))}
            </div>
          </section>

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button
              className="save-product-button"
              disabled={busy || locating || !cartItems.length}
            >
              {busy ? "Placing Order..." : `Confirm COD Order (${formatCurrency(cartTotal)})`}
            </button>
          </div>
        </form>

        <aside className="cart-summary-panel">
          <h2>Order Review ({cartCount})</h2>
          <div className="checkout-items-mini">
            {cartItems.map((item) => (
              <div className="summary-line" key={item._id}>
                <span>
                  {item.name} × {item.quantity}
                </span>
                <strong>{formatCurrency(item.price * item.quantity)}</strong>
              </div>
            ))}
          </div>
          <div className="summary-line">
            <span>Delivery</span>
            <strong className="free-delivery">Free</strong>
          </div>
          <div className="summary-line">
            <span>Payment Method</span>
            <strong>Cash on Delivery</strong>
          </div>
          <div className="summary-total">
            <span>Total Payable</span>
            <strong>{formatCurrency(cartTotal)}</strong>
          </div>
          <p className="checkout-note">
            <ShieldCheck size={14} /> Instant PDF invoice generated once your order is placed.
          </p>
        </aside>
      </div>
    </div>
  );
}
