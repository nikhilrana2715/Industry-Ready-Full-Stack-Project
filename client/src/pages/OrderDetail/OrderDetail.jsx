import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { orderAPI, paymentAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import './OrderDetail.css';

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const orderRes = await orderAPI.getById(id);
        setOrder(orderRes.data);
        const payRes = await paymentAPI.getByOrder(id);
        setPayment(payRes.data);
      } catch (err) {
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      await orderAPI.cancel(id, 'User requested cancellation');
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Order Cancelled', message: 'Order was successfully cancelled.' }
      }));
      const orderRes = await orderAPI.getById(id);
      setOrder(orderRes.data);
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Cancel Failed', message: err.message || 'Could not cancel order.' }
      }));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner text="Fetching order details..." />;
  if (!order) return <div style={{ textAlign: 'center', padding: '4rem' }}><h2>Order not found.</h2><Link to="/orders">Back to Orders</Link></div>;

  const dateStr = new Date(order.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const steps = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const currentStepIdx = steps.indexOf(order.orderStatus);

  return (
    <div className="order-detail-page anim-fade-in">
      <Link to="/orders" className="back-link">
        <ArrowLeft size={16} />
        Back to Orders
      </Link>

      <div className="card-glass order-detail-card">
        <div className="order-meta-grid">
          <div className="meta-block">
            <span className="meta-lbl">Order Number</span>
            <span className="meta-val">{order.orderNumber}</span>
          </div>
          <div className="meta-block">
            <span className="meta-lbl">Date Placed</span>
            <span className="meta-val">{dateStr}</span>
          </div>
          <div className="meta-block">
            <span className="meta-lbl">Payment Status</span>
            <span className="meta-val" style={{ color: order.paymentStatus === 'paid' ? 'var(--success)' : 'var(--warning)' }}>
              {order.paymentStatus.toUpperCase()}
            </span>
          </div>
          <div className="meta-block">
            <span className="meta-lbl">Order Status</span>
            <span className="meta-val">{order.orderStatus.toUpperCase()}</span>
          </div>
        </div>

        {order.orderStatus !== 'cancelled' ? (
          <div className="order-timeline">
            {steps.map((step, idx) => {
              const isCompleted = idx < currentStepIdx || order.orderStatus === 'delivered';
              const isCurrent = idx === currentStepIdx && order.orderStatus !== 'delivered';
              return (
                <div
                  key={step}
                  className={`timeline-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
                >
                  <div className="step-dot">
                    {isCompleted ? <Check size={14} /> : idx + 1}
                  </div>
                  <span className="step-lbl">{step.toUpperCase()}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '1rem', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: '0.9rem' }}>
            <strong>This order has been cancelled.</strong>
            {order.cancellationReason && <p style={{ marginTop: '0.25rem' }}>Reason: {order.cancellationReason}</p>}
          </div>
        )}

        <div className="order-block">
          <h3 className="order-block-title">Items Ordered</h3>
          <div className="order-items-list">
            {order.items.map((item, idx) => (
              <div key={idx} className="item-row">
                <div className="item-img-info">
                  <img src={item.image} alt={item.name} className="item-thumb" />
                  <div className="item-name-qty">
                    <span className="item-name-lbl">{item.name}</span>
                    <span className="item-qty-lbl">Qty: {item.quantity} @ ₹{item.price}</span>
                  </div>
                </div>
                <span className="item-price-lbl">₹{item.price * item.quantity}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="order-detail-split">
          <div className="order-block">
            <h3 className="order-block-title">Delivery Address</h3>
            <div className="order-address-text">
              {order.shippingAddress.street}<br />
              {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.zipCode}<br />
              {order.shippingAddress.country}
            </div>
          </div>

          <div className="order-block">
            <h3 className="order-block-title">Pricing</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div className="summary-row" style={{ marginBottom: 0 }}>
                <span>Subtotal</span>
                <span>₹{order.subtotal}</span>
              </div>
              <div className="summary-row" style={{ marginBottom: 0 }}>
                <span>GST (18%)</span>
                <span>₹{order.tax}</span>
              </div>
              <div className="summary-row" style={{ marginBottom: 0 }}>
                <span>Shipping</span>
                <span>₹{order.shippingCost}</span>
              </div>
              <div className="summary-row summary-total" style={{ padding: '0.5rem 0 0 0', margin: '0.5rem 0 0 0' }}>
                <span>Total Paid</span>
                <span>₹{order.totalAmount}</span>
              </div>
            </div>
          </div>
        </div>

        {order.orderStatus !== 'cancelled' && order.orderStatus !== 'delivered' && order.orderStatus !== 'shipped' && (
          <button
            className="btn btn-danger"
            disabled={cancelling}
            onClick={handleCancelOrder}
            style={{ marginTop: '1.5rem', alignSelf: 'flex-start' }}
          >
            Cancel Order
          </button>
        )}
      </div>
    </div>
  );
};

export default OrderDetail;