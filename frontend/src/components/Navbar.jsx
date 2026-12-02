import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="navbar">
      <Link to={isAuthenticated ? '/employees' : '/login'} className="brand">
        Employee Manager
      </Link>
      <nav>
        {isAuthenticated ? (
          <>
            <Link to="/employees">Employees</Link>
            <Link to="/employees/add">Add Employee</Link>
            <span className="nav-user">{user ? user.username : ''}</span>
            <button type="button" className="btn btn-secondary btn-small" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/signup">Sign Up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
