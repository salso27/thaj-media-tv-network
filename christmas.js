
/* =========================================================
   ThaJ_Media TV - CHRISTMAS 2026
   Premium Dark + Gold Christmas Experience
   No Snowfall | Admin Featured Movies Integration
   Temporary Theme: Ends 28 December 2026
   ========================================================= */

(() => {
  "use strict";

  const EXPIRY_DATE = new Date("2026-12-28T00:00:00+03:00");

  if (new Date() >= EXPIRY_DATE) return;

  const COLLECTION_ID = "thaj-christmas-collection";

  function createBanner() {
    if (document.querySelector(".thaj-christmas-banner")) return;

    const banner = document.createElement("div");
    banner.className = "thaj-christmas-banner";

    banner.innerHTML = `
      <span class="thaj-banner-star">✦</span>
      <span>MERRY CHRISTMAS 2026</span>
      <span class="thaj-banner-divider">|</span>
      <span>Entertainment Without Borders</span>
      <span class="thaj-banner-star">✦</span>
    `;

    document.body.prepend(banner);
  }

  function createDecorations() {
    document.body.classList.add("thaj-christmas-active");

    if (document.getElementById("thaj-christmas")) return;

    const decoration = document.createElement("div");
    decoration.id = "thaj-christmas";
    decoration.setAttribute("aria-hidden", "true");

    decoration.innerHTML = `
      <div class="thaj-festive-corner thaj-corner-left">
        <span>✦</span>
      </div>
      <div class="thaj-festive-corner thaj-corner-right">
        <span>✦</span>
      </div>
    `;

    document.body.appendChild(decoration);
  }

  function findFeaturedSection() {
    const headings = document.querySelectorAll("h1, h2, h3, h4");

    for (const heading of headings) {
      const text = heading.textContent.trim().toLowerCase();

      if (text.includes("featured movie")) {
        return heading.closest("section") ||
               heading.parentElement?.parentElement;
      }
    }

    return null;
  }

  function createCollection() {
    if (document.getElementById(COLLECTION_ID)) return;

    const featuredSection = findFeaturedSection();
    if (!featuredSection) return;

    const section = document.createElement("section");
    section.id = COLLECTION_ID;
    section.className = "thaj-christmas-collection";

    section.innerHTML = `
      <div class="thaj-christmas-heading">
        <div class="thaj-christmas-eyebrow">
          <span>✦</span> SEASONAL SPECIAL <span>✦</span>
        </div>

        <h2>CHRISTMAS COLLECTION</h2>

        <p>
          Celebrate the season with our handpicked
          entertainment selection.
        </p>
      </div>

      <div class="thaj-christmas-grid" id="thaj-christmas-grid">
        <div class="thaj-christmas-loading">
          Preparing your Christmas collection...
        </div>
      </div>
    `;

    featuredSection.insertAdjacentElement("afterend", section);
  }

  function getFeaturedMovies() {
    const movies = Array.isArray(window.allMovies)
      ? window.allMovies
      : [];

    return movies.filter(movie =>
      movie &&
      (movie.featured === true ||
       movie.featured === "true" ||
       movie.featured === 1)
    );
  }

  function renderCollection() {
    const grid = document.getElementById("thaj-christmas-grid");
    if (!grid) return;

    const movies = getFeaturedMovies();

    if (!movies.length) {
      grid.innerHTML = `
        <div class="thaj-christmas-empty">
          <span>🎄</span>
          <p>Our Christmas collection is being prepared.</p>
        </div>
      `;
      return;
    }

    const signature = movies.map(movie => movie.id).join("|");

    if (grid.dataset.signature === signature) return;

    grid.dataset.signature = signature;

    grid.innerHTML = movies.map(movie => {
      const id = String(movie.id ?? "");
      const title = escapeHTML(movie.title || "Untitled Movie");
      const category = escapeHTML(movie.category || "Entertainment");
      const poster = safePoster(movie.poster_url);

      return `
        <article
          class="movie-card thaj-christmas-card"
          data-movie-id="${escapeHTML(id)}"
          tabindex="0"
          role="button"
          aria-label="Watch ${title}"
        >
          <div class="movie-card-poster">
            <img
              src="${escapeHTML(poster)}"
              alt="${title}"
              loading="lazy"
            >
            <div class="thaj-christmas-card-overlay">
              <span>✦ CHRISTMAS PICK ✦</span>
            </div>
          </div>

          <div class="movie-card-info">
            <h3>${title}</h3>
            <p>${category}</p>
          </div>
        </article>
      `;
    }).join("");
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function safePoster(url) {
    if (!url) return "assets/logo.webp";

    try {
      const parsed = new URL(url, window.location.origin);

      if (["http:", "https:"].includes(parsed.protocol)) {
        return parsed.href;
      }
    } catch (_) {}

    return "assets/logo.webp";
  }

  function createGiftButton() {
    if (document.querySelector(".thaj-gift")) return;

    const gift = document.createElement("button");
    gift.className = "thaj-gift";
    gift.type = "button";
    gift.textContent = "🎁";
    gift.setAttribute("aria-label", "Christmas greeting");

    document.body.appendChild(gift);

    gift.addEventListener("click", showGreeting);
  }

  function showGreeting() {
    if (document.getElementById("thaj-christmas-popup")) return;

    const popup = document.createElement("div");
    popup.id = "thaj-christmas-popup";
    popup.className = "thaj-christmas-popup";

    popup.innerHTML = `
      <div class="thaj-christmas-message">
        <div class="thaj-popup-decoration">🎄</div>

        <div class="thaj-popup-label">
          THAJ_MEDIA TV NETWORK
        </div>

        <h2>Merry Christmas!</h2>

        <p>
          Wishing you joy, peace and unforgettable
          entertainment this Christmas season.
        </p>

        <div class="thaj-popup-tagline">
          Entertainment Without Borders
        </div>

        <button type="button" id="thaj-close-popup">
          Continue Watching
        </button>
      </div>
    `;

    document.body.appendChild(popup);

    popup.querySelector("#thaj-close-popup")
      .addEventListener("click", () => popup.remove());

    popup.addEventListener("click", event => {
      if (event.target === popup) popup.remove();
    });
  }

  function startChristmas() {
    createBanner();
    createDecorations();
    createCollection();
    createGiftButton();

    // Wait for Supabase movies to load.
    renderCollection();

    // Also refresh when Featured movies change.
    window.setInterval(() => {
      if (new Date() >= EXPIRY_DATE) {
        document.body.classList.remove("thaj-christmas-active");
        document.querySelector(".thaj-christmas-banner")?.remove();
        document.getElementById("thaj-christmas")?.remove();
        document.getElementById(COLLECTION_ID)?.remove();
        document.querySelector(".thaj-gift")?.remove();
        return;
      }

      createCollection();
      renderCollection();
    }, 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startChristmas);
  } else {
    startChristmas();
  }
})();
