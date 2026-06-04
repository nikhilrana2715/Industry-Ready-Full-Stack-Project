import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import StarRating from '../StarRating/StarRating';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;

  const handleAdd = (e) => {
    e.preventDefault();
    addToCart(product, 1);
    // Custom animation event
    window.dispatchEvent(new CustomEvent('show-toast', {
      detail: { type: 'success', title: 'Cart Updated', message: `${product.name} added to cart!` }
    }));
  };

  return (
    <div className="card-glass product-card">
      {hasDiscount && (
        <span className="badge badge-danger product-card-badge">Sale</span>
      )}
      <Link to={`/products/${product._id || product.id}`} className="product-card-image-link">
        <img
          src={product.images?.[0]?.url || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80'}
          alt={product.images?.[0]?.alt || product.name}
          className="product-card-image"
          loading="lazy"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = `https://placehold.co/400x400/181824/ffffff?text=${encodeURIComponent(product.name)}`;
          }}
        />
      </Link>
      <div className="product-card-info">
        <span className="product-card-category">{product.category}</span>
        <Link to={`/products/${product._id || product.id}`} className="product-card-title-link">
          <h3 className="product-card-title">{product.name}</h3>
        </Link>
        <div className="product-card-rating">
          <StarRating rating={product.averageRating || 0} />
          <span>({product.totalReviews || 0})</span>
        </div>
        <div className="product-card-price-row">
          <span className="product-card-price">₹{product.price}</span>
          {hasDiscount && (
            <span className="product-card-compare">₹{product.compareAtPrice}</span>
          )}
        </div>
        <button
          className="btn btn-primary product-card-btn"
          onClick={handleAdd}
          disabled={product.stock <= 0}
        >
          <ShoppingCart size={15} />
          {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </div>
  );
};

export default ProductCard;