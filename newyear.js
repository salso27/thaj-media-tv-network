
/* =====================================================
   THAJ_MEDIA TV NETWORK
   PREMIUM NEW YEAR 2027 CELEBRATION
   Golden Fireworks + Countdown + Cinematic Effects
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.add("newyear-active");

  // 1. NEW YEAR CELEBRATION BANNER
  if (!document.querySelector(".newyear-banner")) {
    const banner = document.createElement("section");
    banner.className = "newyear-banner";

    banner.innerHTML = `
      <div class="ny-intro">A NEW CHAPTER BEGINS</div>
      <h2>HAPPY NEW YEAR</h2>
      <div class="ny-year">2027</div>
      <p>New stories. New dreams. Endless entertainment.</p>

      <div class="newyear-countdown" id="newyearCountdown">
        <div class="time-box">
          <strong id="nyDays">00</strong>
          <span>Days</span>
        </div>
        <div class="time-box">
          <strong id="nyHours">00</strong>
          <span>Hours</span>
        </div>
        <div class="time-box">
          <strong id="nyMinutes">00</strong>
          <span>Minutes</span>
        </div>
        <div class="time-box">
          <strong id="nySeconds">00</strong>
          <span>Seconds</span>
        </div>
      </div>

      <div class="ny-message" id="nyMessage">
        Celebrating new beginnings with ThaJ_Media TV
      </div>
    `;

    const header = document.querySelector("header");

    if (header) {
      header.insertAdjacentElement("afterend", banner);
    } else {
      document.body.prepend(banner);
    }
  }

  // 2. COUNTDOWN TO 2027 — TANZANIA TIME
  const targetDate = new Date("2027-01-01T00:00:00+03:00").getTime();

  function updateCountdown() {
    const distance = targetDate - Date.now();
    const countdown = document.getElementById("newyearCountdown");
    const message = document.getElementById("nyMessage");

    if (distance <= 0) {
      if (countdown && !countdown.querySelector(".ny-celebration")) {
        countdown.innerHTML = `
          <div class="ny-celebration">WELCOME TO 2027!</div>
        `;
      }

      if (message) {
        message.textContent =
          "May this year bring you unforgettable stories and great moments.";
      }

      return;
    }

    const values = {
      nyDays: Math.floor(distance / 86400000),
      nyHours: Math.floor((distance % 86400000) / 3600000),
      nyMinutes: Math.floor((distance % 3600000) / 60000),
      nySeconds: Math.floor((distance % 60000) / 1000)
    };

    Object.entries(values).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = String(value).padStart(2, "0");
      }
    });
  }

  updateCountdown();
  const countdownTimer = setInterval(updateCountdown, 1000);

  // 3. FIREWORKS CANVAS
  const canvas = document.createElement("canvas");
  canvas.id = "newyearFireworks";
  canvas.setAttribute("aria-hidden", "true");

  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "2",
    opacity: "0.65",
    mixBlendMode: "screen"
  });

  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });

  if (!ctx) {
    clearInterval(countdownTimer);
    canvas.remove();
    return;
  }

  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  let fireworks = [];
  let particles = [];
  let lastLaunch = 0;
  let animationFrame = null;
  let isRunning = false;

  const MAX_PARTICLES = 850;
  const MAX_FIREWORKS = 4;

  const colors = [
    "#ffd76a",
    "#ffb52e",
    "#fff0b3",
    "#d8ad55",
    "#ffffff"
  ];

  // Resize canvas safely
  function resizeCanvas() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas, { passive: true });

  // 4. LAUNCH ROCKET
  function launchFirework() {
    if (fireworks.length >= MAX_FIREWORKS) return;

    fireworks.push({
      x: width * (0.12 + Math.random() * 0.76),
      y: height + 10,
      targetY: height * (0.12 + Math.random() * 0.40),
      speed: 4.5 + Math.random() * 2.5,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  // 5. FIREWORK EXPLOSION
  function explode(x, y, color) {
    const amount = 45 + Math.floor(Math.random() * 25);

    for (let i = 0; i < amount; i++) {
      if (particles.length >= MAX_PARTICLES) break;

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 3.8;

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        radius: 1 + Math.random() * 1.8,
        color,
        gravity: 0.025 + Math.random() * 0.025,
        decay: 0.010 + Math.random() * 0.009
      });
    }
  }

  // 6. ANIMATION LOOP
  function animate(timestamp) {
    if (!isRunning || document.hidden) return;

    ctx.clearRect(0, 0, width, height);

    if (timestamp - lastLaunch > 1100) {
      launchFirework();
      lastLaunch = timestamp;
    }

    // Update rockets backwards to avoid skipping items
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const rocket = fireworks[i];

      rocket.y -= rocket.speed;

      ctx.beginPath();
      ctx.arc(rocket.x, rocket.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = rocket.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = rocket.color;
      ctx.fill();

      if (rocket.y <= rocket.targetY) {
        explode(rocket.x, rocket.y, rocket.color);
        fireworks.splice(i, 1);
      }
    }

    // Update particles backwards
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];

      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += particle.gravity;

      particle.vx *= 0.99;
      particle.vy *= 0.99;
      particle.alpha -= particle.decay;

      if (particle.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = particle.alpha;
      ctx.beginPath();
      ctx.arc(
        particle.x,
        particle.y,
        particle.radius,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = particle.color;
      ctx.shadowBlur = 6;
      ctx.shadowColor = particle.color;
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    animationFrame = requestAnimationFrame(animate);
  }

  // 7. START AND STOP ANIMATION
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function startFireworks() {
    if (reducedMotion || isRunning || document.hidden) return;

    isRunning = true;
    lastLaunch = 0;
    animationFrame = requestAnimationFrame(animate);
  }

  function stopFireworks() {
    isRunning = false;

    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }

    fireworks = [];
    particles = [];

    ctx.clearRect(0, 0, width, height);
  }

  if (!reducedMotion) {
    startFireworks();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopFireworks();
    } else {
      startFireworks();
    }
  });
});
