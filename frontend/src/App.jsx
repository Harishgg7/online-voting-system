import React, { useState } from 'react';
import ParticleBackground from './components/ParticleBackground';
import LoginForm from './components/LoginForm';
import Header from './components/Header';
import Home from './components/Home';
import VotePage from './components/VotePage'; 
import AboutPage from './components/AboutPage';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState('home'); 

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home onNavigate={setCurrentPage} />;  // Pass onNavigate here
      case 'vote':
        return <VotePage onNavigate={setCurrentPage} />;
      case 'about':
        return <AboutPage />;
      default:
        return <Home onNavigate={setCurrentPage} />;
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
