import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function BlockchainCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    // --- Scene, Camera, and Renderer Setup ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 50;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true, // Make canvas background transparent
    });
    renderer.setSize(window.innerWidth, window.innerHeight);

    const mouse = new THREE.Vector2(); // To store mouse coordinates

    // --- Create 3D Cubes ---
    const cubes = [];
    const cubeCount = 40;
    const spacing = 40;

    for (let i = 0; i < cubeCount; i++) {
      const geometry = new THREE.BoxGeometry(4, 4, 4);
      // Material for the cube edges (wireframe)
      const material = new THREE.MeshBasicMaterial({
        color: 0x3b82f6, // Blue color
        wireframe: true,
        transparent: true,
        opacity: 0.3,
      });
      const cube = new THREE.Mesh(geometry, material);

      // Add a glowing sphere inside each cube
      const sphereGeo = new THREE.SphereGeometry(1, 16, 16);
      const sphereMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.5,
      });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      cube.add(sphere);

      // Give each cube a random position and velocity
      cube.position.set(
        (Math.random() - 0.5) * spacing * 3,
        (Math.random() - 0.5) * spacing * 2,
        (Math.random() - 0.5) * spacing * 3
      );
      cube.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02
      );
      cubes.push(cube);
      scene.add(cube);
    }

    // --- Create Lines to Connect Cubes ---
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x475569, // Grayish-blue
      transparent: true,
      opacity: 0.2,
    });
    const lineGeometry = new THREE.BufferGeometry();
    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    // --- Event Handlers ---
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    const handleMouseMove = (event) => {
      // Normalize mouse position from -1 to 1
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);

    // --- Animation Loop ---
    let animationId;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      const linePositions = [];
      const mouse3D = new THREE.Vector3(mouse.x * 25, mouse.y * 25, 0);

      cubes.forEach((cube, i) => {
        // Move and rotate cube
        cube.position.add(cube.velocity);
        cube.rotation.x += 0.001;
        cube.rotation.y += 0.001;

        // Mouse interaction: push cubes away from cursor
        const distanceToMouse = cube.position.distanceTo(mouse3D);
        if (distanceToMouse < 15) {
          const repulsion = new THREE.Vector3()
            .subVectors(cube.position, mouse3D)
            .normalize()
            .multiplyScalar(0.1);
          cube.position.add(repulsion);
        }

        // Boundary checks to keep cubes on screen
        if (Math.abs(cube.position.x) > 70) cube.velocity.x *= -1;
        if (Math.abs(cube.position.y) > 50) cube.velocity.y *= -1;
        if (Math.abs(cube.position.z) > 70) cube.velocity.z *= -1;

        // Check for connections to other cubes
        for (let j = i + 1; j < cubes.length; j++) {
          const otherCube = cubes[j];
          if (cube.position.distanceTo(otherCube.position) < 25) {
            linePositions.push(
              cube.position.x, cube.position.y, cube.position.z,
              otherCube.position.x, otherCube.position.y, otherCube.position.z
            );
          }
        }
      });
      
      // Update the lines geometry
      lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      
      renderer.render(scene, camera);
    };

    animate();

    // --- Cleanup ---
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animationId);
      // Clean up Three.js objects to prevent memory leaks
      scene.children.forEach(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed top-0 left-0 w-full h-full z-0"
    ></canvas>
  );
}
