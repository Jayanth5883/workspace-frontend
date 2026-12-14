import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { EyeIcon, EyeOffIcon } from '../components/Icons';

function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (currentPassword === newPassword) {
      setError('New password must be different from current password.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      setMessage(
        response.data.message || 'Password changed successfully.'
      );

      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to change password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Change Password</h1>
          <p className="page-subtitle">Update your account password securely.</p>
        </div>
        <Link to="/dashboard" className="btn btn-secondary">
          Back to Dashboard
        </Link>
      </div>

      <div className="card" style={{ maxWidth: '480px' }}>
        <div className="card-header">
          <h2 className="card-title">Security Credentials</h2>
        </div>

        <form className="card-body" onSubmit={handleSubmit}>
          {message && (
            <div className="success-message" role="status">{message}</div>
          )}

          {error && (
            <div className="error-message" role="alert">{error}</div>
          )}

          <div className="auth-form-stack">
            <div className="form-field">
              <label className="form-label" htmlFor="current-password">
                Current Password
              </label>
              <div className="password-wrapper">
                <input
                  id="current-password"
                  className="input"
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                >
                  {showCurrent ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="new-password">
                New Password
              </label>
              <div className="password-wrapper">
                <input
                  id="new-password"
                  className="input"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                >
                  {showNew ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: '6px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ChangePassword;
