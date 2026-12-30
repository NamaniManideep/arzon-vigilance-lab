import { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  depth: number;
  hue: 'sky' | 'emerald' | 'slate';
}

const HELIX_RUNGS = 30;

/**
 * Clean, centered pharmaceutical ambient backdrop:
 * - Soft drifting molecular constellation canvas with subtle bonds & scroll parallax
 * - One graceful, subtle DNA double-helix flowing behind the center of the page
 *   (no distracting side rails on the left or right edges).
 */
export function PharmaMotionBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollProgressRef = useRef(0);
  const [scrollState, setScrollState] = useState({ y: 0, progress: 0 });

  useEffect(() => {
    let rafId = 0;
    let ticking = false;

    const updateScroll = () => {
      const y = window.scrollY || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / max));
      scrollProgressRef.current = progress;
      setScrollState({ y, progress });
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const count = Math.min(62, Math.max(32, Math.floor((width * height) / 24000)));
    const hues: Particle['hue'][] = ['sky', 'sky', 'emerald', 'slate'];
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.18 - 0.03,
      r: 1.2 + Math.random() * 2.1,
      depth: 0.4 + Math.random() * 1.0,
      hue: hues[i % hues.length],
    }));

    let rafId = 0;

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const scrollOffset = scrollProgressRef.current * 260;

      // Soft ambient sky & emerald depth glow
      const g1 = ctx.createRadialGradient(
        width * 0.22,
        height * 0.24 - (scrollOffset % 360) * 0.12,
        20,
        width * 0.22,
        height * 0.24 - (scrollOffset % 360) * 0.12,
        width * 0.48
      );
      g1.addColorStop(0, 'rgba(56, 189, 248, 0.09)');
      g1.addColorStop(1, 'rgba(15, 17, 20, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const g2 = ctx.createRadialGradient(
        width * 0.78,
        height * 0.76,
        20,
        width * 0.78,
        height * 0.76,
        width * 0.44
      );
      g2.addColorStop(0, 'rgba(16, 185, 129, 0.08)');
      g2.addColorStop(1, 'rgba(15, 17, 20, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      const projected = particles.map((p) => {
        if (animate) {
          p.x += p.vx * p.depth;
          p.y += p.vy * p.depth;
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;
        }
        const py = ((p.y - scrollOffset * p.depth) % height + height) % height;
        return { p, x: p.x, y: py };
      });

      const maxDist = 150;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.16;
            ctx.strokeStyle =
              a.p.hue === 'emerald' || b.p.hue === 'emerald'
                ? `rgba(52, 211, 153, ${alpha})`
                : `rgba(56, 189, 248, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const { p, x, y } of projected) {
        ctx.fillStyle =
          p.hue === 'emerald'
            ? 'rgba(52, 211, 153, 0.5)'
            : p.hue === 'sky'
            ? 'rgba(125, 211, 252, 0.52)'
            : 'rgba(148, 163, 184, 0.3)';
        ctx.beginPath();
        ctx.arc(x, y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animate) {
        rafId = window.requestAnimationFrame(() => drawFrame(true));
      }
    };

    drawFrame(!reducedMotion);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Centered, gentle scroll-linked DNA Double-Helix flowing behind page middle only
  const phaseShift = scrollState.y * 0.0065;
  const height = 980;
  const cx = 220;
  const amp = 112;

  const strandA: string[] = [];
  const strandB: string[] = [];
  const rungs: Array<{
    i: number;
    y: number;
    x1: number;
    x2: number;
    depth: number;
    lit: boolean;
  }> = [];

  for (let i = 0; i < HELIX_RUNGS; i++) {
    const t = i / (HELIX_RUNGS - 1);
    const y = 20 + t * (height - 40);
    const angle = t * Math.PI * 3.8 + phaseShift;
    const x1 = cx + Math.sin(angle) * amp;
    const x2 = cx - Math.sin(angle) * amp;
    const depth = Math.cos(angle);
    strandA.push(`${x1.toFixed(1)},${y.toFixed(1)}`);
    strandB.push(`${x2.toFixed(1)},${y.toFixed(1)}`);
    rungs.push({
      i,
      y,
      x1,
      x2,
      depth,
      lit: t <= scrollState.progress + 0.14,
    });
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Subtle drifting molecular constellation canvas */}
      <canvas ref={canvasRef} className="w-full h-full" />

      {/* Single centered flowing DNA double-helix behind the middle of the page */}
      <div className="fixed inset-0 flex items-center justify-center opacity-[0.16]">
        <svg
          viewBox={`0 0 440 ${height}`}
          preserveAspectRatio="xMidYMid slice"
          className="h-[115vh] w-[520px] max-w-full"
          style={{ transform: 'rotate(-24deg)' }}
        >
          <defs>
            <linearGradient id="dnaCenterStrandA" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.1" />
              <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#34D399" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id="dnaCenterStrandB" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.12" />
            </linearGradient>
          </defs>

          {rungs.map((r) => (
            <line
              key={`c-r-${r.i}`}
              x1={r.x1}
              y1={r.y}
              x2={r.x2}
              y2={r.y}
              stroke={r.lit ? '#34D399' : '#38BDF8'}
              strokeOpacity={0.28 + Math.abs(r.depth) * 0.35}
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}

          <polyline
            fill="none"
            stroke="url(#dnaCenterStrandA)"
            strokeWidth="3.5"
            points={strandA.join(' ')}
          />
          <polyline
            fill="none"
            stroke="url(#dnaCenterStrandB)"
            strokeWidth="3.5"
            points={strandB.join(' ')}
          />

          {rungs.map((r) => (
            <g key={`c-n-${r.i}`}>
              <circle
                cx={r.x1}
                cy={r.y}
                r={3.5 + (r.depth + 1) * 1.4}
                fill={r.lit ? '#34D399' : '#38BDF8'}
                fillOpacity="0.75"
              />
              <circle
                cx={r.x2}
                cy={r.y}
                r={3.2 + (1 - r.depth) * 1.4}
                fill={r.lit ? '#7DD3FC' : '#38BDF8'}
                fillOpacity="0.65"
              />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
