import { useState } from 'react';
import { SCENARIOS } from './scenarios.js';
import HistorySidebar from './HistorySidebar.jsx';
import HistoryModal from './HistoryModal.jsx';
import './ScenarioPicker.css';

function groupScenarios() {
  const map = {};
  for (const s of SCENARIOS) {
    if (!map[s.group]) map[s.group] = { groupName: s.groupName, items: [] };
    map[s.group].items.push(s);
  }
  return Object.values(map);
}

export default function ScenarioPicker({ onSelect, user, onSwitchUser }) {
  const groups = groupScenarios();
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [selectedRecord, setSelectedRecord] = useState(null);

  return (
    <div className="picker-root">
      <header className="picker-header">
        <h1 className="picker-title">Circle of Care Practice Tool</h1>
        <div className="picker-header-right">
          <button
            className="picker-history-toggle"
            onClick={() => setSidebarOpen(o => !o)}
            aria-label="Toggle history"
          >
            {sidebarOpen ? 'Hide History' : 'History'}
          </button>
          {user && (
            <div className="header-user">
              <span className="header-username">{user.name}</span>
              <button className="header-switch-btn" onClick={onSwitchUser}>Switch User</button>
            </div>
          )}
        </div>
      </header>

      <div className="picker-body">
        {sidebarOpen && (
          <HistorySidebar user={user} onSelectRecord={setSelectedRecord} />
        )}
        <main className="picker-main">
          {groups.map(({ groupName, items }) => (
            <section key={groupName} className="picker-group">
              <h2 className="picker-group-header">{groupName}</h2>
              <div className="picker-cards">
                {items.map(scenario => (
                  <button
                    key={scenario.id}
                    className={`picker-card picker-card--${scenario.group.toLowerCase()}`}
                    onClick={() => onSelect(scenario)}
                  >
                    <div className="picker-card-title">{scenario.title}</div>
                    <div className="picker-card-desc">{scenario.description}</div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </main>

      </div>

      {selectedRecord && (
        <HistoryModal record={selectedRecord} onClose={() => setSelectedRecord(null)} />
      )}
    </div>
  );
}
