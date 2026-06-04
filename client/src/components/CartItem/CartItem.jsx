import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import './CartItem.css';

const CartItem = ({ item }) => {
  const { updateQuantity, removeFromCart } = useCart();

  return (
    <div className="cart-item">
      <img src={item.image} alt={item.name} className="cart-item-image" />
      <div className="cart-item-info">
        <Link to={`/products/${item.productId}`} className="cart-item-name">
          {item.name}
        </Link>
        <span className="cart-item-price">₹{item.price} each</span>
      </div>
      <div className="cart-item-controls">
        <div className="cart-item-qty">
          <button
            className="qty-btn"
            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
            aria-label="Decrease quantity"
          >
            <Minus size={12} />
          </button>
          <span className="qty-val">{item.quantity}</span>
          <button
            className="qty-btn"
            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
            disabled={item.quantity >= item.stock}
            aria-label="Increase quantity"
          >
            <Plus size={12} />
          </button>
        </div>
        <span className="cart-item-subtotal">₹{item.price * item.quantity}</span>
        <button
          className="cart-item-remove"
          onClick={() => removeFromCart(item.productId)}
          title="Remove item"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

export default CartItem;