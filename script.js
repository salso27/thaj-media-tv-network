
/* =========================================================
   THAJ_MEDIA TV NETWORK
   COMPLETE WEBSITE SCRIPT
   Supabase + Movie Player + Downloads + AI Stories
   Cinematic Effects + Automated Trending Top 5
   ========================================================= */


/* =========================================================
   1. SUPABASE CONFIGURATION
   ========================================================= */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

let db = null;

if (window.supabase?.createClient) {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}


/* =========================================================
   2. GLOBAL VARIABLES
   ========================================================= */

let allMovies = [];
let allStories = [];
let activeMovie = null;
let activeStory = null;
let activeCategory = "All";
let activeSearch = "";
let activeCountry = "All";
let activeSort = "latest";
let notificationTimer = null;
let lenis = null;

const WATCHLIST_KEY = "thaj_media_watchlist";

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);


/* =========================================================
   3. SAFE HELPERS
   ========================================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function safeURL(value) {
  if (!value) return "";

  try {
    const url = new URL(value, window.location.href);

    return ["http:", "https:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function getMovieID(movie) {
  return String(movie?.id ?? "");
}

function getMovieTitle(movie) {
  return movie?.title || "Untitled Movie";
}

function getMoviePoster(movie) {
  return safeURL(movie?.poster_url) || "assets/logo.webp";
}

function getMovieCategory(movie) {
  return movie?.category || "Entertainment";
}

function getMovieDescription(movie) {
  return movie?.description ||
    "Discover this entertainment experience on ThaJ_Media.";
}

function getMovieCountry(movie) {
  return movie?.country || movie?.origin_country || "International";
}

function isMovieFeatured(movie) {
  return movie?.featured === true ||
    movie?.featured === "true" ||
    movie?.featured === 1;
}

function isEnabled(value) {
  return value === true ||
    value === 1 ||
    String(value).toLowerCase() === "true";
}

function getWatchlist() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(WATCHLIST_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved.map(String) : [];
  } catch {
    return [];
  }
}

function saveWatchlist(list) {
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
  } catch {
    showNotification(
      "Watchlist",
      "Your browser could not save this movie."
    );
  }
}

function isSaved(movieID) {
  return getWatchlist().includes(String(movieID));
}


/* =========================================================
   4. NOTIFICATIONS
   ========================================================= */

function showNotification(title, message) {
  const box = $("#movieNotification");

  if (!box) return;

  const titleElement = $("#notificationTitle");
  const messageElement = $("#notificationMessage");

  if (titleElement) titleElement.textContent = title;
  if (messageElement) messageElement.textContent = message;

  box.classList.add("show");

  clearTimeout(notificationTimer);

  notificationTimer = setTimeout(() => {
    box.classList.remove("show");
  }, 4500);
}

$("#notificationClose")?.addEventListener("click", () => {
  $("#movieNotification")?.classList.remove("show");
});


/* =========================================================
   5. TANZANIA CLOCK
   ========================================================= */

function updateTanzaniaClock() {
  const now = new Date();

  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);

  const shortTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(now);

  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(now);

  if ($("#heroClock")) $("#heroClock").textContent = time;
  if ($("#heroDate")) $("#heroDate").textContent = date.toUpperCase();
  if ($("#floatingTime")) $("#floatingTime").textContent = shortTime;
  if ($("#floatingDate")) $("#floatingDate").textContent = "TANZANIA";
}

updateTanzaniaClock();
setInterval(updateTanzaniaClock, 1000);


/* =========================================================
   6. FOOTER YEAR
   ========================================================= */

if ($("#currentYear")) {
  $("#currentYear").textContent = new Date().getFullYear();
}


/* =========================================================
   7. PRELOADER
   ========================================================= */

function hidePreloader() {
  $("#pageLoader")?.classList.add("loaded");
}

window.addEventListener("load", hidePreloader);
setTimeout(hidePreloader, 4500);


/* =========================================================
   8. LENIS SMOOTH SCROLLING
   ========================================================= */

if (
  window.Lenis &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  try {
    lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
      orientation: "vertical"
    });

    function animateLenis(time) {
      lenis.raf(time);
      requestAnimationFrame(animateLenis);
    }

    requestAnimationFrame(animateLenis);
  } catch (error) {
    console.warn("Lenis could not start:", error);
  }
}


/* =========================================================
   9. NAVIGATION & MOBILE MENU
   ========================================================= */

const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");

menuToggle?.addEventListener("click", () => {
  mainNav?.classList.toggle("open");

  menuToggle.setAttribute(
    "aria-expanded",
    String(mainNav?.classList.contains("open"))
  );
});

$$(".main-nav a").forEach(link => {
  link.addEventListener("click", () => {
    mainNav?.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  });
});

document.addEventListener("click", event => {
  if (!mainNav || !menuToggle) return;

  if (
    !mainNav.contains(event.target) &&
    !menuToggle.contains(event.target)
  ) {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
});


/* =========================================================
   10. STICKY HEADER
   ========================================================= */

function updateHeader() {
  const header = $("#siteHeader");

  if (!header) return;

  header.classList.toggle("scrolled", window.scrollY > 40);
}

window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();


/* =========================================================
   11. SCROLL REVEAL
   ========================================================= */

let revealObserver = null;

if ("IntersectionObserver" in window) {
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -35px 0px"
  });
}

function observeRevealElements() {
  $$(".reveal:not(.visible)").forEach(element => {
    if (revealObserver) {
      revealObserver.observe(element);
    } else {
      element.classList.add("visible");
    }
  });
}

observeRevealElements();


/* =========================================================
   12. ANIMATED STATISTICS
   ========================================================= */

let statsStarted = false;

function animateStatistics() {
  if (statsStarted) return;

  const stats = $$(".stat-number");
  const section = $(".stats-grid");

  if (!stats.length || !section) return;

  const observer = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;

    statsStarted = true;

    stats.forEach(element => {
      const target = Number(element.dataset.count || 0);
      const duration = 1500;
      const start = performance.now();

      function updateNumber(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        element.textContent = Math.floor(
          target * eased
        ).toLocaleString();

        if (progress < 1) {
          requestAnimationFrame(updateNumber);
        } else {
          element.textContent = target.toLocaleString();
        }
      }

      requestAnimationFrame(updateNumber);
    });

    observer.disconnect();
  }, { threshold: 0.4 });

  observer.observe(section);
}

animateStatistics();


/* =========================================================
   13. PARALLAX & FOUNDER EFFECT
   ========================================================= */

let scrollFramePending = false;

function updateScrollEffects() {
  const scrollY = window.scrollY;
  const hero = $(".hero-section");
  const heroVisual = $(".hero-visual");
  const founderImage = $("#founderImageWrap");
  const founderBackdrop = $("#founderBackdrop");

  if (hero && scrollY < hero.offsetHeight && heroVisual) {
    heroVisual.style.transform =
      `translateY(${Math.min(scrollY * 0.18, 120)}px)`;
  }

  if (founderImage) {
    const rect = founderImage.getBoundingClientRect();
    const distance = window.innerHeight - rect.top;

    if (distance > 0 && rect.bottom > 0) {
      const progress = Math.max(
        0,
        Math.min(
          distance / (window.innerHeight + rect.height),
          1
        )
      );

      founderImage.style.transform =
        `scale(${1 - progress * 0.045})`;
    }
  }

  if (founderBackdrop) {
    founderBackdrop.style.transform =
      `translateY(${scrollY * -0.08}px)`;
  }

  scrollFramePending = false;
}

