import { useEffect, useRef } from "react";

export default function BlockchainCanvas() {
  const canvasRef = useRef(null);
  const blockSize = 20;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return; // Guard against null canvas
    const ctx = canvas.getContext("2d");
    let blocks = [];
    let animationFrameId;

    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (!container) return; // Guard against null parent
      canvas.width = container.offsetWidth;
      canvas.height = container.offsetHeight;
      initBlocks();
    };

    class Block {
      constructor(x, y) {
        this.x = x;
        this.y = y;
        this.highlight = 0;
      }
      draw() {
        if (this.highlight > 0) {
          ctx.fillStyle = `rgba(59,130,246,${this.highlight * 0.1})`;
          this.highlight--;
        } else {
          ctx.fillStyle = "rgba(255,255,255,0.05)";
        }
        ctx.fillRect(this.x * blockSize, this.y * blockSize, blockSize - 2, blockSize - 2);
      }
    }

    const initBlocks = () => {
      blocks = [];
      const cols = Math.ceil(canvas.width / blockSize);
      const rows = Math.ceil(canvas.height / blockSize);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          blocks.push(new Block(x, y));
        }
      }
    };

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      blocks.forEach((block) => block.draw());

      if (Math.random() < 0.1 && blocks.length > 0) {
        const index = Math.floor(Math.random() * blocks.length);
        blocks[index].highlight = 20;
      }
    };

    resizeCanvas();
    animate();

    window.addEventListener("resize", resizeCanvas);

    // Cleanup function
    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []); // Empty dependency array ensures this runs only once

  return (
    <canvas
      ref={canvasRef}
      id="blockchain-canvas"
      className="absolute top-0 left-0 w-full h-full z-0 opacity-15"
    ></canvas>
  );
}

