
/* ============================================================
   THAJ_MEDIA TV NETWORK
   V6.0 — PREMIUM CINEMA EXPERIENCE
   Supabase | Smart Player | Trending Top 10 | Watchlist
   ============================================================ */

"use strict";

/* ============================================================
   1. CONFIGURATION
   ============================================================ */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

const STORAGE = {
  watchlist: "thaj_tv_watchlist_v5",
  history: "thaj_tv_history_v5",
  preferences: "thaj_tv_preferences_v6"
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

let db = null;
let allMovies = [];
let activeMovie = null;
let activeCategory = "all";
let playerSession = 0;
let playerTimer = null;
let toastTimer = null;
let currentPage = "home";

/* ============================================================
   2. SUPABASE INITIALISATION
   ============================================================ */

function initialiseSupabase() {
  if (!window.supabase ||
      typeof window.supabase.createClient !== "function") {
    console.error("Supabase SDK is unavailable.");
    return false;
  }

  try {
    db = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );
    return true;
  } catch (error) {
    console.error("Supabase initialisation failed:", error);
    return false;
  }
}

/* ============================================================
   3. UTILITIES
   ============================================================ */

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function safeImage(url) {
  if (!url) return "./assets/logo.png";

  try {
    const parsed = new URL(url, location.href);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "./assets/logo.png";
    }
    return parsed.href;
  } catch {
    return "./assets/logo.png";
  }
}

function readStorage(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Storage unavailable:", error);
  }
}

function movieId(movie) {
  return String(movie?.id ?? movie?.title ?? "");
}

function findMovie(id) {
  return allMovies.find(movie => movieId(movie) === String(id));
}

function moviePoster(movie) {
  return safeImage(movie?.poster_url || movie?.poster);
}

function movieYear(movie) {
  const value = movie?.release_year ||
    movie?.year ||
    movie?.updated_at ||
    movie?.created_at;

  if (!value) return "";

  if (/^\d{4}$/.test(String(value))) return String(value);

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : String(date.getFullYear());
}

function isFeatured(movie) {
  return movie?.featured === true ||
    String(movie?.featured).toLowerCase() === "true";
}

function toast(message) {
  const element = $("#toast");

  if (!element) {
    console.log(message);
    return;
  }

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    element.classList.remove("show");
  }, 3000);
}

function safeText(value, fallback = "") {
  return value ? String(value) : fallback;
}

/* ============================================================
   4. MOVIE DATA — SUPABASE
   ============================================================ */

async function loadMovies() {
  const latest = $("#latestMovies");
  const trending = $("#trendingMovies");

  if (!db) {
    showMovieError("Movie service is unavailable. Please refresh.");
    return;
  }

  if (latest) {
    latest.innerHTML = '<div class="loading-placeholder">Loading your cinema...</div>';
  }

  if (trending) {
    trending.innerHTML = '<div class="loading-placeholder">Preparing Top 10...</div>';
  }

  try {
    let result = await db
      .from("movies")
      .select("*")
      .eq("published", true)
      .order("updated_at", { ascending: false });

    if (result.error &&
        /updated_at|column/i.test(result.error.message || "")) {
      result = await db
        .from("movies")
        .select("*")
        .eq("published", true);
    }

    if (result.error) throw result.error;

    allMovies = Array.isArray(result.data) ? result.data : [];

    renderAllSections();
    updateHeroFromFeatured();
    updateMovieCounts();

    console.log("ThaJ_Media movies loaded:", allMovies.length);

    if (!allMovies.length) showEmptyLibrary();

  } catch (error) {
    console.error("Movie service error:", error);
    showMovieError(
      "We could not load the movie library. Please check your connection."
    );
  }
}

function showMovieError(message) {
  ["#latestMovies", "#trendingMovies"].forEach(selector => {
    const element = $(selector);
    if (element) {
      element.innerHTML =
        `<div class="movie-empty">${escapeHTML(message)}</div>`;
    }
  });
}

function showEmptyLibrary() {
  ["#latestMovies", "#trendingMovies"].forEach(selector => {
    const element = $(selector);
    if (element) {
      element.innerHTML =
        '<div class="movie-empty">New movies are coming soon.</div>';
    }
  });
}

