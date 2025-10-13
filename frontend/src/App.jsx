import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground';
import LoginForm from './components/LoginForm';
import Home from './components/Home';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  return (
    // We use a React Fragment (<>) here so we don't add extra divs
    <>
      <ParticleBackground />
      {isLoggedIn ? (
        // When logged in, we render the Home component directly.
        // It's no longer inside the ".app-root" div, so it can scroll freely.
        <Home />
      ) : (
        // When NOT logged in, we use the ".app-root" div to center the login form.
        <div className="app-root">
          <main className="glass-container">
            <LoginForm onLoginSuccess={handleLoginSuccess} />
          </main>
        </div>
      )}
    </>
  );
}

export default App;