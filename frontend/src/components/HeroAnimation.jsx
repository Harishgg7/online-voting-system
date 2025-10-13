import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// This component is specifically for the hero section animation on the homepage.
// It uses useEffect to initialize the scene and start the animation loop.

const HeroAnimation = () => {
    const mountRef = useRef(null);

    useEffect(() => {
        // --- UTILITY FUNCTIONS TO CREATE TEXTURES ---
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
            ctx.arc(32, 28, 12, Math.PI, 0); ctx.stroke();
            ctx.fillStyle = '#6b7280'; ctx.fillRect(16, 28, 32, 24);
            ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 2; ctx.strokeRect(16, 28, 32, 24);
            return new THREE.CanvasTexture(canvas);
        };

        // --- THREE.JS INITIALIZATION ---
        const mount = mountRef.current;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, mount.clientWidth / mount.clientHeight, 0.1, 1000);
        camera.position.z = 8;
        
        const renderer = new THREE.WebGLRenderer({ canvas: mount, alpha: true });
        renderer.setSize(mount.clientWidth, mount.clientHeight);

        const mainBlock = new THREE.Mesh(
            new THREE.BoxGeometry(4.5, 4.5, 4.5),
            new THREE.MeshStandardMaterial({
                map: createBlockTexture(), metalness: 0.7, roughness: 0.3, emissive: 0x3b82f6, emissiveIntensity: 0.2
            })
        );
        scene.add(mainBlock);

        const orbitingLocks = [];
        const lockTexture = createLockSpriteTexture();
        const spriteMaterial = new THREE.SpriteMaterial({ map: lockTexture });
        for (let i = 0; i < 8; i++) {
            const sprite = new THREE.Sprite(spriteMaterial);
            sprite.scale.set(0.7, 0.7, 0.7);
            const pivot = new THREE.Object3D(); scene.add(pivot); pivot.add(sprite);
            const radius = 4 + Math.random(), angle = (i / 8) * Math.PI * 2, yPos = (Math.random() - 0.5) * 4;
            sprite.position.set(Math.cos(angle) * radius, yPos, Math.sin(angle) * radius);
            pivot.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
            orbitingLocks.push({ pivot });
        }
        
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.7); scene.add(ambientLight);
        const pointLight = new THREE.PointLight(0xffffff, 0.8); pointLight.position.set(5, 10, 10); scene.add(pointLight);

        // --- INTERACTIVITY AND RESIZING ---
        let isMouseDown = false;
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
        mount.addEventListener('mousedown', onMouseDown);
        mount.addEventListener('mouseup', onMouseUp);
        mount.addEventListener('mouseleave', onMouseUp);
        mount.addEventListener('mousemove', onMouseMove);

        const handleResize = () => {
            camera.aspect = mount.clientWidth / mount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(mount.clientWidth, mount.clientHeight);
        };
        window.addEventListener('resize', handleResize);

        // --- ANIMATION LOOP ---
        let animationId;
        const animate = () => {
            animationId = requestAnimationFrame(animate);
            if (!isMouseDown) {
                mainBlock.rotation.y += 0.002;
                mainBlock.rotation.x += 0.0005;
            }
            orbitingLocks.forEach((lock, i) => {
                lock.pivot.rotation.y += 0.005 * (i % 2 === 0 ? 1 : -1.5);
            });
            renderer.render(scene, camera);
        };
        animate();

        // --- CLEANUP FUNCTION ---
        return () => {
            window.removeEventListener('resize', handleResize);
            mount.removeEventListener('mousedown', onMouseDown);
            mount.removeEventListener('mouseup', onMouseUp);
            mount.removeEventListener('mouseleave', onMouseUp);
            mount.removeEventListener('mousemove', onMouseMove);
            cancelAnimationFrame(animationId);
        };
    }, []);

    return <canvas ref={mountRef} className="w-full h-full" />;
};

export default HeroAnimation;

