import { useEffect, useRef } from "react";

export default function CosmicParticles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let animationFrame;

    let mouse = { x: -1000, y: -1000 };
    let cursorParticles = [];
    let dustParticles = [];
    let wormParticles = [];
    let meteors = [];

    let scrollProgress = 0;
    let meteorTimer = 0;

    const AMBIENT_COUNT = 650;
    const WORM_COUNT = 115;
    const MAX_CURSOR_PARTICLES = 180;

    const colors = [
      [190, 175, 255],
      [150, 130, 255],
      [210, 195, 255],
      [130, 160, 255],
      [235, 220, 255],
      [170, 140, 230],
    ];

    const randomColor = () =>
      colors[Math.floor(Math.random() * colors.length)];

    // Light-worm cluster state
    const worm = {
      active: false,
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      vx: 0,
      vy: 0,
    };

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

    const createAmbientDust = () => {
      dustParticles = Array.from({ length: AMBIENT_COUNT }, () => {
        const color = randomColor();

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          size: Math.random() * 1.7 + 0.15,
          opacity: Math.random() * 0.55 + 0.12,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.22,
          phase: Math.random() * Math.PI * 2,
          color,
          isWorm: false,
        };
      });
    };

    // Assign orbital paths with varied radii and clearly visible speeds.
    const assignWormTargets = () => {
      wormParticles.forEach((p) => {
        p.orbitAngle = Math.random() * Math.PI * 2;
        p.orbitRadius = Math.sqrt(Math.random()) * 100;
        p.orbitSpeed = (0.004 + Math.random() * 0.009) *
          (Math.random() < 0.5 ? -1 : 1);
        p.orbitTilt = 0.65 + Math.random() * 0.7;
      });
    };

    const handleClick = (event) => {
      // On first click, select a small portion of the existing ambient dust.
      if (!worm.active) {
        const available = dustParticles.filter((p) => !p.isWorm);

        wormParticles = [];

        for (let i = 0; i < WORM_COUNT && available.length > 0; i++) {
          const index = Math.floor(Math.random() * available.length);
          const particle = available.splice(index, 1)[0];

          particle.isWorm = true;
          wormParticles.push(particle);
        }

        // Start the swarm from the particles' current positions.
        worm.x =
          wormParticles.reduce((sum, p) => sum + p.x, 0) /
          Math.max(wormParticles.length, 1);

        worm.y =
          wormParticles.reduce((sum, p) => sum + p.y, 0) /
          Math.max(wormParticles.length, 1);

        worm.vx = 0;
        worm.vy = 0;

        worm.active = true;
      }

      worm.targetX = event.clientX;
      worm.targetY = event.clientY;

      assignWormTargets();
    };

    const handleMouseMove = (event) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;

      for (let i = 0; i < 5; i++) {
        const color = randomColor();

        cursorParticles.push({
          x: mouse.x + (Math.random() - 0.5) * 8,
          y: mouse.y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          size: Math.random() * 2.8 + 0.6,
          life: 1,
          decay: Math.random() * 0.012 + 0.009,
          color,
        });
      }

      if (cursorParticles.length > MAX_CURSOR_PARTICLES) {
        cursorParticles.splice(
          0,
          cursorParticles.length - MAX_CURSOR_PARTICLES
        );
      }
    };

    const handleScroll = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      scrollProgress =
        maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
    };

    const spawnMeteor = () => {
      const angle = Math.PI / 4 + Math.random() * 0.25;
      const speed = 8 + Math.random() * 8 + scrollProgress * 8;

      meteors.push({
        x: Math.random() * width * 1.3,
        y: Math.random() * height * 0.45 - height * 0.2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 100 + Math.random() * 260,
        width: Math.random() * 1.8 + 0.6,
        life: 1,
        decay: 0.006 + Math.random() * 0.012,
      });
    };

    // Original ambient dust, excluding particles currently in the worm swarm.
    const drawAmbientDust = () => {
      dustParticles.forEach((p) => {
        if (p.isWorm) return;

        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.015;

        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const shimmer =
          p.opacity * (0.55 + Math.sin(p.phase) * 0.45);

        const [r, g, b] = p.color;

        if (p.size > 1.15) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 3.8, 0, Math.PI * 2);

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${shimmer * 0.045})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${shimmer})`;

        ctx.shadowBlur = p.size > 1.3 ? 8 : 0;
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.5)`;

        ctx.fill();
        ctx.shadowBlur = 0;
      });
    };

    // Click-driven orbital dust swarm, using the existing ambient particles.
    const drawLightWorms = () => {
      if (!worm.active) return;

      // Smoothly move the swarm's centre toward the clicked spot.
      const dx = worm.targetX - worm.x;
      const dy = worm.targetY - worm.y;
      worm.vx += dx * 0.0035;
      worm.vy += dy * 0.0035;
      worm.vx *= 0.94;
      worm.vy *= 0.94;
      worm.x += worm.vx;
      worm.y += worm.vy;

      wormParticles.forEach((p) => {
        p.orbitAngle += p.orbitSpeed;
        p.phase += 0.012;

        // Slightly elliptical, continuously moving orbital paths.
        const breathing = Math.sin(p.phase * 1.4) * 7;
        const radius = p.orbitRadius + breathing;
        const targetX = worm.x + Math.cos(p.orbitAngle) * radius;
        const targetY = worm.y + Math.sin(p.orbitAngle) * radius * p.orbitTilt;

        // Follow the moving orbit target directly with smooth interpolation.
        // This avoids the heavily damped spring that made the particles appear static.
        p.x += (targetX - p.x) * 0.075;
        p.y += (targetY - p.y) * 0.075;

        const [r, g, b] = p.color;
        const shimmer = 0.75 + Math.sin(p.phase * 2) * 0.25;
        const alpha = Math.min(p.opacity * shimmer * 1.8, 1);

        if (p.size > 0.8) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 3.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.20})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.fill();
      });
    };

    const drawCursorTrail = () => {
      cursorParticles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        p.vx *= 0.985;
        p.vy *= 0.985;

        p.life -= p.decay;

        if (p.life <= 0) return;

        const [r, g, b] = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.life * 0.85})`;

        ctx.shadowBlur = 14;
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.8)`;

        ctx.fill();
        ctx.shadowBlur = 0;
      });

      cursorParticles = cursorParticles.filter((p) => p.life > 0);
    };

    const drawMeteors = () => {
      meteors.forEach((m) => {
        m.x += m.vx;
        m.y += m.vy;
        m.life -= m.decay;

        const tailX = m.x - m.vx * (m.length / 14);
        const tailY = m.y - m.vy * (m.length / 14);

        const gradient = ctx.createLinearGradient(
          tailX,
          tailY,
          m.x,
          m.y
        );

        gradient.addColorStop(0, "rgba(160, 130, 255, 0)");
        gradient.addColorStop(0.65, "rgba(190, 170, 255, 0.35)");
        gradient.addColorStop(1, "rgba(255, 255, 255, 0.95)");

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);

        ctx.strokeStyle = gradient;
        ctx.lineWidth = m.width;

        ctx.shadowBlur = 14;
        ctx.shadowColor = "rgba(190, 160, 255, 0.8)";

        ctx.stroke();
        ctx.shadowBlur = 0;
      });

      meteors = meteors.filter(
        (m) =>
          m.life > 0 &&
          m.x < width + 400 &&
          m.y < height + 400
      );
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      drawAmbientDust();
      drawLightWorms();
      drawCursorTrail();

      meteorTimer++;

      const spawnInterval = Math.max(
        10,
        85 - scrollProgress * 70
      );

      if (meteorTimer >= spawnInterval) {
        spawnMeteor();
        meteorTimer = 0;

        if (
          scrollProgress > 0.25 &&
          Math.random() < scrollProgress * 0.55
        ) {
          spawnMeteor();
        }
      }

      drawMeteors();

      animationFrame = requestAnimationFrame(animate);
    };

    resize();
    createAmbientDust();
    handleScroll();

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleClick);
    window.addEventListener("scroll", handleScroll, { passive: true });

    animate();

    return () => {
      cancelAnimationFrame(animationFrame);

      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleClick);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="cosmic-particles-canvas"
      aria-hidden="true"
    />
  );
}