window.addEventListener("scroll", () => {
  if (!scrollFramePending) {
    requestAnimationFrame(updateScrollEffects);
    scrollFramePending = true;
  }
}, { passive: true });


/* =========================================================
   14. 3D MOVIE CARD TILT
   ========================================================= */

function enableMovieTilt() {
  if (
    window.matchMedia("(hover: none)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) return;

  $$(".movie-card:not([data-tilt-ready])").forEach(card => {
    card.dataset.tiltReady = "true";

    const poster = card.querySelector(".movie-poster-wrap");
    if (!poster) return;

    card.addEventListener("pointermove", event => {
      const rect = card.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      poster.style.transform =
        `perspective(800px) rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 10}deg)`;
    });

    card.addEventListener("pointerleave", () => {
      poster.style.transform =
        "perspective(800px) rotateX(0deg) rotateY(0deg)";
    });
  });
}


/* =========================================================
   15. MAGNETIC CURSOR
   ========================================================= */

const cursorGlow = $("#cursorGlow");
const cursorDot = $("#cursorDot");

if (
  cursorGlow &&
  cursorDot &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches
) {
  document.addEventListener("pointermove", event => {
    cursorGlow.style.opacity = "1";
    cursorDot.style.opacity = "1";

    cursorGlow.style.left = `${event.clientX}px`;
    cursorGlow.style.top = `${event.clientY}px`;

    cursorDot.style.left = `${event.clientX}px`;
    cursorDot.style.top = `${event.clientY}px`;
  });

  $$(".magnetic").forEach(element => {
    element.addEventListener("pointermove", event => {
      const rect = element.getBoundingClientRect();

      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      element.style.transform =
        `translate(${x * 0.12}px,${y * 0.12}px)`;
    });

    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });
}


/* =========================================================
   16. MOVIE CARD HTML
   ========================================================= */

function createMovieCard(movie) {
  const id = escapeHTML(getMovieID(movie));
  const title = escapeHTML(getMovieTitle(movie));
  const category = escapeHTML(getMovieCategory(movie));
  const country = escapeHTML(getMovieCountry(movie));
  const poster = escapeHTML(getMoviePoster(movie));

  const saved = isSaved(movie.id);

  return `
    <article class="movie-card" data-movie-id="${id}">
      <div class="movie-poster-wrap">

        <img
          class="movie-poster"
          src="${poster}"
          alt="${title}"
          loading="lazy"
          decoding="async"
        >

        <div class="movie-poster-overlay"></div>

        <span class="movie-card-category">${category}</span>

        <button
          class="watchlist-btn ${saved ? "saved" : ""}"
          data-watchlist-id="${id}"
          aria-label="${saved ? "Remove from watchlist" : "Add to watchlist"}"
          title="Watchlist"
          type="button"
        >${saved ? "♥" : "♡"}</button>

        <div class="movie-card-info">
          <h3>${title}</h3>
          <p>${country}</p>
        </div>

        <div class="movie-card-hover">
          <span>▶</span>
        </div>
      </div>

      <div class="movie-card-meta">
        <span>${category}</span>
        <span>VIEW DETAILS ↗</span>
      </div>
    </article>
  `;
}


/* =========================================================
   17. FILTERING & SORTING
   ========================================================= */

function getFilteredMovies() {
  let result = [...allMovies];

  if (activeCategory !== "All") {
    result = result.filter(movie =>
      String(movie.category || "").toLowerCase() ===
      activeCategory.toLowerCase()
    );
  }

  if (activeCountry !== "All") {
    result = result.filter(movie =>
      String(getMovieCountry(movie)).toLowerCase() ===
      activeCountry.toLowerCase()
    );
  }

  if (activeSearch.trim()) {
    const query = activeSearch.toLowerCase();

    result = result.filter(movie => {
      const searchable = [
        movie.title,
        movie.description,
        movie.category,
        movie.country,
        movie.origin_country
      ].join(" ").toLowerCase();

      return searchable.includes(query);
    });
  }

  if (activeSort === "az") {
    result.sort((a, b) =>
      getMovieTitle(a).localeCompare(getMovieTitle(b))
    );
  } else if (activeSort === "oldest") {
    result.sort((a, b) =>
      new Date(a.created_at || 0) -
      new Date(b.created_at || 0)
    );
  } else {
    result.sort((a, b) =>
      new Date(b.created_at || b.updated_at || 0) -
      new Date(a.created_at || a.updated_at || 0)
    );
  }

  return result;
}

function renderMovieGrid() {
  const grid = $("#movieGrid");
  const noResults = $("#noResults");

  if (!grid) return;

  const movies = getFilteredMovies();

  if (!movies.length) {
    grid.innerHTML = "";
    if (noResults) noResults.hidden = false;
    return;
  }

  if (noResults) noResults.hidden = true;

  grid.innerHTML = movies.map(createMovieCard).join("");

  enableMovieTilt();
  observeRevealElements();
}

function populateCountryFilter() {
  const select = $("#countryFilter");
  if (!select) return;

  const previous = activeCountry;

  const countries = [
    ...new Set(
      allMovies.map(getMovieCountry).filter(Boolean)
    )
  ].sort();

  select.innerHTML = `
    <option value="All">All Countries</option>
    ${countries.map(country => `
      <option value="${escapeHTML(country)}">
        ${escapeHTML(country)}
      </option>
    `).join("")}
  `;

  if (countries.includes(previous)) {
    select.value = previous;
  } else {
    select.value = "All";
    activeCountry = "All";
  }
}


/* =========================================================
   18. CATEGORY FILTER EVENTS
   ========================================================= */

$("#movieFilters")?.addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;

  activeCategory = button.dataset.filter || "All";

  $$("#movieFilters .filter-btn").forEach(item => {
    item.classList.toggle("active", item === button);
  });

  renderMovieGrid();
});

