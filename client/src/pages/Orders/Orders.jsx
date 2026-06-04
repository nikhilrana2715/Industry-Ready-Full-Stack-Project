import React, { useEffect, useState } from 'react';
import { orderAPI } from '../../services/api';
import OrderCard from '../../components/OrderCard/OrderCard';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import Pagination from '../../components/Pagination/Pagination';
import './Orders.css';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const response = await orderAPI.getMyOrders(page, 5);
        const orderList = Array.isArray(response?.data) ? response.data : (response?.data?.orders || []);
        setOrders(orderList);
        const totalItems = response?.meta?.total || response?.meta?.pagination?.totalItems || orderList.length;
        setTotalPages(Math.ceil(totalItems / 5));
      } catch (err) {
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [page]);

  return (
    <div className="orders-page anim-fade-in">
      <h1 className="orders-title">My Orders</h1>
      {loading ? (
        <LoadingSpinner />
      ) : orders.length > 0 ? (
        <>
          <div className="orders-list">
            {orders.map((o) => (
              <OrderCard key={o._id} order={o} />
            ))}
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      ) : (
        <div className="card-glass empty-orders">
          <h3>No orders found.</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Start shopping to see your orders here!</p>
        </div>
      )}
    </div>
  );
};

export default Orders;