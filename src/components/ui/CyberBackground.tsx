import React, { memo, useEffect, useRef } from 'react';
import { useGame } from '../../state/GameContext';

interface CyberBackgroundProps {
  danger?: boolean;
}

interface NetworkNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vy: number;
  drift: number;
  size: number;
  alpha: number;
  phase: number;
}

const CyberBackgroundInner: React.FC<CyberBackgroundProps> = ({ danger = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { state } = useGame();
  const reducedMotion = state.settings.reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId = 0;
    let isHidden = document.hidden;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const isMobile = width < 768;
    const nodeCount = isMobile ? 16 : 36;
    const maxDist = isMobile ? 115 : 138;
    const particleCount = isMobile ? 10 : 22;

    const nodes: NetworkNode[] = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: 1.0 + Math.random() * 1.25,
    }));

    const embers: EmberParticle[] = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 0.14 + Math.random() * 0.28,
      drift: (Math.random() - 0.5) * 0.16,
      size: 0.9 + Math.random() * 1.5,
      alpha: 0.14 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
    }));

    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(2.2, (now - lastTime) / 16.67);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const primary = danger ? '255, 59, 92' : '0, 240, 255';
      const secondary = danger ? '244, 86, 165' : '179, 102, 255';

      // Subtle rising cyber-data dust particles
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        if (!reducedMotion) {
          e.y -= e.vy * dt;
          e.x += (e.drift + Math.sin(now * 0.0006 + e.phase) * 0.08) * dt;
          if (e.y < -8) {
            e.y = height + 8;
            e.x = Math.random() * width;
          }
          if (e.x < -8) e.x = width + 8;
          if (e.x > width + 8) e.x = -8;
        }
        const twinkle = reducedMotion ? 1 : 0.72 + Math.sin(now * 0.0018 + e.phase) * 0.28;
        ctx.fillStyle = `rgba(${i % 2 === 0 ? primary : secondary}, ${(e.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lightweight neural constellation mesh
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!reducedMotion) {
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          if (Math.abs(dx) > maxDist) continue;
          const dy = a.y - b.y;
          if (Math.abs(dy) > maxDist) continue;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.13;
            ctx.strokeStyle = `rgba(${i % 3 === 0 ? secondary : primary}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = `rgba(${primary}, 0.34)`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion && !isHidden) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    const handleResize = () => {
      resizeCanvas();
      if (reducedMotion || isHidden) {
        renderFrame(performance.now());
      }
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (isHidden) {
        if (animId) {
          window.cancelAnimationFrame(animId);
          animId = 0;
        }
      } else if (!reducedMotion && !animId) {
        lastTime = performance.now();
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [danger, reducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Base deep gradient */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          background: danger
            ? 'radial-gradient(circle at 50% 10%, rgba(255, 59, 92, 0.16), transparent 48%), radial-gradient(circle at 80% 90%, rgba(179, 102, 255, 0.12), transparent 45%), #03060c'
            : 'radial-gradient(circle at 18% 14%, rgba(0, 240, 255, 0.11), transparent 44%), radial-gradient(circle at 82% 82%, rgba(179, 102, 255, 0.12), transparent 48%), #03060e',
        }}
      />

      {/* Tactical grid */}
      <div className={`absolute inset-0 ${danger ? 'cyber-grid-danger' : 'cyber-grid'}`} />

      {/* Restrained ambient network & drifting particle canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-85" />

      {/* Moving scan beam (CSS-disabled automatically in reduced-motion) */}
      <div
        className="scan-beam absolute inset-x-0 h-28"
        style={{
          background: danger
            ? 'linear-gradient(to bottom, transparent, rgba(255, 59, 92, 0.08), transparent)'
            : 'linear-gradient(to bottom, transparent, rgba(0, 240, 255, 0.06), transparent)',
        }}
      />

      {/* Scanlines */}
      <div className="scanlines absolute inset-0" />

      {/* Soft vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 50%, transparent 54%, rgba(2, 4, 10, 0.72) 100%)',
        }}
      />
    </div>
  );
};

export const CyberBackground = memo(CyberBackgroundInner);
