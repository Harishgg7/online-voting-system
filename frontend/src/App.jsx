import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground';
import LoginForm from './components/LoginForm';
import Home from './components/Home';

function LoginPage({ onLoginSuccess }) {
  return (
    <>
      <ParticleBackground />
      <main className="glass-container" role="main" aria-label="Secure login form">
        <LoginForm onLoginSuccess={onLoginSuccess} />
      </main>
    </>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  return (
    <>
      {isLoggedIn ? <Home /> : <LoginPage onLoginSuccess={handleLoginSuccess} />}
    </>
  );
}

export default App;
