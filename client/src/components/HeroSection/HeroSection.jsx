import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import './HeroSection.css';

const HeroSection = () => {
  return (
    <div className="hero anim-fade-in">
      <div className="hero-content">
        <span className="hero-badge">Welcome to ShopVerse v2.0</span>
        <h1 className="hero-title">
          Experience the Future of <span className="text-gradient">E-Commerce</span>
        </h1>
        <p className="hero-subtitle">
          ShopVerse is a premium, decentralized e-commerce ecosystem built with high performance microservices, stunning visuals, and blazing fast interactions.
        </p>
        <div className="hero-actions">
          <Link to="/products" className="btn btn-primary hero-btn">
            <ShoppingBag size={18} />
            Explore Products
          </Link>
          <a href="#categories-showcase" className="btn btn-secondary hero-btn">
            Browse Categories
            <ArrowRight size={18} />
          </a>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;