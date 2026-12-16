
/* =========================================================
   THAJ_MEDIA TV APP
   COMPLETE STREAMING APPLICATION
   VERSION 4.1 — INTEGRATED BUILD
========================================================= */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

const STORAGE = {
  watchlist: "thaj_tv_watchlist_v4",
  history: "thaj_tv_history_v4"
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

let db = null;
let allMovies = [];
let activeMovie = null;
let activeCategory = "all";
let searchResults = [];
let playerSession = 0;

if (window.supabase?.createClient) {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

/* =========================================================
   1. UTILITIES
========================================================= */

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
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
    console.warn("Storage error:", error);
  }
}

function movieId(movie) {
  return String(movie?.id ?? movie?.title ?? "");
}

function findMovie(id) {
  return allMovies.find(movie => movieId(movie) === String(id));
}

function poster(movie) {
  return movie?.poster_url || movie?.poster || "./assets/logo.png";
}

function toast(message) {
  const element = $("#toast");

  if (!element) {
    console.log(message);
    return;
  }

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 2800);
}

function yearOf(movie) {
  if (!movie?.updated_at) return "";

  const date = new Date(movie.updated_at);

  return Number.isNaN(date.getTime())
    ? ""
    : String(date.getFullYear());
}

/* =========================================================
   2. SUPABASE MOVIE LOADING
========================================================= */

async function loadMovies() {
  if (!db) {
    showMovieError("Movie service is unavailable. Check the Supabase connection.");
    return;
  }

  try {
    const { data, error } = await db
      .from("movies")
      .select("*")
      .eq("published", true)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    allMovies = Array.isArray(data) ? data : [];

    renderAllSections();
  } catch (error) {
    console.error("Supabase movie error:", error);
    showMovieError("Unable to load movies. Please try again.");
  }
}

function showMovieError(message) {
  const html = `<div class="empty-state">${escapeHTML(message)}</div>`;

  ["#latestMovies", "#trendingMovies"].forEach(selector => {
    const container = $(selector);
    if (container) container.innerHTML = html;
  });
}

/* =========================================================
   3. MOVIE CARDS
========================================================= */

function movieCard(movie, badge = "") {
  const id = movieId(movie);
  const saved = getWatchlist().includes(id);

  return `
    <article class="movie-card" data-movie-id="${escapeHTML(id)}">
      <div class="movie-poster">
        <img
          src="${escapeHTML(poster(movie))}"
          alt="${escapeHTML(movie.title || "Movie")}"
          loading="lazy"
          onerror="this.onerror=null;this.src='./assets/logo.png';"
        >

        ${badge ? `<span class="movie-badge">${escapeHTML(badge)}</span>` : ""}

        <button
          type="button"
          class="movie-save-btn"
          data-save-id="${escapeHTML(id)}"
          aria-label="${saved ? "Remove from watchlist" : "Save to watchlist"}"
        >${saved ? "♥" : "＋"}</button>
      </div>

      <div class="movie-info">
        <div class="movie-title">${escapeHTML(movie.title || "Untitled Movie")}</div>
        <div class="movie-meta">
          ${escapeHTML(movie.category || "Entertainment")}
          ${yearOf(movie) ? " • " + yearOf(movie) : ""}
        </div>
      </div>
    </article>
  `;
}

function renderCollection(container, movies, emptyText) {
  if (!container) return;

  container.innerHTML = movies.length
    ? movies.map(movie => movieCard(movie)).join("")
    : `<div class="empty-state">${escapeHTML(emptyText)}</div>`;
}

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
      String(movie.category || "").toLowerCase() === activeCategory
    );
  }

  renderCollection(
    $("#latestMovies"),
    movies,
    "No movies available in this category."
  );
}

function renderTrending() {
  const featured = allMovies.filter(movie => movie.featured === true);

  renderCollection(
    $("#trendingMovies"),
    featured.length ? featured : allMovies.slice(0, 10),
    "New trending movies are coming soon."
  );
}

/* =========================================================
   4. CATEGORY FILTERS
========================================================= */

