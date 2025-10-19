import React, { useState, useEffect } from 'react';
import IrisMovementVerifier from './IrisMovementVerifier'; // Import the iris verifier component

const Modal = ({ state, selectedCandidate, onAction }) => {
  if (state === 'closed') return null;

  const modalContent = {
    confirm: (
      <>
        <h3 className="text-2xl font-bold mb-4">Confirm Your Selection</h3>
        <p className="text-slate-300 mb-8">You have selected <span className="font-bold text-yellow-400">{selectedCandidate?.name}</span>. Are you sure?</p>
        <div className="flex justify-center gap-4">
          <button onClick={() => onAction('close')} className="px-8 py-2 bg-slate-600 rounded-lg hover:bg-slate-700">Cancel</button>
          <button onClick={() => onAction('verify')} className="px-8 py-2 bg-green-600 rounded-lg hover:bg-green-700">Confirm & Verify</button>
        </div>
      </>
    ),
    verifying: (
      <IrisMovementVerifier onVerified={() => onAction('verified')} />
    ),
    casting: (
      <>
        <div className="animate-pulse text-center">
          <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" className="text-5xl mx-auto mb-4 text-yellow-400" xmlns="http://www.w3.org/2000/svg"><path d="M10 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6"></path><path d="M14 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"></path><path d="M22 12A10 10 0 0 0 12 2"></path><path d="M22 12h-4"></path></svg>
          <h3 className="text-2xl font-bold mb-2">Casting Vote</h3>
          <p className="text-slate-300">Securing your vote on the blockchain...</p>
        </div>
      </>
    ),
    success: (
      <div className="text-center">
        <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 24 24" className="text-5xl mx-auto mb-4 text-green-500" xmlns="http://www.w3.org/2000/svg"><path d="M12,2C6.486,2,2,6.486,2,12s4.486,10,10,10s10-4.486,10-10S17.514,2,12,2z M10.999,17l-4-4l1.414-1.414L10.999,14.172l5.586-5.586L18,10L10.999,17z"></path></svg>
        <h3 className="text-2xl font-bold mb-2">Vote Cast Successfully!</h3>
        <p className="text-slate-300">Thank you for participating.</p>
      </div>
    )
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50">
      <div className="bg-slate-800 p-8 rounded-lg shadow-2xl w-full max-w-lg text-center transition-all duration-300">
        {modalContent[state]}
      </div>
    </div>
  );
};


