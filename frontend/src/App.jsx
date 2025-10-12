import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground';
import LoginForm from './components/LoginForm';
import Home from './components/Home'; // Optional, only if you want a home page after login

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  return (
    <div className="app-root">
      <ParticleBackground />
      {isLoggedIn ? (
        // If you have a Home component after login, show it
        <Home />
      ) : (
        // Otherwise show the centered login card
        <main className="glass-container">
          <LoginForm onLoginSuccess={handleLoginSuccess} />
        </main>
      )}
    </div>
  );
}

export default App;
