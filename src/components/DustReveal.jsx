
import { useEffect, useRef, useState } from "react";

export default function DustReveal({ children, className = "" }) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const [phase, setPhase] = useState("hidden");

  // Trigger formation only once when the element enters the viewport.
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element || phase !== "hidden") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPhase("forming");
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [phase]);

  // Particle formation animation.
  useEffect(() => {
    if (phase !== "forming") return;

    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;

    if (!wrapper || !canvas) return;

    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let animationFrame;
    let particles = [];
    let startTime = null;

    const FORMATION_DURATION = 2200;
    const PARTICLE_STEP = 4;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();

      width = rect.width;
      height = rect.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const buildTargets = () => {
      const content = wrapper.querySelector(".dust-reveal-content");

      if (!content) return [];

      const text = content.innerText.trim();
      if (!text) return [];

      const offscreen = document.createElement("canvas");
      const offCtx = offscreen.getContext("2d");

      offscreen.width = Math.ceil(width);
      offscreen.height = Math.ceil(height);

      const style = window.getComputedStyle(content);

      const fontSize = Math.max(
        14,
        Math.min(parseFloat(style.fontSize) || 18, 44)
      );

      offCtx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
      offCtx.fillStyle = "#ffffff";
      offCtx.textBaseline = "top";

      const lineHeight = fontSize * 1.35;
      const lines = text.split(/\n+/);

      let y = 10;

      lines.forEach((line) => {
        let currentLine = "";

        for (const word of line.split(" ")) {
          const test = currentLine ? `${currentLine} ${word}` : word;

          if (offCtx.measureText(test).width > width - 20 && currentLine) {
            offCtx.fillText(currentLine, 10, y);
            y += lineHeight;
            currentLine = word;
          } else {
            currentLine = test;
          }
        }

        if (currentLine && y < height - fontSize) {
          offCtx.fillText(currentLine, 10, y);
          y += lineHeight;
        }
      });

      const data = offCtx.getImageData(
        0,
        0,
        offscreen.width,
        offscreen.height
      ).data;

      const targets = [];

      for (let py = 0; py < height; py += PARTICLE_STEP) {
        for (let px = 0; px < width; px += PARTICLE_STEP) {
          const index = (py * offscreen.width + px) * 4;

          if (data[index + 3] > 120) {
            targets.push({ x: px, y: py });
          }
        }
      }

      return targets;
    };

    const createParticles = () => {
      let targets = buildTargets();

      // Limit particle count to avoid excessive canvas workload.
      const maxParticles = 3200;

      if (targets.length > maxParticles) {
        const stride = Math.ceil(targets.length / maxParticles);
        targets = targets.filter((_, index) => index % stride === 0);
      }

      particles = targets.map((target) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        targetX: target.x,
        targetY: target.y,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        size: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.7 + 0.3,
      }));
    };

    resize();
    createParticles();

    const animate = (time) => {
      if (!startTime) startTime = time;

      const elapsed = time - startTime;
      const progress = Math.min(elapsed / FORMATION_DURATION, 1);

      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;

        p.vx += dx * 0.018;
        p.vy += dy * 0.018;

        p.vx *= 0.88;
        p.vy *= 0.88;

        p.x += p.vx;
        p.y += p.vy;

        const [r, g, b] = [198, 180, 255];

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.alpha})`;
        ctx.shadowBlur = 9;
        ctx.shadowColor = "rgba(170, 130, 255, 0.8)";
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        // Fade the dust out, then reveal the real content.
        let fadeStart = null;

        const fadeDust = (fadeTime) => {
          if (!fadeStart) fadeStart = fadeTime;

          const fadeProgress = Math.min(
            (fadeTime - fadeStart) / 500,
            1
          );

          ctx.clearRect(0, 0, width, height);

          particles.forEach((p) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

            ctx.fillStyle = `rgba(198, 180, 255, ${
              p.alpha * (1 - fadeProgress)
            })`;

            ctx.fill();
          });

          if (fadeProgress < 1) {
            animationFrame = requestAnimationFrame(fadeDust);
          } else {
            ctx.clearRect(0, 0, width, height);
            setPhase("revealed");
          }
        };

        animationFrame = requestAnimationFrame(fadeDust);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });

    resizeObserver.observe(wrapper);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
    };
  }, [phase]);

  return (
    <div
      ref={wrapperRef}
      className={`dust-reveal ${className} dust-${phase}`}
    >
      <canvas ref={canvasRef} className="dust-reveal-canvas" />

      <div className="dust-reveal-content">
        {children}
      </div>
    </div>
  );
}
