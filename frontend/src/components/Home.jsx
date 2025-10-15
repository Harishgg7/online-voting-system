import React, { useEffect, useState, useRef } from "react";
import * as THREE from "three";

// --- Hero Animation Component ---
const HeroAnimation = () => {
  // Your existing HeroAnimation implementation (unchanged)
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    let scene, camera, renderer, mainBlock, isMouseDown = false, orbitingLocks = [];
    const container = mountRef.current;
    let animationId;

    const createBlockTexture = () => {
      const canvas = document.createElement('canvas');
      const size = 512;
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)'; ctx.lineWidth = 1;
      for (let i = 0; i < size; i += 20) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(59, 130, 246, 0.8)'; ctx.font = '16px monospace';
      const lockIcon = "🔒";
      for (let i = 0; i < 40; i++) {
        const x = Math.random() * size; const y = Math.random() * size;
        if (Math.random() > 0.8) { ctx.fillText(lockIcon, x, y); }
        else { ctx.fillText(Math.random() > 0.5 ? '1' : '0', x, y); }
      }
      return new THREE.CanvasTexture(canvas);
    };

    const createLockSpriteTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64; canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 6; ctx.beginPath();
      ctx.arc(32, 28, 12, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#6b7280';
      ctx.fillRect(16, 28, 32, 24); ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 2;
      ctx.strokeRect(16, 28, 32, 24); return new THREE.CanvasTexture(canvas);
    };

    const init = () => {
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
      camera.position.z = 8;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);
      Object.assign(renderer.domElement.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none'
      });

      const blockMaterial = new THREE.MeshStandardMaterial({ map: createBlockTexture(), metalness: 0.7, roughness: 0.3, emissive: 0x3b82f6, emissiveIntensity: 0.2 });
      mainBlock = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.5, 4.5), blockMaterial);
      scene.add(mainBlock);

      const spriteMaterial = new THREE.SpriteMaterial({ map: createLockSpriteTexture() });
      for (let i = 0; i < 8; i++) {
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(0.7, 0.7, 0.7);
        const pivot = new THREE.Object3D();
        scene.add(pivot); pivot.add(sprite);
        const radius = 4 + Math.random(), angle = (i / 8) * Math.PI * 2, yPos = (Math.random() - 0.5) * 4;
        sprite.position.set(Math.cos(angle) * radius, yPos, Math.sin(angle) * radius);
        pivot.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        orbitingLocks.push({ pivot });
      }

      scene.add(new THREE.AmbientLight(0xffffff, 0.6));
      const pointLight = new THREE.PointLight(0xffffff, 0.8);
      pointLight.position.set(5, 10, 10); scene.add(pointLight);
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
        mainBlock.rotation.y += 0.0012;
        mainBlock.rotation.x += 0.0003;
      }
      orbitingLocks.forEach((lock, i) => { lock.pivot.rotation.y += 0.003 * (i % 2 === 0 ? 1 : -1.5); });
      renderer.render(scene, camera);
    };

    init();
    animate();

    container.addEventListener('mousedown', onMouseDown);
    container.addEventListener('mouseup', onMouseUp);
    container.addEventListener('mouseleave', onMouseUp);
    container.addEventListener('mousemove', onMouseMove);
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', onResize);
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return <div ref={mountRef} className="relative w-full h-full min-h-[560px] md:min-h-[640px] cursor-grab active:cursor-grabbing" />;
};

