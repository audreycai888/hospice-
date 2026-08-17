import './HistoryModal.css';

const DIM_LABELS = {
  d1: 'D1 — Emotional Acknowledgment',
  d2: 'D2 — Non-Harm',
  d3: 'D3 — Script Completion',
  d4: 'D4 — Scope Awareness',
};

function scoreClass(score) {
  if (score === 'NA') return 'na';
  if (score >= 3) return 'high';
  if (score === 2) return 'mid';
  return 'low';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}

export default function HistoryModal({ record, onClose }) {
  if (!record) return null;

  const hasDimData = record.d1 && typeof record.d1 === 'object' && record.d1.explanation;

  function handleOverlayClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className="hm-overlay" onClick={handleOverlayClick}>
      <div className="hm-modal">
        <div className="hm-modal-header">
          <div>
            <div className="hm-modal-title">{record.scenarioTitle}</div>
            <div className="hm-modal-meta">{record.scenarioGroup} · {formatDate(record.date)}</div>
          </div>
          <button className="hm-close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="hm-modal-body">
          {/* Score hero */}
          <div className="hm-score-hero">
            <span className={`hm-score-total ${record.passed ? 'passing' : 'failing'}`}>
              {record.totalScore}/{record.maxScore}
            </span>
            <p className="hm-summary">{record.summary}</p>
          </div>

          {/* Debrief banner */}
          {record.debriefRequired && (
            <div className="fb-debrief-banner">
              ⚠ DEBRIEF REQUIRED — A harmful phrase was used in this call. Please review this session with your supervisor before your next live call.
            </div>
          )}

          {/* Dimension cards */}
          {hasDimData && (
            <div className="fb-dimensions">
              {['d1', 'd2', 'd3', 'd4'].map(key => {
                const data = record[key];
                return (
                  <div key={key} className="fb-dim-card">
                    <div className="fb-dim-header">
                      <span className="fb-dim-label">{DIM_LABELS[key]}</span>
                      <span className={`fb-dim-score ${scoreClass(data.score)}`}>
                        {data.score === 'NA' ? 'N/A' : `${data.score}/4`}
                      </span>
                    </div>
                    <p className="fb-dim-explanation">{data.explanation}</p>
                    {key === 'd2' && data.flags?.length > 0 && (
                      <ul className="fb-dim-list red">
                        {data.flags.map((f, i) => <li key={i}>"{f}"</li>)}
                      </ul>
                    )}
                    {key === 'd3' && data.missed?.length > 0 && (
                      <ul className="fb-dim-list amber">
                        {data.missed.map((q, i) => <li key={i}>{q}</li>)}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Annotated transcript */}
          {record.transcript?.length > 0 && (
            <div className="hm-section">
              <h3 className="fb-section-title">Annotated Transcript</h3>
              <div className="fb-transcript">
                {record.transcript.map((item, i) => (
                  <div key={i} className={`fb-tr-row ${item.role}`}>
                    <div className="fb-tr-label">{item.role === 'cg' ? 'Caregiver' : 'You'}</div>
                    <div className={`fb-tr-bubble ${item.role === 'vol' ? `vol-${item.rating}` : ''}`}>
                      {item.text}
                      {item.note && <div className="fb-tr-note">{item.note}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
