import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/api.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!loginName.trim() || !password) {
      setError('Username or email and password are required.');
      return;
    }
    setLoading(true);
    try {
      await login(loginName.trim(), password);
      navigate('/employees', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Login failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card form-card">
      <h1>Login</h1>
      <p className="muted">Sign in with your username or email address.</p>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <label htmlFor="loginName">Username or email</label>
        <input id="loginName" type="text" value={loginName} onChange={(e) => setLoginName(e.target.value)} autoComplete="username" required />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Signing in…' : 'Login'}
        </button>
      </form>
      <p className="muted">No account yet? <Link to="/signup">Sign up</Link></p>
    </div>
  );
}