const VotePage = ({ onNavigate }) => {
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [modalState, setModalState] = useState('closed');

  useEffect(() => {
    // Fetch candidates from backend API
    fetch("http://localhost:8000/candidates")
      .then(res => res.json())
      .then(data => setCandidates(data))
      .catch(() => {
        setCandidates([]);
      });
  }, []);

  const selectedCandidate = candidates.find(c => c.id === selectedCandidateId);

  const handleModalAction = (action) => {
    if (action === 'close') {
      setModalState('closed');
    }
    if (action === 'verify') {
      setModalState('verifying');
    }
    if (action === 'verified') {
      // Mark liveness as verified locally; can be used by future backend updates
      try {
        window.localStorage.setItem('livenessVerified', 'true');
      } catch (_) {
        // ignore storage errors
      }
      setModalState('casting');
      setTimeout(() => {
        castVote();
      }, 3000); // delay to simulate casting process
    }
  };


  const castVote = () => {
    const aadhaar = window.localStorage.getItem("aadhaar");
    const livenessVerified = window.localStorage.getItem('livenessVerified') === 'true';
    if (!livenessVerified) {
      alert("Please complete iris verification before casting your vote.");
      setModalState('closed');
      return;
    }
    if (!aadhaar || !selectedCandidateId) {
      alert("Invalid Aadhaar or no candidate selected.");
      setModalState('closed');
      return;
    }

    fetch("http://localhost:8000/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aadhaar, candidate_id: selectedCandidateId }),
    })
      .then(async (res) => {
        if (res.ok) {
          setModalState('success');
          setHasVoted(true);
          // Clear liveness flag after successful vote
          try {
            window.localStorage.removeItem('livenessVerified');
          } catch (_) {
            // ignore storage errors
          }
          // After a brief success state, navigate to homepage
          setTimeout(() => {
            if (onNavigate) {
              onNavigate('home');
            }
          }, 2000);
        } else {
          const data = await res.json();
          alert(data.detail || "Failed to cast vote");
          setModalState('closed');
        }
      })
      .catch(() => {
        alert("Network error casting vote");
        setModalState('closed');
      });
  };

  const renderActionPanel = () => {
    if (hasVoted) {
      return (
        <div className="text-center text-slate-400">
          <p>Your vote has been cast. Thank you.</p>
        </div>
      );
    }
    if (!selectedCandidate) {
      return (
        <div className="text-center text-slate-500">
          <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" className="text-6xl mx-auto mb-4" xmlns="http://www.w3.org/2000/svg"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          <p>Please select a candidate from the list.</p>
        </div>
      );
    }
    return (
      <div className="text-center">
        <p className="mb-4 text-white">You have selected:</p>
        <img src={selectedCandidate.photo_url} alt={selectedCandidate.name} className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-blue-500" />
        <h3 className="text-2xl font-bold text-white">{selectedCandidate.name}</h3>
        <p className="text-slate-400 mb-8">{selectedCandidate.party}</p>
        <button onClick={() => setModalState('confirm')} className="w-full py-3 bg-green-600 rounded-lg text-lg font-semibold hover:bg-green-700 transition">
          Proceed to Verification
        </button>
      </div>
    );
  };

  return (
    <>
      <Modal state={modalState} selectedCandidate={selectedCandidate} onAction={handleModalAction} />
      <main className="bg-slate-900 min-h-screen p-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {/* Left Panel: Candidate List */}
          <div className="md:col-span-2 bg-slate-800 p-6 rounded-lg shadow-lg">
            <h2 className="text-2xl font-semibold mb-6 border-b border-slate-700 pb-4 text-white">
              {hasVoted ? "Thank You For Voting" : "National Election 2025: Select Your Candidate"}
            </h2>
            {hasVoted ? (
              <div className="text-center py-16">
                <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 24 24" className="text-green-500 text-6xl mx-auto mb-4" xmlns="http://www.w3.org/2000/svg"><path d="M12,2C6.486,2,2,6.486,2,12s4.486,10,10,10s10-4.486,10-10S17.514,2,12,2z M10.999,17l-4-4l1.414-1.414L10.999,14.172l5.586-5.586L18,10L10.999,17z"></path></svg>
                <p className="text-xl text-slate-300">Your vote has been securely cast on the blockchain.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {candidates.map(candidate => {
                  const isSelected = selectedCandidateId === candidate.id;
                  return (
                    <label key={candidate.id} className={`flex items-center p-4 rounded-lg border-2 transition cursor-pointer ${isSelected ? "bg-blue-900 border-blue-500" : "bg-slate-700 border-transparent hover:border-slate-500"}`}>
                      <input type="radio" name="candidate" className="h-6 w-6 mr-6" checked={isSelected} onChange={() => setSelectedCandidateId(candidate.id)} />
                      <img src={candidate.photo_url} alt={candidate.name} className="w-16 h-16 rounded-full" />
                      <div className="ml-4 flex-grow">
                        <p className="text-lg font-bold text-white">{candidate.name}</p>
                        <p className="text-slate-400">{candidate.party}</p>
                      </div>
                      <img src={candidate.symbol_url} alt={`${candidate.party} symbol`} className="w-12 h-12" />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
          {/* Right Panel: Action Panel */}
          <div className="bg-slate-800 p-6 rounded-lg shadow-lg flex flex-col justify-center items-center">
            {renderActionPanel()}
          </div>
        </div>
      </main>
    </>
  );
};

export default VotePage;