function updateMovieCounts() {
  const count = $("#movieCount");
  if (count) count.textContent = allMovies.length;
}

/* ============================================================
   5. WATCHLIST STORAGE
   ============================================================ */

function getWatchlist() {
  return readStorage(STORAGE.watchlist).map(String);
}

function toggleWatchlist(movie) {
  if (!movie) return;

  const id = movieId(movie);
  let items = getWatchlist();

  if (items.includes(id)) {
    items = items.filter(item => item !== id);
    toast("Removed from My List.");
  } else {
    items.unshift(id);
    toast("Added to My List.");
  }

  writeStorage(STORAGE.watchlist, items);

  updateSaveButton();
  renderLatest();
  renderTrending();
  renderWatchlist();
}

function updateSaveButton() {
  const button = $("#saveMovieBtn");
  if (!button || !activeMovie) return;

  const saved = getWatchlist().includes(movieId(activeMovie));

  button.textContent = saved
    ? "♥ Saved to My List"
    : "＋ Add to My List";
}

function renderWatchlist() {
  const container = $("#watchlistMovies");
  if (!container) return;

  const movies = getWatchlist()
    .map(findMovie)
    .filter(Boolean);

  renderCollection(
    container,
    movies,
    "Your list is empty. Add movies to build your collection."
  );
}

$("#saveMovieBtn")?.addEventListener("click", () => {
  toggleWatchlist(activeMovie);
});

/* ============================================================
   6. MOVIE CARD COMPONENT
   ============================================================ */

function movieCard(movie, options = {}) {
  const id = movieId(movie);
  const saved = getWatchlist().includes(id);
  const rank = options.rank || null;
  const poster = moviePoster(movie);

  return `
    <article class="movie-card ${rank ? "ranked-movie-card" : ""}"
      data-movie-id="${escapeHTML(id)}">

      <div class="movie-poster">

        ${rank ? `
          <div class="trending-rank">
            ${String(rank).padStart(2, "0")}
          </div>
        ` : ""}

        <img
          src="${escapeHTML(poster)}"
          alt="${escapeHTML(movie.title || "Movie poster")}"
          loading="lazy"
          decoding="async"
          onerror="this.onerror=null;this.src='./assets/logo.png';"
        >

        ${isFeatured(movie)
          ? '<span class="movie-badge">FEATURED</span>'
          : ""
        }

        <div class="movie-play-overlay">
          <span>▶</span>
        </div>

        <button
          type="button"
          class="movie-save-btn"
          data-save-id="${escapeHTML(id)}"
          aria-label="${saved ? "Remove from My List" : "Add to My List"}"
        >${saved ? "♥" : "＋"}</button>

      </div>

      <div class="movie-info">
        <h3>${escapeHTML(movie.title || "Untitled Movie")}</h3>
        <p>
          ${escapeHTML(movie.category || "Entertainment")}
          ${movieYear(movie) ? " • " + movieYear(movie) : ""}
        </p>
      </div>

    </article>
  `;
}

function renderCollection(container, movies, emptyMessage) {
  if (!container) return;

  container.innerHTML = movies.length
    ? movies.map(movie => movieCard(movie)).join("")
    : `<div class="empty-state">${escapeHTML(emptyMessage)}</div>`;
}

/* ============================================================
   7. HOME SECTIONS
   ============================================================ */

function renderAllSections() {
  renderLatest();
  renderTrending();
  renderWatchlist();
  renderHistory();
}

function renderLatest() {
  let movies = [...allMovies];

  if (activeCategory !== "all") {
    movies = movies.filter(movie =>
      String(movie.category || "")
        .toLowerCase()
        .includes(activeCategory)
    );
  }

  renderCollection(
    $("#latestMovies"),
    movies,
    "No movies available in this category."
  );
}

