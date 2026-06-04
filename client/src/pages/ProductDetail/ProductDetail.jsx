import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, MessageSquare } from 'lucide-react';
import { productAPI, reviewAPI } from '../../services/api';
import mockProducts from '../../data/mockProducts';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import StarRating from '../../components/StarRating/StarRating';
import './ProductDetail.css';

const ProductDetail = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchProductData = async () => {
    setLoading(true);
    try {
      const prodRes = await productAPI.getById(id);
      const prod = prodRes?.data;
      if (prod && prod.name) {
        setProduct(prod);
        try {
          const revRes = await reviewAPI.getByProduct(id, 1, 20);
          setReviews(revRes?.data?.reviews || []);
        } catch (_revErr) {
          setReviews([]);
        }
      } else {
        throw new Error('Invalid product data');
      }
    } catch (_err) {
      // Fallback to mock data when backend is unavailable
      const mockProduct = mockProducts.find((p) => p.id === id);
      if (mockProduct) {
        setProduct(mockProduct);
        setReviews([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductData();
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, qty);
    window.dispatchEvent(new CustomEvent('show-toast', {
      detail: { type: 'success', title: 'Cart Updated', message: `${qty} ${product.name} added to cart!` }
    }));
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) return;
    setSubmittingReview(true);
    try {
      await reviewAPI.create(id, { rating, title, comment, userName: user ? `${user.firstName} ${user.lastName}` : 'Anonymous' });
      setTitle('');
      setComment('');
      setRating(5);
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Review Added', message: 'Thank you for your feedback!' }
      }));
      fetchProductData();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Submit Failed', message: err.message || 'Could not submit review.' }
      }));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingSpinner text="Retrieving details..." />;
  if (!product) return <div style={{ textAlign: 'center', padding: '4rem' }}><h2>Product not found.</h2><Link to="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>Browse Products</Link></div>;

  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <div className="detail-page anim-fade-in">
      <div className="detail-grid">
        <div className="detail-gallery">
          <div className="detail-main-img-wrapper">
            <img
              src={product.images?.[0]?.url || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80'}
              alt={product.images?.[0]?.alt || product.name}
              className="detail-main-img"
            />
          </div>
        </div>

        <div className="detail-info">
          <span className="detail-category">{product.category}</span>
          <h1 className="detail-title">{product.name}</h1>
          <div className="detail-rating-row">
            <StarRating rating={product.averageRating || 0} />
            <span>{product.averageRating ? product.averageRating.toFixed(1) : 'No reviews'} ({product.totalReviews || 0} Customer Reviews)</span>
          </div>

          <div className="detail-price-row">
            <span className="detail-price">₹{product.price}</span>
            {hasDiscount && <span className="detail-compare">₹{product.compareAtPrice}</span>}
          </div>

          <p className="detail-desc">{product.description}</p>

          <div className="detail-actions">
            <div className="quantity-selector">
              <button className="qty-btn-lg" onClick={() => setQty(Math.max(1, qty - 1))}>-</button>
              <span className="qty-val-lg">{qty}</span>
              <button className="qty-btn-lg" onClick={() => setQty(Math.min(product.stock, qty + 1))} disabled={qty >= product.stock}>+</button>
            </div>
            <button
              className="btn btn-primary detail-btn"
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
            >
              <ShoppingCart size={18} />
              {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
            </button>
          </div>
        </div>
      </div>

      <section className="reviews-section">
        <div className="reviews-header">
          <h2 className="reviews-title">Customer Feedback</h2>
        </div>
        <div className="reviews-layout">
          <div className="reviews-list">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Reviews ({reviews.length})</h3>
            {reviews.length > 0 ? (
              reviews.map((rev) => (
                <div key={rev._id} className="card-glass review-item">
                  <div className="review-meta">
                    <span className="review-user">{rev.userName || 'Anonymous'}</span>
                    <span className="review-date">{new Date(rev.createdAt).toLocaleDateString()}</span>
                  </div>
                  <StarRating rating={rev.rating} />
                  {rev.title && <div className="review-title-text">{rev.title}</div>}
                  <p className="review-content">{rev.comment}</p>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--text-secondary)', fontStyle: 'italic', padding: '1rem 0' }}>
                No reviews yet. Be the first to write one!
              </div>
            )}
          </div>

          <div className="card-glass review-form-card">
            <h3 className="review-form-title">Write a Review</h3>
            {isAuthenticated ? (
              <form onSubmit={handleReviewSubmit}>
                <div className="form-group">
                  <label className="form-label">Rating</label>
                  <StarRating rating={rating} onChange={setRating} />
                </div>
                <div className="form-group">
                  <label htmlFor="rev-title" className="form-label">Review Headline</label>
                  <input
                    type="text"
                    id="rev-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Sum up your experience"
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="rev-comment" className="form-label">Detailed Comments</label>
                  <textarea
                    id="rev-comment"
                    rows="4"
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What did you like or dislike?"
                    className="form-input"
                    style={{ resize: 'vertical' }}
                  ></textarea>
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submittingReview}>
                  <MessageSquare size={16} />
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Please log in to submit a review.</p>
                <Link to="/login" className="btn btn-secondary">Sign In</Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProductDetail;