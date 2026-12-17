
/* =========================================================
   THAJ_MEDIA TV APP
   VERSION 5.0 — PREMIUM STREAMING EDITION
   Supabase + Movie Library + Player + Watchlist
========================================================= */

"use strict";

/* =========================================================
   1. CONFIGURATION
========================================================= */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

const STORAGE = {
  watchlist: "thaj_tv_watchlist_v5",
  history: "thaj_tv_history_v5"
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

let db = null;
let allMovies = [];
let activeMovie = null;
let activeCategory = "all";
let playerSession = 0;
let toastTimer = null;

/* =========================================================
   2. INITIALISE SUPABASE
========================================================= */

function initialiseSupabase() {
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("Supabase SDK was not loaded.");
    return false;
  }

  try {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    return true;
  } catch (error) {
    console.error("Supabase initialisation failed:", error);
    return false;
  }
}

/* =========================================================
   3. GENERAL UTILITIES
========================================================= */

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function safeImage(url) {
  if (!url) return "./assets/logo.png";

  try {
    const parsed = new URL(url, window.location.href);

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
    console.warn("Local storage unavailable:", error);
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
  const dateValue = movie?.updated_at || movie?.created_at;

  if (!dateValue) return "";

  const date = new Date(dateValue);

  return Number.isNaN(date.getTime())
    ? ""
    : String(date.getFullYear());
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
  }, 2800);
}

/* =========================================================
   4. LOAD MOVIES FROM SUPABASE
========================================================= */

async function loadMovies() {
  const latest = $("#latestMovies");
  const trending = $("#trendingMovies");

  if (!db) {
    showMovieError(
      "Unable to connect to the movie service. Please refresh the app."
    );
    return;
  }

  if (latest) latest.innerHTML = '<div class="loading-placeholder">Loading movies...</div>';
  if (trending) trending.innerHTML = '<div class="loading-placeholder">Discovering movies...</div>';

  try {
    let result = await db
      .from("movies")
      .select("*")
      .eq("published", true)
      .order("updated_at", { ascending: false });

    /*
      If updated_at is unavailable, retry without ordering.
      We still require published=true.
    */

    if (result.error && /updated_at|column/i.test(result.error.message || "")) {
      console.warn("Retrying movie query without updated_at ordering.");

      result = await db
        .from("movies")
        .select("*")
        .eq("published", true);
    }

    if (result.error) {
      throw result.error;
    }

    allMovies = Array.isArray(result.data) ? result.data : [];

    console.log("Movies loaded:", allMovies.length);

    renderAllSections();
    updateHeroFromFeatured();

    if (!allMovies.length) {
      showEmptyLibrary();
    }

  } catch (error) {
    console.error("Movie loading failed:", error);

    showMovieError(
      "We could not load movies. Please check your connection and try again."
    );
  }
}

function showMovieError(message) {
  const html = `<div class="movie-empty">${escapeHTML(message)}</div>`;

  ["#latestMovies", "#trendingMovies"].forEach(selector => {
    const container = $(selector);
    if (container) container.innerHTML = html;
  });
}

function showEmptyLibrary() {
  const message = "No published movies are available yet.";

  ["#latestMovies", "#trendingMovies"].forEach(selector => {
    const container = $(selector);
    if (container) {
      container.innerHTML = `<div class="movie-empty">${message}</div>`;
    }
  });
}

/* =========================================================
   5. MOVIE CARDS
========================================================= */