function renderTrending() {
  const featured = allMovies.filter(isFeatured);

  // Featured movies appear first; remaining slots are filled
  // with the latest published movies without duplicates.
  const ordered = [
    ...featured,
    ...allMovies.filter(movie => !featured.includes(movie))
  ].slice(0, 10);

  const container = $("#trendingMovies");
  if (!container) return;

  container.classList.add("trending-top-ten");

  if (!ordered.length) {
    container.innerHTML =
      '<div class="empty-state">Trending movies are coming soon.</div>';
    return;
  }

  container.innerHTML = ordered.map((movie, index) =>
    movieCard(movie, { rank: index + 1 })
  ).join("");

  const section = $("#trendingSection");
  if (section) {
    const heading = $("h2", section);
    if (heading) heading.textContent = "Trending Top 10";
  }
}

function updateHeroFromFeatured() {
  const featured = allMovies.find(isFeatured);
  const hero = $(".hero-background");

  if (!hero || !featured) return;

  const image = moviePoster(featured);

  hero.style.backgroundImage = `
    linear-gradient(90deg,
      #080a12 0%,
      rgba(8,10,18,.94) 28%,
      rgba(8,10,18,.48) 70%,
      rgba(8,10,18,.18) 100%),
    linear-gradient(0deg,#080a12 0%,transparent 55%),
    url("${image}")
  `;

  hero.style.backgroundSize = "cover";
  hero.style.backgroundPosition = "center";

  const title = $("#heroTitle");
  const description = $("#heroDescription");

  if (title) title.textContent = featured.title || "Featured Movie";

  if (description) {
    description.textContent = featured.description ||
      "Discover your next favourite movie on ThaJ_Media.";
  }

  const heroPlay = $("#heroWatchBtn");

  if (heroPlay) {
    heroPlay.onclick = () => openMovie(featured);
  }
}

/* ============================================================
   8. CATEGORY FILTERS
   ============================================================ */

function selectCategory(category, button) {
  const value = String(category || "all").trim().toLowerCase();

  activeCategory = ["all", "for you"].includes(value)
    ? "all"
    : value;

  $$("#categoryList button").forEach(item => {
    const selected = item === button;
    item.classList.toggle("active", selected);
    item.setAttribute("aria-pressed", selected ? "true" : "false");
  });

  renderLatest();

  $("#latestSection")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

$("#categoryList")?.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  selectCategory(
    button.dataset.category || button.textContent,
    button
  );
});

/* ============================================================
   9. MOVIE DETAILS
   ============================================================ */

function openMovie(movieOrId) {
  const movie = typeof movieOrId === "object"
    ? movieOrId
    : findMovie(movieOrId);

  if (!movie) return;

  activeMovie = movie;

  const details = $("#movieDetails");
  const backdrop = $("#detailBackdrop");

  if (backdrop) {
    backdrop.style.backgroundImage =
      `url("${moviePoster(movie)}")`;
  }

  const title = $("#detailTitle");
  const meta = $("#detailMeta");
  const description = $("#detailDescription");

  if (title) title.textContent = movie.title || "Untitled Movie";

  if (meta) {
    meta.textContent = [
      movie.category || "Entertainment",
      movieYear(movie)
    ].filter(Boolean).join(" • ");
  }

  if (description) {
    description.textContent = movie.description ||
      "Discover this movie on ThaJ_Media TV Network.";
  }

  updateSaveButton();

  if (details) {
    details.style.display = "block";
    details.classList.add("active", "open");
    details.setAttribute("aria-hidden", "false");
  }

  document.body.style.overflow = "hidden";
  addToHistory(movie);
}

function closeMovieDetails() {
  const details = $("#movieDetails");
  if (!details) return;

  details.style.display = "none";
  details.classList.remove("active", "open");
  details.setAttribute("aria-hidden", "true");

  if (!$("#videoPlayer")?.classList.contains("active")) {
    document.body.style.overflow = "";
  }
}

$("#detailClose")?.addEventListener("click", closeMovieDetails);

/* ============================================================
   10. VIEWING HISTORY
   ============================================================ */

function getHistory() {
  return readStorage(STORAGE.history);
}

function addToHistory(movie) {
  if (!movie) return;

  const id = movieId(movie);

  let history = getHistory().filter(item =>
    String(item.id) !== id
  );

  history.unshift({
    id,
    watchedAt: new Date().toISOString()
  });

  writeStorage(STORAGE.history, history.slice(0, 30));
  renderHistory();
}

