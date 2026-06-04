import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import './NotFound.css';

const NotFound = () => {
  return (
    <div className="notfound-wrapper anim-fade-in">
      <div className="notfound-code text-gradient">404</div>
      <h1 className="notfound-title">Page Not Found</h1>
      <p className="notfound-desc">
        The universe you're looking for does not exist or has been shifted.
      </p>
      <Link to="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>
        <Home size={16} />
        Back to Home
      </Link>
    </div>
  );
};

export default NotFound;