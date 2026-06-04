import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Truck, ShoppingBag, ShieldCheck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { orderAPI, paymentAPI } from '../../services/api';
import './Checkout.css';

const Checkout = () => {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'India',
  });
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (cartItems.length === 0) {
      navigate('/cart');
    }
    if (user && user.addresses?.[0]) {
      setAddress(user.addresses[0]);
    }
  }, [cartItems, user, navigate]);

  const handleInputChange = (e) => {
    setAddress({ ...address, [e.target.name]: e.target.value });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!address.street || !address.city || !address.state || !address.zipCode) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'warning', title: 'Input Required', message: 'Please complete your shipping address.' }
      }));
      return;
    }

    setProcessing(true);
    try {
      const orderPayload = {
        items: cartItems,
        shippingAddress: address,
        subtotal: cartTotal,
        tax: Math.round(cartTotal * 0.18),
        shippingCost: cartTotal > 1000 ? 0 : 99,
        totalAmount: cartTotal + Math.round(cartTotal * 0.18) + (cartTotal > 1000 ? 0 : 99),
      };

      const orderRes = await orderAPI.create(orderPayload);
      const createdOrder = orderRes.data;

      const paymentPayload = {
        orderId: createdOrder._id || createdOrder.id,
        amount: orderPayload.totalAmount,
        method: paymentMethod,
        cardLast4: paymentMethod === 'card' ? '4242' : undefined,
      };

      const paymentRes = await paymentAPI.process(paymentPayload);
      const paymentStatus = paymentRes.data.status;

      if (paymentStatus === 'completed') {
        window.dispatchEvent(new CustomEvent('show-toast', {
          detail: { type: 'success', title: 'Order Success', message: 'Your order was successfully placed and paid!' }
        }));
        clearCart();
        navigate(`/orders/${createdOrder._id || createdOrder.id}`);
      } else {
        window.dispatchEvent(new CustomEvent('show-toast', {
          detail: { type: 'warning', title: 'Payment Pending', message: 'Order placed, but payment requires attention.' }
        }));
        clearCart();
        navigate(`/orders/${createdOrder._id || createdOrder.id}`);
      }
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Checkout Failed', message: err.message || 'Something went wrong.' }
      }));
    } finally {
      setProcessing(false);
    }
  };

  const shipping = cartTotal > 1000 ? 0 : 99;
  const tax = Math.round(cartTotal * 0.18);
  const finalTotal = cartTotal + shipping + tax;

  return (
    <div className="checkout-page anim-fade-in">
      <h1 className="checkout-title">Secure Checkout</h1>
      <div className="checkout-layout">
        <form onSubmit={handlePlaceOrder} className="checkout-form-container">
          <div className="card-glass checkout-section-card">
            <h2 className="checkout-sec-title">
              <Truck size={18} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
              Shipping Address
            </h2>
            <div className="form-group">
              <label htmlFor="street" className="form-label">Street Address</label>
              <input
                type="text"
                id="street"
                name="street"
                required
                value={address.street}
                onChange={handleInputChange}
                className="form-input"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="city" className="form-label">City</label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  required
                  value={address.city}
                  onChange={handleInputChange}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="state" className="form-label">State</label>
                <input
                  type="text"
                  id="state"
                  name="state"
                  required
                  value={address.state}
                  onChange={handleInputChange}
                  className="form-input"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="zipCode" className="form-label">Pincode</label>
                <input
                  type="text"
                  id="zipCode"
                  name="zipCode"
                  required
                  value={address.zipCode}
                  onChange={handleInputChange}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="country" className="form-label">Country</label>
                <input
                  type="text"
                  id="country"
                  name="country"
                  required
                  disabled
                  value={address.country}
                  className="form-input"
                />
              </div>
            </div>
          </div>

          <div className="card-glass checkout-section-card">
            <h2 className="checkout-sec-title">
              <CreditCard size={18} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
              Payment Method
            </h2>
            <div className="payment-methods">
              <div
                className={`pay-option ${paymentMethod === 'card' ? 'selected' : ''}`}
                onClick={() => setPaymentMethod('card')}
              >
                <input type="radio" checked={paymentMethod === 'card'} readOnly />
                <span className="pay-option-lbl">Credit / Debit Card</span>
              </div>
              <div
                className={`pay-option ${paymentMethod === 'upi' ? 'selected' : ''}`}
                onClick={() => setPaymentMethod('upi')}
              >
                <input type="radio" checked={paymentMethod === 'upi'} readOnly />
                <span className="pay-option-lbl">UPI Transfer</span>
              </div>
              <div
                className={`pay-option ${paymentMethod === 'cod' ? 'selected' : ''}`}
                onClick={() => setPaymentMethod('cod')}
              >
                <input type="radio" checked={paymentMethod === 'cod'} readOnly />
                <span className="pay-option-lbl">Cash on Delivery (COD)</span>
              </div>
            </div>
          </div>
        </form>

        <div className="card-glass checkout-summary">
          <h2 className="summary-title">
            <ShoppingBag size={18} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
            Your Order
          </h2>
          <div className="summary-items">
            {cartItems.map((item) => (
              <div key={item.productId} className="summary-item-row">
                <span className="summary-item-name">{item.name} × {item.quantity}</span>
                <span>₹{item.price * item.quantity}</span>
              </div>
            ))}
          </div>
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
          <button
            type="submit"
            onClick={handlePlaceOrder}
            disabled={processing}
            className="btn btn-primary place-order-btn"
          >
            {processing ? 'Processing Order...' : `Pay & Place Order (₹${finalTotal})`}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', color: 'var(--text-tertiary)', fontSize: '0.75rem', marginTop: '1rem' }}>
            <ShieldCheck size={14} />
            Secure payment processed in sandbox environment
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;