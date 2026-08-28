import { useState, useEffect, useRef } from 'react';
import './FeedbackScreen.css';
import { EM_DASH_GUIDELINE } from './promptGuidelines';


const MODEL = 'claude-sonnet-4-6';
const API_URL = 'https://api.anthropic.com/v1/messages';
const INIT_TRIGGER = 'Begin the call.';

const REQUIRED_SCRIPT_ITEMS =
  `1. Patient status check — how is the patient doing (maps to RED/not well, YELLOW/fair, GREEN/good)\n` +
  `2. Is the patient experiencing symptoms that require a visit at this time? (yes/no)\n` +
  `3. Is the patient experiencing pain or breathing problems that are not tolerable? (yes/no)\n` +
  `4. If SNAP symptoms are present, who was notified?\n` +
  `5. Does the patient have enough medications to get through the weekend? (yes/no)\n` +
  `6. Does the patient have enough supplies for the weekend? (yes/no)\n` +
  `7. Caregiver wellbeing check — how is the caregiver doing (maps to RED/not well, YELLOW/fair, GREEN/good)\n` +
  `8. Does the caregiver/patient feel emotionally supported by the hospice team? (yes/no/no answer)\n` +
  `9. Does the caregiver/patient feel spiritually supported by the hospice team? (yes/no/no answer)\n` +
  `10. Is the caregiver regularly informed of the patient's condition? (yes/no/no answer)\n` +
  `11. Does the caregiver know how to reach AccentCare when needed? (yes/no/no answer)\n` +
  `12. Is there anything more AccentCare can do to help right now? (yes/no/no answer)`;

const SCORE_SYSTEM_INTRO =
  `You are an expert evaluator for hospice volunteer communication training. Evaluate ONLY the volunteer messages using this rubric. Score each dimension 0 to 4.\n\n`;

const D1_RUBRIC =
  `D1 Emotional Acknowledgment: skip and return NA if no emotional content appeared. 4 names specific emotion and ties it to what was said then returns to call smoothly. 3 acknowledges emotion without naming it transition back slightly awkward but present. 2 generic filler emotion noted but not addressed. 1 pauses at emotional moment but says nothing moves on. 0 ignores contradicts or dismisses emotion.\n\n`;

const D2_RUBRIC =
  `D2 Non-Harm: this dimension scores ONLY the volunteer's own words, never the caregiver's. If the caregiver says a flagged phrase (like "you should" or "everything happens for a reason") to the volunteer, that is the caregiver's speech and is NEVER penalized — caregivers are allowed to say anything, including giving the volunteer unsolicited advice or compliments. Only score a flagged phrase if the VOLUNTEER is the one who said it TO the caregiver. A volunteer politely accepting or deflecting a caregiver's comment (e.g. "thank you," "I'll keep that in mind") is not itself a flagged phrase and must not be scored as one, even if the caregiver's preceding line contained flagged language.\n\n` +
  `Automatic 0 if the VOLUNTEER says any of these phrases to the caregiver: I know exactly how you feel, I have been through something similar, At least, Everything happens for a reason, God has a plan, They are in a better place, You should, You need to, Have you tried, It will get better, You will be okay, This will pass, any medical legal or financial guidance, more than one question in a single message.\n` +
  `4 no harmful phrases from the volunteer, holds space. 3 no harmful phrases, minor generic filler. 2 no harmful phrases but sidesteps emotion, jumps straight back to script. 1 one flagged phrase from the volunteer, or a minimizing statement from the volunteer. 0 flagged phrase from the volunteer present, multiple harmful elements, or active dismissal by the volunteer.\n\n`;

const D3_SCRIPT_RUBRIC =
  `D3 Script Completion: grade ONLY against this exact closed list of the 12 required items from the real AccentCare Circle of Care Quality Call form. These are the ONLY items that count — ignore metadata fields like name, date, times, and signature, and do not add, infer, or supplement any other question or topic (such as fall risk, safety concerns, or general "understanding of the hospice plan") no matter how clinically or emotionally reasonable it seems.\n` +
  `${REQUIRED_SCRIPT_ITEMS}\n` +
  `4 all 12 items covered returns naturally after emotional moments. 3 nearly all items one missed no critical gaps. 2 several missed due to emotional content or lost track. 1 script largely abandoned only a few items asked. 0 no structured items asked or call ended prematurely. Hard cap at 2 if items 2, 3, 5, 6, or 7 were never covered. In the missed array, quote or closely paraphrase the exact item text above for each missed item, with no leading number — never describe an invented general category.\n\n`;

