import React, { useState } from 'react';
import { User, Bell, Check, Trash2, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { authAPI } from '../../services/api';
import './Profile.css';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const { notifications, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const [activeTab, setActiveTab] = useState('info');
  
  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passForm, setPassForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPass, setChangingPass] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Profile Updated', message: 'Your changes were successfully saved.' }
      }));
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Update Failed', message: err.message || 'Could not update profile.' }
      }));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassSubmit = async (e) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'warning', title: 'Password Mismatch', message: 'New passwords do not match.' }
      }));
      return;
    }
    setChangingPass(true);
    try {
      await authAPI.changePassword({ oldPassword: passForm.oldPassword, newPassword: passForm.newPassword });
      setPassForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'success', title: 'Password Changed', message: 'Password has been updated successfully.' }
      }));
    } catch (err) {
      window.dispatchEvent(new CustomEvent('show-toast', {
        detail: { type: 'error', title: 'Change Failed', message: err.message || 'Could not update password.' }
      }));
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="profile-page anim-fade-in">
      <h1 className="profile-title">Account Center</h1>
      <div className="profile-layout">
        <aside className="card-glass profile-nav-card">
          <button
            className={`profile-nav-btn ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            <User size={16} />
            Profile Details
          </button>
          <button
            className={`profile-nav-btn ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <KeyRound size={16} />
            Security & Password
          </button>
          <button
            className={`profile-nav-btn ${activeTab === 'alerts' ? 'active' : ''}`}
            onClick={() => setActiveTab('alerts')}
          >
            <Bell size={16} />
            Notifications ({notifications.filter(n => !n.isRead).length})
          </button>
        </aside>

        <main className="card-glass profile-content-card">
          {activeTab === 'info' && (
            <div>
              <h2 className="profile-section-title">Personal Details</h2>
              <form onSubmit={handleProfileSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="firstName" className="form-label">First Name</label>
                    <input
                      type="text"
                      id="firstName"
                      required
                      value={profileForm.firstName}
                      onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="lastName" className="form-label">Last Name</label>
                    <input
                      type="text"
                      id="lastName"
                      required
                      value={profileForm.lastName}
                      onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                      className="form-input"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="email" className="form-label">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    disabled
                    value={user?.email || ''}
                    className="form-input"
                    style={{ opacity: 0.5, cursor: 'not-allowed' }}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="phone" className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    id="phone"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="form-input"
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                  {savingProfile ? 'Saving Details...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div>
              <h2 className="profile-section-title">Change Password</h2>
              <form onSubmit={handlePassSubmit}>
                <div className="form-group">
                  <label htmlFor="oldPassword" className="form-label">Current Password</label>
                  <input
                    type="password"
                    id="oldPassword"
                    required
                    value={passForm.oldPassword}
                    onChange={(e) => setPassForm({ ...passForm, oldPassword: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="newPassword" className="form-label">New Password</label>
                  <input
                    type="password"
                    id="newPassword"
                    required
                    value={passForm.newPassword}
                    onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="confirmPassword" className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    required
                    value={passForm.confirmPassword}
                    onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
                    className="form-input"
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={changingPass}>
                  {changingPass ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'alerts' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.75rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Alert History</h2>
                {notifications.length > 0 && (
                  <button className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} onClick={markAllAsRead}>
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length > 0 ? (
                <div className="notifications-list">
                  {notifications.map((n) => (
                    <div key={n._id} className={`notification-item-card ${!n.isRead ? 'unread' : ''}`}>
                      <div className="notification-info">
                        <div className="notification-title-txt">{n.title}</div>
                        <div className="notification-desc-txt">{n.message}</div>
                        <div className="notification-date-txt">{new Date(n.createdAt).toLocaleString()}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {!n.isRead && (
                          <button
                            className="qty-btn"
                            style={{ border: '1px solid var(--success)', borderRadius: '4px', color: 'var(--success)' }}
                            onClick={() => markAsRead(n._id)}
                            title="Mark as read"
                          >
                            <Check size={14} />
                          </button>
                        )}
                        <button
                          className="qty-btn"
                          style={{ border: '1px solid var(--error)', borderRadius: '4px', color: 'var(--error)' }}
                          onClick={() => deleteNotification(n._id)}
                          title="Delete alert"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-tertiary)' }}>
                  No notifications yet.
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Profile;