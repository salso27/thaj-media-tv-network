
/* ==================================================
   THAJ_MEDIA TV NETWORK
   NEW YEAR 2027 - TEMPORARY EFFECTS
   ================================================== */

document.addEventListener("DOMContentLoaded", () => {

  // Activate New Year theme
  document.body.classList.add("newyear-active");

  // Create welcome banner
  if (!document.querySelector(".newyear-banner")) {
    const banner = document.createElement("section");
    banner.className = "newyear-banner";

    banner.innerHTML = `
      <h2>HAPPY NEW YEAR 2027</h2>
      <p>Welcome to a new year of stories, entertainment and unforgettable moments.</p>
      <div class="newyear-countdown" id="newyearCountdown">
        <div class="time-box"><strong id="nyDays">00</strong><span>Days</span></div>
        <div class="time-box"><strong id="nyHours">00</strong><span>Hours</span></div>
        <div class="time-box"><strong id="nyMinutes">00</strong><span>Minutes</span></div>
        <div class="time-box"><strong id="nySeconds">00</strong><span>Seconds</span></div>
      </div>
    `;

    const header = document.querySelector("header");
    if (header) {
      header.insertAdjacentElement("afterend", banner);
    } else {
      document.body.prepend(banner);
    }
  }

  // Countdown to 2027
  function updateCountdown() {
    const target = new Date("2027-01-01T00:00:00+03:00").getTime();
    const now = Date.now();
    const distance = target - now;

    const days = Math.max(0, Math.floor(distance / 86400000));
    const hours = Math.max(0, Math.floor((distance % 86400000) / 3600000));
    const minutes = Math.max(0, Math.floor((distance % 3600000) / 60000));
    const seconds = Math.max(0, Math.floor((distance % 60000) / 1000));

    const set = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = String(value).padStart(2, "0");
    };

    set("nyDays", days);
    set("nyHours", hours);
    set("nyMinutes", minutes);
    set("nySeconds", seconds);

    const countdown = document.getElementById("newyearCountdown");
    if (countdown && distance <= 0) {
      countdown.innerHTML = "<strong>WELCOME TO 2027!</strong>";
    }
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // Golden particles
  function createParticle() {
    if (document.hidden) return;

    const particle = document.createElement("span");
    particle.className = "newyear-particle";

    particle.style.left = Math.random() * 100 + "vw";
    particle.style.animationDuration = (3 + Math.random() * 4) + "s";
    particle.style.opacity = 0.4 + Math.random() * 0.6;
    particle.style.width = (2 + Math.random() * 4) + "px";
    particle.style.height = particle.style.width;

    document.body.appendChild(particle);

    setTimeout(() => particle.remove(), 7500);
  }

  const particleTimer = setInterval(createParticle, 350);

  // Stop decorative effects when the page is hidden
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      document.querySelectorAll(".newyear-particle").forEach(p => p.remove());
    }
  });

});