$$(".category-card").forEach(button => {
  button.addEventListener("click", () => {
    const category = button.dataset.category;
    if (!category) return;

    activeCategory = category;

    $$("#movieFilters .filter-btn").forEach(item => {
      item.classList.toggle(
        "active",
        item.dataset.filter === category
      );
    });

    renderMovieGrid();

    $("#movies")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
});


/* =========================================================
   19. SMART MOVIE SEARCH
   ========================================================= */

$("#movieSearch")?.addEventListener("input", event => {
  activeSearch = event.target.value || "";
  renderMovieGrid();
});

$("#countryFilter")?.addEventListener("change", event => {
  activeCountry = event.target.value || "All";
  renderMovieGrid();
});

$("#movieSort")?.addEventListener("change", event => {
  activeSort = event.target.value || "latest";
  renderMovieGrid();
});


/* =========================================================
   20. FEATURED MOVIE
   ========================================================= */

function renderFeaturedMovie() {
  const container = $("#featuredMovieContent");
  if (!container) return;

  const featured = allMovies.find(isMovieFeatured);

  if (!featured) {
    container.innerHTML = `
      <div class="featured-placeholder">
        <span class="placeholder-orbit"></span>
        <p>Featured movie will appear here.</p>
      </div>
    `;
    return;
  }

  const id = escapeHTML(getMovieID(featured));
  const title = escapeHTML(getMovieTitle(featured));
  const category = escapeHTML(getMovieCategory(featured));
  const poster = escapeHTML(getMoviePoster(featured));
  const description = escapeHTML(getMovieDescription(featured));

  container.innerHTML = `
    <div class="featured-content">
      <img
        class="featured-image"
        src="${poster}"
        alt="${title}"
        loading="lazy"
      >

      <div class="featured-copy">
        <span class="section-kicker">
          FEATURED MOVIE / ${category}
        </span>

        <h3>${title}</h3>
        <p>${description}</p>

        <button class="btn btn-primary" data-open-movie="${id}">
          Discover Movie ↗
        </button>
      </div>
    </div>
  `;
}


/* =========================================================
   21. HORIZONTAL MOVIE ROWS
   ========================================================= */

function renderHorizontalRows() {
  const latest = $("#newReleasesRow");
  const curated = $("#trendingRow");

  const ordered = [...allMovies].sort((a, b) =>
    new Date(b.created_at || b.updated_at || 0) -
    new Date(a.created_at || a.updated_at || 0)
  );

  if (latest) {
    latest.innerHTML = ordered.length
      ? ordered.slice(0, 12).map(createMovieCard).join("")
      : '<p class="row-empty">No movies available yet.</p>';
  }

  const picks = ordered.filter(isMovieFeatured);

  if (curated) {
    curated.innerHTML = picks.length
      ? picks.map(createMovieCard).join("")
      : '<p class="row-empty">Featured selections will appear here.</p>';
  }

  renderWatchlist();
  enableMovieTilt();
}

function renderWatchlist() {
  const container = $("#watchlistRow");
  if (!container) return;

  const savedIDs = getWatchlist();

  const savedMovies = allMovies.filter(movie =>
    savedIDs.includes(getMovieID(movie))
  );

  container.innerHTML = savedMovies.length
    ? savedMovies.map(createMovieCard).join("")
    : '<p class="row-empty">Save movies to build your personal watchlist.</p>';

  enableMovieTilt();
}


/* =========================================================
   22. WATCHLIST INTERACTIONS
   ========================================================= */

function toggleWatchlist(movieID) {
  const id = String(movieID);
  const list = getWatchlist();

  let updated;

  if (list.includes(id)) {
    updated = list.filter(item => item !== id);

    showNotification(
      "Watchlist updated",
      "Movie removed from your collection."
    );
  } else {
    updated = [...list, id];

    showNotification(
      "Added to watchlist",
      "Movie saved to your personal collection."
    );
  }

  saveWatchlist(updated);

  renderMovieGrid();
  renderHorizontalRows();

  if (activeMovie && getMovieID(activeMovie) === id) {
    updateModalWatchlistButton();
  }
}


/* =========================================================
   23. MOVIE PLAYER STYLES
   ========================================================= */

function addMoviePlayerStyles() {
  if ($("#thajMoviePlayerStyles")) return;

  const style = document.createElement("style");
  style.id = "thajMoviePlayerStyles";

  style.textContent = `
    .thaj-player-panel {
      width:100%;
      margin-top:25px;
      padding:18px;
      border:1px solid rgba(92,190,255,.18);
      border-radius:15px;
      background:linear-gradient(145deg,#101a32,#080e1d);
      color:#f4f7ff;
      font-family:Tahoma,Arial,sans-serif;
    }

    .thaj-player-heading {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      margin-bottom:14px;
      flex-wrap:wrap;
    }

    .thaj-player-heading strong {
      font-size:13px;
      letter-spacing:1px;
    }

    .thaj-player-source {
      color:#62ceff;
      font-size:10px;
      letter-spacing:1px;
      font-weight:bold;
    }

    .thaj-player-screen {
      width:100%;
      aspect-ratio:16/9;
      overflow:hidden;
      border-radius:11px;
      background:#030711;
      border:1px solid rgba(100,180,255,.15);
    }

    .thaj-player-screen iframe {
      width:100%;
      height:100%;
      display:block;
      border:0;
    }

    .thaj-player-status {
      color:#9aacc8;
      font-size:12px;
      line-height:1.7;
      margin-top:12px;
    }

    .thaj-download-area {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:15px;
      flex-wrap:wrap;
      margin-top:18px;
      padding-top:17px;
      border-top:1px solid rgba(130,170,220,.13);
    }

    .thaj-download-area[hidden] {
      display:none !important;
    }

    .thaj-download-info strong {
      display:block;
      font-size:13px;
      margin-bottom:5px;
    }

    .thaj-download-info small {
      color:#91a5c4;
      font-size:11px;
      line-height:1.6;
    }

    .thaj-download-button {
      display:inline-flex;
      align-items:center;
      justify-content:center;
      padding:12px 19px;
      border:0;
      border-radius:7px;
      background:linear-gradient(110deg,#168bd0,#55caff);
      color:#06101d !important;
      font-family:Tahoma,Arial,sans-serif;
      font-size:11px;
      font-weight:900;
      text-decoration:none !important;
      cursor:pointer;
      transition:.25s ease;
    }

    .thaj-download-button:hover {
      transform:translateY(-2px);
      box-shadow:0 8px 25px rgba(50,170,255,.25);
    }

    .thaj-download-button.locked {
      background:#27344b;
      color:#aabbd3 !important;
      cursor:not-allowed;
    }

    @media(max-width:600px) {
      .thaj-player-panel { padding:12px; }
      .thaj-download-area {
        align-items:flex-start;
        flex-direction:column;
      }
      .thaj-download-button { width:100%; }
    }
  `;

  document.head.appendChild(style);
}


/* =========================================================
   24. CREATE MOVIE PLAYER
   ========================================================= */

function createMoviePlayer() {
  addMoviePlayerStyles();

  const modal = $("#movieModal");
  const layout = modal?.querySelector(".modal-layout");

  if (!layout) return null;

  let panel = $("#thajMoviePlayer");

  if (panel) return panel;

  panel = document.createElement("div");
  panel.id = "thajMoviePlayer";
  panel.className = "thaj-player-panel";

  panel.innerHTML = `
    <div class="thaj-player-heading">
      <strong>THAJ_MEDIA CINEMA</strong>
      <span class="thaj-player-source" id="thajPlayerSource">
        READY TO PLAY
      </span>
    </div>

    <div class="thaj-player-screen">
      <iframe
        id="thajPlayerFrame"
        src="about:blank"
        title="ThaJ_Media Movie Player"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin">
      </iframe>
    </div>

    <p class="thaj-player-status" id="thajPlayerStatus">
      Select Watch Movie to start playback.
    </p>

    <div class="thaj-download-area" id="thajDownloadArea" hidden>
      <div class="thaj-download-info">
        <strong id="thajDownloadTitle">Movie Download</strong>
        <small id="thajDownloadNote"></small>
      </div>

      <a
        id="thajDownloadButton"
        class="thaj-download-button"
        href="#"
        target="_blank"
        rel="noopener noreferrer"
        hidden>
        DOWNLOAD MOVIE ↓
      </a>
    </div>
  `;

  layout.insertAdjacentElement("afterend", panel);

  return panel;
}


/* =========================================================
   25. YOUTUBE & GOOGLE DRIVE URL HANDLING
   ========================================================= */

function getYouTubeID(value) {
  if (!value) return "";

  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] || "";
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (url.searchParams.get("v")) {
        return url.searchParams.get("v");
      }

      const parts = url.pathname.split("/").filter(Boolean);

      if (["embed", "shorts", "live"].includes(parts[0])) {
        return parts[1] || "";
      }
    }
  } catch {
    return "";
  }

  return "";
}

