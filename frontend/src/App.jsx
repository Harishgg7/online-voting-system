import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground'; // Optional: keep uncommented to show background animations
import LoginForm from './components/LoginForm';
import Home from './components/Home';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  return (
    <>
      {/* Optional: ParticleBackground animation always visible */}
      <ParticleBackground />

      {isLoggedIn ? (
        // Show homepage after login
        <Home />
      ) : (
        // Show login form centered with glassmorphic container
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
