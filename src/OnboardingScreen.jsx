import { useState } from 'react';
import './OnboardingScreen.css';

function getUsers() {
  try { return JSON.parse(localStorage.getItem('coc-users') || '[]'); }
  catch { return []; }
}

export default function OnboardingScreen({ onComplete }) {
  const [users] = useState(getUsers);
  const [mode, setMode] = useState(users.length > 0 ? 'select' : 'create');
  const [name, setName] = useState('');

  function selectUser(user) {
    localStorage.setItem('coc-active-user', user.id);
    onComplete(user);
  }

  function handleCreate(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const newUser = { id: String(Date.now()), name: trimmed };
    const updated = [...users, newUser];
    localStorage.setItem('coc-users', JSON.stringify(updated));
    localStorage.setItem('coc-active-user', newUser.id);
    onComplete(newUser);
  }

  return (
    <div className="ob-root">
      <div className="ob-card">
        {mode === 'select' ? (
          <>
            <h1 className="ob-title">Welcome back.</h1>
            <p className="ob-subtitle">Choose your profile to continue</p>
            <div className="ob-user-grid">
              {users.map(u => (
                <button key={u.id} className="ob-user-card" onClick={() => selectUser(u)}>
                  <span className="ob-user-initial">{u.name[0].toUpperCase()}</span>
                  <span className="ob-user-name">{u.name}</span>
                </button>
              ))}
              <button className="ob-user-card ob-user-card--new" onClick={() => setMode('create')}>
                <span className="ob-user-initial ob-user-initial--new">+</span>
                <span className="ob-user-name">New Volunteer</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="ob-title">Circle of Care<br />Practice Tool</h1>
            <p className="ob-subtitle">AccentCare Hospice volunteer training</p>
            <form className="ob-form" onSubmit={handleCreate}>
              <label className="ob-label" htmlFor="vol-name">Your name</label>
              <input
                id="vol-name"
                className="ob-input"
                type="text"
                placeholder="Enter your first name"
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
              />
              <button className="ob-btn" type="submit" disabled={!name.trim()}>
                Start Practicing
              </button>
            </form>
            {users.length > 0 && (
              <button className="ob-back-link" onClick={() => setMode('select')}>
                ← Back to profiles
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