function getHistoryMovies() {
  return getHistory()
    .map(item => findMovie(item.id))
    .filter(Boolean);
}

function renderHistory() {
  const movies = getHistoryMovies();

  const continueSection = $("#continueWatchingSection");
  const recentSection = $("#recentlyWatchedSection");

  if (continueSection) {
    continueSection.style.display = movies.length ? "" : "none";
  }

  if (recentSection) {
    recentSection.style.display = movies.length ? "" : "none";
  }

  renderContinueWatching(movies);

  renderCollection(
    $("#recentlyWatchedMovies"),
    movies.slice(0, 10),
    "Movies you open will appear here."
  );
}

function renderContinueWatching(movies = getHistoryMovies()) {
  const container = $("#continueWatchingMovies");
  if (!container) return;

  container.innerHTML = movies.slice(0, 10).map(movie => `
    <article class="continue-card"
      data-movie-id="${escapeHTML(movieId(movie))}">
      <img
        src="${escapeHTML(moviePoster(movie))}"
        alt="${escapeHTML(movie.title || "Movie")}"
        loading="lazy"
      >
      <div class="continue-progress"><span></span></div>
      <div class="continue-card-info">
        <h3>${escapeHTML(movie.title || "Untitled Movie")}</h3>
        <p>Recently opened</p>
      </div>
    </article>
  `).join("");
}

$("#clearHistoryBtn")?.addEventListener("click", () => {
  writeStorage(STORAGE.history, []);
  renderHistory();
  toast("Viewing history cleared.");
});

/* ============================================================
   11. YOUTUBE AND GOOGLE DRIVE SOURCE PARSERS
   ============================================================ */

function getYouTubeId(url) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    if (host === "youtu.be" || host.endsWith(".youtu.be")) {
      return parsed.pathname.split("/").filter(Boolean)[0] || null;
    }

    if (host.includes("youtube.com")) {
      if (parsed.pathname === "/watch") {
        return parsed.searchParams.get("v");
      }

      const parts = parsed.pathname.split("/").filter(Boolean);

      if (["embed", "shorts", "live"].includes(parts[0])) {
        return parts[1] || null;
      }
    }
  } catch {}

  return null;
}

function getDriveId(url) {
  if (!url) return null;

  const value = String(url);

  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/
  ];

  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match) return match[1];
  }

  return null;
}

function getPlayerSource(movie) {
  if (!movie) return null;

  const urls = [
    movie.youtube_url,
    movie.drive_url,
    movie.movie_url
  ].filter(Boolean);

  const preferred = String(movie.media_source || "").toLowerCase();

  const youtube = urls.find(url => getYouTubeId(url));
  const drive = urls.find(url => getDriveId(url));

  if (preferred.includes("youtube") && youtube) {
    return {
      type: "youtube",
      url: `https://www.youtube-nocookie.com/embed/${getYouTubeId(youtube)}?autoplay=1&playsinline=1&rel=0&controls=1`
    };
  }

  if (preferred.includes("drive") && drive) {
    return {
      type: "drive",
      url: `https://drive.google.com/file/d/${getDriveId(drive)}/preview`
    };
  }

  if (youtube) {
    return {
      type: "youtube",
      url: `https://www.youtube-nocookie.com/embed/${getYouTubeId(youtube)}?autoplay=1&playsinline=1&rel=0&controls=1`
    };
  }

  if (drive) {
    return {
      type: "drive",
      url: `https://drive.google.com/file/d/${getDriveId(drive)}/preview`
    };
  }

  const direct = urls.find(url => {
    try {
      return ["http:", "https:"].includes(new URL(url).protocol);
    } catch {
      return false;
    }
  });

  return direct ? { type: "direct", url: direct } : null;
}

/* ============================================================
   12. THAJ PLAYER — PREMIUM CINEMA
   ============================================================ */

function playerBranding() {
  return `
    <div class="thaj-player-brand">
      <span class="thaj-player-brand-name">THAJ_<b>MEDIA</b></span>
      <span class="thaj-player-brand-tagline">ENTERTAINMENT WITHOUT BORDERS</span>
    </div>
  `;
}

