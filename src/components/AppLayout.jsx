import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  BriefcaseIcon,
  HomeIcon,
  KeyIcon,
  LogOutIcon,
  MenuIcon,
  MessageIcon,
  UserIcon,
  UsersIcon,
} from './Icons';

export function getInitials(email) {
  if (!email) return '?';
  return email.slice(0, 2).toUpperCase();
}

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: HomeIcon },
  { to: '/users', label: 'User Management', icon: UsersIcon },
  { to: '/employees', label: 'Employees', icon: BriefcaseIcon },
  { to: '/chat', label: 'Chat Box', icon: MessageIcon },
];

const accountItems = [
  { to: '/profile', label: 'My Profile', icon: UserIcon },
  { to: '/change-password', label: 'Change Password', icon: KeyIcon },
];

/**
 * Shared authenticated workspace shell with persistent navigation sidebar.
 */
function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/dashboard" className="sidebar-brand" onClick={closeSidebar}>
            <span className="auth-brand-icon">
              <img
                src="/team-work-icon.jpg"
                alt="Team work"
                className="auth-brand-image"
              />
            </span>
            <span>TeamDesk</span>
          </Link>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="nav-section-label">Workspace</div>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}

          <div className="nav-section-label">Account</div>
          {accountItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar avatar-sm">{getInitials(user?.email)}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-email" title={user?.email}>
                {user?.email}
              </div>
              <div className="sidebar-user-id">ID: {user?.id}</div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-full btn-sm"
            onClick={handleLogout}
          >
            <LogOutIcon size={15} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-topbar">
          <Link to="/dashboard" className="sidebar-brand">
            <span className="auth-brand-icon">
              <img
                src="/team-work-icon.jpg"
                alt="Team work"
                className="auth-brand-image"
              />
            </span>
            <span>TeamDesk</span>
          </Link>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            <MenuIcon size={18} />
          </button>
        </header>

        <main className="page-container">{children}</main>
      </div>
    </div>
  );
}

export default AppLayout;
