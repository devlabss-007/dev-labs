import { useEffect, useRef } from 'react';

interface GradientWavesProps {
  className?: string;
  colors?: [string, string, string];
  speed?: number;
}

export function GradientWaves({
  className = '',
  colors = ['#050b16', '#0a2540', '#0e7490'],
  speed = 0.0018,
}: GradientWavesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(0.55, colors[1]);
      grad.addColorStop(1, colors[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        const baseY = h * (0.35 + layer * 0.2);
        for (let x = 0; x <= w; x += 24) {
          const y = baseY + Math.sin(x * 0.004 + t * (1 + layer * 0.35) + layer * 1.8) * (26 + layer * 10);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = `rgba(34, 211, 238, ${0.045 - layer * 0.01})`;
        ctx.fill();
      }

      if (!reduced) {
        t += speed * 16;
        raf = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [colors, speed]);

  return <canvas ref={canvasRef} className={`pointer-events-none ${className}`} aria-hidden="true" />;
}
