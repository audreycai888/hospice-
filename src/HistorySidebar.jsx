import { useState, useEffect } from 'react';
import './HistorySidebar.css';

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function matchesUser(record, user) {
  if (!user) return false;
  // Match by id for new records; fall back to name for records created before multi-user
  return record.userId ? record.userId === user.id : record.volunteerName === user.name;
}

export default function HistorySidebar({ user, onSelectRecord }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    load();
  }, [user]);

  function load() {
    try {
      const all = JSON.parse(localStorage.getItem('coc-history') || '[]');
      setHistory(
        all.filter(r => matchesUser(r, user)).sort((a, b) => b.id - a.id)
      );
    } catch {
      setHistory([]);
    }
  }

  function clearHistory() {
    if (!window.confirm(`Delete all call history for ${user?.name}? This cannot be undone.`)) return;
    try {
      const all = JSON.parse(localStorage.getItem('coc-history') || '[]');
      localStorage.setItem('coc-history', JSON.stringify(all.filter(r => !matchesUser(r, user))));
      setHistory([]);
    } catch {}
  }

  return (
    <aside className="hs-sidebar">
      <div className="hs-header">
        <span className="hs-title">Call History</span>
        {history.length > 0 && <span className="hs-count">{history.length}</span>}
      </div>

      {history.length === 0 ? (
        <p className="hs-empty">No calls yet. Complete a scenario to see your history here.</p>
      ) : (
        <div className="hs-list">
          {history.map(record => (
            <button key={record.id} className="hs-entry" onClick={() => onSelectRecord(record)}>
              <div className="hs-entry-top">
                <span className="hs-entry-title">{record.scenarioTitle}</span>
                <span className={`hs-badge ${record.passed ? 'pass' : 'fail'}`}>
                  {record.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
              <div className="hs-entry-meta">
                <span className="hs-entry-date">{formatDate(record.date)}</span>
                <span className="hs-entry-score">{record.totalScore}/{record.maxScore}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <button className="hs-clear-btn" onClick={clearHistory}>Clear History</button>
      )}
    </aside>
  );
}
