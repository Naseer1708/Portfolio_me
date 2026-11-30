
import { useEffect, useRef } from "react";
import "./scene.css";

function MeteorField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrame;
    let meteors = [];
    let width = 0;
    let height = 0;
    let lastSpawn = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnMeteor = () => {
      const size = Math.random();

      meteors.push({
        x: Math.random() * width * 1.2 - width * 0.1,
        y: -50 - Math.random() * height * 0.35,
        vx: 4 + size * 7,
        vy: 5 + size * 7,
        length: 100 + size * 260,
        life: 1,
        decay: 0.003 + Math.random() * 0.007,
        width: 0.6 + size * 1.8,
        hue: Math.random() > 0.5 ? 270 : 215,
      });
    };

    const drawMeteor = (meteor) => {
      const tailX = meteor.x - meteor.vx * meteor.length / 10;
      const tailY = meteor.y - meteor.vy * meteor.length / 10;

      const gradient = ctx.createLinearGradient(
        meteor.x,
        meteor.y,
        tailX,
        tailY
      );

      gradient.addColorStop(0, `hsla(${meteor.hue}, 100%, 95%, ${meteor.life})`);
      gradient.addColorStop(0.15, `hsla(${meteor.hue}, 100%, 85%, ${meteor.life * 0.8})`);
      gradient.addColorStop(1, `hsla(${meteor.hue}, 100%, 70%, 0)`);

      ctx.beginPath();
      ctx.strokeStyle = gradient;
      ctx.lineWidth = meteor.width;
      ctx.moveTo(meteor.x, meteor.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${meteor.life})`;
      ctx.arc(meteor.x, meteor.y, meteor.width * 1.3, 0, Math.PI * 2);
      ctx.fill();
    };

    const animate = (time) => {
      ctx.clearRect(0, 0, width, height);

      if (time - lastSpawn > 450 + Math.random() * 1200) {
        spawnMeteor();
        lastSpawn = time;
      }

      meteors.forEach((meteor) => {
        meteor.x += meteor.vx;
        meteor.y += meteor.vy;
        meteor.life -= meteor.decay;

        drawMeteor(meteor);
      });

      meteors = meteors.filter(
        (meteor) =>
          meteor.life > 0 &&
          meteor.x < width + 500 &&
          meteor.y < height + 500
      );

      animationFrame = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener("resize", resize);
    animationFrame = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  return <canvas ref={canvasRef} className="meteor-canvas" />;
}

function StarField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrame;
    let stars = [];
    let width = 0;
    let height = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      stars = Array.from({ length: Math.min(280, Math.floor(width * height / 4500)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.8,
        radius: Math.random() * 1.3,
        alpha: 0.2 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        speed: 0.3 + Math.random() * 1.2,
      }));
    };

    const animate = (time) => {
      ctx.clearRect(0, 0, width, height);

      stars.forEach((star) => {
        const pulse = Math.sin(time * 0.001 * star.speed + star.phase);
        const alpha = star.alpha * (0.65 + pulse * 0.35);

        ctx.beginPath();
        ctx.fillStyle = `rgba(220,230,255,${alpha})`;
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      animationFrame = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener("resize", resize);
    animationFrame = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  return <canvas ref={canvasRef} className="star-canvas" />;
}

function FloatingDust() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrame;
    let particles = [];
    let width = 0;
    let height = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particles = Array.from({ length: 90 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.3,
        radius: 0.5 + Math.random() * 2,
        alpha: 0.1 + Math.random() * 0.35,
      }));
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;

        if (particle.x > width) particle.x = 0;
        if (particle.x < 0) particle.x = width;
        if (particle.y > height) particle.y = 0;
        if (particle.y < 0) particle.y = height;

        ctx.beginPath();
        ctx.fillStyle = `rgba(192,165,255,${particle.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#a78bfa";
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.shadowBlur = 0;
      animationFrame = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener("resize", resize);
    animationFrame = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  return <canvas ref={canvasRef} className="dust-canvas" />;
}

export default function CosmicScene() {
  return (
    <div className="cosmic-scene">
      <div className="scene-image" />

      <div className="scene-atmosphere" />

      <div className="scene-nebula" />

      <StarField />
      <MeteorField />
      <FloatingDust />

      <div className="scene-vignette" />
    </div>
  );
}
