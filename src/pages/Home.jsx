import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="home-page">
      <nav className="home-nav">
        <h2>StudentMart</h2>

        <div className="home-nav-links">
          <Link to="/">Home</Link>

          {user ? (
            <Link
              to={user.role === "admin" ? "/admin" : "/shop"}
              className="home-btn"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register" className="home-btn">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>

      <section className="home-hero">
        <div className="hero-content">
          <span>YOUR CAMPUS. YOUR MARKETPLACE.</span>

          <h1>Everything You Need for Campus Life.</h1>

          <p>
            Discover affordable stationery, electronics,
            books and everyday essentials in one place.
            Shop smarter with StudentMart.
          </p>

          <Link
            to={user ? (user.role === "admin" ? "/admin" : "/shop/products") : "/login"}
            className="home-btn"
          >
            Start Shopping →
          </Link>
        </div>

        <div className="hero-art">🛍️</div>
      </section>

      <section className="home-categories">
        <h2>Explore Our Categories</h2>
        <p>Find everything you need for student life.</p>

        <div className="category-grid">
          {[
            ["🎒", "Bags"],
            ["📚", "Books"],
            ["💻", "Electronics"],
            ["📝", "Stationery"],
            ["🎧", "Accessories"],
          ].map(([icon, name]) => (
            <div className="category-card" key={name}>
              <span>{icon}</span>
              <h3>{name}</h3>
            </div>
          ))}
        </div>
      </section>

      <section className="home-benefits">
        <div>🔒 Secure Shopping</div>
        <div>🚚 Easy Delivery</div>
        <div>💰 Affordable Prices</div>
        <div>🎓 Student Friendly</div>
      </section>

      <footer className="home-footer">
        <h2>StudentMart</h2>
        <p>Your trusted campus marketplace.</p>
        <p>© 2026 StudentMart. All rights reserved.</p>
      </footer>
    </div>
  );
}