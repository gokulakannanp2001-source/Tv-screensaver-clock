import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  speed: number;
  phase: number;
}

export function ZenHorizonCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let stars: Star[] = [];

    const seedStars = () => {
      const count = Math.min(140, Math.floor((width * height) / 14000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.62,
        r: 0.5 + Math.random() * 1.15,
        baseAlpha: 0.14 + Math.random() * 0.45,
        speed: 0.3 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedStars();
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (timeMs: number) => {
      const t = prefersReducedMotion ? 0 : timeMs * 0.00018;
      const horizonY = height * (0.58 + Math.sin(t * 0.7) * 0.02);

      // Deep sky gradient that gently breathes between dusk obsidian and muted amber horizon
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#040508');
      skyGrad.addColorStop(0.38, '#0b101b');
      skyGrad.addColorStop(0.56, '#1a2130');
      skyGrad.addColorStop(0.62, '#2d241d');
      skyGrad.addColorStop(0.68, '#101116');
      skyGrad.addColorStop(1, '#040405');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Warm ambient horizon glow
      const glowX = width * (0.5 + Math.sin(t * 0.45) * 0.18);
      const glowRadius = Math.max(width, height) * 0.46;
      const glow = ctx.createRadialGradient(glowX, horizonY, 10, glowX, horizonY, glowRadius);
      glow.addColorStop(0, 'rgba(230, 179, 90, 0.22)');
      glow.addColorStop(0.35, 'rgba(196, 130, 72, 0.08)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Subtle stars above the horizon
      for (const star of stars) {
        const twinkle = prefersReducedMotion
          ? 1
          : 0.55 + 0.45 * Math.sin(timeMs * 0.0012 * star.speed + star.phase);
        const fade = Math.max(0, 1 - star.y / (horizonY * 0.98));
        ctx.fillStyle = `rgba(244, 243, 239, ${star.baseAlpha * twinkle * fade})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layered distant ridges / mist ribbons
      const layers = [
        { offset: 0, amp: 24, freq: 0.0022, speed: 0.4, color: 'rgba(12, 15, 22, 0.86)' },
        { offset: 34, amp: 16, freq: 0.0031, speed: -0.28, color: 'rgba(8, 9, 13, 0.92)' },
        { offset: 68, amp: 10, freq: 0.0019, speed: 0.18, color: 'rgba(5, 5, 6, 0.98)' },
      ];

      layers.forEach((layer, idx) => {
        ctx.beginPath();
        const baseY = horizonY + layer.offset;
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 24) {
          const wave =
            Math.sin(x * layer.freq + t * layer.speed * 4 + idx * 1.9) * layer.amp +
            Math.cos(x * layer.freq * 0.45 - t * 0.8 + idx) * (layer.amp * 0.45);
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = layer.color;
        ctx.fill();
      });

      // Delicate horizontal shimmer line right on the horizon
      const lineGrad = ctx.createLinearGradient(width * 0.1, horizonY, width * 0.9, horizonY);
      lineGrad.addColorStop(0, 'rgba(230, 179, 90, 0)');
      lineGrad.addColorStop(0.5, 'rgba(230, 179, 90, 0.22)');
      lineGrad.addColorStop(1, 'rgba(230, 179, 90, 0)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * 0.1, horizonY + 18);
      ctx.lineTo(width * 0.9, horizonY + 18);
      ctx.stroke();

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full block bg-[#050505]"
    />
  );
}
