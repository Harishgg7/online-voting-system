import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground';
// We don't need the BlockchainCanvas for the form background in this design
import LoginForm from './components/LoginForm';
import Home from './components/Home';

// This component assembles the complete Login Page layout
function LoginPage({ onLoginSuccess }) {
  return (
    <>
      <ParticleBackground />
      {/* The main container applies the glass effect and centers the form */}
      <main className="glass-container" role="main" aria-label="Secure login form">
        <LoginForm onLoginSuccess={onLoginSuccess} />
      </main>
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
    <>
      {isLoggedIn ? <Home /> : <LoginPage onLoginSuccess={handleLoginSuccess} />}
    </>
  );
}

export default App;

