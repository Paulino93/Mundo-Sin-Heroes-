import { useEffect, useRef, useState } from 'react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let frames = 0;
    let lastSecond = performance.now();
    let rafId = 0;

    const loop = (now: number) => {
      frames++;
      if (now - lastSecond >= 1000) {
        setFps(frames);
        frames = 0;
        lastSecond = now;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.fillStyle = '#0d0f12';
      ctx.fillRect(0, 0, w, h);

      // Rombo isométrico de prueba (relación 2:1)
      const cx = w / 2;
      const cy = h / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 32);
      ctx.lineTo(cx + 64, cy);
      ctx.lineTo(cx, cy + 32);
      ctx.lineTo(cx - 64, cy);
      ctx.closePath();
      ctx.fillStyle = '#2c3e35';
      ctx.fill();
      ctx.strokeStyle = '#7c9a82';
      ctx.lineWidth = 2;
      ctx.stroke();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <div
        style={{
          position: 'absolute',
          top: 16,
          left: 16,
          padding: '8px 12px',
          background: 'rgba(13, 15, 18, 0.78)',
          border: '1px solid #353b45',
          borderRadius: 8,
          fontSize: 13
        }}
      >
        <strong>El Mundo sin Héroes</strong> · v0.1 base · {fps} FPS
      </div>
    </div>
  );
}
