import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import '../Login/Login.css';

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'customer'
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password.length < 8) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'warning', title: 'Short Password', message: 'Password must be at least 8 characters long.' }
      }));
      return;
    }
    setLoading(true);
    try {
      await register(formData);
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Registration Complete', message: 'Welcome to ShopVerse!' }
      }));
      navigate('/');
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Registration Failed', message: err.message || 'An error occurred.' }
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-glass auth-wrapper anim-fade-in">
      <h1 className="auth-title">Create Account</h1>
      <p className="auth-subtitle">Join the next-generation shopping universe</p>

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="firstName" className="form-label">First Name</label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              required
              value={formData.firstName}
              onChange={handleInputChange}
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label htmlFor="lastName" className="form-label">Last Name</label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              required
              value={formData.lastName}
              onChange={handleInputChange}
              className="form-input"
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="email" className="form-label">Email Address</label>
          <input
            type="email"
            id="email"
            name="email"
            required
            placeholder="name@example.com"
            value={formData.email}
            onChange={handleInputChange}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password" className="form-label">Password (min 8 chars)</label>
          <input
            type="password"
            id="password"
            name="password"
            required
            placeholder="••••••••"
            value={formData.password}
            onChange={handleInputChange}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label htmlFor="role" className="form-label">Account Role</label>
          <select
            id="role"
            name="role"
            value={formData.role}
            onChange={handleInputChange}
            className="sort-select"
            style={{ width: '100%' }}
          >
            <option value="customer">Buyer / Customer</option>
            <option value="seller">Seller / Merchant</option>
          </select>
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary auth-submit-btn">
          {loading ? 'Creating Account...' : 'Sign Up'}
        </button>
      </form>

      <p className="auth-redirect">
        Already have an account?{' '}
        <Link to="/login" className="auth-redirect-link">Sign In</Link>
      </p>
    </div>
  );
};

export default Register;