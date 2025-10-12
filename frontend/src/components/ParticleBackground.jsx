    import { useEffect, useRef } from "react";

    export default function ParticleBackground() {
      const canvasRef = useRef(null);

      useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        let particles = [];
        const mouse = { x: null, y: null, radius: 150 };
        let animationFrameId;

        const resizeCanvas = () => {
          canvas.width = window.innerWidth;
          canvas.height = window.innerHeight;
          initParticles();
        };

        const handleMouseMove = (e) => {
          mouse.x = e.x;
          mouse.y = e.y;
        };

        window.addEventListener("resize", resizeCanvas);
        window.addEventListener("mousemove", handleMouseMove);

        class Particle {
          constructor(x, y, dx, dy, size) {
            this.x = x; this.y = y; this.dx = dx; this.dy = dy; this.size = size;
          }
          draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.5)";
            ctx.fill();
          }
          update() {
            if (this.x > canvas.width || this.x < 0) this.dx = -this.dx;
            if (this.y > canvas.height || this.y < 0) this.dy = -this.dy;

            const mdx = mouse.x - this.x;
            const mdy = mouse.y - this.y;
            const distance = Math.sqrt(mdx * mdx + mdy * mdy);
            if (distance < mouse.radius + this.size) {
              if (mouse.x < this.x && this.x < canvas.width - this.size * 10) this.x += 3;
              if (mouse.x > this.x && this.x > this.size * 10) this.x -= 3;
              if (mouse.y < this.y && this.y < canvas.height - this.size * 10) this.y += 3;
              if (mouse.y > this.y && this.y > this.size * 10) this.y -= 3;
            }

            this.x += this.dx;
            this.y += this.dy;
            this.draw();
          }
        }

        const initParticles = () => {
          particles = [];
          const numberOfParticles = (canvas.width * canvas.height) / 9000;
          for (let i = 0; i < numberOfParticles; i++) {
            const size = Math.random() * 2 + 1;
            const x = Math.random() * canvas.width;
            const y = Math.random() * canvas.height;
            const dx = Math.random() * 0.4 - 0.2;
            const dy = Math.random() * 0.4 - 0.2;
            particles.push(new Particle(x, y, dx, dy, size));
          }
        };

        const connectParticles = () => {
          for (let a = 0; a < particles.length; a++) {
            for (let b = a; b < particles.length; b++) {
              const distance = (particles[a].x - particles[b].x) ** 2 + (particles[a].y - particles[b].y) ** 2;
              if (distance < (canvas.width / 7) * (canvas.height / 7)) {
                const opacity = 1 - distance / 20000;
                ctx.strokeStyle = `rgba(255,255,255,${opacity})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(particles[a].x, particles[a].y);
                ctx.lineTo(particles[b].x, particles[b].y);
                ctx.stroke();
              }
            }
          }
        };

        const animate = () => {
          animationFrameId = requestAnimationFrame(animate);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          particles.forEach((p) => p.update());
          connectParticles();
        };

        resizeCanvas();
        animate();

        return () => {
          window.removeEventListener("resize", resizeCanvas);
          window.removeEventListener("mousemove", handleMouseMove);
          cancelAnimationFrame(animationFrameId);
        };
      }, []);

      return <canvas ref={canvasRef} id="particle-canvas" className="fixed top-0 left-0 w-full h-full z-0"></canvas>;
    }
    