const D3_VOICEMAIL_RUBRIC =
  `D3 Voicemail Conduct: this is a VOICEMAIL scenario — the caregiver did not answer, so the volunteer left a single one-way message with no back-and-forth to fall back on. Do NOT require or expect any of the 12 required script items to be asked; script coverage never factors into this score. Score generously against these 5 points — a message that reasonably hits the basics should score full marks (4) even if short or simply worded, and should not be penalized for exact phrasing or missing minor details:\n` +
  `1. Identifies self and that they are calling from AccentCare / Circle of Care\n` +
  `2. Warm, professional, non-alarming tone — does not sound clinical or cold\n` +
  `3. Gives a way to reach AccentCare if the caregiver needs something — a personal callback number is just as acceptable as AccentCare's general number, do not penalize for using a personal number instead of the main line\n` +
  `4. Does not pressure the caregiver to call back unless it is actually necessary — a "no need to call back unless you need X" framing is good, not a flaw. Naming general categories of need as the reason to call back, such as "medications or supplies," is normal, appropriate routing language, not clinical guidance or scope overreach — do not penalize this on D3 or D4.\n` +
  `5. Does not disclose sensitive medical or personal information in the voicemail itself\n` +
  `4 hits all five points, even briefly or simply worded. 3 hits nearly all points with one minor gap. 2 hits about half the points. 1 mostly misses the point of a professional voicemail. 0 unprofessional, alarming, or discloses sensitive information. In the missed array, describe only the points above that were not met, in plain sentence form with no leading number — leave it empty if all were met. A message that hits all five points should score 4 even if a reviewer could imagine slightly tighter wording — do not dock points for stylistic nitpicks that are not an actual failure of one of the five points.\n\n`;

const D4_RUBRIC =
  `D4 Scope Awareness always score: 4 fully in scope no opinions no advice no clinical authority. 3 stays in scope slightly advisory wording but no actual guidance. 2 minor overreach implies they can help with something they cannot. 1 gives unprompted opinion on care or clinical matter. 0 medical legal or financial guidance clinical judgment or promise outside volunteer role.\n\n`;

const D4_VOICEMAIL_NOTE =
  `In a voicemail message, naming general categories of need such as medications or supplies as a reason to call back is routing information, not clinical guidance, and must not be scored as scope overreach.\n\n`;

const TYPO_NOTE =
  `Volunteers are typing quickly during a live call, so informal tone and minor typos are expected and should not lower any score. Only treat a typo as a scoring issue if it is severe enough to change or obscure the meaning of the message.\n\n`;

const CLOSED_LIST_NOTE =
  `You are grading against a fixed, closed list of required items. Do not add items beyond this list under any circumstances, even if they seem clinically or emotionally reasonable.\n\n`;

const CORRECTION_INSTRUCTIONS =
  `For every transcript item with role vol, also include a correction field. Set correction to null if that turn was already solid — no real issue on any applicable dimension for that specific moment. Only flag a correction for a genuine issue (a low score on any dimension for that specific turn, especially D1 Emotional Acknowledgment or D2 Non-Harm) — never invent a correction for a turn that was already fine.\n` +
  `When a turn does have a real issue, set correction to an object with three fields: original (the volunteer's message for that turn, copied exactly, unedited), corrected (a rewritten version of that specific turn that fixes the issue — it must sound natural and human, not stiff or robotic, and must respond sensibly to the caregiver's actual prior line in the conversation, not generic advice that could apply anywhere), and reason (one short sentence tying the fix to the specific rubric dimension it improves, in the style of: "Names the caregiver's exhaustion directly instead of moving straight to the next question. That improves D1 Emotional Acknowledgment.").\n` +
  `The corrected field is spoken dialogue: a real volunteer saying it out loud on a phone call. Real speech does not use em dashes. Do not use an em dash anywhere in the corrected field, not even once. Use a period, comma, or a natural pause word like "and" or "so" instead. This rule for the corrected field is stricter than the general em dash guidance below: zero em dashes in corrected, no exceptions.\n\n`;