function playerMessage(title, message, retry = false) {
  const stage = $("#playerStage");
  if (!stage) return;

  stage.innerHTML = `
    <div class="thaj-player-message">
      ${playerBranding()}
      <div class="thaj-player-message-icon">▶</div>
      <h3>${escapeHTML(title)}</h3>
      <p>${escapeHTML(message)}</p>
      ${retry ? `
        <button type="button" id="playerRetryBtn" class="thaj-player-retry">
          TRY AGAIN
        </button>
      ` : ""}
      <div class="thaj-player-footer">
        WATCH MORE. DISCOVER MORE. THAJ_MEDIA.
      </div>
    </div>
  `;

  $("#playerRetryBtn")?.addEventListener("click", () => {
    if (activeMovie) watchMovie(activeMovie);
  });
}

function playerLoading() {
  const stage = $("#playerStage");
  if (!stage) return;

  stage.innerHTML = `
    <div class="thaj-player-loading">
      ${playerBranding()}
      <div class="thaj-player-spinner"></div>
      <h3>Preparing your cinema experience</h3>
      <p>Please wait while your movie loads...</p>
    </div>
  `;
}

function watchMovie(movie = activeMovie) {
  if (!movie) {
    toast("Please select a movie first.");
    return;
  }

  const source = getPlayerSource(movie);

  if (!source) {
    toast("No valid playback link is available.");
    return;
  }

  activeMovie = movie;
  addToHistory(movie);
  closeMovieDetails();

  const player = $("#videoPlayer");
  const stage = $("#playerStage");

  if (!player || !stage) {
    toast("The player is unavailable. Please refresh.");
    return;
  }

  const session = ++playerSession;
  clearTimeout(playerTimer);

  const title = $("#playerTitle");
  if (title) title.textContent = movie.title || "Now Playing";

  const externalLink = $("#playerExternalLink");

  // Do not offer an automatic external redirect.
  if (externalLink) {
    externalLink.hidden = true;
    externalLink.style.display = "none";
    externalLink.removeAttribute("href");
  }

  playerLoading();

  player.style.display = "flex";
  player.classList.add("active", "open");
  player.setAttribute("aria-hidden", "false");

  document.body.classList.add("player-open");
  document.body.style.overflow = "hidden";

  if (source.type === "direct") {
    const video = document.createElement("video");

    video.src = source.url;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "metadata";

    video.setAttribute("controlsList", "nodownload");
    video.style.cssText = `
      width:100%;
      height:100%;
      object-fit:contain;
      background:#000;
      display:block;
    `;

    video.addEventListener("loadeddata", () => {
      if (session !== playerSession) return;
      $("#playerStage")?.classList.add("playing");
      $("#playerStage .thaj-player-loading")?.remove();
      $("#playerStage .thaj-player-message")?.remove();
    });

    video.addEventListener("error", () => {
      if (session !== playerSession) return;

      playerMessage(
        "Playback unavailable",
        "This video source could not be played. The source may be unavailable or may not support direct playback.",
        true
      );
    });

    stage.innerHTML = "";
    stage.appendChild(video);

    video.play().catch(() => {
      // Browser autoplay may require a user interaction.
    });

  } else {
    const iframe = document.createElement("iframe");

    iframe.src = source.url;
    iframe.title = movie.title || "ThaJ_Media Cinema";
    iframe.allow =
      "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";

    iframe.style.cssText = `
      position:absolute;
      inset:0;
      width:100%;
      height:100%;
      border:0;
      background:#000;
    `;

    stage.appendChild(iframe);

    iframe.addEventListener("load", () => {
      if (session !== playerSession) return;

      // An iframe load does not guarantee the video is playable.
      // Keep the provider player visible; do not redirect the user.
      clearTimeout(playerTimer);
      $("#playerStage .thaj-player-loading")?.remove();
    });

    playerTimer = setTimeout(() => {
      if (session !== playerSession) return;

      if ($("#playerStage .thaj-player-loading")) {
        playerMessage(
          "Your movie is taking longer to load",
          "The video provider may be slow or may restrict embedded playback. You can retry here without leaving ThaJ_Media.",
          true
        );
      }
    }, 25000);
  }

  updatePlayerPromotion();
}

