import React, { useState } from 'react';

// This component manages the state for the flipping cards.
// It maps over the 'parties' array (passed as a prop) to display them.

const PartyCards = ({ parties }) => {
  // FIX: Added a guard clause. If the parties prop isn't a valid array,
  // the component won't try to render and cause a crash.
  if (!parties || !Array.isArray(parties)) {
    return null; // or return a loading indicator
  }

  const [flippedCard, setFlippedCard] = useState(null);

  const handleCardClick = (index) => {
    setFlippedCard(flippedCard === index ? null : index);
  };

  return (
    <section id="party-details" className="p-8 min-h-screen flex flex-col items-center justify-center bg-slate-900">
      <h2 className="text-4xl font-bold text-center mb-10 text-white">Participating Parties (State Election)</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 w-full max-w-7xl">
        {parties.map((party, index) => (
          <div
            key={party.name}
            className="flip-card h-64 cursor-pointer"
            onClick={() => handleCardClick(index)}
          >
            <div className={`flip-card-inner ${flippedCard === index ? 'flipped' : ''}`}>
              <div className="flip-card-front bg-slate-800 p-6 flex flex-col items-center justify-center text-center shadow-lg text-white">
                <img src={party.symbol} alt={`${party.name} Symbol`} className="w-20 h-20 mb-4 rounded-full bg-slate-200 p-1" />
                <h3 className="text-xl font-bold">{party.name}</h3>
                <p className="text-sm text-slate-400 mt-2">(Click to learn more)</p>
              </div>
              <div className="flip-card-back bg-slate-700 p-6 flex flex-col justify-center text-white">
                <h4 className="text-lg font-bold mb-2">{party.name}</h4>
                <p className="text-sm text-slate-300 mb-2"><strong>History:</strong> {party.history}</p>
                <p className="text-sm text-slate-300"><strong>Agenda:</strong> {party.agenda}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default PartyCards;

