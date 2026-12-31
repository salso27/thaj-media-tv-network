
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

  // 2. COUNTDOWN TO 2027
  function updateCountdown() {
    const target = new Date("2027-01-01T00:00:00+03:00").getTime();
    const distance = target - Date.now();

    const countdown = document.getElementById("newyearCountdown");
    const message = document.getElementById("nyMessage");

    if (distance <= 0) {
      if (countdown) {
        countdown.innerHTML = `
          <div class="ny-celebration">
            WELCOME TO 2027!
          </div>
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
  setInterval(updateCountdown, 1000);

  // 3. FIREWORKS CANVAS
  const canvas = document.createElement("canvas");
  canvas.id = "newyearFireworks";

  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9997"
  });

  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  let width = 0;
  let height = 0;
  let fireworks = [];
  let particles = [];
  let lastLaunch = 0;
  let animationFrame;

  const colors = [
    "#ffd76a",
    "#ffb52e",
    "#fff0b3",
    "#d8ad55",
    "#ffffff"
  ];

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // Create a firework rocket
  function launchFirework() {
    fireworks.push({
      x: width * (0.15 + Math.random() * 0.7),
      y: height + 10,
      targetY: height * (0.12 + Math.random() * 0.38),
      speed: 5 + Math.random() * 3,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  // Explode into golden particles
  function explode(x, y, color) {
    const amount = 55 + Math.floor(Math.random() * 35);

    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 4.2;

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        radius: 1 + Math.random() * 2.2,
        color,
        gravity: 0.035 + Math.random() * 0.025
      });
    }
  }

  // Fireworks animation
  function animate(timestamp) {
    ctx.clearRect(0, 0, width, height);

    if (!document.hidden && timestamp - lastLaunch > 850) {
      launchFirework();
      lastLaunch = timestamp;
    }

    fireworks.forEach((rocket, index) => {
      rocket.y -= rocket.speed;

      ctx.beginPath();
      ctx.arc(rocket.x, rocket.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = rocket.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = rocket.color;
      ctx.fill();
      ctx.shadowBlur = 0;

      if (rocket.y <= rocket.targetY) {
        explode(rocket.x, rocket.y, rocket.color);
        fireworks.splice(index, 1);
      }
    });

    particles.forEach((particle, index) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += particle.gravity;
      particle.vx *= 0.99;
      particle.alpha -= 0.012;

      ctx.globalAlpha = Math.max(0, particle.alpha);
      ctx.beginPath();
      ctx.arc(
        particle.x,
        particle.y,
        particle.radius,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = particle.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = particle.color;
      ctx.fill();

      if (particle.alpha <= 0) {
        particles.splice(index, 1);
      }
    });

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    if (!document.hidden) {
      animationFrame = requestAnimationFrame(animate);
    }
  }

  // Respect reduced-motion settings
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (!reducedMotion) {
    animationFrame = requestAnimationFrame(animate);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(animationFrame);
      fireworks = [];
      particles = [];
      ctx.clearRect(0, 0, width, height);
    } else if (!reducedMotion) {
      animationFrame = requestAnimationFrame(animate);
    }
  });

});
