
/* ThaJ_Media TV - Christmas 2026
   Premium Christmas Collection
   Featured Movies from Admin
   No Snowfall
*/

(() => {
  "use strict";

  const EXPIRY = new Date("2026-12-28T00:00:00+03:00");

  if (new Date() >= EXPIRY) return;

  const COLLECTION_ID = "thaj-christmas-collection";

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function isFeatured(movie) {
    return movie?.featured === true ||
      movie?.featured === "true" ||
      movie?.featured === 1;
  }

  function getMovies() {
    return Array.isArray(window.allMovies)
      ? window.allMovies.filter(isFeatured)
      : [];
  }

  function createBanner() {
    if (document.querySelector(".thaj-christmas-banner")) return;

    const banner = document.createElement("div");
    banner.className = "thaj-christmas-banner";
    banner.innerHTML = `
      <span>✦</span>
      <strong>MERRY CHRISTMAS 2026</strong>
      <span>— Entertainment Without Borders —</span>
      <span>✦</span>
    `;

    document.body.prepend(banner);
  }

  function createCollection() {
    if (document.getElementById(COLLECTION_ID)) return;

    const featuredSection = document.getElementById("featuredMovie");

    if (!featuredSection) {
      console.error("Christmas: #featuredMovie section not found.");
      return;
    }

    const section = document.createElement("section");
    section.id = COLLECTION_ID;
    section.className = "thaj-christmas-collection";

    section.innerHTML = `
      <div class="thaj-christmas-heading">
        <span class="thaj-christmas-eyebrow">
          ✦ SEASONAL SPECIAL ✦
        </span>
        <h2>CHRISTMAS COLLECTION</h2>
        <p>Celebrate the season with our featured entertainment.</p>
      </div>

      <div class="thaj-christmas-grid" id="thaj-christmas-grid">
        <p class="thaj-christmas-loading">
          Preparing your Christmas collection...
        </p>
      </div>
    `;

    featuredSection.insertAdjacentElement("afterend", section);
  }

  function renderCollection() {
    const grid = document.getElementById("thaj-christmas-grid");
    if (!grid) return;

    const movies = getMovies();

    if (!movies.length) {
      grid.innerHTML = `
        <div class="thaj-christmas-empty">
          <span>🎄</span>
          <p>No featured movies available yet.</p>
          <small>Select movies as Featured in your Admin dashboard.</small>
        </div>
      `;
      return;
    }

    const signature = movies.map(movie => movie.id).join("|");

    if (grid.dataset.signature === signature) return;
    grid.dataset.signature = signature;

    grid.innerHTML = movies.map(movie => {
      const id = escapeHTML(movie.id);
      const title = escapeHTML(movie.title || "Untitled Movie");
      const category = escapeHTML(movie.category || "Entertainment");

      let poster = "assets/logo.jpeg";

      try {
        const url = new URL(movie.poster_url, window.location.href);
        if (["http:", "https:"].includes(url.protocol)) {
          poster = url.href;
        }
      } catch (_) {}

      return `
        <article class="movie-card thaj-christmas-card"
          data-movie-id="${id}" tabindex="0" role="button">

          <div class="movie-poster-wrap">
            <img class="movie-poster"
              src="${escapeHTML(poster)}"
              alt="${title}"
              loading="lazy">

            <span class="thaj-christmas-ribbon">
              ✦ CHRISTMAS PICK
            </span>

            <div class="movie-poster-hover">▶</div>
          </div>

          <div class="movie-card-meta">
            <span>${category}</span>
            <span>WATCH ↗</span>
          </div>

          <h3 class="thaj-christmas-title">${title}</h3>
        </article>
      `;
    }).join("");
  }

  function createGift() {
    if (document.querySelector(".thaj-gift")) return;

    const gift = document.createElement("button");
    gift.className = "thaj-gift";
    gift.type = "button";
    gift.textContent = "🎁";
    gift.setAttribute("aria-label", "Christmas greeting");

    gift.addEventListener("click", showGreeting);
    document.body.appendChild(gift);
  }

  function showGreeting() {
    if (document.getElementById("thaj-christmas-popup")) return;

    const popup = document.createElement("div");
    popup.id = "thaj-christmas-popup";
    popup.className = "thaj-christmas-popup";

    popup.innerHTML = `
      <div class="thaj-christmas-message">
        <div class="thaj-popup-decoration">🎄</div>
        <span>THAJ_MEDIA TV NETWORK</span>
        <h2>Merry Christmas!</h2>
        <p>
          Wishing you joy, peace and unforgettable
          entertainment this Christmas season.
        </p>
        <strong>Entertainment Without Borders</strong>
        <button type="button">Continue Watching</button>
      </div>
    `;

    document.body.appendChild(popup);

    popup.querySelector("button").addEventListener("click", () => {
      popup.remove();
    });

    popup.addEventListener("click", event => {
      if (event.target === popup) popup.remove();
    });
  }

  function start() {
    if (new Date() >= EXPIRY) return;

    document.body.classList.add("thaj-christmas-active");

    createBanner();
    createCollection();
    createGift();
    renderCollection();

    // Wait for the Supabase movie list and refresh Featured selections.
    const refresh = window.setInterval(() => {
      if (new Date() >= EXPIRY) {
        clearInterval(refresh);
        return;
      }

      createCollection();
      renderCollection();
    }, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
