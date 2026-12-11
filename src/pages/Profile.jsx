import { useState } from "react";
import { Save, ShieldCheck, UserRound, MapPin } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate } from "../utils/helpers";

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState({
    fullName: user?.defaultAddress?.fullName || user?.name || "",
    phone: user?.defaultAddress?.phone || user?.phone || "",
    addressLine: user?.defaultAddress?.addressLine || "",
    city: user?.defaultAddress?.city || "",
    state: user?.defaultAddress?.state || "",
    pincode: user?.defaultAddress?.pincode || "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleAddressChange = (e) => {
    setAddress((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      return setError("Full name is required.");
    }
    setBusy(true);
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        defaultAddress: address,
      });
      showToast("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="form-page">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>Manage your StudentMart account details and saved delivery address.</p>
        </div>
      </div>

      <section className="profile-card">
        <div className="profile-cover">
          <div className="profile-avatar-large">
            {user?.name?.[0]?.toUpperCase() || "S"}
          </div>
          <div className="profile-cover-meta">
            <h2>{user?.name}</h2>
            <p>{user?.email}</p>
            <div className="profile-badges">
              <span className="role-pill">{user?.role?.toUpperCase()}</span>
              <span className="profile-since">
                <ShieldCheck size={14} /> Member since {formatDate(user?.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <form className="product-form" onSubmit={handleSubmit}>
          <div className="form-section-title">
            <div className="form-icon">
              <UserRound size={20} />
            </div>
            <div>
              <h2>Personal Information</h2>
              <p>Keep your display name and phone number up to date.</p>
            </div>
          </div>

          <div className="profile-form-grid">
            <div className="form-field">
              <label htmlFor="profile-name">Full Name</label>
              <input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={80}
              />
            </div>

            <div className="form-field">
              <label htmlFor="profile-email">Email Address</label>
              <input id="profile-email" value={user?.email || ""} readOnly disabled />
            </div>

            <div className="form-field">
              <label htmlFor="profile-phone">Phone Number</label>
              <input
                id="profile-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                maxLength={20}
              />
            </div>

            <div className="form-field">
              <label htmlFor="profile-role">Account Role</label>
              <input
                id="profile-role"
                value={user?.role === "admin" ? "Administrator" : "Student Customer"}
                readOnly
                disabled
              />
            </div>
          </div>

          {user?.role !== "admin" && (
            <>
              <div className="form-section-title" style={{ marginTop: "24px" }}>
                <div className="form-icon">
                  <MapPin size={20} />
                </div>
                <div>
                  <h2>Saved Delivery Address</h2>
                  <p>Auto-fills during checkout for faster orders.</p>
                </div>
              </div>

              <div className="profile-form-grid">
                <div className="form-field">
                  <label>Recipient Name</label>
                  <input
                    name="fullName"
                    value={address.fullName}
                    onChange={handleAddressChange}
                    maxLength={80}
                  />
                </div>
                <div className="form-field">
                  <label>Delivery Phone</label>
                  <input
                    name="phone"
                    value={address.phone}
                    onChange={handleAddressChange}
                    maxLength={20}
                  />
                </div>
                <div className="form-field full-width">
                  <label>Address / Hostel / Street</label>
                  <input
                    name="addressLine"
                    value={address.addressLine}
                    onChange={handleAddressChange}
                    placeholder="Room/Flat, Building, Street"
                    maxLength={200}
                  />
                </div>
                <div className="form-field">
                  <label>City</label>
                  <input
                    name="city"
                    value={address.city}
                    onChange={handleAddressChange}
                    maxLength={80}
                  />
                </div>
                <div className="form-field">
                  <label>State</label>
                  <input
                    name="state"
                    value={address.state}
                    onChange={handleAddressChange}
                    maxLength={80}
                  />
                </div>
                <div className="form-field">
                  <label>PIN Code</label>
                  <input
                    name="pincode"
                    value={address.pincode}
                    onChange={handleAddressChange}
                    maxLength={15}
                  />
                </div>
              </div>
            </>
          )}

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button className="save-product-button" disabled={busy}>
              <Save size={16} />
              {busy ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