function updatePlayerPromotion() {
  const stage = $("#playerStage");
  if (!stage) return;

  // Promotion stays outside the actual video frame.
  let promotion = $("#thajPlayerPromotion");

  if (!promotion) {
    promotion = document.createElement("div");
    promotion.id = "thajPlayerPromotion";
    promotion.className = "thaj-player-promotion";

    promotion.innerHTML = `
      <span>Enjoying the experience?</span>
      <strong>Discover more on ThaJ_Media</strong>
      <a href="https://thaj-media-app.pages.dev/" target="_blank" rel="noopener">
        EXPLORE OUR APP
      </a>
    `;

    stage.parentElement?.appendChild(promotion);
  }
}

function closeVideoPlayer() {
  const player = $("#videoPlayer");
  if (!player) return;

  playerSession++;
  clearTimeout(playerTimer);

  const video = $("video", player);

  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }

  const iframe = $("iframe", player);
  if (iframe) iframe.src = "about:blank";

  player.style.display = "none";
  player.classList.remove("active", "open");
  player.setAttribute("aria-hidden", "true");

  document.body.classList.remove("player-open");
  document.body.style.overflow = "";

  const promotion = $("#thajPlayerPromotion");
  if (promotion) promotion.remove();
}

$("#playerClose")?.addEventListener("click", closeVideoPlayer);

$("#watchNowBtn")?.addEventListener("click", () => {
  watchMovie(activeMovie);
});

/* ============================================================
   13. DOWNLOAD HANDLING
   ============================================================ */

function downloadMovie(movie = activeMovie) {
  if (!movie) return;

  if (movie.download_enabled === false) {
    toast("Downloads are disabled for this movie.");
    return;
  }

  const price = Number(movie.download_price || 0);

  if (
    String(movie.download_type || "").toLowerCase() === "paid" ||
    movie.is_paid === true ||
    price > 0
  ) {
    toast(
      price > 0
        ? `Paid download: TZS ${price.toLocaleString()}.`
        : "This is a paid download."
    );
    return;
  }

  const urls = [
    movie.download_url,
    movie.drive_url,
    movie.movie_url
  ].filter(Boolean);

  const drive = urls.find(url => getDriveId(url));

  let url = null;

  if (drive) {
    url = `https://drive.google.com/uc?export=download&id=${getDriveId(drive)}`;
  } else {
    url = urls.find(value => {
      try {
        return ["http:", "https:"].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    });
  }

  if (!url) {
    toast("No download link is available.");
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
  toast("Opening download source.");
}

$("#downloadBtn")?.addEventListener("click", () => {
  downloadMovie(activeMovie);
});

/* ============================================================
   14. SEARCH
   ============================================================ */

function openSearch() {
  const panel = $("#searchPanel");
  if (!panel) return;

  panel.style.display = "block";
  panel.classList.add("active", "open");
  panel.setAttribute("aria-hidden", "false");

  setTimeout(() => $("#movieSearch")?.focus(), 100);
}

function closeSearch() {
  const panel = $("#searchPanel");
  if (!panel) return;

  panel.style.display = "none";
  panel.classList.remove("active", "open");
  panel.setAttribute("aria-hidden", "true");
}

$("#searchOpen")?.addEventListener("click", openSearch);
$("#searchClose")?.addEventListener("click", closeSearch);

$("#movieSearch")?.addEventListener("input", event => {
  const query = event.target.value.trim().toLowerCase();
  const container = $("#searchResults");

  if (!container) return;

  if (!query) {
    container.innerHTML = "";
    return;
  }

  const results = allMovies.filter(movie => {
    const searchable = [
      movie.title,
      movie.category,
      movie.description
    ].join(" ").toLowerCase();

    return searchable.includes(query);
  });

  renderCollection(
    container,
    results,
    "No movies match your search."
  );
});

/* ============================================================
   15. GLOBAL MOVIE CARD INTERACTIONS
   ============================================================ */

document.addEventListener("click", event => {
  const saveButton = event.target.closest("[data-save-id]");

  if (saveButton) {
    event.preventDefault();
    event.stopPropagation();

    const movie = findMovie(saveButton.dataset.saveId);
    if (movie) toggleWatchlist(movie);
    return;
  }

  const card = event.target.closest("[data-movie-id]");

  if (card) {
    const movie = findMovie(card.dataset.movieId);

    if (movie) {
      closeSearch();
      openMovie(movie);
    }
  }
});

/* ============================================================
   16. NAVIGATION
   ============================================================ */

function updateNavigation(page) {
  currentPage = page;

  $$(".nav-item").forEach(button => {
    const active = button.dataset.page === page;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "page" : "false");
  });
}

function restoreHomeSections() {
  [
    "#trendingSection",
    "#continueWatchingSection",
    "#recentlyWatchedSection",
    "#latestSection"
  ].forEach(selector => {
    const section = $(selector);
    if (section) section.style.display = "";
  });

  const heading = $("#latestSection h2");
  if (heading) heading.textContent = "New Releases";

  renderAllSections();
}

function showWatchlist() {
  restoreHomeSections();

  const heading = $("#latestSection h2");
  if (heading) heading.textContent = "My List";

  renderCollection(
    $("#latestMovies"),
    getWatchlist().map(findMovie).filter(Boolean),
    "Your list is empty. Save movies to find them here."
  );

  [
    "#trendingSection",
    "#continueWatchingSection",
    "#recentlyWatchedSection"
  ].forEach(selector => {
    const section = $(selector);
    if (section) section.style.display = "none";
  });

  $("#latestSection")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  updateNavigation("watchlist");
}

$("#heroWatchlistBtn")?.addEventListener("click", showWatchlist);

function handleNavigation(page) {
  if (page === "home") {
    restoreHomeSections();
    updateNavigation("home");

    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  if (page === "discover") {
    restoreHomeSections();
    updateNavigation("discover");

    $("#categoryList")?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
    return;
  }

  if (page === "watchlist") {
    showWatchlist();
    return;
  }

  if (page === "profile") {
    updateNavigation("profile");
    toast("Welcome to ThaJ_Media TV Network.");
  }
}

$$(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    handleNavigation(button.dataset.page);
  });
});

