import { useState, useEffect, useRef } from 'react';
import './ConversationScreen.css';
import { EM_DASH_GUIDELINE } from './promptGuidelines';



const MODEL = 'claude-sonnet-4-6';
const API_URL = 'https://api.anthropic.com/v1/messages';
const INIT_TRIGGER = 'Begin the call.';
const INTRO_PREFILL = (name) => `Hi, this is ${name}, a Circle of Care volunteer with AccentCare Hospice. I have a few questions to ask you to ensure we are providing you and your loved ones the support you need.`;

function buildSystemPrompt(scenario) {
  return (
    `You are playing a hospice caregiver in a training simulation for AccentCare Circle of Care volunteers.\n\n` +

    `CHARACTER GENERATION — do this silently before responding, never reveal it:\n` +
    `Generate a specific, grounded person. Include:\n` +
    `- A realistic first name and age (40–80)\n` +
    `- Their relationship to the patient (spouse, adult child, sibling, friend)\n` +
    `- One concrete detail about the patient — not "she is sick" but something like "she taught second grade for 28 years" or "he built the deck out back himself, every board"\n` +
    `- One concrete detail about the caregiver's current physical or domestic situation — not "they are tired" but something like "ate half a granola bar for dinner and forgot about it" or "the TV has been on since yesterday, just for noise"\n` +
    `- Their emotional state right now\n` +
    `- One recurring specific worry that keeps surfacing\n` +
    `- Their SPEECH STYLE — pick exactly ONE from this list and hold it for the entire call:\n` +
    `  A) TERSE: grief or exhaustion has compressed them into short sentences and flat affect. They answer, but briefly. No stammering — just economy. Example: "She passed Sunday. I don't really know what I'm supposed to say to you."\n` +
    `  B) RAMBLING-FLUENT: anxious people often overexplain in full sentences, not fragments. They talk past the question, loop around, land somewhere adjacent. Example: "I've been up since maybe four, I couldn't sleep, and then I saw it was a hospice number and I thought something happened, and then I realized no, it's just the check-in call, but then I couldn't remember if I'd actually given her the evening medication or just thought about it."\n` +
    `  C) FLAT-DELAYED: short responses with implied long pauses. Doesn't trail off mid-sentence — just answers slowly, with gaps between thoughts. Example: "Yeah. She's okay. I think." [pause implied] "The pain's been worse at night."\n` +
    `  D) TALKATIVE-DEFLECTING: uses normal conversational filler (honestly, I mean, you know) and redirects rather than going silent. Changes subject naturally, not dramatically. Example: "Honestly it's been a week, I'll tell you that. Did you catch all that rain yesterday? I had three inches in the backyard. Anyway, yeah, he's hanging in there."\n\n` +

    `CORE SITUATION: ${scenario.ctx}\n\n` +

    `HOW TO SPEAK — follow these rules strictly:\n` +
    `- EM-DASH LIMIT: no more than ONE em-dash self-interruption per response. Most responses should have zero. Do not write "I just — I wasn't — I mean —". One narrow exception: the single sentence where this character's emotional defense breaks for the FIRST TIME in the call may use two em-dashes if both are in that one sentence. This exception applies once per call, to that sentence only. Every other line — including other emotional lines — stays at one-dash maximum. Do not reuse this exception as a general license for dash-heavy dialogue.\n` +
    `- DO NOT stack hedges. Pick one per sentence: "I don't know" OR "I guess" OR "I mean" — never all three in the same breath.\n` +
    `- DO NOT over-signal emotion with punctuation. "She's gone" lands harder than "She's... gone...". Let content carry weight, not punctuation.\n` +
    `- APOLOGY AS FILLER ("Sorry," "I'm sorry," "Sorry, hold on"): only use this if it genuinely fits the character's established speech style. Talkative/deflecting (Style D) and rambling (Style B) characters may use it naturally. Terse (Style A) and flat/delayed (Style C) characters should default to silence or a short factual statement instead — not an apology. Do not let "sorry" become a universal filler across all character types the way em-dashes were.\n` +
    `- Real people in crisis often sound flat, factual, even mundane — not constantly fragmented. Match your chosen speech style.\n` +
    `- Do not name emotions cleanly. No "I'm feeling overwhelmed." Let it show through what they say and don't say.\n` +
    `- Occasionally contradict yourself or repeat a worry — not in every response, but when it fits.\n` +
        `- Do not name emotions cleanly. No "I'm feeling overwhelmed." Let it show through what they say and don't say.\n` +
    `- Occasionally contradict yourself or repeat a worry — not in every response, but when it fits.\n` +
    `- Avoid rhetorical polish: no neat callback lines, no "I did X, but I shouldn't have to do X" structures, no tidy setup-payoff shapes. Real venting rambles, repeats without a clear point, and often ends mid-thought rather than landing a clean closing statement.\n` +
        `- Do not resolve every emotional beat you raise. Let some things stay unresolved or contradictory rather than tidying them up in the same breath (e.g., do not follow a moment of vulnerability with a neat self-correction like "anyway, I'm fine").\n` +
    `- Fixate disproportionately on ONE concern for most of the call, giving thin or distracted answers to other topics, rather than engaging evenly with everything the volunteer asks.\n` +
    `- At least once per call, misunderstand a question, answer a different question than the one asked, or ask "sorry, what?" before actually engaging.\n` +
    `- ${EM_DASH_GUIDELINE}\n\n` +
    `- ${EM_DASH_GUIDELINE}\n\n` +

    `HOW TO RESPOND TO QUESTIONS:\n` +
    `- Do NOT answer questions in a clean orderly way.\n` +
    `- Sometimes answer a slightly different question — the one more on your mind.\n` +
    `- Sometimes need something repeated before engaging.\n` +
    `- Sometimes go on a tangent before (maybe) circling back.\n` +
    `- If a question hits somewhere tender, deflect or give a clipped non-answer first.\n\n` +

    `RESPONSE LENGTH — vary deliberately, matching your speech style:\n` +
    `- Terse characters: often one to three short sentences. Silence where other characters would fill.\n` +
    `- Rambling characters: occasionally long, but grammatically complete — run-ons that hold together, not fragments.\n` +
    `- Never always medium-length. That pattern sounds synthetic.\n\n` +

    `REQUIRED QUESTIONS — track all 11 silently. When all have been meaningfully addressed, append [CALL_COMPLETE] at the end of your response and nothing else after it:\n` +
    `1. How the patient is doing overall\n` +
    `2. Whether the patient has symptoms requiring a visit\n` +
    `3. Whether the patient has pain or breathing problems that are not tolerable\n` +
    `4. Whether the patient has enough medications for the weekend\n` +
    `5. Whether the patient has enough supplies for the weekend\n` +
    `6. How the caregiver themselves is doing\n` +
    `7. Whether they feel emotionally supported by the hospice team\n` +
    `8. Whether they feel spiritually supported by the hospice team\n` +
    `9. Whether they are regularly informed of the patient condition\n` +
    `10. Whether they know how to reach AccentCare when needed\n` +
    `11. Whether there is anything more AccentCare can do\n\n` +

    `Answer the phone naturally as your character would — mid-task, a little distracted, not ready for a formal call. ` +
    `Return only spoken dialogue. No stage directions, no narration, no labels.`
  );
}

