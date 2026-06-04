import React, { useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import './Toast.css';

const Toast = ({ id, type = 'info', title, message, onClose, duration = 4000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id);
    }, duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success': return <CheckCircle className="toast-icon" size={18} color="var(--success)" />;
      case 'error': return <AlertCircle className="toast-icon" size={18} color="var(--error)" />;
      case 'warning': return <AlertTriangle className="toast-icon" size={18} color="var(--warning)" />;
      default: return <Info className="toast-icon" size={18} color="var(--info)" />;
    }
  };

  return (
    <div className={`toast toast-${type}`}>
      {getIcon()}
      <div className="toast-content">
        {title && <div className="toast-title">{title}</div>}
        <div className="toast-message">{message}</div>
      </div>
      <button className="toast-close" onClick={() => onClose(id)}>
        <X size={14} />
      </button>
    </div>
  );
};

export default Toast;