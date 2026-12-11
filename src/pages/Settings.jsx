import { useState } from "react";
import {
  Bell,
  CheckCircle,
  CreditCard,
  Lock,
  Mail,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import "./Settings.css";

const DEFAULT_SETTINGS = {
  storeName: "StudentMart",
  currency: "INR",
  paymentMethod: "Cash on Delivery",
  registration: true,
  storeStatus: true,
  lowStockAlerts: true,
  orderNotifications: true,
  customerNotifications: true,
  emailNotifications: true,
};

function loadInitialSettings() {
  try {
    const stored = localStorage.getItem("studentmart_admin_settings");
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    }
  } catch {
    // Fallback to defaults if storage is unreadable
  }
  return DEFAULT_SETTINGS;
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`setting-switch ${checked ? "enabled" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

function SettingItem({ icon: Icon, title, description, checked, onChange }) {
  return (
    <div className="setting-item">
      <div className="setting-item-icon">
        <Icon size={19} />
      </div>

      <div className="setting-item-content">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>

      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

export default function Settings() {
  const [settings, setSettings] = useState(loadInitialSettings);
  const [saved, setSaved] = useState(false);
  const { showToast } = useToast();

  const updateSetting = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
    setSaved(false);
  };

  const saveSettings = () => {
    try {
      localStorage.setItem(
        "studentmart_admin_settings",
        JSON.stringify(settings)
      );
      setSaved(true);
      showToast("Store settings saved.");
    } catch {
      showToast("Unable to save settings.", "error");
    }
  };

  const resetSettings = () => {
    if (!window.confirm("Are you sure you want to reset all settings?")) return;
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem("studentmart_admin_settings");
    setSaved(false);
    showToast("Settings restored to defaults.", "info");
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <div>
          <span className="settings-label">
            <SettingsIcon size={14} />
            ADMINISTRATION
          </span>
          <h1>Store Settings</h1>
          <p>Manage your store preferences and notification controls.</p>
        </div>

        <button type="button" className="settings-save-btn" onClick={saveSettings}>
          {saved ? <CheckCircle size={17} /> : <Save size={17} />}
          {saved ? "Saved" : "Save Changes"}
        </button>
      </div>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">
            <Store size={20} />
          </div>
          <div>
            <h2>Store Information</h2>
            <p>Basic configuration for your campus marketplace.</p>
          </div>
        </div>

        <div className="settings-fields">
          <label className="settings-field">
            <span>Store Name</span>
            <input
              type="text"
              value={settings.storeName}
              onChange={(e) => updateSetting("storeName", e.target.value)}
              placeholder="Enter store name"
            />
          </label>

          <label className="settings-field">
            <span>Currency</span>
            <select
              value={settings.currency}
              onChange={(e) => updateSetting("currency", e.target.value)}
            >
              <option value="INR">Indian Rupee (INR ₹)</option>
              <option value="USD">US Dollar (USD $)</option>
              <option value="EUR">Euro (EUR €)</option>
            </select>
          </label>

          <label className="settings-field">
            <span>Payment Method</span>
            <select
              value={settings.paymentMethod}
              onChange={(e) => updateSetting("paymentMethod", e.target.value)}
            >
              <option>Cash on Delivery</option>
              <option>Online Payment</option>
              <option>Cash on Delivery and Online Payment</option>
            </select>
          </label>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">
            <ShoppingBag size={20} />
          </div>
          <div>
            <h2>Store Preferences</h2>
            <p>Control how students interact with your marketplace.</p>
          </div>
        </div>

        <SettingItem
          icon={Store}
          title="Store Availability"
          description="Enable or pause storefront availability."
          checked={settings.storeStatus}
          onChange={(v) => updateSetting("storeStatus", v)}
        />

        <SettingItem
          icon={User}
          title="Customer Registration"
          description="Allow new students to create marketplace accounts."
          checked={settings.registration}
          onChange={(v) => updateSetting("registration", v)}
        />

        <SettingItem
          icon={Bell}
          title="Low Stock Alerts"
          description="Highlight products with 5 or fewer units remaining."
          checked={settings.lowStockAlerts}
          onChange={(v) => updateSetting("lowStockAlerts", v)}
        />
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">
            <Bell size={20} />
          </div>
          <div>
            <h2>Notifications</h2>
            <p>Choose which operational alerts you want active.</p>
          </div>
        </div>

        <SettingItem
          icon={ShoppingBag}
          title="Order Notifications"
          description="Notify administrators when customers place new orders."
          checked={settings.orderNotifications}
          onChange={(v) => updateSetting("orderNotifications", v)}
        />

        <SettingItem
          icon={User}
          title="Customer Activity Alerts"
          description="Surface updates about new customer sign-ups."
          checked={settings.customerNotifications}
          onChange={(v) => updateSetting("customerNotifications", v)}
        />

        <SettingItem
          icon={Mail}
          title="Email Notification Preferences"
          description="Keep email alert preferences enabled."
          checked={settings.emailNotifications}
          onChange={(v) => updateSetting("emailNotifications", v)}
        />
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2>Account &amp; Security</h2>
            <p>Role-based access and payment safeguards.</p>
          </div>
        </div>

        <div className="security-item">
          <div className="setting-item-icon">
            <Lock size={19} />
          </div>
          <div className="setting-item-content">
            <strong>Administrator Access Control</strong>
            <p>Protected via HTTP-only JWT cookies and server-side role verification.</p>
          </div>
          <span className="security-status">Protected</span>
        </div>

        <div className="security-item">
          <div className="setting-item-icon">
            <CreditCard size={19} />
          </div>
          <div className="setting-item-content">
            <strong>Active Payment Mode</strong>
            <p>{settings.paymentMethod}</p>
          </div>
        </div>
      </section>

      <div className="settings-footer">
        <div>
          <strong>Manage your preferences</strong>
          <p>Remember to save your changes before leaving.</p>
        </div>

        <div className="settings-footer-actions">
          <button type="button" className="settings-reset-btn" onClick={resetSettings}>
            <RotateCcw size={16} />
            Reset
          </button>

          <button type="button" className="settings-save-btn" onClick={saveSettings}>
            <Save size={16} />
            Save Changes
          </button>
        </div>
      </div>

      {saved && (
        <div className="settings-success">
          <CheckCircle size={17} />
          Settings saved successfully.
        </div>
      )}
    </div>
  );
}
