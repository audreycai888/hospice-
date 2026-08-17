import { useState } from 'react';
import OnboardingScreen from './OnboardingScreen.jsx';
import ScenarioPicker from './ScenarioPicker.jsx';
import ConversationScreen from './ConversationScreen.jsx';
import FeedbackScreen from './FeedbackScreen.jsx';

function getActiveUser() {
  try {
    const activeId = localStorage.getItem('coc-active-user');
    if (!activeId) return null;
    const users = JSON.parse(localStorage.getItem('coc-users') || '[]');
    return users.find(u => u.id === activeId) || null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeUser, setActiveUser] = useState(getActiveUser);
  const [screen, setScreen] = useState(activeUser ? 'picker' : 'onboarding');
  const [scenario, setScenario] = useState(null);
  const [callMessages, setCallMessages] = useState(null);

  function handleOnboard(user) {
    setActiveUser(user);
    setScreen('picker');
  }

  function handleSwitchUser() {
    localStorage.removeItem('coc-active-user');
    setActiveUser(null);
    setScenario(null);
    setCallMessages(null);
    setScreen('onboarding');
  }

  function handleSelect(s) {
    setScenario(s);
    setCallMessages(null);
    setScreen('conversation');
  }

  function handleComplete(messages) {
    setCallMessages(messages);
    setScreen('feedback');
  }

  function handleRetry() {
    setCallMessages(null);
    setScreen('conversation');
  }

  function handleNewScenario() {
    setScenario(null);
    setCallMessages(null);
    setScreen('picker');
  }

  if (screen === 'onboarding') {
    return <OnboardingScreen onComplete={handleOnboard} />;
  }

  if (screen === 'picker') {
    return (
      <ScenarioPicker
        onSelect={handleSelect}
        user={activeUser}
        onSwitchUser={handleSwitchUser}
      />
    );
  }

  if (screen === 'conversation') {
    return (
      <ConversationScreen
        scenario={scenario}
        onComplete={handleComplete}
        onBack={handleNewScenario}
        user={activeUser}
        onSwitchUser={handleSwitchUser}
      />
    );
  }

  if (screen === 'feedback') {
    return (
      <FeedbackScreen
        messages={callMessages}
        scenario={scenario}
        onRetry={handleRetry}
        onNewScenario={handleNewScenario}
        onBack={handleNewScenario}
        user={activeUser}
        onSwitchUser={handleSwitchUser}
      />
    );
  }
}
