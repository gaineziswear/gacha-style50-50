import React, { useState, useEffect } from 'react';
import { GachaBanner } from './components/GachaBanner';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('gacha_token') || '');
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [mode, setMode] = useState('login');

  useEffect(() => {
    if (!token) return;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('gacha_token');
        setToken('');
      });
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    const res = await fetch(`/api/auth/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'Authentication failed');
      return;
    }
    localStorage.setItem('gacha_token', data.token);
    setToken(data.token);
    setUser(data.user);
  };

  if (!token || !user) {
    return (
      <div className="auth-container">
        <form className="auth-card" onSubmit={handleAuth}>
          <h1>Astral Wish</h1>
          <p>{mode === 'login' ? 'Sign in to summon' : 'Create account (1,600 free Crystals)'}</p>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {authError && <div className="error-banner">{authError}</div>}
          <button type="submit">{mode === 'login' ? 'Sign In' : 'Register'}</button>
          <button
            type="button"
            className="link-btn"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign In'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <GachaBanner
      token={token}
      user={user}
      onBalanceChange={(crystals) => setUser((u) => ({ ...u, premium_currency: crystals }))}
      onLogout={() => {
        localStorage.removeItem('gacha_token');
        setToken('');
        setUser(null);
      }}
    />
  );
}
