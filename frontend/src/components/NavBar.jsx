import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  LogOut,
  PackagePlus,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) =>
    location.pathname === path ||
    (path === '/my-parcels' && location.pathname.startsWith('/track'))
      ? 'nav-link active'
      : 'nav-link';

  const isMobileActive = (path) =>
    location.pathname === path ||
    (path === '/my-parcels' && location.pathname.startsWith('/track'))
      ? 'mobile-nav-item active'
      : 'mobile-nav-item';

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <Link
            to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'}
            className="brand"
          >
            <span className="brand-icon">
              <Truck size={18} strokeWidth={2.4} />
            </span>
            <div className="brand-text">
              <span className="brand-name">SwiftParcel</span>
              <span className="brand-sub">Express Courier</span>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            {!token && (
              <Link to="/" className={isActive('/')}>
                Sign In
              </Link>
            )}
            {token && role !== 'agent' && (
              <>
                <Link to="/my-parcels" className={isActive('/my-parcels')}>
                  <Box size={15} />
                  <span>My Parcels</span>
                </Link>
                <Link to="/book" className={isActive('/book')}>
                  <PackagePlus size={15} />
                  <span>Book Parcel</span>
                </Link>
              </>
            )}
            {token && role === 'agent' && (
              <Link to="/agent" className={isActive('/agent')}>
                <ShieldCheck size={15} />
                <span>Agent Panel</span>
              </Link>
            )}
          </nav>

          {token && (
            <div className="nav-user">
              <div className="user-pill">
                <span className="user-avatar">
                  {(customer?.name || 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="user-name">{customer?.name || 'User'}</span>
                <span className="role-badge">{role}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-ghost-dark btn-sm"
                title="Sign out"
                aria-label="Logout"
              >
                <LogOut size={15} />
                <span className="logout-label">Logout</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {token && (
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {role !== 'agent' ? (
            <>
              <Link to="/my-parcels" className={isMobileActive('/my-parcels')}>
                <Box size={19} />
                <span>My Parcels</span>
              </Link>
              <Link to="/book" className={isMobileActive('/book')}>
                <PackagePlus size={19} />
                <span>Book</span>
              </Link>
            </>
          ) : (
            <Link to="/agent" className={isMobileActive('/agent')}>
              <ShieldCheck size={19} />
              <span>Agent Panel</span>
            </Link>
          )}
          <button
            type="button"
            className="mobile-nav-item"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </nav>
      )}
    </>
  );
};

export default NavBar;
