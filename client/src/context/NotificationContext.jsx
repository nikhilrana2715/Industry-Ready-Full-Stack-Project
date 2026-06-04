import React, { createContext, useState, useEffect, useContext } from 'react';
import { notificationAPI } from '../services/api';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    try {
      const response = await notificationAPI.getAll(1, 20);
      const notificationList = Array.isArray(response?.data) ? response.data : (response?.data?.notifications || []);
      setNotifications(notificationList);
      const countRes = await notificationAPI.getUnreadCount();
      // Supporting both .count and .unreadCount formats for compatibility
      const count = countRes?.data?.count !== undefined ? countRes.data.count : (countRes?.data?.unreadCount || 0);
      setUnreadCount(count);
    } catch (err) {}
  };

  useEffect(() => {
    fetchNotifications();

    let interval;
    if (isAuthenticated) {
      interval = setInterval(fetchNotifications, 15000);
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const markAsRead = async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {}
  };

  const markAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {}
  };

  const deleteNotification = async (id) => {
    try {
      await notificationAPI.delete(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      // Re-fetch counts
      const countRes = await notificationAPI.getUnreadCount();
      const count = countRes?.data?.count !== undefined ? countRes.data.count : (countRes?.data?.unreadCount || 0);
      setUnreadCount(count);
    } catch (err) {}
  };

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, fetchNotifications, markAsRead, markAllAsRead, deleteNotification }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);