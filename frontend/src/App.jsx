import React from 'react';
import { Routes, Route } from 'react-router-dom';
import BlockchainCanvas from './components/BlockchainCanvas';
import LoginForm from './components/LoginForm';
import Home from './components/Home';
import './App.css'; 

// This component assembles the Login Page layout
function LoginPage() {
  return (
    <>
      <BlockchainCanvas />
      <main className="glass-container" role="main" aria-label="Secure login form">
        <LoginForm />
      </main>
    </>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/home" element={<Home />} />
    </Routes>
  );
}

export default App;