function selectCategory(category, button) {
  const value = String(category || "all").trim().toLowerCase();

  activeCategory = ["all", "for you"].includes(value)
    ? "all"
    : value;

  $$("#categoryList button").forEach(item => {
    const selected = item === button;
    item.classList.toggle("active", selected);
    item.setAttribute("aria-selected", selected ? "true" : "false");
  });

  renderLatest();
}

$("#categoryList")?.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  selectCategory(
    button.dataset.category ||
    button.dataset.filter ||
    button.textContent,
    button
  );
});

/* =========================================================
   5. MOVIE DETAILS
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
      `linear-gradient(0deg,#070910,transparent 85%),url("${poster(movie)}")`;
  }

  const title = $("#detailTitle");
  const meta = $("#detailMeta");
  const description = $("#detailDescription");

  if (title) title.textContent = movie.title || "Untitled Movie";

  if (meta) {
    meta.textContent = [
      movie.category || "Entertainment",
      yearOf(movie)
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
    document.body.style.overflow = "hidden";
  }

  addToHistory(movie);
}

function closeMovieDetails() {
  const details = $("#movieDetails");

  if (details) {
    details.style.display = "none";
    details.classList.remove("active", "open");
  }

  if (!document.body.classList.contains("player-open")) {
    document.body.style.overflow = "";
  }
}

$("#detailClose")?.addEventListener("click", closeMovieDetails);

$("#movieDetails")?.addEventListener("click", event => {
  if (event.target === $("#movieDetails")) closeMovieDetails();
});

/* =========================================================
   6. WATCHLIST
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
    toast("Removed from your watchlist.");
  } else {
    items.unshift(id);
    toast("Added to your watchlist.");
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
    : "＋ Add to Watchlist";
}

function renderWatchlist() {
  const container = $("#watchlistMovies");
  if (!container) return;

  const movies = getWatchlist()
    .map(findMovie)
    .filter(Boolean);

  renderCollection(container, movies, "Your watchlist is empty.");
}

$("#saveMovieBtn")?.addEventListener("click", () => {
  toggleWatchlist(activeMovie);
});

$("#watchlistBtn")?.addEventListener("click", showWatchlist);

$("#heroWatchlistBtn")?.addEventListener("click", () => {
  if (activeMovie) toggleWatchlist(activeMovie);
  else showWatchlist();
});

function showWatchlist() {
  restoreHomeSections();

  const heading = $("#latestSection h2, #latestSection .section-title");
  if (heading) heading.textContent = "My Watchlist";

  renderCollection(
    $("#latestMovies"),
    getWatchlist().map(findMovie).filter(Boolean),
    "Your watchlist is empty. Save movies to find them here."
  );

  ["#trendingSection", "#continueWatchingSection", "#recentlyWatchedSection"]
    .forEach(selector => {
      const section = $(selector);
      if (section) section.style.display = "none";
    });

  if ($("#latestSection")) {
    $("#latestSection").style.display = "block";
    $("#latestSection").scrollIntoView({ behavior: "smooth" });
  }

  updateNavigation("watchlist");
}

/* =========================================================
   7. RECENTLY WATCHED & CONTINUE WATCHING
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
    <article class="movie-card continue-card" data-movie-id="${escapeHTML(movieId(movie))}">
      <img
        src="${escapeHTML(poster(movie))}"
        alt="${escapeHTML(movie.title || "Movie")}"
        loading="lazy"
        onerror="this.onerror=null;this.src='./assets/logo.png';"
      >
      <div class="continue-card-info">
        <div class="movie-title">${escapeHTML(movie.title || "Untitled Movie")}</div>
        <div class="movie-meta">Recently opened</div>
        <div class="progress-track"><span style="width:100%"></span></div>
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
   8. VIDEO SOURCE PARSERS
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
   9. VIDEO PLAYER
========================================================= */

