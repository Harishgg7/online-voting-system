import React from 'react';

const Header = () => {
  return (
    <header className="bg-slate-800/80 backdrop-blur-sm p-4 flex justify-between items-center shadow-md sticky top-0 z-40">
      <h1 className="text-xl font-bold">Secure Voting Portal</h1>
      <nav className="hidden md:flex items-center gap-2">
        <button className="nav-link px-4 py-2 rounded-lg bg-blue-600 text-white transition">Home</button>
        <button className="nav-link px-4 py-2 rounded-lg hover:bg-slate-700 transition">Vote</button>
        <button className="nav-link px-4 py-2 rounded-lg hover:bg-slate-700 transition">About</button>
      </nav>
      <div className="flex items-center gap-4">
        <span>Welcome, Harish G</span>
        <button className="flex items-center gap-2 px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700 transition">
          <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
          Logout
        </button>
      </div>
    </header>
  );
};

export default Header;

