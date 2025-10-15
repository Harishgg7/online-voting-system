import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground.jsx';
import LoginForm from './components/LoginForm.jsx';
import Header from './components/Header.jsx';
import Home from './components/Home.jsx';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  return (
    <>
      {isLoggedIn ? (
        <>
          <Header />
          <Home />
        </>
      ) : (
        <>
          <ParticleBackground />
          <div className="app-root">
            <main className="glass-container">
              <LoginForm onLoginSuccess={handleLoginSuccess} />
            </main>
          </div>
        </>
      )}
    </>
  );
}

export default App;

