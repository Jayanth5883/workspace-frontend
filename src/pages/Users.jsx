import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { getInitials } from '../components/AppLayout';
import { ShieldIcon } from '../components/Icons';

function Users() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [apiVersion, setApiVersion] = useState('v1');

  // Selected user profile
  const [selectedUser, setSelectedUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [adminInfo, setAdminInfo] = useState(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');

  const checkAdminAccess = async () => {
    setAdminLoading(true);
    setAdminError('');
    setAdminInfo(null);

    try {
      const response = await api.get('/auth/admin');
      setAdminInfo(response.data);
    } catch (err) {
      setAdminError(
        err.response?.data?.message ||
        'Admin access denied'
      );
    } finally {
      setAdminLoading(false);
    }
  };

  // Fetch users from V1 or V2 API
  const fetchUsers = async () => {
    setLoading(true);
    setError('');

    try {
      const params = { page, limit };

      if (role) {
        params.role = role;
      }

      const endpoint =
        apiVersion === 'v1'
          ? '/api/v1/users'
          : '/api/v2/users';

      const response = await api.get(endpoint, { params });

      const userList =
        apiVersion === 'v1'
          ? response.data.persons
          : response.data.data;

      setUsers(userList || []);
    } catch (err) {
      setUsers([]);
      setError(
        err.response?.data?.message ||
        'Unable to fetch users. Check your permissions.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch an individual user's profile
  const viewProfile = async (userId) => {
    setProfileLoading(true);
    setProfileError('');
    setSelectedUser(null);

    try {
      const response = await api.get(
        `/api/v1/profile/${userId}`
      );

      setSelectedUser(response.data.user);
    } catch (err) {
      setProfileError(
        err.response?.data?.message ||
        'Unable to load user profile'
      );
    } finally {
      setProfileLoading(false);
    }
  };

  // Fetch users whenever filters or API version change
  useEffect(() => {
    fetchUsers();
  }, [page, role, apiVersion]);

  // Delete a user
  const handleDelete = async (userId) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete user ${userId}?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/auth/users/${userId}`);

      // Close profile if the deleted user was selected
      if (selectedUser?.id === userId) {
        setSelectedUser(null);
      }

      await fetchUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete user'
      );
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">
            Browse accounts, verify admin privileges, and inspect user profiles.
          </p>
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={checkAdminAccess}
            disabled={adminLoading}
          >
            <ShieldIcon size={16} />
            <span>{adminLoading ? 'Checking...' : 'Check Admin Access'}</span>
          </button>
          <Link to="/dashboard" className="btn btn-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>

      {adminError && (
        <div className="error-message" role="alert">{adminError}</div>
      )}

      {adminInfo && (
        <div className="alert-info">
          <div style={{ fontWeight: 600, marginBottom: '6px' }}>
            {adminInfo.message}
          </div>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.86rem' }}>
            <span><strong>User ID:</strong> {adminInfo.user.id}</span>
            <span><strong>Email:</strong> {adminInfo.user.email}</span>
            <span><strong>Role:</strong> {adminInfo.user.role}</span>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Directory</h2>

          <div className="toolbar-group">
            <div className="inline-filter">
              <label className="form-label" htmlFor="api-version-select">
                API Version:
              </label>
              <select
                id="api-version-select"
                className="select"
                value={apiVersion}
                onChange={(e) => {
                  setApiVersion(e.target.value);
                  setPage(1);
                  setSelectedUser(null);
                }}
              >
                <option value="v1">Users API V1</option>
                <option value="v2">Users API V2 (Admin)</option>
              </select>
            </div>

            <div className="inline-filter">
              <label className="form-label" htmlFor="role-filter-select">
                Filter by role:
              </label>
              <select
                id="role-filter-select"
                className="select"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Roles</option>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
        </div>

        {loading && (
          <div className="card-body">
            <div className="loading-inline">
              <span className="spinner" aria-hidden="true" />
              <span>Loading users...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="card-body">
            <div className="error-message" role="alert" style={{ marginBottom: 0 }}>
              {error}
            </div>
          </div>
        )}

        {!loading && !error && (
          <>
            {users.length === 0 ? (
              <div className="empty-state">
                <h3>No users found</h3>
                <p>Try adjusting the API version or role filter.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Created At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td className="mono">{user.id}</td>
                        <td style={{ fontWeight: 500 }}>{user.email}</td>
                        <td>
                          <span
                            className={`badge ${
                              user.role === 'admin'
                                ? 'badge-primary'
                                : 'badge-neutral'
                            }`}
                          >
                            {user.role}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {user.created_at}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => viewProfile(user.id)}
                            >
                              View Profile
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(user.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>

              <span className="pagination-info">Page {page}</span>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={users.length < limit}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>

      {profileLoading && (
        <div className="loading-inline" style={{ marginTop: '16px' }}>
          <span className="spinner" aria-hidden="true" />
          <span>Loading profile...</span>
        </div>
      )}

      {profileError && (
        <div className="error-message" role="alert" style={{ marginTop: '16px' }}>
          {profileError}
        </div>
      )}

      {selectedUser && (
        <div className="card" style={{ marginTop: '20px', maxWidth: '520px' }}>
          <div className="card-header">
            <div className="dashboard-hero-user">
              <div className="avatar">{getInitials(selectedUser.email)}</div>
              <div>
                <h2 className="card-title">Selected User Profile</h2>
                <span className="badge badge-primary" style={{ marginTop: '4px' }}>
                  {selectedUser.role}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedUser(null)}
            >
              Close Profile
            </button>
          </div>

          <div className="card-body">
            <div className="detail-list">
              <div className="detail-row">
                <span className="detail-label">ID</span>
                <span className="detail-value mono">{selectedUser.id}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Email</span>
                <span className="detail-value">{selectedUser.email}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Role</span>
                <span className="detail-value">{selectedUser.role}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Created At</span>
                <span className="detail-value">{selectedUser.created_at}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Users;