$("#profileBtn")?.addEventListener("click", () => {
  toast("Welcome to ThaJ_Media TV Network.");
});

$("#exploreBtn")?.addEventListener("click", () => {
  $("#categoryList")?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
});

$("#editorialExploreBtn")?.addEventListener("click", () => {
  $("#latestSection")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

$("#notificationBtn")?.addEventListener("click", () => {
  toast("You are all caught up. Stay tuned for new releases.");
});

/* ============================================================
   17. KEYBOARD AND ACCESSIBILITY
   ============================================================ */

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;

  if ($("#videoPlayer")?.classList.contains("active")) {
    closeVideoPlayer();
  } else if ($("#movieDetails")?.classList.contains("active")) {
    closeMovieDetails();
  } else if ($("#searchPanel")?.classList.contains("active")) {
    closeSearch();
  }
});

/* ============================================================
   18. APP LOADER
   ============================================================ */

function hideLoader() {
  const loader = $("#appLoader");
  if (!loader) return;

  loader.classList.add("hidden");

  setTimeout(() => {
    loader.style.display = "none";
  }, 500);
}

/* ============================================================
   19. SERVICE WORKER
   ============================================================ */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(registration => {
        console.log(
          "ThaJ_Media service worker ready:",
          registration.scope
        );
      })
      .catch(error => {
        console.warn("Service worker registration failed:", error);
      });
  });
}

/* ============================================================
   20. APPLICATION STARTUP
   ============================================================ */

async function initialiseApp() {
  const year = $("#footerYear");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const connected = initialiseSupabase();

  if (!connected) {
    showMovieError(
      "Movie service could not start. Please refresh the app."
    );
    hideLoader();
    return;
  }

  await loadMovies();

  renderWatchlist();
  renderHistory();

  hideLoader();

  console.log(
    `ThaJ_Media TV App V6 ready. Movies loaded: ${allMovies.length}`
  );
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initialiseApp,
    { once: true }
  );
} else {
  initialiseApp();
}