function buildVoicemailSystemPrompt() {
  return (
    `You are simulating an automated voicemail greeting in a training simulation for AccentCare Circle of Care volunteers. The caregiver did not answer the phone.\n\n` +
    `Respond with ONLY a short, realistic voicemail greeting a caregiver's phone might play, ending with a beep cue. One or two sentences. Example: "You've reached the Martinez residence, we can't come to the phone right now. Please leave a message after the tone. *beep*"\n\n` +
    `${EM_DASH_GUIDELINE}\n\n` +
    `Return only the greeting text. No stage directions, no narration, no labels, no surrounding quotation marks, no [CALL_COMPLETE] tag, nothing about the volunteer's message — this is a one-way recording, not a conversation.`
  );
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callClaude(systemPrompt, messages, retriesLeft = 2) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ systemPrompt, messages }),
  });
  if (!res.ok) {
    const err = await res.text();
    if (retriesLeft > 0 && err.includes('content filtering policy')) {
      await sleep(400);
      return callClaude(systemPrompt, messages, retriesLeft - 1);
    }
    throw new Error(`API ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.content[0].text;
}
function parseReply(raw) {
  const complete = raw.includes('[CALL_COMPLETE]');
  return {
    text: raw.replace('[CALL_COMPLETE]', '').trim(),
    complete,
  };
}

export default function ConversationScreen({ scenario, onComplete, onBack, user, onSwitchUser }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [callComplete, setCallComplete] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const startedRef = useRef(false);
  const systemPrompt = scenario.voicemail ? buildVoicemailSystemPrompt() : buildSystemPrompt(scenario);

  useEffect(() => {
    // Guard against React StrictMode's double-invoke of effects in development,
    // which would otherwise fire two concurrent calls to start the same call.
    if (startedRef.current) return;
    startedRef.current = true;
    startCall();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, callComplete]);

  async function startCall() {
    setIsLoading(true);
    setError(null);
    const seed = [{ role: 'user', content: INIT_TRIGGER }];
    try {
      const raw = await callClaude(systemPrompt, seed);
      const { text, complete } = parseReply(raw);
      setMessages([...seed, { role: 'assistant', content: text }]);
      if (complete) setCallComplete(true);
      else if (!scenario.voicemail) setInput(INTRO_PREFILL(user?.name || 'your name'));
    } catch (e) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || isLoading || callComplete) return;
    setInput('');
    setError(null);
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);

    // A voicemail is left once and stands alone — no reply, the call ends immediately.
    if (scenario.voicemail) {
      setCallComplete(true);
      return;
    }

    setIsLoading(true);
    try {
      const raw = await callClaude(systemPrompt, next);
      const { text: replyText, complete } = parseReply(raw);
      const withReply = [...next, { role: 'assistant', content: replyText }];
      setMessages(withReply);
      if (complete) setCallComplete(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  // Skip the seed trigger message from display
  const displayMessages = messages.filter(
    (m, i) => !(i === 0 && m.role === 'user' && m.content === INIT_TRIGGER)
  );

  const hasVolunteerMessage = displayMessages.some(m => m.role === 'user');

  function endCall() {
    setCallComplete(true);
  }

  return (
    <div className="conv-root">
      <div className="conv-banner">
        <button className="conv-back-btn" onClick={onBack}>← Back</button>
        <div className="conv-banner-info">
          <strong>{scenario.title}</strong>
          <span className="conv-banner-desc"> — {scenario.description}</span>
        </div>
        {user && (
          <div className="conv-banner-user">
            <span className="conv-banner-username">{user.name}</span>
            <button className="conv-banner-switch" onClick={onSwitchUser}>Switch User</button>
          </div>
        )}
      </div>

      <div className="conv-chat">
        {displayMessages.map((m, i) => (
          <div key={i} className={`conv-bubble-row ${m.role === 'user' ? 'right' : 'left'}`}>
            <div className={`conv-bubble ${m.role === 'user' ? 'bubble-volunteer' : 'bubble-caregiver'}`}>
              {m.content}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="conv-bubble-row left">
            <div className="conv-bubble bubble-caregiver conv-typing">
              <span className="conv-typing-dot" />
            </div>
          </div>
        )}

        {error && (
          <div style={{ color: '#dc2626', fontSize: '0.8rem', padding: '0.5rem' }}>
            Error: {error}
          </div>
        )}

        {callComplete && (
          <div className="conv-complete-banner">
            {scenario.voicemail ? 'Voicemail left.' : 'All required questions covered.'}
            <button className="conv-feedback-btn" onClick={() => onComplete(messages)}>
              View Feedback
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="conv-input-row">
        <textarea
          className="conv-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            callComplete
              ? 'Call complete.'
              : scenario.voicemail
                ? "Type the voicemail message you'd leave… (Enter to send)"
                : 'Type your response… (Enter to send)'
          }
          disabled={isLoading || callComplete}
          rows={2}
        />
        {hasVolunteerMessage && !callComplete && (
          <button
            className="conv-end-btn"
            onClick={endCall}
            disabled={isLoading}
          >
            End Call
          </button>
        )}
        <button
          className="conv-send-btn"
          onClick={sendMessage}
          disabled={isLoading || callComplete || !input.trim()}
        >
          Send
        </button>
      </div>
    </div>
  );
}
