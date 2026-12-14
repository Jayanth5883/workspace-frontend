import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../components/AppLayout';
import {
  ArrowRightIcon,
  BriefcaseIcon,
  KeyIcon,
  LogOutIcon,
  MessageIcon,
  UserIcon,
  UsersIcon,
} from '../components/Icons';

const quickLinks = [
  // {
  //   to: '/profile',
  //   title: 'My Profile',
  //   description: 'View your account details, user ID, and registration timestamp.',
  //   icon: UserIcon,
  // },
  // {
  //   to: '/change-password',
  //   title: 'Change Password',
  //   description: 'Update your login credentials to keep your account secure.',
  //   icon: KeyIcon,
  // },
  {
    to: '/users',
    title: 'User Management',
    description: 'Browse users across V1/V2 APIs, filter by role, and inspect profiles.',
    icon: UsersIcon,
  },
  {
    to: '/employees',
    title: 'Employee Management',
    description: 'Create, edit, and remove employee records with real-time sync.',
    icon: BriefcaseIcon,
  },
  {
    to: '/chat',
    title: 'Private Chat',
    description: 'Send real-time direct messages and see live online presence.',
    icon: MessageIcon,
  },
];

function Dashboard() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Manage your account, team directory, and real-time communications.
          </p>
        </div>
      </div>

      <section className="dashboard-hero">
        <div className="dashboard-hero-user">
          <div className="avatar avatar-lg">{getInitials(user?.email)}</div>
          <div>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>
              Welcome, {user?.email}
            </h2>
            <span className="badge badge-neutral mono">
              User ID: {user?.id}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleLogout}
        >
          <LogOutIcon size={16} />
          <span>Logout</span>
        </button>
      </section>

      <section className="dashboard-grid" aria-label="Workspace modules">
        {quickLinks.map(({ to, title, description, icon: Icon }) => (
          <Link key={to} to={to} className="feature-card">
            <div className="feature-card-icon">
              <Icon size={20} />
            </div>
            <div className="feature-card-title">{title}</div>
            <p className="feature-card-desc">{description}</p>
            <span className="feature-card-link">
              Open module <ArrowRightIcon size={14} />
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}

export default Dashboard;
