
/* =====================================================
   THAJ_MEDIA TV APP
   NEW YEAR 2027 EXPERIENCE
   Tanzania Time — UTC+3
   ===================================================== */

(() => {
  "use strict";

  const TARGET_DATE = new Date("2027-01-01T00:00:00+03:00").getTime();

  let canvas;
  let ctx;
  let fireworks = [];
  let particles = [];
  let animationFrame = null;
  let lastLaunch = 0;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function createBanner() {
    if (document.getElementById("newYearBanner")) return;

    const header = document.querySelector(".app-header");
    if (!header) return;

    const banner = document.createElement("section");
    banner.id = "newYearBanner";
    banner.className = "ny-banner";

    banner.innerHTML = `
      <div class="ny-label">THAJ_MEDIA PRESENTS</div>

      <div class="ny-year">2027</div>

      <div class="ny-message">
        A NEW YEAR. A NEW EXPERIENCE.
      </div>

      <div class="ny-countdown" id="nyCountdown">
        <div class="ny-time-unit">
          <span class="ny-time-number" id="nyDays">00</span>
          <span class="ny-time-label">DAYS</span>
        </div>

        <div class="ny-time-unit">
          <span class="ny-time-number" id="nyHours">00</span>
          <span class="ny-time-label">HOURS</span>
        </div>

        <div class="ny-time-unit">
          <span class="ny-time-number" id="nyMinutes">00</span>
          <span class="ny-time-label">MINUTES</span>
        </div>

        <div class="ny-time-unit">
          <span class="ny-time-number" id="nySeconds">00</span>
          <span class="ny-time-label">SECONDS</span>
        </div>
      </div>

      <div class="ny-welcome" id="nyWelcome">
        WELCOME TO 2027
      </div>
    `;

    header.insertAdjacentElement("afterend", banner);
  }

  function updateCountdown() {
    const now = Date.now();
    const remaining = TARGET_DATE - now;
    const banner = document.getElementById("newYearBanner");

    if (!banner) return;

    if (remaining <= 0) {
      banner.classList.add("ny-arrived");

      const message = banner.querySelector(".ny-message");
      if (message) {
        message.textContent = "CELEBRATING A NEW BEGINNING";
      }

      return;
    }

    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor((remaining % 86400000) / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);

    setText("nyDays", days);
    setText("nyHours", hours);
    setText("nyMinutes", minutes);
    setText("nySeconds", seconds);
  }

  function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
      element.textContent = String(value).padStart(2, "0");
    }
  }

  function createCanvas() {
    if (canvas) return;

    canvas = document.createElement("canvas");
    canvas.id = "nyFireworksCanvas";

    document.body.appendChild(canvas);

    ctx = canvas.getContext("2d", {
      alpha: true
    });

    resizeCanvas();

    window.addEventListener("resize", resizeCanvas);
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(window.innerWidth * ratio);
    canvas.height = Math.floor(window.innerHeight * ratio);

    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function launchFirework() {
    const x = random(
      window.innerWidth * 0.15,
      window.innerWidth * 0.85
    );

    const y = random(
      window.innerHeight * 0.12,
      window.innerHeight * 0.55
    );

    const colors = [
      "#ffe6a0",
      "#e8c46a",
      "#ffffff",
      "#d5a642",
      "#f5d98d"
    ];

    const color = colors[
      Math.floor(Math.random() * colors.length)
    ];

    const count = Math.floor(random(35, 65));

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = random(1, 4);

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: random(0.012, 0.025),
        radius: random(1, 2.5),
        color
      });
    }
  }

  function animateFireworks(timestamp) {
    if (!ctx || document.hidden) {
      animationFrame = null;
      return;
    }

    ctx.clearRect(
      0,
      0,
      window.innerWidth,
      window.innerHeight
    );

    const now = timestamp || performance.now();

    if (
      now - lastLaunch > random(850, 1500) &&
      particles.length < 450
    ) {
      launchFirework();
      lastLaunch = now;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];

      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.025;
      particle.alpha -= particle.decay;

      if (particle.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();

      ctx.arc(
        particle.x,
        particle.y,
        particle.radius,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    ctx.globalAlpha = 1;

    animationFrame = requestAnimationFrame(animateFireworks);
  }

  function startFireworks() {
    if (reducedMotion || animationFrame !== null) return;

    createCanvas();

    if (!document.hidden) {
      animationFrame = requestAnimationFrame(animateFireworks);
    }
  }

  function stopFireworks() {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }

    if (ctx && canvas) {
      ctx.clearRect(
        0,
        0,
        window.innerWidth,
        window.innerHeight
      );
    }

    particles = [];
  }

  function initialize() {
    createBanner();
    updateCountdown();

    window.setInterval(updateCountdown, 1000);

    startFireworks();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopFireworks();
      } else {
        startFireworks();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, {
      once: true
    });
  } else {
    initialize();
  }

})();
