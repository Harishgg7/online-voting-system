import React, { useState } from 'react';
import BlockchainCanvas from './components/BlockchainCanvas';
import LoginForm from './components/LoginForm';
import Home from './components/Home';
import './App.css'; 

// This component assembles the Login Page layout
function LoginPage({ onLoginSuccess }) {
  return (
    <>
      <BlockchainCanvas />
      <main className="glass-container" role="main" aria-label="Secure login form">
        {/* We pass the onLoginSuccess function down to the LoginForm */}
        <LoginForm onLoginSuccess={onLoginSuccess} />
      </main>
    </>
  );
}

function App() {
  // We use a state variable to track if the user is logged in
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // This function will be passed to the LoginForm and called on success
  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  return (
    // We conditionally render the Home page or Login page based on the isLoggedIn state
    <div>
      {isLoggedIn ? (
        <Home />
      ) : (
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      )}
    </div>
  );
}

export default App;

