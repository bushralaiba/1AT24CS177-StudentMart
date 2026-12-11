import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";
import { protect, cookieOptions } from "../middleware/authMiddleware.js";

const router = express.Router();

function issueToken(user, res) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("studentmart_token", token, cookieOptions());
}

function serializeUser(user) {
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    wishlist: Array.isArray(user.wishlist) ? user.wishlist.map(String) : [],
    defaultAddress: user.defaultAddress || {},
    createdAt: user.createdAt,
  };
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: "Name, email and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must contain at least 8 characters." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    // Public registration can ONLY create a normal user. Never accept a role from the client.
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password, role: "user" });
    issueToken(user, res);
    res.status(201).json({
      user: serializeUser(user),
    });
  } catch (error) { next(error); }
});

router.post("/login", async (req, res, next) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    issueToken(user, res);
    res.json({ user: serializeUser(user) });
  } catch (error) { next(error); }
});

router.post("/logout", (_req, res) => {
  res.clearCookie("studentmart_token", { ...cookieOptions(), maxAge: undefined });
  res.json({ message: "Logged out successfully." });
});

router.get("/me", protect, (req, res) => res.json({ user: serializeUser(req.user) }));

router.patch("/profile", protect, async (req, res, next) => {
  try {
    const { name, phone, defaultAddress } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "Account not found." });

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) return res.status(400).json({ message: "Name cannot be empty." });
      user.name = trimmed.slice(0, 80);
    }

    if (phone !== undefined) {
      user.phone = String(phone).trim().slice(0, 20);
    }

    if (defaultAddress && typeof defaultAddress === "object") {
      user.defaultAddress = {
        fullName: String(defaultAddress.fullName || "").trim().slice(0, 80),
        phone: String(defaultAddress.phone || "").trim().slice(0, 20),
        addressLine: String(defaultAddress.addressLine || "").trim().slice(0, 200),
        city: String(defaultAddress.city || "").trim().slice(0, 80),
        state: String(defaultAddress.state || "").trim().slice(0, 80),
        pincode: String(defaultAddress.pincode || "").trim().slice(0, 15),
      };
    }

    await user.save();
    res.json({ message: "Profile updated successfully.", user: serializeUser(user) });
  } catch (error) { next(error); }
});

router.get("/wishlist", protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("wishlist");
    const items = (user?.wishlist || []).filter(Boolean);
    res.json(items);
  } catch (error) { next(error); }
});

router.post("/wishlist/:productId", protect, async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }
    const exists = await Product.exists({ _id: productId });
    if (!exists) {
      return res.status(404).json({ message: "Product not found." });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "Account not found." });

    const current = (user.wishlist || []).map(String);
    const index = current.indexOf(productId);
    let added = false;

    if (index >= 0) {
      user.wishlist.splice(index, 1);
    } else {
      user.wishlist.push(productId);
      added = true;
    }

    await user.save();
    res.json({
      added,
      wishlist: user.wishlist.map(String),
      message: added ? "Added to wishlist." : "Removed from wishlist.",
    });
  } catch (error) { next(error); }
});

export default router;