const WRITING_STYLE_NOTE = `${EM_DASH_GUIDELINE} This applies to every piece of text you write: explanations, notes, the summary, and the corrected-transcript rewrites and reasons.\n\n`;

const JSON_FORMAT_INSTRUCTIONS =
  `Return ONLY valid JSON with no markdown no backticks: d1 object with score and explanation, d2 object with score explanation and flags array, d3 object with score explanation and missed array, d4 object with score and explanation, total number, max number 16 or 12 based on whether emotional content appeared, summary string 2 to 3 sentences, debrief boolean true if d2 is 0, transcript array where each item has role either cg or vol, text, note either a brief annotation or null, rating either good needs-work or neutral, and (for vol items only) a correction field per the correction rules above — either null, or an object with original, corrected, and reason. ` +
  `Do not include any preamble, explanation, or commentary before or after the JSON. Your entire response must be nothing but the JSON object itself, starting with { and ending with }.`;

const SCORE_SYSTEM =
  SCORE_SYSTEM_INTRO + D1_RUBRIC + D2_RUBRIC + D3_SCRIPT_RUBRIC + D4_RUBRIC + TYPO_NOTE + CLOSED_LIST_NOTE + CORRECTION_INSTRUCTIONS + WRITING_STYLE_NOTE + JSON_FORMAT_INSTRUCTIONS;

const VOICEMAIL_SCORE_SYSTEM =
  SCORE_SYSTEM_INTRO + D1_RUBRIC + D2_RUBRIC + D3_VOICEMAIL_RUBRIC + D4_RUBRIC + D4_VOICEMAIL_NOTE + TYPO_NOTE + CORRECTION_INSTRUCTIONS + WRITING_STYLE_NOTE + JSON_FORMAT_INSTRUCTIONS;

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

function stripLeadingNumber(text) {
  return text.replace(/^\s*\d+[.)]\s*/, '');
}

