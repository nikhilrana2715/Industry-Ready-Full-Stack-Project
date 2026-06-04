import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Monitor, Shirt, Smartphone, Layers, Pill } from 'lucide-react';
import { productAPI } from '../../services/api';
import mockProducts from '../../data/mockProducts';
import HeroSection from '../../components/HeroSection/HeroSection';
import ProductCard from '../../components/ProductCard/ProductCard';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import './Home.css';

const Home = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const getMockFeatured = () => {
    const featured = mockProducts
      .filter((p) => p.compareAtPrice && p.compareAtPrice > p.price)
      .slice(0, 4);
    return featured.length > 0 ? featured : mockProducts.slice(0, 4);
  };

  useEffect(() => {
    // Immediately show mock featured products
    setFeaturedProducts(getMockFeatured());
    setLoading(false);

    // Try to upgrade from API in background
    const tryApi = async () => {
      try {
        const response = await productAPI.getFeatured();
        const items = response?.data;
        if (Array.isArray(items) && items.length > 0) {
          setFeaturedProducts(items.slice(0, 4));
        }
      } catch (_err) { /* keep mock data */ }
    };
    tryApi();
  }, []);

  const categories = [
    { name: 'Electronics', slug: 'electronics', icon: <Monitor size={24} />, desc: 'Laptops, tablets, displays & gear' },
    { name: 'Apparel', slug: 'apparel', icon: <Shirt size={24} />, desc: 'Modern & minimalist apparel' },
    { name: 'Accessories', slug: 'accessories', icon: <Smartphone size={24} />, desc: 'Smartwatches, headphones & cases' },
    { name: 'Home Living', slug: 'home-living', icon: <Layers size={24} />, desc: 'Modern items for your workspace' },
    { name: 'Medicine', slug: 'medicine', icon: <Pill size={24} />, desc: 'Health supplements & wellness' }
  ];

  return (
    <div className="home-container anim-fade-in">
      <HeroSection />

      <section id="categories-showcase" className="home-section">
        <div className="section-header">
          <h2 className="section-title">Shop by Category</h2>
        </div>
        <div className="categories-grid">
          {categories.map((cat, idx) => (
            <Link key={idx} to={`/products?category=${cat.slug}`} className="card-glass category-card">
              <div className="category-icon-wrapper">{cat.icon}</div>
              <h3 className="category-name">{cat.name}</h3>
              <p className="category-desc">{cat.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-header">
          <h2 className="section-title">Featured Products</h2>
          <Link to="/products" className="section-link">View All Products</Link>
        </div>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="products-grid">
            {featuredProducts.length > 0 ? (
              featuredProducts.map((p) => <ProductCard key={p._id || p.id} product={p} />)
            ) : (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                No featured products found. Check back later!
              </div>
            )}
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="stats-grid">
          <div className="card-glass stat-card">
            <div className="stat-number text-gradient">24/7</div>
            <div className="stat-label">Fast Support</div>
          </div>
          <div className="card-glass stat-card">
            <div className="stat-number text-gradient">100%</div>
            <div className="stat-label">Secure Checkout</div>
          </div>
          <div className="card-glass stat-card">
            <div className="stat-number text-gradient">Free</div>
            <div className="stat-label">Shipping in India</div>
          </div>
          <div className="card-glass stat-card">
            <div className="stat-number text-gradient">7 Days</div>
            <div className="stat-label">Return Guarantee</div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;