function ensurePlayer() {
  let player = $("#videoPlayer");

  if (!player) {
    player = document.createElement("section");
    player.id = "videoPlayer";
    player.className = "video-player";
    document.body.appendChild(player);
  }

  if (!$("#playerStage", player)) {
    player.innerHTML = `
      <div class="player-header">
        <button id="playerClose" type="button" aria-label="Close player">✕</button>
        <strong id="playerTitle">ThaJ_Media TV</strong>
        <span></span>
      </div>
      <div class="player-stage" id="playerStage"></div>
      <div class="player-footer">Enjoy your entertainment with ThaJ_Media TV Network.</div>
    `;
  }

  $("#playerClose", player)?.addEventListener("click", closeVideoPlayer);

  return player;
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

  const player = ensurePlayer();
  const stage = $("#playerStage", player);

  const session = ++playerSession;

  $("#playerTitle", player).textContent =
    movie.title || "Now Playing";

  stage.innerHTML = `
    <div class="player-loading" id="playerLoading">
      <span>Loading your movie...</span>
    </div>
  `;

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
        const loading = $("#playerLoading");
        if (loading) loading.textContent = "Unable to play this video.";
      }
    });

    stage.appendChild(video);
  } else {
    const iframe = document.createElement("iframe");

    iframe.src = source.url;
    iframe.title = movie.title || "ThaJ_Media movie";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen";
    iframe.allowFullscreen = true;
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

      const loading = $("#playerLoading");

      if (loading) {
        loading.innerHTML = `
          <span>Video taking longer than expected?</span>
          <button class="btn-secondary" id="playerExternal" type="button">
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

  document.body.classList.remove("player-open");
  document.body.style.overflow = "";
}

$("#watchNowBtn")?.addEventListener("click", () => watchMovie(activeMovie));

/* =========================================================
   10. DOWNLOAD HANDLING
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
        ? `Paid download: TZS ${price.toLocaleString()}`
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
   11. SEARCH
========================================================= */

function openSearch() {
  const panel = $("#searchPanel");
  if (!panel) return;

  panel.style.display = "block";
  panel.classList.add("active", "open");

  setTimeout(() => $("#movieSearch")?.focus(), 100);
}

function closeSearch() {
  const panel = $("#searchPanel");
  if (!panel) return;

  panel.style.display = "none";
  panel.classList.remove("active", "open");
}

$("#searchOpen")?.addEventListener("click", openSearch);
$("#searchClose")?.addEventListener("click", closeSearch);

$("#movieSearch")?.addEventListener("input", event => {
  const query = event.target.value.trim().toLowerCase();
  const container = $("#searchResults");

  if (!container) return;

  if (!query) {
    searchResults = [];
    container.innerHTML = "";
    return;
  }

  searchResults = allMovies.filter(movie => {
    const searchable = [
      movie.title,
      movie.category,
      movie.description
    ].join(" ").toLowerCase();

    return searchable.includes(query);
  });

  renderCollection(
    container,
    searchResults,
    "No movies match your search."
  );
});

/* =========================================================
   12. GLOBAL MOVIE CARD INTERACTIONS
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
   13. NAVIGATION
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

  const heading = $("#latestSection h2, #latestSection .section-title");

  if (heading) heading.textContent = "New Releases";

  renderAllSections();
}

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

    ($("#categoryList") || $("#latestSection"))?.scrollIntoView({
      behavior: "smooth",
      block: "start"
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

$("#notificationBtn")?.addEventListener("click", () => {
  toast("You are all caught up. Stay tuned for new releases.");
});

/* =========================================================
   14. REVEAL ANIMATIONS
========================================================= */

function initialiseReveal() {
  const elements = $$(".reveal");

  if (!("IntersectionObserver" in window)) {
    elements.forEach(element => element.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  elements.forEach(element => observer.observe(element));
}

/* =========================================================
   15. APP LOADER
========================================================= */

function hideLoader() {
  const loader = $("#appLoader");
  if (!loader) return;

  loader.style.opacity = "0";
  loader.style.visibility = "hidden";

  setTimeout(() => {
    loader.style.display = "none";
  }, 550);
}

/* =========================================================
   16. SERVICE WORKER
========================================================= */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(registration => {
        console.log("ThaJ_Media service worker ready:", registration.scope);
      })
      .catch(error => {
        console.warn("Service worker registration error:", error);
      });
  });
}

/* =========================================================
   17. APP INITIALISATION
========================================================= */

async function initialiseApp() {
  initialiseReveal();

  await loadMovies();

  renderWatchlist();
  renderHistory();

  hideLoader();

  console.log("ThaJ_Media TV App v4.1 ready.");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialiseApp, { once: true });
} else {
  initialiseApp();
}
