import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground';
import LoginForm from './components/LoginForm';
import Header from './components/Header';
import Home from './components/Home';
import VotePage from './components/VotePage'; 

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState('home'); 

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home />;
      case 'vote':
        return <VotePage />;
      default:
        return <Home />;
    }
  };

  return (
    <>
      {isLoggedIn ? (
        <>
          <Header currentPage={currentPage} onNavigate={setCurrentPage} />
          {renderCurrentPage()}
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

