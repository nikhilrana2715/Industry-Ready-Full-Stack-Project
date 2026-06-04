import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, DollarSign, Package, ShoppingCart, X } from 'lucide-react';
import { productAPI, orderAPI, categoryAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    revenue: 0,
    productsCount: 0,
    ordersCount: 0,
    sellersCount: 1,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stock: '',
    image: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const prodRes = await productAPI.getAll({ limit: 50, sellerId: user.role === 'admin' ? undefined : user._id });
      const activeProds = Array.isArray(prodRes?.data) ? prodRes.data : (prodRes?.data?.products || []);
      setProducts(activeProds);

      const orderRes = await orderAPI.getAll(1, 50);
      const allOrders = Array.isArray(orderRes?.data) ? orderRes.data : (orderRes?.data?.orders || []);
      setOrders(allOrders);

      const catRes = await categoryAPI.getAll();
      const allCats = Array.isArray(catRes?.data) ? catRes.data : (catRes?.data?.categories || []);
      setCategories(allCats);

      const totalRev = allOrders
        .filter(o => o.paymentStatus === 'paid')
        .reduce((sum, o) => sum + o.totalAmount, 0);

      setStats({
        revenue: totalRev,
        productsCount: activeProds.length,
        ordersCount: allOrders.length,
        sellersCount: 2,
      });
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      description: '',
      price: '',
      category: categories[0]?.slug || 'electronics',
      stock: '10',
      image: '',
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: prod.price.toString(),
      category: prod.category,
      stock: prod.stock.toString(),
      image: prod.images?.[0]?.url || '',
    });
    setModalOpen(true);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: productForm.name,
      description: productForm.description,
      price: parseFloat(productForm.price),
      category: productForm.category,
      stock: parseInt(productForm.stock),
      sellerId: user._id || 'admin_seller_id',
      images: [{ url: productForm.image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80', isPrimary: true }],
    };

    try {
      if (editingProduct) {
        await productAPI.update(editingProduct._id, payload);
        window.dispatchEvent(new CustomEvent('show-toast', {
          detail: { type: 'success', title: 'Product Updated', message: 'Product info saved successfully.' }
        }));
      } else {
        await productAPI.create(payload);
        window.dispatchEvent(new CustomEvent('show-toast', {
          detail: { type: 'success', title: 'Product Created', message: 'New product listed on ShopVerse!' }
        }));
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Operation Failed', message: err.message || 'Could not save product.' }
      }));
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Archive this product? It will be hidden from shoppers.')) return;
    try {
      await productAPI.delete(id);
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Product Archived', message: 'Product was successfully archived.' }
      }));
      loadData();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Delete Failed', message: err.message || 'Could not delete product.' }
      }));
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await orderAPI.updateStatus(orderId, newStatus);
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Order Updated', message: `Order status changed to ${newStatus}` }
      }));
      loadData();
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Status Update Failed', message: err.message || 'Could not update status.' }
      }));
    }
  };

  if (loading) return <LoadingSpinner text="Loading admin analytics..." />;

  return (
    <div className="admin-page anim-fade-in">
      <div className="admin-header">
        <h1 className="admin-title">Merchant Dashboard</h1>
        <button className="btn btn-primary" onClick={handleOpenAddModal}>
          <Plus size={16} />
          Add Product
        </button>
      </div>

      <div className="admin-tabs">
        <button
          className={`admin-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`admin-tab ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          Products
        </button>
        <button
          className={`admin-tab ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Orders
        </button>
      </div>

      {activeTab === 'overview' && (
        <div>
          <div className="admin-stats-grid">
            <div className="card-glass admin-stat-card">
              <div className="stat-icon-box green">
                <DollarSign size={20} />
              </div>
              <div className="stat-val-block">
                <span className="stat-num-val">₹{stats.revenue}</span>
                <span className="stat-lbl-txt">Total Revenue</span>
              </div>
            </div>
            <div className="card-glass admin-stat-card">
              <div className="stat-icon-box">
                <Package size={20} />
              </div>
              <div className="stat-val-block">
                <span className="stat-num-val">{stats.productsCount}</span>
                <span className="stat-lbl-txt">Products Listed</span>
              </div>
            </div>
            <div className="card-glass admin-stat-card">
              <div className="stat-icon-box cyan">
                <ShoppingCart size={20} />
              </div>
              <div className="stat-val-block">
                <span className="stat-num-val">{stats.ordersCount}</span>
                <span className="stat-lbl-txt">Total Orders</span>
              </div>
            </div>
          </div>

          <div className="card-glass admin-table-card">
            <h2 className="admin-table-title">Recent Sales</h2>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((o) => (
                  <tr key={o._id}>
                    <td>{o.orderNumber}</td>
                    <td>{o.orderStatus.toUpperCase()}</td>
                    <td>{o.paymentStatus.toUpperCase()}</td>
                    <td>₹{o.totalAmount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="card-glass admin-table-card">
          <h2 className="admin-table-title">Catalog Inventory</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td>{p.category}</td>
                  <td>₹{p.price}</td>
                  <td style={{ color: p.stock < 5 ? 'var(--error)' : 'inherit' }}>
                    {p.stock} units
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="qty-btn" onClick={() => handleOpenEditModal(p)} title="Edit">
                        <Edit size={14} />
                      </button>
                      <button className="qty-btn" onClick={() => handleDeleteProduct(p._id)} title="Archive">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="card-glass admin-table-card">
          <h2 className="admin-table-title">Incoming Orders</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Customer ID</th>
                <th>Total</th>
                <th>Order Status</th>
                <th>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td>{o.orderNumber}</td>
                  <td>{o.userId}</td>
                  <td>₹{o.totalAmount}</td>
                  <td>
                    <select
                      value={o.orderStatus}
                      onChange={(e) => handleUpdateOrderStatus(o._id, e.target.value)}
                      className="sort-select"
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td>{o.paymentStatus.toUpperCase()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="card-glass modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>
              <button className="modal-close-btn" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleProductSubmit}>
              <div className="form-group">
                <label htmlFor="prod-name" className="form-label">Product Name</label>
                <input
                  type="text"
                  id="prod-name"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="prod-desc" className="form-label">Description</label>
                <textarea
                  id="prod-desc"
                  required
                  rows="3"
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="form-input"
                ></textarea>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="prod-price" className="form-label">Price (₹)</label>
                  <input
                    type="number"
                    id="prod-price"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prod-stock" className="form-label">Stock Quantity</label>
                  <input
                    type="number"
                    id="prod-stock"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="prod-cat" className="form-label">Category</label>
                <select
                  id="prod-cat"
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  className="sort-select"
                  style={{ width: '100%' }}
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>{c.name}</option>
                  ))}
                  {categories.length === 0 && <option value="electronics">Electronics</option>}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="prod-img" className="form-label">Image URL</label>
                <input
                  type="url"
                  id="prod-img"
                  value={productForm.image}
                  onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                  className="form-input"
                  placeholder="https://example.com/image.jpg"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;