function getDriveID(value) {
  if (!value) return "";

  try {
    const url = new URL(value);

    if (
      !url.hostname.includes("drive.google.com") &&
      !url.hostname.includes("docs.google.com")
    ) {
      return "";
    }

    const pathMatch = url.pathname.match(
      /\/file\/d\/([a-zA-Z0-9_-]+)/
    );

    if (pathMatch) return pathMatch[1];

    return url.searchParams.get("id") || "";
  } catch {
    return "";
  }
}


function getMoviePlaybackDetails(movie) {
  const source = String(
    movie.media_source || "youtube"
  ).toLowerCase();

  const youtubeURL = movie.youtube_url ||
    (
      source === "youtube" || !movie.media_source
        ? movie.movie_url
        : ""
    );

  const driveURL = movie.drive_url ||
    (
      source === "drive"
        ? movie.movie_url
        : ""
    );

  const youtubeID = getYouTubeID(youtubeURL);
  const driveID = getDriveID(driveURL);

  let playbackURL = "";
  let playbackType = "";

  if (source === "youtube" || source === "both") {
    if (youtubeID) {
      playbackURL =
        "https://www.youtube-nocookie.com/embed/" +
        encodeURIComponent(youtubeID) +
        "?autoplay=1&rel=0";

      playbackType = "YOUTUBE";
    }
  }

  if (source === "drive") {
    if (driveID) {
      playbackURL =
        "https://drive.google.com/file/d/" +
        encodeURIComponent(driveID) +
        "/preview";

      playbackType = "GOOGLE DRIVE";
    }
  }

  return {
    source,
    youtubeID,
    driveID,
    playbackURL,
    playbackType
  };
}


/* =========================================================
   26. DOWNLOAD CONTROLS
   ========================================================= */

function updateDownloadControls(movie, details) {
  const area = $("#thajDownloadArea");
  const button = $("#thajDownloadButton");
  const title = $("#thajDownloadTitle");
  const note = $("#thajDownloadNote");

  if (!area || !button || !title || !note) return;

  area.hidden = true;
  button.hidden = true;
  button.removeAttribute("href");
  button.classList.remove("locked");
  button.onclick = null;

  if (!isEnabled(movie.download_enabled)) return;

  if (!details.driveID) return;

  area.hidden = false;

  const type = String(
    movie.download_type || "free"
  ).toLowerCase();

  if (type === "paid") {
    const price = Number(movie.download_price || 0);

    title.textContent = "Premium Movie Download";

    note.textContent = price > 0
      ? "Price: TZS " + price.toLocaleString("en-TZ") +
        ". Payment verification is not yet connected."
      : "Paid download. Payment verification is not yet connected.";

    button.hidden = false;
    button.textContent = "PAYMENT REQUIRED";
    button.classList.add("locked");
    button.removeAttribute("href");
    button.removeAttribute("target");

    button.onclick = event => {
      event.preventDefault();

      showNotification(
        "Premium download",
        "Payment verification has not yet been connected. This download is locked."
      );
    };

    return;
  }

  title.textContent = "Free Movie Download";

  note.textContent =
    "This movie is available for free download through Google Drive.";

  button.hidden = false;
  button.textContent = "DOWNLOAD MOVIE ↓";

  button.href =
    "https://drive.google.com/uc?export=download&id=" +
    encodeURIComponent(details.driveID);

  button.target = "_blank";
  button.rel = "noopener noreferrer";
}


/* =========================================================
   27. PLAY MOVIE
   ========================================================= */

function playActiveMovie() {
  if (!activeMovie) return;

  const details = getMoviePlaybackDetails(activeMovie);

  const frame = $("#thajPlayerFrame");
  const status = $("#thajPlayerStatus");
  const sourceLabel = $("#thajPlayerSource");

  if (!frame || !status || !sourceLabel) return;

  if (!details.playbackURL) {
    frame.src = "about:blank";

    status.textContent =
      "The movie playback link is unavailable or invalid. Please contact ThaJ_Media.";

    sourceLabel.textContent = "PLAYBACK UNAVAILABLE";

    showNotification(
      "Playback unavailable",
      "The movie link could not be opened. Please check the media link."
    );

    return;
  }

  frame.src = details.playbackURL;

  sourceLabel.textContent = details.playbackType;

  status.textContent =
    "Now playing: " + getMovieTitle(activeMovie);

  $("#thajMoviePlayer")?.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}


/* =========================================================
   28. MOVIE MODAL
   ========================================================= */

