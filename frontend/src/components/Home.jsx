import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';

// In a multi-file project, these components would be in their own files.
// To fix the compilation error in this environment, we are defining them here.

// --- Component 1: HeroAnimation ---
const HeroAnimation = () => {
    const mountRef = useRef(null);

    useEffect(() => {
        if (!mountRef.current) return;

        let scene, camera, renderer, mainBlock, isMouseDown = false, orbitingLocks = [];
        const container = mountRef.current;

        // Function to create the texture for the main block
        const createBlockTexture = () => {
            const canvas = document.createElement('canvas');
            const size = 512;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#020617';
            ctx.fillRect(0, 0, size, size);
            ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
            ctx.lineWidth = 1;
            for (let i = 0; i < size; i += 20) {
                ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
            }
            ctx.fillStyle = 'rgba(59, 130, 246, 0.8)';
            ctx.font = '16px monospace';
            const lockIcon = "🔒";
            for (let i = 0; i < 40; i++) {
                const x = Math.random() * size;
                const y = Math.random() * size;
                if (Math.random() > 0.8) { ctx.fillText(lockIcon, x, y); }
                else { ctx.fillText(Math.random() > 0.5 ? '1' : '0', x, y); }
            }
            return new THREE.CanvasTexture(canvas);
        };

        // Function to create the lock sprite texture
        const createLockSpriteTexture = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.arc(32, 28, 12, Math.PI, 0); ctx.stroke();
            ctx.fillStyle = '#6b7280'; ctx.fillRect(16, 28, 32, 24);
            ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 2; ctx.strokeRect(16, 28, 32, 24);
            return new THREE.CanvasTexture(canvas);
        };

        const init = () => {
            scene = new THREE.Scene();
            camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
            camera.position.z = 8;

            renderer = new THREE.WebGLRenderer({ alpha: true });
            renderer.setSize(container.clientWidth, container.clientHeight);
            container.appendChild(renderer.domElement);

            const blockTexture = createBlockTexture();
            const blockMaterial = new THREE.MeshStandardMaterial({ map: blockTexture, metalness: 0.7, roughness: 0.3, emissive: 0x3b82f6, emissiveIntensity: 0.2 });
            const blockGeometry = new THREE.BoxGeometry(4.5, 4.5, 4.5);
            mainBlock = new THREE.Mesh(blockGeometry, blockMaterial);
            scene.add(mainBlock);

            const lockTexture = createLockSpriteTexture();
            const spriteMaterial = new THREE.SpriteMaterial({ map: lockTexture });
            for (let i = 0; i < 8; i++) {
                const sprite = new THREE.Sprite(spriteMaterial);
                sprite.scale.set(0.7, 0.7, 0.7);
                const pivot = new THREE.Object3D(); scene.add(pivot); pivot.add(sprite);
                const radius = 4 + Math.random(), angle = (i / 8) * Math.PI * 2, yPos = (Math.random() - 0.5) * 4;
                sprite.position.set(Math.cos(angle) * radius, yPos, Math.sin(angle) * radius);
                pivot.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
                orbitingLocks.push({ sprite, pivot });
            }

            const ambientLight = new THREE.AmbientLight(0xffffff, 0.7); scene.add(ambientLight);
            const pointLight = new THREE.PointLight(0xffffff, 0.8); pointLight.position.set(5, 10, 10); scene.add(pointLight);
        };

        let startX = 0, startY = 0;
        const onMouseDown = (e) => { isMouseDown = true; startX = e.clientX; startY = e.clientY; };
        const onMouseUp = () => { isMouseDown = false; };
        const onMouseMove = (e) => {
            if (isMouseDown) {
                mainBlock.rotation.y += (e.clientX - startX) * 0.005;
                mainBlock.rotation.x += (e.clientY - startY) * 0.005;
                startX = e.clientX; startY = e.clientY;
            }
        };

        const onResize = () => {
            if (!renderer || !camera || !container) return;
            camera.aspect = container.clientWidth / container.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.clientWidth, container.clientHeight);
        };

        const animate = () => {
            animationId = requestAnimationFrame(animate);
            if (!isMouseDown && mainBlock) {
                mainBlock.rotation.y += 0.002;
                mainBlock.rotation.x += 0.0005;
            }
            orbitingLocks.forEach((lock, i) => {
                lock.pivot.rotation.y += 0.005 * (i % 2 === 0 ? 1 : -1.5);
            });
            renderer.render(scene, camera);
        };

        init();
        animate();

        container.addEventListener('mousedown', onMouseDown);
        container.addEventListener('mouseup', onMouseUp);
        container.addEventListener('mouseleave', onMouseUp);
        container.addEventListener('mousemove', onMouseMove);
        window.addEventListener('resize', onResize);

        let animationId;
        return () => {
            cancelAnimationFrame(animationId);
            window.removeEventListener('resize', onResize);
            if (container && renderer.domElement) {
                container.removeChild(renderer.domElement);
            }
        };
    }, []);

    return <div ref={mountRef} className="w-full h-full" />;
};


