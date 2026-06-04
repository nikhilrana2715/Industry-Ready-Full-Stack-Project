import React from 'react';
import { Link } from 'react-router-dom';
import { Github, Twitter, Linkedin, Facebook } from 'lucide-react';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <h3 className="footer-brand-title text-gradient">ShopVerse</h3>
          <p className="footer-desc">
            A premium full-stack microservices e-commerce application powered by high efficiency services and designed with love.
          </p>
        </div>
        <div className="footer-col">
          <h4 className="footer-title">Shopping</h4>
          <ul className="footer-links">
            <li><Link to="/products" className="footer-link">All Products</Link></li>
            <li><Link to="/products?category=electronics" className="footer-link">Electronics</Link></li>
            <li><Link to="/products?category=apparel" className="footer-link">Apparel</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4 className="footer-title">Company</h4>
          <ul className="footer-links">
            <li><a href="#" className="footer-link">About Us</a></li>
            <li><a href="#" className="footer-link">Careers</a></li>
            <li><a href="#" className="footer-link">Press</a></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4 className="footer-title">Contact & Support</h4>
          <ul className="footer-links">
            <li><a href="#" className="footer-link">Help Center</a></li>
            <li><a href="#" className="footer-link">Terms of Service</a></li>
            <li><a href="#" className="footer-link">Privacy Policy</a></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="footer-copyright">
          © {new Date().getFullYear()} ShopVerse. All rights reserved.
        </div>
        <div className="footer-socials">
          <a href="#" className="footer-social-icon" aria-label="Twitter"><Twitter size={18} /></a>
          <a href="#" className="footer-social-icon" aria-label="Github"><Github size={18} /></a>
          <a href="#" className="footer-social-icon" aria-label="LinkedIn"><Linkedin size={18} /></a>
          <a href="#" className="footer-social-icon" aria-label="Facebook"><Facebook size={18} /></a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;