function openMovieModal(movie) {
  if (!movie) return;

  activeMovie = movie;

  const modal = $("#movieModal");
  if (!modal) return;

  const poster = $("#modalPoster");
  const title = $("#modalTitle");
  const category = $("#modalCategory");
  const description = $("#modalDescription");
  const watch = $("#modalWatch");
  const trailer = $("#modalTrailer");
  const note = $("#modalNote");

  if (poster) {
    poster.src = getMoviePoster(movie);
    poster.alt = getMovieTitle(movie);
  }

  if (title) title.textContent = getMovieTitle(movie);

  if (category) {
    category.textContent =
      getMovieCategory(movie).toUpperCase();
  }

  if (description) {
    description.textContent = getMovieDescription(movie);
  }

  const details = getMoviePlaybackDetails(movie);

  createMoviePlayer();

  const frame = $("#thajPlayerFrame");
  const status = $("#thajPlayerStatus");
  const sourceLabel = $("#thajPlayerSource");

  if (frame) frame.src = "about:blank";

  if (status) {
    status.textContent =
      "Select Watch Movie to start playback.";
  }

  if (sourceLabel) {
    sourceLabel.textContent =
      details.playbackType || "READY TO PLAY";
  }

  if (watch) {
    watch.href = "#";
    watch.removeAttribute("target");
    watch.style.display = "inline-flex";
    watch.textContent = "▶ Watch Movie";
  }

  if (trailer) {
    const trailerURL = safeURL(movie.trailer_url);

    if (trailerURL) {
      trailer.href = trailerURL;
      trailer.target = "_blank";
      trailer.rel = "noopener noreferrer";
      trailer.style.display = "inline-flex";
    } else {
      trailer.style.display = "none";
    }
  }

  if (note) {
    note.textContent = details.playbackURL
      ? "Watch this movie directly on ThaJ_Media."
      : "Playback link is not currently available.";
  }

  updateDownloadControls(movie, details);
  updateModalWatchlistButton();

  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function closeMovieModal() {
  const modal = $("#movieModal");
  if (!modal) return;

  const frame = $("#thajPlayerFrame");

  if (frame) frame.src = "about:blank";

  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");

  activeMovie = null;
}

function updateModalWatchlistButton() {
  const button = $("#modalSave");
  if (!button || !activeMovie) return;

  button.textContent = isSaved(activeMovie.id)
    ? "♥ Saved to Watchlist"
    : "+ Watchlist";
}

$("#modalWatch")?.addEventListener("click", event => {
  event.preventDefault();
  playActiveMovie();
});

$("#modalClose")?.addEventListener("click", closeMovieModal);

$("#movieModal")?.addEventListener("click", event => {
  if (event.target.id === "movieModal") {
    closeMovieModal();
  }
});

$("#modalSave")?.addEventListener("click", () => {
  if (activeMovie) toggleWatchlist(activeMovie.id);
});


/* =========================================================
   29. STORY MODAL
   ========================================================= */

function openStoryModal(story) {
  if (!story) return;

  activeStory = story;

  const modal = $("#storyModal");
  if (!modal) return;

  const title = $("#storyModalTitle");
  const introduction = $("#storyModalIntroduction");
  const content = $("#storyModalContent");

  if (title) {
    title.textContent = story.title || "Movie Story";
  }

  if (introduction) {
    introduction.textContent = story.introduction || "";
  }

  if (content) {
    content.textContent = story.story_content || "";
  }

  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function closeStoryModal() {
  const modal = $("#storyModal");
  if (!modal) return;

  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");

  activeStory = null;
}

$("#storyModalClose")?.addEventListener("click", closeStoryModal);

$("#storyModal")?.addEventListener("click", event => {
  if (event.target.id === "storyModal") {
    closeStoryModal();
  }
});

$("#storyViewMovie")?.addEventListener("click", () => {
  if (!activeStory) return;

  const relatedMovie = allMovies.find(movie =>
    getMovieID(movie) === String(activeStory.movie_id)
  );

  if (!relatedMovie) {
    showNotification(
      "Movie unavailable",
      "The related movie could not be found."
    );
    return;
  }

  closeStoryModal();
  openMovieModal(relatedMovie);
});


/* =========================================================
   30. AI MOVIE STORIES
   ========================================================= */

function renderStories() {
  const grid = $("#storyGrid");
  if (!grid) return;

  if (!allStories.length) {
    grid.innerHTML = `
      <div class="story-placeholder">
        <span>✦</span>
        <p>New movie stories will appear here.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = allStories.map(story => {
    const movie = allMovies.find(item =>
      getMovieID(item) === String(story.movie_id)
    );

    const poster = movie
      ? getMoviePoster(movie)
      : "assets/logo.webp";

    const title = escapeHTML(story.title || "Movie Story");

    const intro = escapeHTML(
      story.introduction ||
      "Discover the story behind this movie."
    );

    const movieTitle = escapeHTML(
      movie ? getMovieTitle(movie) : "Movie feature"
    );

    return `
      <article class="story-card" data-story-id="${escapeHTML(story.id)}">
        <img
          src="${escapeHTML(poster)}"
          alt="${movieTitle}"
          loading="lazy"
        >

        <div class="story-card-content">
          <span>THAJ_MEDIA STORY FEATURE</span>
          <h3>${title}</h3>
          <p>${intro}</p>
          <p class="story-related-movie">
            MOVIE: ${movieTitle}
          </p>
          <span class="story-read-more">READ STORY ↗</span>
        </div>
      </article>
    `;
  }).join("");

  observeRevealElements();
}


/* =========================================================
   31. GLOBAL CLICK HANDLER
   ========================================================= */

document.addEventListener("click", event => {
  const watchlistButton =
    event.target.closest("[data-watchlist-id]");

  if (watchlistButton) {
    event.stopPropagation();

    toggleWatchlist(watchlistButton.dataset.watchlistId);
    return;
  }

  const movieButton =
    event.target.closest("[data-open-movie]");

  if (movieButton) {
    event.stopPropagation();

    const movie = allMovies.find(item =>
      getMovieID(item) ===
      String(movieButton.dataset.openMovie)
    );

    openMovieModal(movie);
    return;
  }

  const movieCard = event.target.closest(".movie-card");

  if (movieCard) {
    const movie = allMovies.find(item =>
      getMovieID(item) ===
      String(movieCard.dataset.movieId)
    );

    if (movie) openMovieModal(movie);
    return;
  }

  const storyCard = event.target.closest("[data-story-id]");

  if (storyCard) {
    const story = allStories.find(item =>
      String(item.id) ===
      String(storyCard.dataset.storyId)
    );

    if (story) openStoryModal(story);
  }
});


/* =========================================================
   32. HORIZONTAL SCROLL CONTROLS
   ========================================================= */

$$("[data-scroll-target]").forEach(button => {
  button.addEventListener("click", () => {
    const target = document.getElementById(
      button.dataset.scrollTarget
    );

    if (!target) return;

    const direction = Number(
      button.dataset.direction || 1
    );

    target.scrollBy({
      left: direction * 400,
      behavior: "smooth"
    });
  });
});


/* =========================================================
   33. MOVIE REQUEST VIA WHATSAPP
   ========================================================= */

$("#requestForm")?.addEventListener("submit", event => {
  event.preventDefault();

  const name = $("#requestName")?.value.trim();
  const title = $("#requestTitle")?.value.trim();
  const category = $("#requestCategory")?.value;
  const details = $("#requestDetails")?.value.trim();

  if (!name || !title || !category) {
    showNotification(
      "Incomplete request",
      "Please fill in the required information."
    );
    return;
  }

  const message = [
    "Hello ThaJ_Media TV Network,",
    "",
    "I would like to request a movie.",
    "",
    `Name: ${name}`,
    `Movie/Series: ${title}`,
    `Category: ${category}`,
    `Additional details: ${details || "None"}`,
    "",
    "I understand that the movie request service fee is TZS 1,000, subject to confirmation.",
    "",
    "Thank you."
  ].join("\n");

  const whatsappURL =
    "https://wa.me/255682992091?text=" +
    encodeURIComponent(message);

  window.open(
    whatsappURL,
    "_blank",
    "noopener,noreferrer"
  );

  showNotification(
    "Request prepared",
    "Your movie request is ready to send through WhatsApp."
  );
});


/* =========================================================
   34. PAGE TRANSITIONS
   ========================================================= */

document.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link) return;

  const href = link.getAttribute("href");

  if (
    !href ||
    href.startsWith("#") ||
    href.startsWith("javascript:") ||
    link.target === "_blank" ||
    link.hasAttribute("download")
  ) return;

  let destination;

  try {
    destination = new URL(href, window.location.href);
  } catch {
    return;
  }

  if (destination.origin !== window.location.origin) return;

  const loader = $("#pageLoader");

  if (!loader || destination.href === window.location.href) return;

  event.preventDefault();

  loader.classList.remove("loaded");

  setTimeout(() => {
    window.location.href = destination.href;
  }, 350);
});


/* =========================================================
   35. KEYBOARD MODAL CONTROL
   ========================================================= */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeMovieModal();
    closeStoryModal();
    mainNav?.classList.remove("open");
  }
});


/* =========================================================
   36. SUPABASE MOVIE LOADING
   ========================================================= */

async function loadMovies(showLoading = true) {
  if (!db) {
    console.error("Supabase client is unavailable.");

    showNotification(
      "Connection unavailable",
      "Movie database could not be reached."
    );

    return;
  }

  const grid = $("#movieGrid");

  if (showLoading && grid) {
    grid.innerHTML = `
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
    `;
  }

  try {
    const { data, error } = await db
      .from("movies")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    allMovies = Array.isArray(data) ? data : [];

    // Make movie data accessible to the Trending system.
    window.allMovies = allMovies;

    populateCountryFilter();
    renderMovieGrid();
    renderFeaturedMovie();
    renderHorizontalRows();
    renderStories();

    // Refresh the automatic Trending Top 5.
    if (typeof window.refreshThajTrending === "function") {
      window.refreshThajTrending();
    }

  } catch (error) {
    console.error("Movie loading error:", error);

    if (grid) {
      grid.innerHTML = `
        <div class="row-empty">
          Movies could not be loaded. Please refresh the page.
        </div>
      `;
    }

    showNotification(
      "Movie library unavailable",
      "Please check your connection and try again."
    );
  }
}


/* =========================================================
   37. SUPABASE AI STORY LOADING
   ========================================================= */

async function loadStories() {
  if (!db) return;

  try {
    const { data, error } = await db
      .from("movie_stories")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error) throw error;

    allStories = Array.isArray(data) ? data : [];

    renderStories();

  } catch (error) {
    console.error("Movie story loading error:", error);

    allStories = [];
    renderStories();
  }
}


/* =========================================================
   38. REALTIME MOVIE UPDATES
   ========================================================= */

function subscribeToMovieUpdates() {
  if (!db) return;

  db.channel("thaj-media-movie-updates")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "movies"
      },
      async payload => {
        const newMovie = payload.new;

        await loadMovies(false);

        if (
          payload.eventType === "INSERT" &&
          newMovie?.published === true
        ) {
          showNotification(
            "New movie available",
            `${newMovie.title || "A new movie"} has been added to ThaJ_Media.`
          );
        }
      }
    )
    .subscribe();
}


/* =========================================================
   39. REALTIME STORY UPDATES
   ========================================================= */

function subscribeToStoryUpdates() {
  if (!db) return;

  db.channel("thaj-media-story-updates")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "movie_stories"
      },
      async () => {
        await loadStories();
      }
    )
    .subscribe();
}


/* =========================================================
   40. LAZY IMAGE FALLBACK
   ========================================================= */

document.addEventListener("error", event => {
  const image = event.target;

  if (!(image instanceof HTMLImageElement)) return;

  if (image.dataset.fallbackApplied === "true") return;

  image.dataset.fallbackApplied = "true";
  image.src = "assets/logo.webp";
}, true);


/* =========================================================
   41. AUTOMATED TRENDING TOP 5 — STYLES
   ========================================================= */

(function () {
  "use strict";

  const STYLE_ID = "thaj-trending-styles";
  const SECTION_ID = "thaj-trending-section";

  let trendingMovies = [];
  let currentIndex = 0;
  let autoSlideTimer = null;

  function addTrendingStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;

    style.textContent = `
      #${SECTION_ID} {
        position:relative;
        width:100%;
        padding:75px 0;
        overflow:hidden;
        background:
          radial-gradient(ellipse at 15% 20%,rgba(30,110,190,.13),transparent 45%),
          linear-gradient(135deg,#080d1b,#0b1328 55%,#080d1b);
        color:#f5f8ff;
      }

      #${SECTION_ID} * { box-sizing:border-box; }

      #${SECTION_ID} .thaj-trending-inner {
        width:min(1240px,92%);
        margin:auto;
      }

      #${SECTION_ID} .thaj-trending-heading {
        display:flex;
        align-items:flex-end;
        justify-content:space-between;
        gap:20px;
        margin-bottom:30px;
      }

      #${SECTION_ID} .thaj-trending-kicker {
        color:#65cfff;
        font-size:11px;
        letter-spacing:4px;
        font-weight:700;
        text-transform:uppercase;
        margin-bottom:10px;
      }

      #${SECTION_ID} .thaj-trending-title {
        font-family:Tahoma,Arial,sans-serif;
        font-size:clamp(25px,4vw,43px);
        line-height:1.15;
        font-weight:900;
        letter-spacing:-1.5px;
        margin:0;
      }

      #${SECTION_ID} .thaj-trending-title span {
        color:#55caff;
      }

      #${SECTION_ID} .thaj-trending-subtitle {
        color:#94a8c9;
        font-size:12px;
        margin-top:10px;
      }

      #${SECTION_ID} .thaj-trending-live {
        display:inline-flex;
        align-items:center;
        gap:8px;
        color:#75e6bd;
        font-size:10px;
        font-weight:800;
        letter-spacing:1.5px;
        white-space:nowrap;
      }

      #${SECTION_ID} .thaj-live-dot {
        width:7px;
        height:7px;
        background:#4ce5a5;
        border-radius:50%;
        box-shadow:0 0 12px #4ce5a5;
        animation:thajLivePulse 1.5s infinite;
      }

      @keyframes thajLivePulse {
        50% { opacity:.35; transform:scale(.7); }
      }

      #${SECTION_ID} .thaj-trending-slider {
        position:relative;
        overflow:hidden;
      }

      #${SECTION_ID} .thaj-trending-track {
        display:flex;
        gap:20px;
        transition:transform .75s cubic-bezier(.2,.75,.25,1);
        will-change:transform;
      }

      #${SECTION_ID} .thaj-trending-card {
        position:relative;
        flex:0 0 calc((100% - 40px)/3);
        min-width:0;
        overflow:hidden;
        border-radius:13px;
        background:#111d35;
        border:1px solid rgba(115,174,255,.12);
        cursor:pointer;
        transition:transform .4s ease,border-color .4s ease,box-shadow .4s ease;
      }

      #${SECTION_ID} .thaj-trending-card:hover {
        transform:translateY(-9px);
        border-color:rgba(80,195,255,.7);
        box-shadow:0 18px 45px rgba(0,0,0,.4);
      }

      #${SECTION_ID} .thaj-trending-poster {
        position:relative;
        width:100%;
        aspect-ratio:16/10;
        overflow:hidden;
        background:#172641;
      }

      #${SECTION_ID} .thaj-trending-poster img {
        width:100%;
        height:100%;
        display:block;
        object-fit:cover;
        transition:transform .8s cubic-bezier(.2,.7,.2,1);
      }

      #${SECTION_ID} .thaj-trending-card:hover img {
        transform:scale(1.09);
      }

      #${SECTION_ID} .thaj-trending-overlay {
        position:absolute;
        inset:0;
        background:linear-gradient(0deg,rgba(3,8,19,.94),rgba(3,8,19,.08) 70%);
      }

      #${SECTION_ID} .thaj-trending-rank {
        position:absolute;
        top:12px;
        left:12px;
        z-index:2;
        font-size:23px;
        font-weight:900;
        color:white;
        text-shadow:0 2px 12px rgba(0,0,0,.7);
        font-style:italic;
      }

      #${SECTION_ID} .thaj-trending-rank small {
        display:block;
        font-size:8px;
        letter-spacing:2px;
        color:#63d1ff;
        font-style:normal;
      }

      #${SECTION_ID} .thaj-trending-card-info {
        padding:15px 15px 18px;
      }

      #${SECTION_ID} .thaj-trending-category {
        color:#63ceff;
        font-size:9px;
        text-transform:uppercase;
        letter-spacing:1.8px;
        font-weight:800;
      }

      #${SECTION_ID} .thaj-trending-movie-title {
        color:#f5f8ff;
        font-size:15px;
        line-height:1.4;
        font-weight:800;
        margin:8px 0 0;
        font-family:Tahoma,Arial,sans-serif;
      }

      #${SECTION_ID} .thaj-trending-empty {
        padding:35px 20px;
        text-align:center;
        color:#91a5c5;
        background:rgba(20,35,60,.5);
        border:1px solid rgba(115,174,255,.12);
        border-radius:12px;
        width:100%;
      }

      #${SECTION_ID} .thaj-trending-controls {
        display:flex;
        align-items:center;
        justify-content:space-between;
        margin-top:23px;
      }

      #${SECTION_ID} .thaj-trending-dots {
        display:flex;
        gap:7px;
        align-items:center;
      }

      #${SECTION_ID} .thaj-trending-dot {
        width:7px;
        height:7px;
        border:0;
        border-radius:10px;
        background:#344663;
        padding:0;
        cursor:pointer;
        transition:.3s ease;
      }

      #${SECTION_ID} .thaj-trending-dot.active {
        width:25px;
        background:#59caff;
      }

      #${SECTION_ID} .thaj-trending-arrows {
        display:flex;
        gap:9px;
      }

      #${SECTION_ID} .thaj-trending-arrow {
        width:39px;
        height:39px;
        border-radius:50%;
        border:1px solid rgba(110,190,255,.3);
        color:#dff5ff;
        background:rgba(35,65,105,.35);
        cursor:pointer;
        font-size:18px;
        transition:.3s ease;
      }

      #${SECTION_ID} .thaj-trending-arrow:hover {
        background:#168bd0;
        border-color:#168bd0;
        transform:scale(1.08);
      }

      @media(max-width:850px) {
        #${SECTION_ID} .thaj-trending-card {
          flex-basis:calc((100% - 20px)/2);
        }
      }

      @media(max-width:560px) {
        #${SECTION_ID} { padding:52px 0; }

        #${SECTION_ID} .thaj-trending-heading {
          align-items:flex-start;
          flex-direction:column;
          gap:13px;
        }

        #${SECTION_ID} .thaj-trending-card {
          flex-basis:82%;
        }

        #${SECTION_ID} .thaj-trending-track {
          gap:13px;
        }

        #${SECTION_ID} .thaj-trending-controls {
          margin-top:18px;
        }

        #${SECTION_ID} .thaj-trending-card-info {
          padding:12px;
        }
      }

      @media(prefers-reduced-motion:reduce) {
        #${SECTION_ID} *,
        #${SECTION_ID} *::before,
        #${SECTION_ID} *::after {
          animation-duration:.01ms !important;
          transition-duration:.01ms !important;
        }
      }
    `;

    document.head.appendChild(style);
  }


  /* =======================================================
     42. CREATE TRENDING SECTION
     ======================================================= */

  function createTrendingSection() {
    if (document.getElementById(SECTION_ID)) return;

    const section = document.createElement("section");
    section.id = SECTION_ID;

    section.innerHTML = `
      <div class="thaj-trending-inner">

        <div class="thaj-trending-heading">
          <div>
            <div class="thaj-trending-kicker">
              What's happening now
            </div>

            <h2 class="thaj-trending-title">
              TRENDING <span>NOW.</span>
            </h2>

            <p class="thaj-trending-subtitle">
              Discover the five latest releases on ThaJ_Media.
            </p>
          </div>

          <div class="thaj-trending-live">
            <span class="thaj-live-dot"></span>
            AUTOMATIC UPDATES
          </div>
        </div>

        <div class="thaj-trending-slider">
          <div class="thaj-trending-track" id="thajTrendingTrack"></div>
        </div>

        <div class="thaj-trending-controls">
          <div class="thaj-trending-dots" id="thajTrendingDots"></div>

          <div class="thaj-trending-arrows">
            <button class="thaj-trending-arrow"
              id="thajTrendingPrev"
              aria-label="Previous movies">‹</button>

            <button class="thaj-trending-arrow"
              id="thajTrendingNext"
              aria-label="Next movies">›</button>
          </div>
        </div>

      </div>
    `;

    const possibleAnchors = [
      "#featuredSection",
      "#featured",
      ".featured-section",
      "#moviesSection",
      "#movies",
      ".movies-section",
      "#movieGrid",
      ".movies-grid"
    ];

    let anchor = null;

    for (const selector of possibleAnchors) {
      anchor = document.querySelector(selector);
      if (anchor) break;
    }

    if (anchor) {
      const target = anchor.closest("section") || anchor;
      target.parentNode.insertBefore(section, target);
    } else {
      const footer = document.querySelector("footer");

      if (footer) {
        footer.parentNode.insertBefore(section, footer);
      } else {
        document.body.appendChild(section);
      }
    }

    $("#thajTrendingPrev")?.addEventListener(
      "click",
      () => moveTrending(-1)
    );

    $("#thajTrendingNext")?.addEventListener(
      "click",
      () => moveTrending(1)
    );

    section.addEventListener("mouseenter", stopAutoSlide);
    section.addEventListener("mouseleave", startAutoSlide);
    section.addEventListener("focusin", stopAutoSlide);
    section.addEventListener("focusout", startAutoSlide);

    setupTrendingSwipe(section);
  }


  /* =======================================================
     43. GET LATEST FIVE MOVIES
     ======================================================= */

  function getLatestFive() {
    const source = Array.isArray(window.allMovies)
      ? window.allMovies
      : [];

    return [...source]
      .filter(movie => movie && movie.published !== false)
      .sort((a, b) => {
        const dateA = new Date(
          a.created_at || a.updated_at || 0
        ).getTime();

        const dateB = new Date(
          b.created_at || b.updated_at || 0
        ).getTime();

        return dateB - dateA;
      })
      .slice(0, 5);
  }


  /* =======================================================
     44. RENDER TRENDING
     ======================================================= */

  function renderTrending() {
    const track = $("#thajTrendingTrack");
    const dots = $("#thajTrendingDots");

    if (!track || !dots) return;

    trendingMovies = getLatestFive();

    track.innerHTML = "";
    dots.innerHTML = "";
    currentIndex = 0;

    if (!trendingMovies.length) {
      track.innerHTML = `
        <div class="thaj-trending-empty">
          New movies will appear here automatically after publication.
        </div>
      `;

      stopAutoSlide();
      return;
    }

    trendingMovies.forEach((movie, index) => {
      const card = document.createElement("article");

      card.className = "thaj-trending-card";
      card.dataset.movieId = movie.id;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute(
        "aria-label",
        "View " + getMovieTitle(movie)
      );

      const image = document.createElement("div");
      image.className = "thaj-trending-poster";

      const img = document.createElement("img");
      img.src = getMoviePoster(movie);
      img.alt = getMovieTitle(movie);
      img.loading = "lazy";

      img.onerror = function () {
        this.style.opacity = "0";
      };

      const overlay = document.createElement("div");
      overlay.className = "thaj-trending-overlay";

      const rank = document.createElement("div");
      rank.className = "thaj-trending-rank";
      rank.textContent = String(index + 1).padStart(2, "0");

      const rankLabel = document.createElement("small");
      rankLabel.textContent = "TRENDING";
      rank.appendChild(rankLabel);

      image.append(img, overlay, rank);

      const info = document.createElement("div");
      info.className = "thaj-trending-card-info";

      const category = document.createElement("div");
      category.className = "thaj-trending-category";
      category.textContent = getMovieCategory(movie);

      const title = document.createElement("h3");
      title.className = "thaj-trending-movie-title";
      title.textContent = getMovieTitle(movie);

      info.append(category, title);
      card.append(image, info);

      const openMovie = () => {
        openMovieModal(movie);
      };

      card.addEventListener("click", openMovie);

      card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openMovie();
        }
      });

      track.appendChild(card);

      const dot = document.createElement("button");
      dot.className = "thaj-trending-dot";
      dot.type = "button";

      dot.setAttribute(
        "aria-label",
        "Show trending movie " + (index + 1)
      );

      dot.addEventListener("click", () => {
        currentIndex = Math.min(index, getMaximumIndex());
        updateTrendingPosition();
        restartAutoSlide();
      });

      dots.appendChild(dot);
    });

    updateTrendingPosition();
    startAutoSlide();
  }


  /* =======================================================
     45. TRENDING SLIDER MOVEMENT
     ======================================================= */

  function getVisibleCards() {
    if (window.innerWidth <= 560) return 1;
    if (window.innerWidth <= 850) return 2;
    return 3;
  }

  function getMaximumIndex() {
    return Math.max(
      0,
      trendingMovies.length - getVisibleCards()
    );
  }

  function updateTrendingPosition() {
    const track = $("#thajTrendingTrack");
    const dots = $$("#thajTrendingDots button");

    if (!track) return;

    currentIndex = Math.min(
      currentIndex,
      getMaximumIndex()
    );

    const cards = track.querySelectorAll(
      ".thaj-trending-card"
    );

    if (!cards.length) return;

    const cardWidth =
      cards[0].getBoundingClientRect().width;

    const gap =
      parseFloat(getComputedStyle(track).gap) || 0;

    track.style.transform =
      `translateX(-${currentIndex * (cardWidth + gap)}px)`;

    dots.forEach((dot, index) => {
      dot.classList.toggle(
        "active",
        index === currentIndex
      );
    });
  }

  function moveTrending(direction) {
    const max = getMaximumIndex();

    if (max <= 0) return;

    currentIndex += direction;

    if (currentIndex > max) currentIndex = 0;
    if (currentIndex < 0) currentIndex = max;

    updateTrendingPosition();
    restartAutoSlide();
  }


  /* =======================================================
     46. TRENDING AUTO SLIDE
     ======================================================= */

  function stopAutoSlide() {
    if (autoSlideTimer) {
      clearInterval(autoSlideTimer);
      autoSlideTimer = null;
    }
  }

  function startAutoSlide() {
    stopAutoSlide();

    if (
      getMaximumIndex() <= 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) return;

    autoSlideTimer = setInterval(() => {
      const max = getMaximumIndex();

      currentIndex =
        currentIndex >= max ? 0 : currentIndex + 1;

      updateTrendingPosition();
    }, 4000);
  }

  function restartAutoSlide() {
    startAutoSlide();
  }


  /* =======================================================
     47. TRENDING TOUCH / SWIPE
     ======================================================= */

  function setupTrendingSwipe(section) {
    const slider = section.querySelector(
      ".thaj-trending-slider"
    );

    if (!slider) return;

    let startX = 0;

    slider.addEventListener("touchstart", event => {
      startX = event.touches[0].clientX;
    }, { passive: true });

    slider.addEventListener("touchend", event => {
      const endX = event.changedTouches[0].clientX;
      const difference = startX - endX;

      if (Math.abs(difference) > 45) {
        moveTrending(difference > 0 ? 1 : -1);
      }
    }, { passive: true });
  }


  /* =======================================================
     48. TRENDING REFRESH & INITIALIZATION
     ======================================================= */

  function refreshTrending() {
    renderTrending();
  }

  window.refreshThajTrending = refreshTrending;

  function initializeTrending() {
    addTrendingStyles();
    createTrendingSection();
    renderTrending();

    window.addEventListener(
      "resize",
      updateTrendingPosition
    );

    // Wait for the initial Supabase movie request.
    let attempts = 0;

    const waitForMovies = setInterval(() => {
      attempts++;

      if (
        Array.isArray(window.allMovies) &&
        window.allMovies.length > 0
      ) {
        renderTrending();
        clearInterval(waitForMovies);
      }

      if (attempts >= 30) {
        clearInterval(waitForMovies);
      }
    }, 500);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeTrending
    );
  } else {
    initializeTrending();
  }

})();


/* =========================================================
   49. INITIALIZE WEBSITE
   ========================================================= */

async function initializeThaJMedia() {
  observeRevealElements();
  animateStatistics();
  updateHeader();
  updateScrollEffects();

  if (!db) {
    showNotification(
      "Database unavailable",
      "Please check the Supabase connection."
    );

    return;
  }

  await loadMovies();
  await loadStories();

  subscribeToMovieUpdates();
  subscribeToStoryUpdates();

  console.log(
    "ThaJ_Media TV Network initialized successfully."
  );
}

initializeThaJMedia();


/* =========================================================
   END OF THAJ_MEDIA TV NETWORK SCRIPT
   ========================================================= */
