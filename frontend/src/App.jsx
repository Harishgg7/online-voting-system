import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground';
import BlockchainCanvas from './components/BlockchainCanvas';
import LoginForm from './components/LoginForm';
import Home from './components/Home';

// This component assembles the complete Login Page layout
function LoginPage({ onLoginSuccess }) {
  return (
    <>
      <ParticleBackground />
      <div id="main-container" className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl shadow-2xl blockchain-form-container">
          <BlockchainCanvas />
          <div id="form-content" className="p-8">
            <LoginForm onLoginSuccess={onLoginSuccess} />
          </div>
        </div>
      </div>
    </>
  );
}

// This is the main App component that decides which page to show
function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  return (
    <div>
      {isLoggedIn ? <Home /> : <LoginPage onLoginSuccess={handleLoginSuccess} />}
    </div>
  );
}

export default App;

