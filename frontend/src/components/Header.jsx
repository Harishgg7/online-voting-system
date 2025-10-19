import React, { useEffect, useState } from 'react';

const Header = ({ currentPage, onNavigate }) => {
  const [userName, setUserName] = useState("Guest");

  // Helper function to determine button style based on the active page
  const getButtonClass = (pageName) => {
    return currentPage === pageName
      ? 'px-4 py-2 rounded-lg bg-blue-600 text-white transition'
      : 'px-4 py-2 rounded-lg hover:bg-slate-700 transition';
  };

  useEffect(() => {
    // On mount, attempt to get user name from localStorage based on Aadhaar
    const aadhaar = window.localStorage.getItem("aadhaar");
    if (aadhaar) {
      // Option 1: Store user's name in localStorage during login for instant use and retrieve here
      const storedName = window.localStorage.getItem("userName");
      if (storedName) {
        setUserName(storedName);
      } else {
        // Option 2: If user's name not stored, fallback or optionally fetch from server by Aadhaar
        setUserName("User"); // generic fallback
      }
    } else {
      setUserName("Guest");
    }
  }, []);

  return (
    <header className="bg-slate-800/80 backdrop-blur-sm p-4 flex justify-between items-center shadow-md sticky top-0 z-40">
      <h1 className="text-xl font-bold">Secure Voting Portal</h1>
      <nav className="hidden md:flex items-center gap-2">
        <button onClick={() => onNavigate('home')} className={getButtonClass('home')}>Home</button>
        <button onClick={() => onNavigate('vote')} className={getButtonClass('vote')}>Vote</button>
        <button onClick={() => onNavigate('about')} className={getButtonClass('about')}>About</button>
      </nav>
      <div className="flex items-center gap-4">
        <span>Welcome, {userName}</span>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700 transition"
          onClick={() => {
            // On logout clear stored user info and reload page or navigate to login
            window.localStorage.removeItem("aadhaar");
            window.localStorage.removeItem("userName");
            // Also clear any liveness flags
            try {
              window.localStorage.removeItem("livenessVerified");
            } catch (_) {
              // ignore storage errors
            }
            window.location.href = "/login"; // Adjust login route as needed
          }}
        >
          <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="22" x2="9" y2="12"></line>
          </svg>
          Logout
        </button>
      </div>
    </header>
  );
};

export default Header;
