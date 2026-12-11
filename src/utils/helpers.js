import { API_BASE } from "../api";

export const PRODUCT_CATEGORIES = [
  "Stationery",
  "Electronics",
  "Books",
  "Bags",
  "Accessories",
  "Clothing",
  "Other",
];

export const FEATURED_CATEGORIES = [
  { name: "Stationery", subtitle: "Notebooks, pens & planners" },
  { name: "Electronics", subtitle: "Headphones, calculators & tech" },
  { name: "Books", subtitle: "Textbooks & study guides" },
  { name: "Bags", subtitle: "Backpacks & laptop sleeves" },
  { name: "Accessories", subtitle: "Bottles, desk lamps & gear" },
];

export function getImageUrl(imageUrl) {
  if (!imageUrl) return "";
  const image = String(imageUrl).trim();
  if (!image) return "";
  if (image.startsWith("http://") || image.startsWith("https://") || image.startsWith("blob:")) {
    return image;
  }
  return `${API_BASE}/${image.replace(/^\/+/, "")}`;
}

export function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export function getOriginalMrp(price, discountPercent) {
  const numPrice = Number(price || 0);
  const disc = Number(discountPercent || 0);
  if (disc <= 0 || disc >= 95 || numPrice <= 0) return null;
  return Math.round(numPrice / (1 - disc / 100));
}

export function formatDate(date) {
  if (!date) return "N/A";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "N/A";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
