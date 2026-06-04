import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import CartItem from '../../components/CartItem/CartItem';
import './Cart.css';

const Cart = () => {
  const { cartItems, cartTotal, cartCount } = useCart();

  if (cartItems.length === 0) {
    return (
      <div className="cart-page anim-fade-in">
        <div className="card-glass empty-cart-view">
          <div className="text-gradient" style={{ fontSize: '3rem' }}>🛍️</div>
          <h1 className="empty-cart-title">Your Cart is Empty</h1>
          <p className="empty-cart-desc">
            Explore our futuristic shop and add items to your cart.
          </p>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const shipping = cartTotal > 1000 ? 0 : 99;
  const tax = Math.round(cartTotal * 0.18);
  const finalTotal = cartTotal + shipping + tax;

  return (
    <div className="cart-page anim-fade-in">
      <h1 className="cart-title">Shopping Cart ({cartCount})</h1>
      <div className="cart-layout">
        <div className="cart-items-container">
          {cartItems.map((item) => (
            <CartItem key={item.productId} item={item} />
          ))}
        </div>

        <div className="card-glass cart-summary-card">
          <h2 className="summary-title">Order Summary</h2>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{cartTotal}</span>
          </div>
          <div className="summary-row">
            <span>GST (18%)</span>
            <span>₹{tax}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>₹{finalTotal}</span>
          </div>
          <Link to="/checkout" className="btn btn-primary checkout-btn">
            Proceed to Checkout
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;