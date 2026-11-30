
import { useEffect, useRef } from "react";

export default function AboutDust() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles = [];
    let progress = 0;
    let animationFrame;

    const PARTICLE_COUNT = 900;

    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d");

    const clamp = (v, min, max) =>
      Math.max(min, Math.min(max, v));

    const generateTargets = () => {
      offCtx.clearRect(0, 0, width, height);

      const fontSize = Math.min(Math.max(width * 0.035, 16), 32);

      offCtx.font = `600 ${fontSize}px Arial`;
      offCtx.textAlign = "center";
      offCtx.textBaseline = "middle";
      offCtx.fillStyle = "#fff";

      const lines = [
        "INTELLIGENCE",
        "ENGINEERING",
        "REAL-WORLD IMPACT",
      ];

      const spacing = fontSize * 1.65;
      const centerY = height * 0.55;

      lines.forEach((line, i) => {
        offCtx.fillText(
          line,
          width / 2,
          centerY + (i - 1) * spacing
        );
      });

      const imageData = offCtx.getImageData(
        0,
        0,
        width,
        height
      );

      const targets = [];

      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          const index = (y * width + x) * 4;

          if (imageData.data[index + 3] > 120) {
            targets.push({ x, y });
          }
        }
      }

      particles = Array.from(
        { length: PARTICLE_COUNT },
        () => {
          const target =
            targets[Math.floor(Math.random() * targets.length)];

          return {
            x: Math.random() * width,
            y: Math.random() * height,
            vx: 0,
            vy: 0,
            targetX: target.x,
            targetY: target.y,
            size: Math.random() * 1.25 + 0.45,
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.5 + 0.5,
          };
        }
      );
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();

      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      offscreen.width = Math.floor(width);
      offscreen.height = Math.floor(height);

      generateTargets();
    };

    const updateProgress = () => {
      const rect = container.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      progress = clamp(
        (viewportHeight - rect.top) /
          (viewportHeight + rect.height),
        0,
        1
      );
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        const targetStrength = progress * 0.045;

        const wander =
          (1 - progress) * 0.18 + 0.025;

        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;

        p.vx += dx * targetStrength;
        p.vy += dy * targetStrength;

        p.vx += Math.sin(p.phase) * wander;
        p.vy += Math.cos(p.phase * 1.2) * wander;

        p.phase += 0.012 * p.speed;

        p.vx *= 0.92;
        p.vy *= 0.92;

        p.x += p.vx;
        p.y += p.vy;

        // Disperse particles as the section is not active.
        if (progress < 0.05) {
          p.vx += (Math.random() - 0.5) * 0.3;
          p.vy += (Math.random() - 0.5) * 0.3;
        }

        const alpha = 0.04 + progress * 0.65;
        const radius = p.size * (0.8 + progress * 0.4);

        ctx.globalAlpha = alpha;

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);

        ctx.fillStyle = "#c8a8ff";
        ctx.shadowBlur = 8 + progress * 12;
        ctx.shadowColor = "#b28aff";

        ctx.fill();

        // Soft halo
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius * 2.5, 0, Math.PI * 2);

        ctx.fillStyle = "rgba(174,130,255,0.08)";
        ctx.shadowBlur = 0;

        ctx.fill();
      });

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      animationFrame = requestAnimationFrame(animate);
    };

    resize();
    updateProgress();
    animate();

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", updateProgress, {
      passive: true,
    });

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateProgress);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="about-dust-canvas"
      aria-hidden="true"
    />
  );
}