function movieCard(movie, badge = "") {
  const id = movieId(movie);
  const saved = getWatchlist().includes(id);

  return `
    <article class="movie-card" data-movie-id="${escapeHTML(id)}">

      <div class="movie-poster">

        <img
          src="${escapeHTML(moviePoster(movie))}"
          alt="${escapeHTML(movie.title || "Movie")}"
          loading="lazy"
          onerror="this.onerror=null;this.src='./assets/logo.png';"
        >

        ${badge
          ? `<span class="movie-badge">${escapeHTML(badge)}</span>`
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
          style="
            position:absolute;
            top:8px;
            right:8px;
            z-index:5;
            width:32px;
            height:32px;
            border-radius:50%;
            background:rgba(0,0,0,.75);
            color:#f2d69c;
            border:1px solid rgba(255,255,255,.2);
            font-size:17px;
          "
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

/* =========================================================
   6. RENDER HOME SECTIONS
========================================================= */

function renderAllSections() {
  renderLatest();
  renderTrending();
  renderWatchlist();
  renderHistory();
}

function renderLatest() {
  let movies = [...allMovies];

  if (activeCategory !== "all") {
    movies = movies.filter(movie => {
      const category = String(movie.category || "").toLowerCase();
      return category.includes(activeCategory);
    });
  }

  renderCollection(
    $("#latestMovies"),
    movies,
    "No movies available in this category."
  );
}

function renderTrending() {
  const featured = allMovies.filter(movie =>
    movie.featured === true ||
    String(movie.featured).toLowerCase() === "true"
  );

  const movies = featured.length
    ? featured
    : allMovies.slice(0, 10);

  renderCollection(
    $("#trendingMovies"),
    movies,
    "New trending movies are coming soon."
  );
}

function updateHeroFromFeatured() {
  const featured = allMovies.find(movie =>
    movie.featured === true ||
    String(movie.featured).toLowerCase() === "true"
  );

  const hero = $(".hero-background");

  if (!hero || !featured) return;

  const image = moviePoster(featured);

  hero.style.backgroundImage = `
    linear-gradient(90deg, #080a12 0%, rgba(8,10,18,.94) 30%, rgba(8,10,18,.55) 68%, rgba(8,10,18,.2) 100%),
    linear-gradient(0deg, #080a12 0%, transparent 45%),
    url("${image}")
  `;

  hero.style.backgroundSize = "cover";
  hero.style.backgroundPosition = "center";
}

/* =========================================================
   7. CATEGORY FILTERS
========================================================= */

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

/* =========================================================
   8. MOVIE DETAILS
========================================================= */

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

  if (title) {
    title.textContent = movie.title || "Untitled Movie";
  }

  if (meta) {
    meta.textContent = [
      movie.category || "Entertainment",
      movieYear(movie)
    ].filter(Boolean).join(" • ");
  }

  if (description) {
    description.textContent =
      movie.description ||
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

/* =========================================================
   9. WATCHLIST
========================================================= */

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

  button.textContent = getWatchlist().includes(movieId(activeMovie))
    ? "♥ Saved"
    : "＋ Add to My List";
}

function renderWatchlist() {
  const movies = getWatchlist()
    .map(findMovie)
    .filter(Boolean);

  const container = $("#watchlistMovies");

  if (container) {
    renderCollection(container, movies, "Your list is empty.");
  }
}

$("#saveMovieBtn")?.addEventListener("click", () => {
  toggleWatchlist(activeMovie);
});

$("#heroWatchlistBtn")?.addEventListener("click", showWatchlist);
$("#watchlistBtn")?.addEventListener("click", showWatchlist);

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

/* =========================================================
   10. VIEWING HISTORY
========================================================= */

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

  if (!movies.length) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = movies.slice(0, 10).map(movie => `
    <article
      class="continue-card"
      data-movie-id="${escapeHTML(movieId(movie))}"
    >
      <img
        src="${escapeHTML(moviePoster(movie))}"
        alt="${escapeHTML(movie.title || "Movie")}"
        loading="lazy"
      >

      <div class="continue-progress">
        <span></span>
      </div>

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

/* =========================================================
   11. YOUTUBE AND GOOGLE DRIVE PARSERS
========================================================= */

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

/* =========================================================
   12. VIDEO PLAYER
========================================================= */

function watchMovie(movie = activeMovie) {
  if (!movie) {
    toast("Please select a movie first.");
    return;
  }

  const source = getPlayerSource(movie);

  if (!source) {
    toast("No valid playback link is available for this movie.");
    return;
  }

  activeMovie = movie;
  addToHistory(movie);
  closeMovieDetails();

  const player = $("#videoPlayer");
  const stage = $("#playerStage");

  if (!player || !stage) {
    toast("The video player is unavailable. Please refresh.");
    return;
  }

  const session = ++playerSession;

  const title = $("#playerTitle");
  if (title) title.textContent = movie.title || "Now Playing";

  const loading = document.createElement("div");
  loading.className = "player-loading";
  loading.id = "playerLoading";
  loading.innerHTML = `
    <div class="player-spinner"></div>
    <p>Preparing your movie...</p>
  `;

  stage.innerHTML = "";
  stage.appendChild(loading);

  const externalLink = $("#playerExternalLink");

  if (externalLink) {
    externalLink.href = source.url;
    externalLink.hidden = source.type === "direct";
  }

  if (source.type === "direct") {
    const video = document.createElement("video");

    video.src = source.url;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "metadata";

    video.style.cssText =
      "width:100%;height:100%;object-fit:contain;background:#000";

    video.addEventListener("loadeddata", () => {
      if (session === playerSession) {
        $("#playerLoading")?.remove();
      }
    });

    video.addEventListener("error", () => {
      if (session === playerSession) {
        const message = $("#playerLoading");
        if (message) {
          message.innerHTML = "<p>Unable to play this video source.</p>";
        }
      }
    });

    stage.appendChild(video);

  } else {
    const iframe = document.createElement("iframe");

    iframe.src = source.url;
    iframe.title = movie.title || "ThaJ_Media Movie";

    iframe.allow =
      "autoplay; encrypted-media; picture-in-picture; fullscreen";

    iframe.referrerPolicy = "strict-origin-when-cross-origin";

    iframe.style.cssText =
      "width:100%;height:100%;border:0;background:#000";

    iframe.addEventListener("load", () => {
      if (session === playerSession) {
        $("#playerLoading")?.remove();
      }
    });

    stage.appendChild(iframe);

    setTimeout(() => {
      if (session !== playerSession) return;

      const message = $("#playerLoading");

      if (message) {
        message.innerHTML = `
          <p>Video taking longer than expected?</p>
          <button type="button" class="btn-secondary" id="playerExternal">
            Open video source
          </button>
        `;

        $("#playerExternal")?.addEventListener("click", () => {
          window.open(source.url, "_blank", "noopener,noreferrer");
        });
      }
    }, 15000);
  }

  player.style.display = "flex";
  player.classList.add("active", "open");
  player.setAttribute("aria-hidden", "false");

  document.body.classList.add("player-open");
  document.body.style.overflow = "hidden";
}

function closeVideoPlayer() {
  const player = $("#videoPlayer");

  if (!player) return;

  playerSession++;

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
}

$("#playerClose")?.addEventListener("click", closeVideoPlayer);

$("#watchNowBtn")?.addEventListener("click", () => {
  watchMovie(activeMovie);
});

/* =========================================================
   13. DOWNLOAD HANDLING
========================================================= */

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
        ? `This is a paid download: TZS ${price.toLocaleString()}.`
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

/* =========================================================
   14. SEARCH
========================================================= */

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

/* =========================================================
   15. GLOBAL MOVIE CARD INTERACTIONS
========================================================= */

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

/* =========================================================
   16. NAVIGATION
========================================================= */

function updateNavigation(page) {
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

function handleNavigation(page) {
  if (page === "home") {
    restoreHomeSections();
    updateNavigation("home");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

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

/* =========================================================
   17. KEYBOARD CONTROLS
========================================================= */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if ($("#videoPlayer")?.classList.contains("active")) {
      closeVideoPlayer();
    } else if ($("#movieDetails")?.classList.contains("active")) {
      closeMovieDetails();
    } else if ($("#searchPanel")?.classList.contains("active")) {
      closeSearch();
    }
  }
});

/* =========================================================
   18. APP LOADER
========================================================= */

function hideLoader() {
  const loader = $("#appLoader");

  if (!loader) return;

  loader.classList.add("hidden");

  setTimeout(() => {
    loader.style.display = "none";
  }, 500);
}

/* =========================================================
   19. SERVICE WORKER
========================================================= */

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

/* =========================================================
   20. APPLICATION STARTUP
========================================================= */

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
    `ThaJ_Media TV App V5 ready. Movies loaded: ${allMovies.length}`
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
