import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Login Successful', message: `Welcome back, ${user.firstName}!` }
      }));
      if (user.role === 'admin' || user.role === 'seller') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Login Failed', message: err.message || 'Invalid credentials' }
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-glass auth-wrapper anim-fade-in">
      <h1 className="auth-title">Sign In</h1>
      <p className="auth-subtitle">Enter your details to access your ShopVerse account</p>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email" className="form-label">Email Address</label>
          <input
            type="email"
            id="email"
            required
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="form-input"
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="password" className="form-label">Password</label>
          <input
            type="password"
            id="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="form-input"
          />
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary auth-submit-btn">
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <p className="auth-redirect">
        Don't have an account?{' '}
        <Link to="/register" className="auth-redirect-link">Sign Up</Link>
      </p>
    </div>
  );
};

export default Login;