// --- Component 2: VoterDashboard ---
const VoterDashboard = ({ user }) => {
  // If the user data is not yet loaded, display a placeholder.
  if (!user) {
    return (
      <section id="voter-dashboard" className="p-8 min-h-screen flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </section>
    );
  }

  // Once data is loaded, display the dashboard.
  const voteStatusClass = user.hasVoted ? 'text-red-400' : 'text-green-400';
  const voteStatusText = user.hasVoted ? 'Voted' : 'Not Voted';
  const buttonDisabled = user.hasVoted;
  const buttonText = user.hasVoted ? 'Already Voted' : 'Proceed to Vote';

  return (
    <section id="voter-dashboard" className="p-8 min-h-screen flex items-center justify-center">
      <div className="max-w-4xl w-full">
        <h2 className="text-4xl font-bold text-center mb-10 text-white">Voter Dashboard</h2>
        <div className="bg-slate-800 p-8 rounded-lg shadow-lg grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 text-white">
            <h3 className="text-2xl font-bold mb-4">{user.name}</h3>
            <div className="space-y-2 text-slate-300">
              <p><strong>Voter ID:</strong> {user.voterId}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Phone:</strong> {user.phone}</p>
              <p><strong>Voting Status:</strong> <span className={`${voteStatusClass} font-semibold`}>{voteStatusText}</span></p>
            </div>
          </div>
          <div className="flex items-center justify-center md:justify-end">
            <button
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


// --- Component 3: PartyCards ---
const PartyCards = ({ parties }) => {
    const [flippedCards, setFlippedCards] = useState([]);

    // If party data is not loaded, show a loading message.
    if (!parties || parties.length === 0) {
        return (
            <section id="party-details" className="p-8 min-h-screen flex flex-col items-center justify-center">
                <div className="text-white">Loading parties...</div>
            </section>
        );
    }
    
    const handleCardClick = (index) => {
        setFlippedCards(prev =>
            prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
        );
    };

    return (
        <section id="party-details" className="p-8 min-h-screen flex flex-col items-center justify-center">
            <h2 className="text-4xl font-bold text-center mb-10 text-white">Participating Parties (State Election)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 w-full max-w-7xl">
                {parties.map((party, index) => (
                    <div key={index} className="flip-card h-64" onClick={() => handleCardClick(index)}>
                        <div className={`flip-card-inner ${flippedCards.includes(index) ? 'flipped' : ''}`}>
                            {/* Front of the card */}
                            <div className="flip-card-front bg-slate-800 p-6 flex flex-col items-center justify-center text-center shadow-lg">
                                <img src={party.symbol} alt={`${party.name} Symbol`} className="w-20 h-20 mb-4 rounded-full" />
                                <h3 className="text-xl font-bold text-white">{party.name}</h3>
                                <p className="text-sm text-slate-400 mt-2">(Click to learn more)</p>
                            </div>
                            {/* Back of the card */}
                            <div className="flip-card-back bg-slate-700 p-6 flex flex-col justify-center">
                                <h4 className="text-lg font-bold mb-2 text-white">{party.name}</h4>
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


// --- Main Home Component ---
const Home = () => {
  const [user, setUser] = useState(null);
  const [parties, setParties] = useState([]);

  useEffect(() => {
    const mockUser = {
      name: 'Harish G', email: 'harish.g@email.com', phone: '+91 9876543210', voterId: 'XYZ1234567', hasVoted: false
    };
    const mockParties = [
      { name: 'Vikas Party', symbol: 'https://placehold.co/80x80/E2E8F0/4A5568?text=VP', history: 'Ruled for 5 years, focusing on infrastructure and development.', agenda: 'Promises to expand digital infrastructure and boost economic growth.' },
      { name: 'Lok Kalyan Dal', symbol: 'https://placehold.co/80x80/E2E8F0/4A5568?text=LKD', history: 'In opposition for the last term. Previously ruled for 10 years.', agenda: 'Focuses on social welfare programs, healthcare, and education reform.' },
      { name: 'Jan Shakti Morcha', symbol: 'https://placehold.co/80x80/E2E8F0/4A5568?text=JSM', history: 'A new coalition party formed 2 years ago.', agenda: 'Campaigns on anti-corruption, youth employment, and environmental issues.' },
      { name: 'Rashtriya Ekta Front', symbol: 'https://placehold.co/80x80/E2E8F0/4A5568?text=REF', history: 'An established party with a 20-year history in state politics.', agenda: 'Prioritizes agricultural support, state security, and traditional industries.' }
    ];
    setUser(mockUser);
    setParties(mockParties);
  }, []);

  return (
    <div className="bg-slate-900">
      <section className="grid grid-cols-1 md:grid-cols-2 items-center justify-center p-8 min-h-screen gap-8">
        <div className="text-center md:text-left max-w-2xl text-white">
          <h2 className="text-5xl md:text-6xl font-bold mb-4">A New Era of Secure & Transparent Voting</h2>
          <p className="text-slate-300 text-lg md:text-xl mb-8">Utilizing blockchain technology and multi-factor biometric authentication to ensure the integrity of every single vote.</p>
          <a href="#voter-dashboard" className="bg-blue-600 text-white px-10 py-4 rounded-lg text-xl font-semibold hover:bg-blue-700 transition-transform transform hover:scale-105 inline-block">
            Check Your Status
          </a>
        </div>
        <div className="w-full h-full min-h-[400px]">
          <HeroAnimation />
        </div>
      </section>
      <VoterDashboard user={user} />
      <PartyCards parties={parties} />
    </div>
  );
};

export default Home;

