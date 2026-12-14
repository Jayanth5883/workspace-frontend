import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../components/AppLayout';

function Profile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/auth/profile');
        setProfile(response.data.user ?? response.data);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load profile.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="loading-inline">
        <span className="spinner" aria-hidden="true" />
        <span>Loading profile...</span>
      </div>
    );
  }

  const displayEmail = profile?.email ?? user?.email;
  const displayId = profile?.id ?? user?.id;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Your personal account information.</p>
        </div>

        <Link to="/dashboard" className="btn btn-secondary">
          Back to Dashboard
        </Link>
      </div>

      {error && (
        <div className="error-message" role="alert">{error}</div>
      )}

      {profile && (
        <div className="card" style={{ maxWidth: '620px' }}>
          <div className="card-header">
            <div className="dashboard-hero-user">
              <div className="avatar avatar-lg">{getInitials(displayEmail)}</div>
              <div>
                <h2 className="card-title">{displayEmail}</h2>
                <span className="badge badge-primary" style={{ marginTop: '4px' }}>
                  Active Account
                </span>
              </div>
            </div>
            <Link to="/change-password" className="btn btn-secondary btn-sm">
              Change Password
            </Link>
          </div>

          <div className="card-body">
            <div className="detail-list">
              <div className="detail-row">
                <span className="detail-label">User ID</span>
                <span className="detail-value mono">{displayId}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Email</span>
                <span className="detail-value">{displayEmail}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Account Created</span>
                <span className="detail-value">
                  {profile.created_at
                    ? new Date(profile.created_at).toLocaleString()
                    : 'Not available'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