// --- Voter Dashboard ---
const VoterDashboard = ({ user, onNavigate }) => {
  if (!user)
    return <div className="p-8 min-h-screen flex items-center justify-center">Loading...</div>;

  const voteStatusClass = user.hasVoted ? "text-red-400" : "text-green-400";
  const voteStatusText = user.hasVoted ? "Voted" : "Not Voted";
  const buttonDisabled = user.hasVoted;
  const buttonText = user.hasVoted ? "Already Voted" : "Proceed to Vote";

  const handleProceedToVote = () => {
    if (!buttonDisabled) {
      onNavigate("vote");
    }
  };

  return (
    <section id="voter-dashboard" className="px-8 py-20 flex items-center justify-center">
      <div className="max-w-4xl w-full">
        <h2 className="text-4xl font-bold text-center mb-10 scroll-animate">Voter Dashboard</h2>
        <div className="bg-slate-800 p-8 rounded-lg shadow-lg grid grid-cols-1 md:grid-cols-3 gap-6 items-center scroll-animate delay-1">
          <div className="md:col-span-2">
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
              onClick={handleProceedToVote}
            >
              {buttonText}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

// --- Party Cards ---
const PartyCards = ({ parties }) => {
  const [flippedCards, setFlippedCards] = React.useState([]);
  if (!parties || parties.length === 0)
    return <div className="p-8 min-h-screen flex items-center justify-center">Loading parties...</div>;

  const handleCardClick = (index) => {
    setFlippedCards(prev => prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]);
  };

  return (
    <section id="party-details" className="px-8 py-20 flex flex-col items-center justify-center">
      <h2 className="text-4xl font-bold text-center mb-10 scroll-animate">Participating Parties</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 w-full max-w-7xl">
        {parties.map((party, index) => (
          <div key={index} className="flip-card h-64 scroll-animate" onClick={() => handleCardClick(index)}>
            <div className={`flip-card-inner ${flippedCards.includes(index) ? "flipped" : ""}`}>
              <div className="flip-card-front bg-slate-800 p-6 flex flex-col items-center justify-center text-center shadow-lg">
                <img src={party.symbol} alt={`${party.name} Symbol`} className="w-20 h-20 mb-4 rounded-full" />
                <h3 className="text-xl font-bold">{party.name}</h3>
                <p className="text-sm text-slate-400 mt-2">(Click to learn more)</p>
              </div>
              <div className="flip-card-back bg-slate-700 p-6 flex flex-col justify-center">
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

// --- Main Home Component ---
const Home = ({ onNavigate }) => {
  const [user, setUser] = React.useState(null);
  const [parties, setParties] = React.useState([]);

  React.useEffect(() => {
    const aadhaar = window.localStorage.getItem("aadhaar");

    if (aadhaar) {
      fetch(`http://localhost:8000/dashboard?aadhaar=${aadhaar}`)
        .then(res => res.json())
        .then(data => {
          setUser({
            name: data.name,
            email: data.email,
            phone: data.phone,
            voterId: data.voter_id,
            hasVoted: data.voting_status === "Voted"
          });
        }).catch(() => setUser(null));
    }

    fetch("http://localhost:8000/parties")
      .then(res => res.json())
      .then(data => setParties(
        data.map(p => ({
          name: p.name,
          symbol: p.symbol_url,
          history: p.history,
          agenda: p.agenda
        }))
      ));
  }, []);

  // Scroll-triggered reveal effects unchanged
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 }
    );
    const elements = document.querySelectorAll('.scroll-animate');
    elements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const elements = Array.from(document.querySelectorAll('.scroll-animate'));
    const revealInView = () => {
      elements.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.9) {
          el.classList.add('visible');
        }
      });
    };
    revealInView();
    window.addEventListener('scroll', revealInView, { passive: true });
    window.addEventListener('resize', revealInView);
    return () => {
      window.removeEventListener('scroll', revealInView);
      window.removeEventListener('resize', revealInView);
    };
  }, [parties]);

  return (
    <main className="bg-slate-900">
      <section className="grid grid-cols-1 md:grid-cols-2 items-center justify-center p-8 min-h-screen gap-8">
        {/* Column 1: Hero Text */}
        <div className="text-center md:text-left max-w-2xl">
          <h2 className="text-5xl md:text-6xl font-bold mb-4 scroll-animate">
            A New Era of Secure & Transparent Voting
          </h2>
          <p className="text-slate-300 text-lg md:text-xl mb-8 scroll-animate delay-1">
            Utilizing blockchain technology and multi-factor biometric authentication to ensure the integrity of every single vote.
          </p>
          <a
            href="#voter-dashboard"
            className="bg-blue-600 text-white px-10 py-4 rounded-lg text-xl font-semibold hover:bg-blue-700 transition-transform transform hover:scale-105 inline-block scroll-animate delay-2"
          >
            Check Your Status
          </a>
        </div>
        {/* Column 2: 3D Animation */}
        <div className="relative w-full h-full min-h-[500px] md:min-h-[640px]">
          <HeroAnimation />
        </div>
      </section>

      <VoterDashboard user={user} onNavigate={onNavigate} />
      <PartyCards parties={parties} />
    </main>
  );
};

export default Home;
