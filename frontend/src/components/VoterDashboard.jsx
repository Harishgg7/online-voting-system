import React from 'react';

// This component displays the user's information.
// It receives the 'user' object as a prop to make it reusable.

const VoterDashboard = ({ user }) => {
  // FIX: Added a guard clause. If the user prop isn't passed,
  // the component won't try to render and cause a crash.
  if (!user) {
    return null; // or return a loading indicator
  }

  const voteStatusClass = user.hasVoted ? 'text-red-400' : 'text-green-400';
  const voteStatusText = user.hasVoted ? 'Voted' : 'Not Voted';
  const buttonDisabled = user.hasVoted;
  const buttonText = user.hasVoted ? 'Already Voted' : 'Proceed to Vote';

  // In a real app, this button would trigger navigation to the vote page
  const handleProceedToVote = () => {
    if (!user.hasVoted) {
      // This will be replaced with React Router navigation later
      console.log("Navigating to the voting page!"); 
    }
  };

  return (
    <section id="voter-dashboard" className="p-8 min-h-screen flex items-center justify-center bg-slate-900">
      <div className="max-w-4xl w-full">
        <h2 className="text-4xl font-bold text-center mb-10 text-white">Voter Dashboard</h2>
        <div className="bg-slate-800 p-8 rounded-lg shadow-lg grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2">
            <h3 className="text-2xl font-bold mb-4 text-white">{user.name}</h3>
            <div className="space-y-2 text-slate-300">
              <p><strong>Voter ID:</strong> {user.voterId}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Phone:</strong> {user.phone}</p>
              <p><strong>Voting Status:</strong> <span className={`${voteStatusClass} font-semibold`}>{voteStatusText}</span></p>
            </div>
          </div>
          <div className="flex items-center justify-center md:justify-end">
            <button
              onClick={handleProceedToVote}
              disabled={buttonDisabled}
              className="bg-blue-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-blue-700 transition disabled:bg-slate-600 disabled:cursor-not-allowed w-full md:w-auto"
            >
              {buttonText}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default VoterDashboard;

