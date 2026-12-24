
/* =========================================================
   THAJ_MEDIA TV NETWORK
   CHRISTMAS 2026 - PREMIUM EXPERIENCE
   Christmas Collection at Homepage Top
   Admin Featured Movies Integration
   No Snowfall
   Temporary Theme - Tanzania Time (UTC+3)
   ========================================================= */

(() => {
  "use strict";

  /* =======================================================
     1. SETTINGS
     ======================================================= */

  const EXPIRY_DATE = new Date("2026-12-28T00:00:00+03:00");

  const COLLECTION_ID = "thaj-christmas-collection";
  const GRID_ID = "thaj-christmas-grid";

  let refreshInterval = null;

  if (new Date() >= EXPIRY_DATE) return;


  /* =======================================================
     2. HTML SECURITY HELPER
     ======================================================= */

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }


  /* =======================================================
     3. FEATURED MOVIES FROM ADMIN
     ======================================================= */

  function isFeatured(movie) {
    if (!movie) return false;

    return (
      movie.featured === true ||
      movie.featured === "true" ||
      movie.featured === 1 ||
      movie.is_featured === true ||
      movie.is_featured === "true" ||
      movie.is_featured === 1
    );
  }

  function getFeaturedMovies() {
    const movies = Array.isArray(window.allMovies)
      ? window.allMovies
      : [];

    return movies.filter(isFeatured);
  }


  /* =======================================================
     4. CHRISTMAS BANNER
     ======================================================= */

  function createChristmasBanner() {
    if (document.querySelector(".thaj-christmas-banner")) {
      return;
    }

    const banner = document.createElement("div");

    banner.className = "thaj-christmas-banner";

    banner.innerHTML = `
      <span class="thaj-banner-star">✦</span>

      <strong>MERRY CHRISTMAS 2026</strong>

      <span class="thaj-banner-divider">|</span>

      <span>Entertainment Without Borders</span>

      <span class="thaj-banner-star">✦</span>
    `;

    document.body.prepend(banner);
  }


  /* =======================================================
     5. FESTIVE DECORATIONS
     ======================================================= */

  function createChristmasDecorations() {
    document.body.classList.add("thaj-christmas-active");

    if (document.getElementById("thaj-christmas")) {
      return;
    }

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


  /* =======================================================
     6. CHRISTMAS COLLECTION
     Appears immediately below the Christmas banner
     ======================================================= */

  function createChristmasCollection() {
    if (document.getElementById(COLLECTION_ID)) {
      return;
    }

    const collection = document.createElement("section");

    collection.id = COLLECTION_ID;

    collection.className = "thaj-christmas-collection";

    collection.innerHTML = `
      <div class="thaj-christmas-heading">

        <div class="thaj-christmas-eyebrow">
          ✦ SEASONAL SPECIAL ✦
        </div>

        <h2>CHRISTMAS COLLECTION</h2>

        <p>
          Celebrate the season with our handpicked
          entertainment selection.
        </p>

      </div>

      <div
        class="thaj-christmas-grid"
        id="${GRID_ID}"
      >
        <div class="thaj-christmas-loading">
          Preparing your Christmas collection...
        </div>
      </div>
    `;

    /*
       IMPORTANT:
       Place the collection directly after
       the Christmas banner, at the top of the homepage.
    */

    const banner = document.querySelector(
      ".thaj-christmas-banner"
    );

    if (banner) {
      banner.insertAdjacentElement("afterend", collection);
    } else {
      document.body.prepend(collection);
    }
  }


  /* =======================================================
     7. MOVIE POSTER URL
     ======================================================= */

  function getSafePoster(movie) {
    const fallback = "assets/logo.jpeg";

    if (!movie?.poster_url) {
      return fallback;
    }

    try {
      const url = new URL(
        movie.poster_url,
        window.location.origin
      );

      if (
        url.protocol === "https:" ||
        url.protocol === "http:"
      ) {
        return url.href;
      }

    } catch (error) {
      return fallback;
    }

    return fallback;
  }


  /* =======================================================
     8. RENDER CHRISTMAS MOVIES
     ======================================================= */

  function renderChristmasMovies() {
    const grid = document.getElementById(GRID_ID);

    if (!grid) return;

    const movies = getFeaturedMovies();

    if (movies.length === 0) {
      grid.dataset.signature = "";

      grid.innerHTML = `
        <div class="thaj-christmas-empty">

          <span>🎄</span>

          <p>
            Our Christmas collection is being prepared.
          </p>

          <small>
            Select movies as Featured in your Admin dashboard.
          </small>

        </div>
      `;

      return;
    }

    const signature = movies
      .map(movie => String(movie.id))
      .join("|");

    if (grid.dataset.signature === signature) {
      return;
    }

    grid.dataset.signature = signature;

    grid.innerHTML = movies.map(movie => {

      const movieID = escapeHTML(movie.id);

      const title = escapeHTML(
        movie.title || "Untitled Movie"
      );

      const category = escapeHTML(
        movie.category || "Entertainment"
      );

      const poster = escapeHTML(
        getSafePoster(movie)
      );

      return `
        <article
          class="movie-card thaj-christmas-card"
          data-movie-id="${movieID}"
          tabindex="0"
          role="button"
          aria-label="Watch ${title}"
        >

          <div class="movie-card-poster">

            <img
              src="${poster}"
              alt="${title}"
              loading="lazy"
              onerror="this.onerror=null;this.src='assets/logo.jpeg';"
            >

            <div class="thaj-christmas-card-overlay">
              ✦ CHRISTMAS PICK ✦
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


  /* =======================================================
     9. CHRISTMAS GIFT BUTTON
     ======================================================= */

  function createGiftButton() {
    if (document.querySelector(".thaj-gift")) {
      return;
    }

    const gift = document.createElement("button");

    gift.className = "thaj-gift";

    gift.type = "button";

    gift.textContent = "🎁";

    gift.setAttribute(
      "aria-label",
      "Open Christmas greeting"
    );

    gift.addEventListener("click", showChristmasGreeting);

    document.body.appendChild(gift);
  }


  /* =======================================================
     10. CHRISTMAS GREETING POPUP
     ======================================================= */

  function showChristmasGreeting() {
    if (document.getElementById("thaj-christmas-popup")) {
      return;
    }

    const popup = document.createElement("div");

    popup.id = "thaj-christmas-popup";

    popup.className = "thaj-christmas-popup";

    popup.innerHTML = `
      <div class="thaj-christmas-message">

        <div class="thaj-popup-decoration">
          🎄
        </div>

        <div class="thaj-popup-label">
          THAJ_MEDIA TV NETWORK
        </div>

        <h2>Merry Christmas!</h2>

        <p>
          ThaJ_Media TV wishes you joy, peace
          and unforgettable entertainment
          this Christmas season.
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
      .addEventListener("click", () => {
        popup.remove();
      });

    popup.addEventListener("click", event => {
      if (event.target === popup) {
        popup.remove();
      }
    });
  }


  /* =======================================================
     11. AUTOMATIC CHRISTMAS THEME EXPIRY
     ======================================================= */

  function removeChristmasExperience() {
    document.body.classList.remove("thaj-christmas-active");

    document.querySelector(".thaj-christmas-banner")?.remove();

    document.getElementById("thaj-christmas")?.remove();

    document.getElementById(COLLECTION_ID)?.remove();

    document.querySelector(".thaj-gift")?.remove();

    document.getElementById("thaj-christmas-popup")?.remove();

    if (refreshInterval) {
      clearInterval(refreshInterval);
      refreshInterval = null;
    }
  }


  /* =======================================================
     12. INITIALIZE CHRISTMAS EXPERIENCE
     ======================================================= */

  function startChristmasExperience() {
    if (new Date() >= EXPIRY_DATE) {
      return;
    }

    createChristmasBanner();

    createChristmasDecorations();

    createChristmasCollection();

    createGiftButton();

    renderChristmasMovies();


    /*
       Refresh collection when the Supabase movie
       list becomes available or Featured selections change.
    */

    refreshInterval = window.setInterval(() => {

      if (new Date() >= EXPIRY_DATE) {
        removeChristmasExperience();
        return;
      }

      createChristmasCollection();

      renderChristmasMovies();

    }, 2000);
  }


  /* =======================================================
     13. PAGE READY
     ======================================================= */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      startChristmasExperience
    );

  } else {

    startChristmasExperience();

  }

})();
