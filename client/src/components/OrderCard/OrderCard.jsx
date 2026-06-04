import React from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import './OrderCard.css';

const OrderCard = ({ order }) => {
  const dateStr = new Date(order.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending': return <span className="badge badge-pending">Pending</span>;
      case 'confirmed': return <span className="badge badge-info">Confirmed</span>;
      case 'processing': return <span className="badge badge-info">Processing</span>;
      case 'shipped': return <span className="badge badge-info">Shipped</span>;
      case 'delivered': return <span className="badge badge-success">Delivered</span>;
      case 'cancelled': return <span className="badge badge-danger">Cancelled</span>;
      default: return <span className="badge">{status}</span>;
    }
  };

  const visibleItems = order.items.slice(0, 3);
  const extraCount = order.items.length - visibleItems.length;

  return (
    <div className="order-card">
      <div className="order-card-header">
        <div className="order-card-meta">
          <span className="order-card-num">{order.orderNumber}</span>
          <span className="order-card-date">Placed on {dateStr}</span>
        </div>
        <div className="order-card-status-grp">
          {getStatusBadge(order.orderStatus)}
        </div>
      </div>

      <div className="order-card-items-preview">
        <div className="order-card-img-stack">
          {visibleItems.map((item, idx) => (
            <img
              key={idx}
              src={item.image}
              alt={item.name}
              className="order-card-thumb"
              title={item.name}
            />
          ))}
        </div>
        <span className="order-card-desc">
          {order.items[0]?.name}
          {order.items.length > 1 && ` and ${order.items.length - 1} other item${order.items.length > 2 ? 's' : ''}`}
        </span>
      </div>

      <div className="order-card-footer">
        <div>
          <span className="order-card-total-lbl">Total Amount: </span>
          <span className="order-card-total-val">₹{order.totalAmount}</span>
        </div>
        <Link to={`/orders/${order._id || order.id}`} className="btn btn-secondary order-card-action">
          <Eye size={14} />
          Details
        </Link>
      </div>
    </div>
  );
};

export default OrderCard;