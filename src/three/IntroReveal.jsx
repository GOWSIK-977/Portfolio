import React, { useRef, useEffect, useState } from 'react';

/*
 * IntroReveal — draws the name from a scatter of points on a 2D canvas
 * that sample a temporarily-rendered text mask, then calls onComplete.
 * Pure canvas2D (cheap, reliable) rather than WebGL — this only plays
 * once for ~2.2s so it doesn't need to share a GL context with Scene.
 */
export default function IntroReveal({ onComplete }) {
  const canvasRef = useRef(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      // No 2D canvas support — skip the animation rather than leaving the
      // user stuck behind a locked, blank overlay.
      setDone(true);
      return;
    }
    let raf;
    let particles = [];
    let frame = 0;
    const TOTAL_FRAMES = 130; // ~2.2s at 60fps

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    function buildParticles() {
      const text = 'GOWSIK B.';
      const fontSize = Math.min(canvas.width * 0.11, 150);
      ctx.font = `800 ${fontSize}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillText(text, canvas.width / 2, canvas.height / 2);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const pts = [];
      const gap = 4;
      for (let y = 0; y < canvas.height; y += gap) {
        for (let x = 0; x < canvas.width; x += gap) {
          const alpha = imageData[(y * canvas.width + x) * 4 + 3];
          if (alpha > 128) {
            pts.push({
              tx: x,
              ty: y,
              x: Math.random() * canvas.width,
              y: Math.random() * canvas.height,
              vx: 0,
              vy: 0,
              hue: Math.random() > 0.5 ? '#6366f1' : '#ec4899',
            });
          }
        }
      }
      return pts;
    }

    particles = buildParticles();

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const progress = Math.min(frame / TOTAL_FRAMES, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // ease-out cubic

      for (const p of particles) {
        p.x += (p.tx - p.x) * (0.06 + ease * 0.06);
        p.y += (p.ty - p.y) * (0.06 + ease * 0.06);
        ctx.fillStyle = p.hue;
        ctx.globalAlpha = 0.55 + ease * 0.45;
        ctx.fillRect(p.x, p.y, 2.4, 2.4);
      }
      ctx.globalAlpha = 1;

      frame++;
      if (frame < TOTAL_FRAMES + 35) {
        raf = requestAnimationFrame(draw);
      } else {
        setDone(true);
      }
    }
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    if (done) {
      const t = setTimeout(onComplete, 550); // allow fade-out transition to finish
      return () => clearTimeout(t);
    }
  }, [done, onComplete]);

  return (
    <div className={`intro-reveal ${done ? 'intro-reveal-done' : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} />
      <p className="intro-reveal-sub">Creative Full Stack Developer</p>
    </div>
  );
}