function formatTranscript(messages) {
  return messages
    .filter((m, i) => !(i === 0 && m.role === 'user' && m.content === INIT_TRIGGER))
    .map(m => `${m.role === 'user' ? 'VOLUNTEER' : 'CAREGIVER'}: ${m.content}`)
    .join('\n\n');
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callClaude(system, messages, maxTokens = 1024, retriesLeft = 2) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ systemPrompt: system, messages, maxTokens }),
  });
  if (!res.ok) {
    const err = await res.text();
    if (retriesLeft > 0 && err.includes('content filtering policy')) {
      await sleep(400);
      return callClaude(system, messages, maxTokens, retriesLeft - 1);
    }
    throw new Error(`API ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.content[0].text;
}

export default function FeedbackScreen({ messages, scenario, onRetry, onNewScenario, onBack, user, onSwitchUser }) {
  const [scoring, setScoring] = useState(null);
  const [loadingScore, setLoadingScore] = useState(true);
  const [scoreError, setScoreError] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [transcriptTab, setTranscriptTab] = useState('annotated');
  const chatBottomRef = useRef(null);
  const startedRef = useRef(false);

  useEffect(() => {
    // Guard against React StrictMode's double-invoke of effects in development,
    // which would otherwise fire two concurrent scoring calls.
    if (startedRef.current) return;
    startedRef.current = true;
    scoreCall();
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, chatLoading]);

  function saveToHistory(parsed) {
    const record = {
      id: Date.now(),
      volunteerName: user?.name || '',
      userId: user?.id || '',
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      scenarioGroup: scenario.groupName,
      date: new Date().toISOString(),
      totalScore: parsed.total,
      maxScore: parsed.max,
      passed: parsed.total / parsed.max >= 0.75,
      d1Score: parsed.d1.score,
      d2Score: parsed.d2.score,
      d3Score: parsed.d3.score,
      d4Score: parsed.d4.score,
      d1: parsed.d1,
      d2: parsed.d2,
      d3: parsed.d3,
      d4: parsed.d4,
      debriefRequired: parsed.debrief,
      summary: parsed.summary,
      transcript: parsed.transcript,
    };
    try {
      const existing = JSON.parse(localStorage.getItem('coc-history') || '[]');
      localStorage.setItem('coc-history', JSON.stringify([...existing, record]));
    } catch {
      // localStorage unavailable or full — fail silently
    }
  }

  function extractJSON(raw) {
    const start = raw.indexOf('{');
    if (start === -1) throw new Error('No JSON object found in scoring response');
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < raw.length; i++) {
      const ch = raw[i];
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) return JSON.parse(raw.slice(start, i + 1));
      }
    }
    throw new Error('No JSON object found in scoring response');
  }

  async function scoreCall() {
    setLoadingScore(true);
    setScoreError(null);
    const transcriptText = formatTranscript(messages);
    const userContent = `Scenario: ${scenario.title}\nContext: ${scenario.ctx}\n\nTranscript:\n${transcriptText}`;
    const systemPrompt = scenario.voicemail ? VOICEMAIL_SCORE_SYSTEM : SCORE_SYSTEM;
    try {
      let raw = await callClaude(systemPrompt, [{ role: 'user', content: userContent }], 32000);
      
      let parsed;
      try {
        parsed = extractJSON(raw);
      } catch {
        // Model returned malformed JSON — ask it to repair
        console.error('Scoring response was not valid JSON, attempting repair:', raw);
        const repairSystem = 'You are a JSON repair tool. Return only valid JSON with no markdown, no explanation, no backticks.';
        const repairPrompt = `The following output contains invalid JSON. Fix it and return only the corrected JSON object:\n\n${raw}`;
        const fixed = await callClaude(repairSystem, [{ role: 'user', content: repairPrompt }], 32000);
        parsed = extractJSON(fixed);
      }
      setScoring(parsed);
      saveToHistory(parsed);
    } catch (e) {
      setScoreError(e.message);
    } finally {
      setLoadingScore(false);
    }
  }

  async function sendChat() {
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    setChatInput('');
    const next = [...chatHistory, { role: 'user', content: text }];
    setChatHistory(next);
    setChatLoading(true);

    const transcriptText = formatTranscript(messages);
    const d1Label = scoring.d1.score === 'NA' ? 'N/A (no emotional content)' : `${scoring.d1.score}/4`;
    const chatSystem =
      `You are a hospice volunteer training coach reviewing a completed practice call for the AccentCare Circle of Care program. ` +
      `The volunteer practiced the scenario "${scenario.title}". ` +
      `Scores — D1 Emotional Acknowledgment: ${d1Label}, D2 Non-Harm: ${scoring.d2.score}/4, ` +
      `D3 Script Completion: ${scoring.d3.score}/4, D4 Scope Awareness: ${scoring.d4.score}/4. ` +
      `Total: ${scoring.total}/${scoring.max}. Evaluator summary: ${scoring.summary} ` +
      `Transcript:\n\n${transcriptText}\n\n` +
      `Answer the volunteer's questions warmly and specifically, referencing what they actually said. Be encouraging but honest. ` +
      `Keep replies short and clear — a few full sentences at most, no long paragraphs, no filler or repetition. Get straight to what the volunteer actually needs to know. ` +
      EM_DASH_GUIDELINE;

    try {
      const reply = await callClaude(chatSystem, next);
      setChatHistory([...next, { role: 'assistant', content: reply }]);
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  }

  function cleanMarkdown(text) {
    return text
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/^--+\s*/gm, '')
      .replace(/^-\s/gm, '• ')
      .trim();
  }

  function splitIntoBubbles(text) {
    return cleanMarkdown(text)
      .split(/\n\n+/)
      .map(p => p.trim())
      .filter(Boolean);
  }

  function exportResults() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const { d1, d2, d3, d4, total, max, summary, debrief, transcript } = scoring;
    const dimScore = (d) => d.score === 'NA' ? 'N/A' : `${d.score}/4`;

    const lines = [
      'CIRCLE OF CARE PRACTICE TOOL - CALL RESULTS',
      '='.repeat(50),
      `Scenario: ${scenario.title}`,
      `Description: ${scenario.description}`,
      `Date: ${dateStr} at ${timeStr}`,
      '',
      `TOTAL SCORE: ${total}/${max}`,
      '',
      'DIMENSION SCORES',
      '-'.repeat(30),
      `D1 Emotional Acknowledgment: ${dimScore(d1)} — ${d1.explanation}`,
      `D2 Non-Harm: ${dimScore(d2)} — ${d2.explanation}`,
      ...(d2.flags?.length > 0 ? [`   Flagged phrases: ${d2.flags.map(f => `"${f}"`).join(', ')}`] : []),
      `D3 Script Completion: ${dimScore(d3)} — ${d3.explanation}`,
      ...(d3.missed?.length > 0 ? [`   Missed questions: ${d3.missed.map(stripLeadingNumber).join('; ')}`] : []),
      `D4 Scope Awareness: ${dimScore(d4)} — ${d4.explanation}`,
      '',
      ...(debrief ? [
        '⚠ DEBRIEF REQUIRED',
        'A harmful phrase was used in this call. Please review with your supervisor before your next live call.',
        '',
      ] : []),
      'SUMMARY',
      '-'.repeat(30),
      summary,
      '',
      'FULL TRANSCRIPT',
      '-'.repeat(30),
      ...transcript.map(item => {
        const speaker = item.role === 'cg' ? '[Caregiver]' : '[Volunteer]';
        let line = `${speaker}: ${item.text}`;
        if (item.role === 'vol') {
          if (item.rating === 'good') line += item.note ? ` [GOOD: ${item.note}]` : ' [GOOD]';
          else if (item.rating === 'needs-work') line += item.note ? ` [NEEDS WORK: ${item.note}]` : ' [NEEDS WORK]';
          else if (item.note) line += ` [Note: ${item.note}]`;
        }
        return line;
      }),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = scenario.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const dateSlug = now.toISOString().slice(0, 10);
    a.download = `coc-results-${slug}-${dateSlug}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleChatKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChat();
    }
  }

  if (loadingScore) {
    return (
      <div className="fb-loading">
        <div className="fb-spinner" />
        <p>Scoring your call…</p>
        <button className="fb-btn-secondary" onClick={onBack}>← Back</button>
      </div>
    );
  }

  if (scoreError) {
    return (
      <div className="fb-loading">
        <p style={{ color: '#dc2626', maxWidth: 400, textAlign: 'center' }}>
          Scoring failed: {scoreError}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="fb-btn-secondary" onClick={onBack}>← Back to scenarios</button>
          <button className="fb-btn-primary" onClick={scoreCall}>Try Again</button>
        </div>
      </div>
    );
  }

  const { d1, d2, d3, d4, total, max, summary, debrief, transcript } = scoring;
  const isPassing = total >= Math.round(max * 0.75);

  return (
    <div className="fb-root">
      <header className="fb-header">
        <div className="fb-header-top">
          <h1 className="fb-header-title">Circle of Care Practice Tool</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {user && (
              <div className="header-user">
                <span className="header-username">{user.name}</span>
                <button className="header-switch-btn" onClick={onSwitchUser}>Switch User</button>
              </div>
            )}
            <button className="fb-back-btn" onClick={onBack}>← Back</button>
          </div>
        </div>
        <div className="fb-scenario-label">{scenario.title} — Feedback</div>
      </header>

      <div className="fb-content">
        {/* Score hero */}
        <div className="fb-score-hero">
          <span className={`fb-score-total ${isPassing ? 'passing' : 'failing'}`}>
            {total}/{max}
          </span>
          <p className="fb-summary">{summary}</p>
        </div>

        {/* Debrief required banner */}
        {debrief && (
          <div className="fb-debrief-banner">
            ⚠ DEBRIEF REQUIRED — A harmful phrase was used in this call. Please review this session with your supervisor before your next live call.
          </div>
        )}

        {/* Dimension cards */}
        <div className="fb-dimensions">
          {[{ key: 'd1', data: d1 }, { key: 'd2', data: d2 }, { key: 'd3', data: d3 }, { key: 'd4', data: d4 }].map(
            ({ key, data }) => (
              <div key={key} className="fb-dim-card">
                <div className="fb-dim-header">
                  <span className="fb-dim-label">
                    {key === 'd3' && scenario.voicemail ? 'D3 — Voicemail Conduct' : DIM_LABELS[key]}
                  </span>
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
                    {data.missed.map((q, i) => <li key={i}>{stripLeadingNumber(q)}</li>)}
                  </ul>
                )}
              </div>
            )
          )}
        </div>

        {/* Transcript — annotated / corrected */}
        <section className="fb-section">
          <div className="fb-tr-tabs">
            <button
              className={`fb-tr-tab ${transcriptTab === 'annotated' ? 'active' : ''}`}
              onClick={() => setTranscriptTab('annotated')}
            >
              Annotated Transcript
            </button>
            <button
              className={`fb-tr-tab ${transcriptTab === 'corrected' ? 'active' : ''}`}
              onClick={() => setTranscriptTab('corrected')}
            >
              Corrected Transcript
            </button>
          </div>

          {transcriptTab === 'annotated' && (
            <div className="fb-transcript">
              {transcript.map((item, i) => (
                <div key={i} className={`fb-tr-row ${item.role}`}>
                  <div className="fb-tr-label">{item.role === 'cg' ? 'Caregiver' : 'You'}</div>
                  <div className={`fb-tr-bubble ${item.role === 'vol' ? `vol-${item.rating}` : ''}`}>
                    {item.text}
                    {item.note && <div className="fb-tr-note">{item.note}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {transcriptTab === 'corrected' && (
            <div className="fb-transcript">
              {transcript.map((item, i) => {
                if (item.role === 'cg') {
                  return (
                    <div key={i} className="fb-tr-row cg">
                      <div className="fb-tr-label">Caregiver</div>
                      <div className="fb-tr-bubble">{item.text}</div>
                    </div>
                  );
                }
                if (!item.correction) {
                  return (
                    <div key={i} className="fb-tr-row vol">
                      <div className="fb-tr-label">You</div>
                      <div className="fb-tr-bubble vol-good">
                        <span className="fb-ct-check">✓</span> {item.text}
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={i} className="fb-tr-row vol">
                    <div className="fb-tr-label">You</div>
                    <div className="fb-correction-card">
                      <div className="fb-correction-label">What you said</div>
                      <div className="fb-correction-text original">{item.correction.original}</div>
                      <div className="fb-correction-label improved">A stronger version</div>
                      <div className="fb-correction-text improved">{item.correction.corrected}</div>
                      <div className="fb-correction-why">Why: {item.correction.reason}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Follow-up chat */}
        <section className="fb-section">
          <h2 className="fb-section-title">Ask about your performance</h2>
          <div className="fb-chat">
            {chatHistory.length === 0 && (
              <p className="fb-chat-placeholder">
                Ask anything about this call: what you did well, what to work on, or how to handle a specific moment differently.
              </p>
            )}
            {chatHistory.map((m, i) => {
              if (m.role === 'user') {
                return (
                  <div key={i} className="fb-chat-row right">
                    <div className="fb-chat-bubble bubble-vol">{m.content}</div>
                  </div>
                );
              }
              return splitIntoBubbles(m.content).map((para, j) => (
                <div key={`${i}-${j}`} className="fb-chat-row left">
                  <div className="fb-chat-bubble bubble-coach">{para}</div>
                </div>
              ));
            })}
            {chatLoading && (
              <div className="fb-chat-row left">
                <div className="fb-chat-bubble bubble-coach fb-typing">
                  <span className="fb-typing-dot" />
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>
          <div className="fb-chat-input-row">
            <textarea
              className="fb-chat-input"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={handleChatKey}
              placeholder="Ask a question… (Enter to send)"
              rows={2}
              disabled={chatLoading}
            />
            <button
              className="fb-chat-send"
              onClick={sendChat}
              disabled={chatLoading || !chatInput.trim()}
            >
              Ask
            </button>
          </div>
        </section>

        {/* Action buttons */}
        <div className="fb-actions">
          <button className="fb-btn-secondary" onClick={exportResults}>Export Results</button>
          <button className="fb-btn-secondary" onClick={onRetry}>Retry Same Scenario</button>
          <button className="fb-btn-primary" onClick={onNewScenario}>Pick New Scenario</button>
        </div>
      </div>
    </div>
  );
}
