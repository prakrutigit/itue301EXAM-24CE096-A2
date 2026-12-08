import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'} className="brand">
          <span className="brand-icon">SP</span>
          <div>
            <span className="brand-name">SwiftParcel</span>
            <span className="brand-sub">Regional Logistics</span>
          </div>
        </Link>

        <nav className="nav-links">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Sign In
            </Link>
          )}
          {token && role !== 'agent' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Parcel
              </Link>
              <Link to="/my-parcels" className={isActive('/my-parcels')}>
                My Parcels
              </Link>
            </>
          )}
          {token && role === 'agent' && (
            <Link to="/agent" className={isActive('/agent')}>
              Agent Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <div className="user-pill">
              <span className="user-name">{customer?.name || 'User'}</span>
              <span className="role-badge">{role}</span>
            </div>
            <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default NavBar;
