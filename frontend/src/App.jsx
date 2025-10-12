import ParticleBackground from "./components/ParticleBackground";
import BlockchainCanvas from "./components/BlockchainCanvas";
import LoginForm from "./components/LoginForm";

function App() {
  return (
    <div className="relative min-h-screen bg-gray-900 font-sans">
      {/* Particle background */}
      <ParticleBackground />

      <div className="relative z-10 flex items-center justify-center min-h-screen p-6">
        <div className="max-w-md w-full rounded-2xl shadow-2xl bg-gray-800 relative overflow-hidden">
          {/* Blockchain animation behind form */}
          <BlockchainCanvas />

          {/* Login Form */}
          <div className="p-8 relative z-10">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
