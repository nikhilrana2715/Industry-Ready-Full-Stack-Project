import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, LogOut, LayoutDashboard, ShoppingBag, Bell, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useNotifications } from '../../context/NotificationContext';
import SearchBar from '../SearchBar/SearchBar';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin, isSeller } = useAuth();
  const { cartCount } = useCart();
  const { unreadCount } = useNotifications();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo-link">
          <span className="navbar-logo-text text-gradient">ShopVerse</span>
        </Link>

        <div className="navbar-links">
          <NavLink to="/" className="navbar-link">Home</NavLink>
          <NavLink to="/products" className="navbar-link">Products</NavLink>
        </div>

        <SearchBar />

        <div className="navbar-actions">
          {isAuthenticated && (
            <Link to="/profile" className="navbar-icon-btn" title="Notifications">
              <Bell size={20} />
              {unreadCount > 0 && <span className="navbar-cart-badge">{unreadCount}</span>}
            </Link>
          )}

          <Link to="/cart" className="navbar-icon-btn" title="Shopping Cart">
            <ShoppingCart size={20} />
            {cartCount > 0 && <span className="navbar-cart-badge">{cartCount}</span>}
          </Link>

          {isAuthenticated ? (
            <div className="navbar-user-dropdown">
              <button
                className="navbar-icon-btn"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                title="Account"
                aria-haspopup="true"
                aria-expanded={dropdownOpen}
              >
                <User size={20} />
              </button>
              {dropdownOpen && (
                <div className="user-menu-list">
                  <div className="user-menu-item" style={{ fontWeight: 600, color: '#fff' }}>
                    Hi, {user.firstName}
                  </div>
                  <div className="user-menu-divider"></div>
                  <Link to="/profile" className="user-menu-item" onClick={() => setDropdownOpen(false)}>
                    <User size={16} />
                    My Profile
                  </Link>
                  <Link to="/orders" className="user-menu-item" onClick={() => setDropdownOpen(false)}>
                    <ShoppingBag size={16} />
                    My Orders
                  </Link>
                  {isSeller && (
                    <Link to="/admin" className="user-menu-item" onClick={() => setDropdownOpen(false)}>
                      <LayoutDashboard size={16} />
                      Dashboard
                    </Link>
                  )}
                  <div className="user-menu-divider"></div>
                  <button className="user-menu-item menu-logout-btn" onClick={handleLogout}>
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary" style={{ padding: '0.45rem 1rem', fontSize: '0.8rem' }}>
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;