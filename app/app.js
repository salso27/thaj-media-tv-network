
/* =========================================================
   THAJ_MEDIA TV NETWORK
   V11.0 — PREMIUM CINEMA STREAMING ENGINE

   Supabase • Cinematic Hero Slider • Trending Top 5
   Latest Releases • Watchlist • Watch History
   Search • Notifications • Movie Details
   YouTube • Google Drive • Direct Video • HLS
   Responsive Cinema Player • Fullscreen

   YouTube Views: NOT INCLUDED
========================================================= */

"use strict";

/* =========================================================
   01. CONFIGURATION
========================================================= */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

const STORAGE_KEYS = {
    watchlist: "thaj_tv_watchlist_v11",
    history: "thaj_tv_history_v11",
    notifications: "thaj_tv_notifications_v11",
    knownMovies: "thaj_tv_known_movies_v11"
};

const HERO_INTERVAL = 6500;
const MAX_HISTORY = 20;
const MAX_NOTIFICATIONS = 30;

let supabaseClient = null;
let allMovies = [];
let featuredMovies = [];
let activeCategory = "all";
let currentMovie = null;
let currentPlayerSource = null;
let heroIndex = 0;
let heroTimer = null;
let playerRetryTimer = null;
let hlsInstance = null;
let appEventsBound = false;
let playerSession = 0;


/* =========================================================
   02. DOM & GENERAL HELPERS
========================================================= */

const $ = (selector, root = document) =>
    root.querySelector(selector);

const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

function firstElement(selectors, root = document) {
    for (const selector of selectors) {
        const element = $(selector, root);
        if (element) return element;
    }
    return null;
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function safeURL(value = "") {
    try {
        const url = new URL(String(value).trim());

        if (!["http:", "https:"].includes(url.protocol)) {
            return "";
        }

        return url.href;
    } catch {
        return "";
    }
}

function getStorage(key, fallback = []) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : fallback;
    } catch {
        return fallback;
    }
}

function setStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.warn("Storage unavailable:", error);
    }
}

function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show", "active");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show", "active");
    }, 2800);
}

function showLoader(show) {
    const loader = $("#appLoader");
    if (loader) loader.classList.toggle("hidden", !show);
}

function updateFooterYear() {
    const year = $("#footerYear");
    if (year) year.textContent = new Date().getFullYear();
}

function emptyMessage(message) {
    return `<div class="empty-state">${escapeHTML(message)}</div>`;
}

function normaliseMovie(movie) {
    return {
        ...movie,
        title: movie.title || "Untitled Movie",
        category: movie.category || "International",
        description: movie.description ||
            "Discover this movie on ThaJ_Media TV.",
        poster_url: movie.poster_url || ""
    };
}

function movieDate(movie) {
    if (!movie?.updated_at) return 0;

    const timestamp = new Date(movie.updated_at).getTime();

    return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatPostedDate(movie) {
    const timestamp = movieDate(movie);
    if (!timestamp) return "";

    return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Africa/Dar_es_Salaam"
    }).format(new Date(timestamp));
}

function getPostedDateMarkup(movie) {
    const timestamp = movieDate(movie);
    const formatted = formatPostedDate(movie);

    if (!timestamp || !formatted) return "";

    return `
        <time class="movie-posted-date"
              datetime="${escapeHTML(new Date(timestamp).toISOString())}">
            Posted: ${escapeHTML(formatted)}
        </time>
    `;
}

function isFeatured(movie) {
    return movie.featured === true ||
        movie.featured === 1 ||
        movie.featured === "true";
}

function isPublished(movie) {
    return movie.published === true ||
        movie.published === 1 ||
        movie.published === "true";
}

function movieIdEquals(a, b) {
    return String(a) === String(b);
}


/* =========================================================
   03. SUPABASE CONNECTION
========================================================= */

function initialiseSupabase() {
    if (!window.supabase?.createClient) {
        throw new Error("Supabase library has not loaded.");
    }

    supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    return supabaseClient;
}

async function loadMovies() {
    if (!supabaseClient) initialiseSupabase();

    let result = await supabaseClient
        .from("movies")
        .select("*")
        .eq("published", true)
        .order("updated_at", { ascending: false });

    if (result.error) {
        console.warn("Primary movie query failed:", result.error.message);

        result = await supabaseClient
            .from("movies")
            .select("*")
            .eq("published", true);
    }

    if (result.error) throw result.error;

    allMovies = (result.data || [])
        .filter(isPublished)
        .map(normaliseMovie);

    detectNewMovies();
    prepareFeaturedMovies();
    renderHome();
}


/* =========================================================
   04. NEW RELEASE NOTIFICATIONS
========================================================= */

function getNotifications() {
    return getStorage(STORAGE_KEYS.notifications);
}

function saveNotifications(notifications) {
    setStorage(
        STORAGE_KEYS.notifications,
        notifications.slice(0, MAX_NOTIFICATIONS)
    );
}

function detectNewMovies() {
    const currentIds = allMovies.map(movie => String(movie.id));

    let knownIds;

    try {
        knownIds = JSON.parse(
            localStorage.getItem(STORAGE_KEYS.knownMovies)
        );
    } catch {
        knownIds = null;
    }

    // First installation: save current library without creating
    // notifications for every old movie.
    if (!Array.isArray(knownIds)) {
        localStorage.setItem(
            STORAGE_KEYS.knownMovies,
            JSON.stringify(currentIds)
        );
        return;
    }

    const knownSet = new Set(knownIds);
    const newMovies = allMovies.filter(
        movie => !knownSet.has(String(movie.id))
    );

    if (newMovies.length) {
        let notifications = getNotifications();

        newMovies.forEach(movie => {
            notifications.unshift({
                id: `movie-${movie.id}`,
                movie_id: movie.id,
                title: movie.title,
                message: "A new movie has been added to ThaJ_Media.",
                created_at: new Date().toISOString(),
                read: false
            });
        });

        saveNotifications(notifications);
    }

    localStorage.setItem(
        STORAGE_KEYS.knownMovies,
        JSON.stringify(currentIds)
    );

    renderNotifications();
}

function renderNotifications() {
    const list = $("#notificationList");
    const countElement = $("#notificationCount");
    const indicator = $("#notificationIndicator");
    const summary = $("#notificationSummary");

    const notifications = getNotifications();
    const unread = notifications.filter(item => !item.read).length;

    if (countElement) {
        countElement.textContent = unread > 9 ? "9+" : String(unread);
        countElement.hidden = unread === 0;
    }

    if (indicator) indicator.hidden = unread === 0;

    if (summary) {
        summary.textContent = unread
            ? `${unread} unread update${unread === 1 ? "" : "s"}`
            : "Your latest updates";
    }

    if (!list) return;

    if (!notifications.length) {
        list.innerHTML = `
            <div class="notification-empty-state">
                <div class="notification-empty-icon">♧</div>
                <h3>You're all caught up</h3>
                <p>New entertainment updates will appear here.</p>
            </div>
        `;
        return;
    }

    list.innerHTML = notifications.map(item => `
        <button
            type="button"
            class="notification-item ${item.read ? "read" : "unread"}"
            data-notification-movie="${escapeHTML(item.movie_id)}">

            <span class="notification-item-dot"></span>

            <span class="notification-item-content">
                <strong>${escapeHTML(item.title)}</strong>
                <span>${escapeHTML(item.message)}</span>
                <small>${escapeHTML(formatNotificationDate(item.created_at))}</small>
            </span>

        </button>
    `).join("");
}

function formatNotificationDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Dar_es_Salaam"
    }).format(date);
}

function openNotifications() {
    const panel = $("#notificationPanel");
    if (!panel) return;

    closeSearch();

    panel.classList.add("active", "open");
    panel.setAttribute("aria-hidden", "false");

    renderNotifications();
}

function closeNotifications() {
    const panel = $("#notificationPanel");

    if (panel) {
        panel.classList.remove("active", "open");
        panel.setAttribute("aria-hidden", "true");
    }
}

function markAllNotificationsRead() {
    const notifications = getNotifications().map(item => ({
        ...item,
        read: true
    }));

    saveNotifications(notifications);
    renderNotifications();

    showToast("All notifications marked as read.");
}


/* =========================================================
   05. TRENDING & HERO SLIDER
========================================================= */

function getTrendingMovies() {
    return [...allMovies].sort((a, b) => {
        if (isFeatured(a) !== isFeatured(b)) {
            return Number(isFeatured(b)) - Number(isFeatured(a));
        }

        return movieDate(b) - movieDate(a);
    });
}

function prepareFeaturedMovies() {
    // Hero uses the same ranking as Trending.
    // Therefore Hero slide one always matches Trending #1.
    featuredMovies = getTrendingMovies().slice(0, 5);
    heroIndex = 0;
}

function getHeroControlsContainer() {
    const hero = $(".cinema-hero");
    if (!hero) return null;

    let controls = $(".hero-controls", hero);

    if (!controls) {
        controls = document.createElement("div");
        controls.className = "hero-controls";
        controls.setAttribute("aria-label", "Featured movies");
        hero.appendChild(controls);
    }

    return controls;
}

function createHeroControls() {
    const controls = getHeroControlsContainer();
    if (!controls) return;

    if (featuredMovies.length <= 1) {
        controls.innerHTML = "";
        return;
    }

    controls.innerHTML = featuredMovies.map((movie, index) => `
        <button
            type="button"
            class="hero-dot ${index === heroIndex ? "active" : ""}"
            data-hero-index="${index}"
            aria-label="Show featured movie ${index + 1}"
            aria-pressed="${index === heroIndex}">
        </button>
    `).join("");
}

function setHeroButtonActions(movie) {
    const hero = $(".cinema-hero");
    if (!hero) return;

    const actions = $(".hero-actions", hero);
    if (!actions) return;

    const watchButton = firstElement([
        "#exploreBtn",
        "[data-hero-watch]"
    ], actions);

    const saveButton = firstElement([
        "#heroWatchlistBtn",
        "[data-hero-save]"
    ], actions);

    if (watchButton) {
        watchButton.onclick = event => {
            event.preventDefault();
            playMovie(movie);
        };
    }

    if (saveButton) {
        const saved = getWatchlist().some(
            item => movieIdEquals(item.id, movie.id)
        );

        saveButton.innerHTML = saved
            ? "♥ My List"
            : "＋ My List";

        saveButton.onclick = event => {
            event.preventDefault();
            toggleWatchlist(movie);
        };
    }
}

function renderHero(index = heroIndex) {
    const hero = $(".cinema-hero");
    if (!hero) return;

    if (!featuredMovies.length) {
        const title = $("#heroTitle");
        const description = $("#heroDescription");

        if (title) title.textContent = "Entertainment Without Borders";

        if (description) {
            description.textContent =
                "Discover movies and stories on ThaJ_Media TV.";
        }

        const background = $(".hero-background", hero);
        if (background) background.style.backgroundImage = "none";

        return;
    }

    heroIndex = (index + featuredMovies.length) % featuredMovies.length;

    const movie = featuredMovies[heroIndex];

    const background = $(".hero-background", hero);
    const title = $("#heroTitle");
    const description = $("#heroDescription");

    if (background) {
        const poster = safeURL(movie.poster_url);

        background.style.backgroundImage = poster
            ? `url("${poster.replace(/"/g, "%22")}")`
            : "none";
    }

    if (title) {
        title.textContent = movie.title;
        title.classList.remove("hero-transition");
        void title.offsetWidth;
        title.classList.add("hero-transition");
    }

    if (description) {
        description.textContent = movie.description;
    }

    setHeroButtonActions(movie);
    createHeroControls();
}

function nextHero() {
    if (featuredMovies.length <= 1) return;
    renderHero(heroIndex + 1);
}

function stopHeroRotation() {
    if (!heroTimer) return;

    clearInterval(heroTimer);
    heroTimer = null;
}

function startHeroRotation() {
    if (heroTimer || featuredMovies.length <= 1) return;
    if (document.hidden) return;
    if ($("#videoPlayer")?.classList.contains("active")) return;
    if ($("#latestSection")?.dataset.view === "watchlist") return;

    heroTimer = setInterval(nextHero, HERO_INTERVAL);
}

function restartHeroRotation() {
    stopHeroRotation();
    startHeroRotation();
}

function bindHeroEvents() {
    const hero = $(".cinema-hero");
    if (!hero || hero.dataset.eventsBound === "true") return;

    hero.dataset.eventsBound = "true";

    hero.addEventListener("mouseenter", stopHeroRotation);
    hero.addEventListener("mouseleave", startHeroRotation);
    hero.addEventListener("focusin", stopHeroRotation);
    hero.addEventListener("focusout", startHeroRotation);

    hero.addEventListener("click", event => {
        const dot = event.target.closest("[data-hero-index]");
        if (!dot) return;

        const index = Number(dot.dataset.heroIndex);
        if (!Number.isInteger(index)) return;

        renderHero(index);
        restartHeroRotation();
    });

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopHeroRotation();
        else startHeroRotation();
    });
}


/* =========================================================
   06. MOVIE CARDS
========================================================= */

function movieCard(movie, options = {}) {
    const rank = options.rank || null;
    const showDate = options.showDate === true;

    const saved = getWatchlist().some(
        item => movieIdEquals(item.id, movie.id)
    );

    const poster = safeURL(movie.poster_url);
    const id = escapeHTML(movie.id);

    if (rank) {
        return `
            <article
                class="ranked-movie-card"
                data-movie-id="${id}"
                tabindex="0"
                role="button"
                aria-label="View ${escapeHTML(movie.title)}">

                <span class="trending-rank">${rank}</span>

                <div class="trending-poster-wrap">
                    ${
                        poster
                        ? `<img
                            class="trending-poster"
                            src="${escapeHTML(poster)}"
                            alt="${escapeHTML(movie.title)}"
                            loading="lazy">`
                        : `<div class="trending-poster poster-placeholder">
                            THAJ MEDIA
                           </div>`
                    }
                </div>

                <div class="movie-card-info trending-card-info">
                    <h3>${escapeHTML(movie.title)}</h3>
                    <p>${escapeHTML(movie.category)}</p>
                </div>

            </article>
        `;
    }

    return `
        <article
            class="movie-card"
            data-movie-id="${id}">

            <div class="movie-poster-wrap">

                ${
                    poster
                    ? `<img
                        class="movie-poster"
                        src="${escapeHTML(poster)}"
                        alt="${escapeHTML(movie.title)}"
                        loading="lazy">`
                    : `<div class="movie-poster poster-placeholder">
                        THAJ<br>MEDIA
                       </div>`
                }

                <div class="movie-card-overlay">
                    <button
                        class="movie-play-button"
                        type="button"
                        data-action="watch"
                        aria-label="Watch ${escapeHTML(movie.title)}">
                        ▶
                    </button>
                </div>

                <button
                    class="movie-save-button ${saved ? "saved" : ""}"
                    type="button"
                    data-action="save"
                    aria-label="${saved ? "Remove from" : "Add to"} My List">
                    ${saved ? "♥" : "＋"}
                </button>

            </div>

            <div class="movie-card-info">
                <h3>${escapeHTML(movie.title)}</h3>
                <p class="movie-category">${escapeHTML(movie.category)}</p>
                ${showDate ? getPostedDateMarkup(movie) : ""}
            </div>

        </article>
    `;
}


/* =========================================================
   07. HOME PAGE RENDERING
========================================================= */

function renderHome() {
    renderHero();
    renderCategories();
    renderTrending();
    renderLatest();
    renderContinueWatching();
    renderRecentlyWatched();
    renderNotifications();

    updateFooterYear();
    startHeroRotation();
}

function renderCategories() {
    const container = firstElement([
        "#categoryList",
        ".category-list"
    ]);

    if (!container) return;

    $$("[data-category]", container).forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category.toLowerCase() === activeCategory
        );
    });
}

function renderTrending() {
    const container = $("#trendingMovies");
    if (!container) return;

    const trending = getTrendingMovies().slice(0, 5);
    const heading = $("#trendingSection h2");

    if (heading) heading.textContent = "Trending Top 5";

    container.classList.add("trending-top-ten");

    container.innerHTML = trending.length
        ? trending.map((movie, index) =>
            movieCard(movie, { rank: index + 1 })
        ).join("")
        : emptyMessage("No trending movies available yet.");
}

function renderLatest() {
    const container = $("#latestMovies");
    if (!container) return;

    let movies = [...allMovies];

    if (activeCategory !== "all") {
        movies = movies.filter(movie =>
            movie.category.toLowerCase().includes(activeCategory)
        );
    }

    movies.sort((a, b) => movieDate(b) - movieDate(a));

    container.innerHTML = movies.length
        ? movies.map(movie =>
            movieCard(movie, { showDate: true })
        ).join("")
        : emptyMessage("No movies found in this category.");
}


/* =========================================================
   08. WATCHLIST
========================================================= */

function getWatchlist() {
    return getStorage(STORAGE_KEYS.watchlist);
}

function saveMovieData(movie) {
    return {
        id: movie.id,
        title: movie.title,
        category: movie.category,
        description: movie.description,
        poster_url: movie.poster_url,
        movie_url: movie.movie_url,
        youtube_url: movie.youtube_url,
        drive_url: movie.drive_url,
        media_source: movie.media_source,
        download_url: movie.download_url,
        download_enabled: movie.download_enabled,
        download_type: movie.download_type,
        download_price: movie.download_price,
        featured: movie.featured,
        updated_at: movie.updated_at
    };
}

function toggleWatchlist(movie) {
    if (!movie) return;

    let list = getWatchlist();

    const exists = list.some(
        item => movieIdEquals(item.id, movie.id)
    );

    if (exists) {
        list = list.filter(
            item => !movieIdEquals(item.id, movie.id)
        );

        showToast("Removed from My List");
    } else {
        list.unshift(saveMovieData(movie));
        showToast("Added to My List");
    }

    setStorage(STORAGE_KEYS.watchlist, list);

    renderTrending();
    renderLatest();
    renderHero(heroIndex);
    renderWatchlistIfOpen();
    updateDetailSaveButton();
}

function renderWatchlistIfOpen() {
    if ($("#latestSection")?.dataset.view === "watchlist") {
        renderWatchlist();
    }
}

function renderWatchlist() {
    const container = $("#latestMovies");
    if (!container) return;

    const list = getWatchlist();

    container.innerHTML = list.length
        ? list.map(movie =>
            movieCard(movie, { showDate: true })
        ).join("")
        : emptyMessage(
            "Your watchlist is empty. Save movies to watch later."
        );
}

function updateDetailSaveButton() {
    const button = $("#saveMovieBtn");
    if (!button || !currentMovie) return;

    const saved = getWatchlist().some(
        item => movieIdEquals(item.id, currentMovie.id)
    );

    button.textContent = saved
        ? "♥ Remove from My List"
        : "＋ Add to My List";
}

function showWatchlist() {
    stopHeroRotation();
    closeSearch();
    closeNotifications();
    closeMovieDetails();

    const latest = $("#latestSection");

    if (latest) {
        latest.style.display = "block";
        latest.dataset.view = "watchlist";

        const heading = $("h2", latest);
        if (heading) heading.textContent = "My Watchlist";
    }

    [
        "#continueWatchingSection",
        "#trendingSection",
        ".cinema-hero",
        ".category-section",
        ".editorial-banner",
        "#recentlyWatchedSection"
    ].forEach(selector => {
        const element = $(selector);
        if (element) element.style.display = "none";
    });

    renderWatchlist();
    latest?.scrollIntoView({ behavior: "smooth" });
}

function restoreHomeSections() {
    const latest = $("#latestSection");

    if (latest) {
        latest.dataset.view = "home";
        latest.style.display = "";

        const heading = $("h2", latest);
        if (heading) heading.textContent = "New Releases";
    }

    [
        "#continueWatchingSection",
        "#trendingSection",
        ".cinema-hero",
        ".category-section",
        ".editorial-banner",
        "#recentlyWatchedSection"
    ].forEach(selector => {
        const element = $(selector);
        if (element) element.style.display = "";
    });

    renderHome();
}


/* =========================================================
   09. WATCH HISTORY
========================================================= */

function getHistory() {
    return getStorage(STORAGE_KEYS.history);
}

function addToHistory(movie) {
    let history = getHistory();

    history = history.filter(
        item => !movieIdEquals(item.id, movie.id)
    );

    history.unshift({
        ...saveMovieData(movie),
        watched_at: Date.now()
    });

    setStorage(STORAGE_KEYS.history, history.slice(0, MAX_HISTORY));

    renderContinueWatching();
    renderRecentlyWatched();
}

function renderContinueWatching() {
    const section = $("#continueWatchingSection");
    const container = $("#continueWatchingMovies");

    if (!section || !container) return;

    const history = getHistory();

    section.style.display = history.length ? "" : "none";

    container.innerHTML = history.length
        ? history.slice(0, 8).map(movie => movieCard(movie)).join("")
        : "";
}

function renderRecentlyWatched() {
    const section = $("#recentlyWatchedSection");
    const container = $("#recentlyWatchedMovies");

    if (!section || !container) return;

    const history = getHistory();

    section.style.display = history.length ? "" : "none";

    container.innerHTML = history.length
        ? history.slice(0, 10).map(movie => movieCard(movie)).join("")
        : "";
}


/* =========================================================
   10. MOVIE DETAILS
========================================================= */

function findMovie(id) {
    const databaseMovie = allMovies.find(
        movie => movieIdEquals(movie.id, id)
    );

    if (databaseMovie) return databaseMovie;

    return [
        ...getWatchlist(),
        ...getHistory()
    ].find(item => movieIdEquals(item.id, id));
}

function setDetailBackdrop(movie) {
    const backdrop = $("#detailBackdrop");
    if (!backdrop) return;

    const poster = safeURL(movie.poster_url);

    if (backdrop.tagName === "IMG") {
        backdrop.src = poster;
        backdrop.alt = movie.title;
    } else {
        backdrop.style.backgroundImage = poster
            ? `linear-gradient(0deg, #070910, transparent), url("${poster.replace(/"/g, "%22")}")`
            : "none";
    }
}

function openMovieDetails(id) {
    const movie = findMovie(id);
    if (!movie) return;

    currentMovie = movie;

    const panel = $("#movieDetails");
    if (!panel) return;

    closeSearch();
    closeNotifications();

    setDetailBackdrop(movie);

    const content = $(".detail-content", panel);

    const title = $("#detailTitle");
    const description = $("#detailDescription");
    const meta = $("#detailMeta");

    if (title) title.textContent = movie.title;
    if (description) description.textContent = movie.description;
    if (meta) meta.textContent = movie.category;

    if (content) {
        let date = $(".detail-posted-date", content);

        if (!date) {
            date = document.createElement("div");
            date.className = "detail-posted-date";
            content.appendChild(date);
        }

        const formatted = formatPostedDate(movie);
        date.textContent = formatted ? `Posted: ${formatted}` : "";
    }

    panel.classList.add("active", "open");
    panel.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    const watchButton = $("#watchNowBtn");
    if (watchButton) {
        watchButton.onclick = () => playMovie(movie);
    }

    const saveButton = $("#saveMovieBtn");
    if (saveButton) {
        updateDetailSaveButton();
        saveButton.onclick = () => toggleWatchlist(movie);
    }

    const downloadButton = $("#downloadBtn");

    if (downloadButton) {
        downloadButton.style.display =
            movie.download_enabled === false ? "none" : "";

        downloadButton.onclick = () => handleDownload(movie);
    }
}

function closeMovieDetails() {
    const panel = $("#movieDetails");

    if (panel) {
        panel.classList.remove("active", "open");
        panel.setAttribute("aria-hidden", "true");
    }

    document.body.classList.remove("modal-open");
}


/* =========================================================
   11. VIDEO SOURCE DETECTION
========================================================= */

function getYouTubeId(url) {
    if (!url) return null;

    try {
        const parsed = new URL(url);
        const host = parsed.hostname.replace(/^www\./, "");

        if (host === "youtu.be") {
            return parsed.pathname.split("/").filter(Boolean)[0] || null;
        }

        if (host === "youtube.com" || host.endsWith(".youtube.com")) {
            if (parsed.searchParams.get("v")) {
                return parsed.searchParams.get("v");
            }

            const parts = parsed.pathname.split("/").filter(Boolean);

            if (["embed", "shorts", "live"].includes(parts[0])) {
                return parts[1] || null;
            }
        }
    } catch {
        return null;
    }

    return null;
}

function getDriveId(url) {
    if (!url) return null;

    const patterns = [
        /drive\.google\.com\/file\/d\/([^/?]+)/i,
        /drive\.google\.com\/open\?id=([^&]+)/i,
        /drive\.google\.com\/uc\?.*id=([^&]+)/i
    ];

    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }

    return null;
}

function isDirectVideo(url) {
    return /\.(mp4|webm|ogg|m3u8)(\?|#|$)/i.test(url || "");
}

function isHLS(url) {
    return /\.m3u8(\?|#|$)/i.test(url || "");
}

function getPlayerSource(movie) {
    const youtube = movie.youtube_url || "";
    const drive = movie.drive_url || "";
    const main = movie.movie_url || "";

    const preferred = String(movie.media_source || "").toLowerCase();
    const candidates = [];

    if (preferred.includes("youtube")) {
        candidates.push(youtube, main, drive);
    } else if (preferred.includes("drive")) {
        candidates.push(drive, main, youtube);
    } else if (
        preferred.includes("direct") ||
        preferred.includes("video")
    ) {
        candidates.push(main, youtube, drive);
    }

    candidates.push(youtube, drive, main);

    for (const rawURL of [...new Set(candidates.filter(Boolean))]) {
        const url = safeURL(rawURL);
        if (!url) continue;

        const youtubeId = getYouTubeId(url);

        if (youtubeId) {
            return {
                type: "youtube",
                url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
            };
        }

        const driveId = getDriveId(url);

        if (driveId) {
            return {
                type: "drive",
                url: `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`
            };
        }

        if (isDirectVideo(url)) {
            return {
                type: "direct",
                url,
                hls: isHLS(url)
            };
        }
    }

    return null;
}


/* =========================================================
   12. PLAYER HELPERS
========================================================= */

function getPlayerTitleElement() {
    return $("#playerTitle") ||
        $(".player-title", $("#videoPlayer") || document);
}

function setPlayerLoading(loading) {
    const element = $("#playerLoading");
    if (element) element.style.display = loading ? "flex" : "none";
}

function removePlayerMessage() {
    $("#thajPlayerMessage")?.remove();
}

function playerMessage(title, message, retry = true) {
    const stage = $("#playerStage");
    if (!stage) return;

    removePlayerMessage();

    const overlay = document.createElement("div");
    overlay.id = "thajPlayerMessage";
    overlay.className = "thaj-player-message";

    overlay.style.cssText = `
        position:absolute;
        inset:0;
        z-index:10;
        display:flex;
        align-items:center;
        justify-content:center;
        padding:25px;
        background:rgba(0,0,0,.96);
        text-align:center;
    `;

    overlay.innerHTML = `
        <div style="max-width:430px">
            <div style="
                width:55px;height:55px;
                display:flex;align-items:center;justify-content:center;
                margin:0 auto 18px;
                border-radius:15px;
                color:#111;background:#d8ad58;
                font-weight:900;font-size:20px">
                TM
            </div>

            <h3 style="color:#fff;margin-bottom:10px">
                ${escapeHTML(title)}
            </h3>

            <p style="color:#aaa;line-height:1.7;font-size:13px">
                ${escapeHTML(message)}
            </p>

            ${
                retry
                ? `<button type="button"
                    id="playerRetryBtn"
                    style="
                        margin-top:20px;padding:11px 22px;
                        border:0;border-radius:8px;
                        background:#d8ad58;color:#111;
                        font-weight:800;cursor:pointer">
                    Try Again
                   </button>`
                : ""
            }

            <small style="
                display:block;margin-top:22px;
                color:#777;letter-spacing:2px">
                THAJ_MEDIA TV NETWORK
            </small>
        </div>
    `;

    stage.appendChild(overlay);

    $("#playerRetryBtn")?.addEventListener("click", () => {
        if (currentMovie) playMovie(currentMovie);
    });
}

function createFullscreenButton() {
    const header = $(".player-header", $("#videoPlayer") || document);
    if (!header || $("#playerFullscreenBtn")) return;

    const button = document.createElement("button");

    button.id = "playerFullscreenBtn";
    button.className = "player-fullscreen-btn";
    button.type = "button";
    button.textContent = "⛶ Fullscreen";
    button.setAttribute("aria-label", "Toggle fullscreen");

    button.style.cssText = `
        border:1px solid rgba(255,255,255,.2);
        background:rgba(255,255,255,.08);
        color:#fff;border-radius:8px;
        padding:9px 13px;margin-left:10px;
        cursor:pointer;font-size:12px;
    `;

    button.addEventListener("click", togglePlayerFullscreen);
    header.appendChild(button);
}

async function togglePlayerFullscreen() {
    const stage = $("#playerStage");
    const player = $("#videoPlayer");

    if (!stage || !player) return;

    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen();
            return;
        }

        const target = stage.requestFullscreen
            ? stage
            : player;

        if (target.requestFullscreen) {
            await target.requestFullscreen();
        } else {
            showToast("Fullscreen is not supported by this browser.");
            return;
        }

        if (screen.orientation?.lock) {
            try {
                await screen.orientation.lock("landscape");
            } catch {
                // Orientation lock is optional.
            }
        }
    } catch (error) {
        console.warn("Fullscreen request unavailable:", error);
        showToast("Rotate your phone for landscape viewing.");
    }
}

async function exitPlayerFullscreen() {
    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen();
        }
    } catch (error) {
        console.warn("Could not exit fullscreen:", error);
    }

    try {
        screen.orientation?.unlock?.();
    } catch {
        // Optional browser capability.
    }
}

function clearPlayerContent() {
    clearTimeout(playerRetryTimer);

    if (hlsInstance) {
        hlsInstance.destroy();
        hlsInstance = null;
    }

    const stage = $("#playerStage");
    if (!stage) return;

    const frame = $("#videoFrame");

    if (frame) {
        frame.onload = null;
        frame.onerror = null;
        frame.src = "about:blank";
        frame.style.display = "none";
    }

    stage.querySelectorAll("video").forEach(video => {
        video.pause();
        video.removeAttribute("src");
        video.load();
        video.remove();
    });

    removePlayerMessage();
}


/* =========================================================
   13. PLAY MOVIE
========================================================= */

function playMovie(movie) {
    if (!movie) return;

    currentMovie = movie;
    currentPlayerSource = getPlayerSource(movie);

    const session = ++playerSession;

    closeMovieDetails();
    closeSearch();
    closeNotifications();

    const player = $("#videoPlayer");
    const stage = $("#playerStage");

    if (!player || !stage) {
        showToast("Player could not be opened.");
        return;
    }

    clearPlayerContent();

    const title = getPlayerTitleElement();

    // Update only the movie title. Preserve the THAJ_MEDIA brand.
    if (title) title.textContent = movie.title;

    player.style.display = "flex";
    player.classList.add("active", "open");
    player.setAttribute("aria-hidden", "false");

    document.body.classList.add("player-open");

    createFullscreenButton();
    stopHeroRotation();

    addToHistory(movie);

    if (!currentPlayerSource) {
        setPlayerLoading(false);

        playerMessage(
            "Video unavailable",
            "A supported video link has not been added to this movie yet.",
            false
        );

        return;
    }

    setPlayerLoading(true);

    if (currentPlayerSource.type === "direct") {
        playDirectVideo(currentPlayerSource.url, session);
    } else {
        playEmbeddedVideo(currentPlayerSource, session);
    }
}

function playEmbeddedVideo(source, session) {
    const frame = $("#videoFrame");

    if (!frame) {
        setPlayerLoading(false);

        playerMessage(
            "Player unavailable",
            "The video player element could not be found.",
            false
        );

        return;
    }

    frame.style.display = "block";

    frame.setAttribute(
        "allow",
        "autoplay; encrypted-media; picture-in-picture; fullscreen"
    );

    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

    frame.onload = () => {
        if (session !== playerSession) return;
        setPlayerLoading(false);
    };

    frame.onerror = () => {
        if (session !== playerSession) return;

        setPlayerLoading(false);

        playerMessage(
            "Unable to load video",
            "The video provider could not load this video. Check the link permissions or try again."
        );
    };

    frame.src = source.url;

    clearTimeout(playerRetryTimer);

    playerRetryTimer = setTimeout(() => {
        if (session === playerSession) {
            setPlayerLoading(false);
        }
    }, 12000);
}

function loadHLSLibrary() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (window.thajHlsLoading) return window.thajHlsLoading;

    window.thajHlsLoading = new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src = "https://cdn.jsdelivr.net/npm/hls.js@latest";
        script.async = true;

        script.onload = () => {
            if (window.Hls) resolve(window.Hls);
            else reject(new Error("HLS library unavailable."));
        };

        script.onerror = () => {
            reject(new Error("Could not load HLS library."));
        };

        document.head.appendChild(script);
    });

    return window.thajHlsLoading;
}

async function playDirectVideo(url, session) {
    const stage = $("#playerStage");
    if (!stage) return;

    const video = document.createElement("video");

    video.className = "thaj-direct-video";
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "metadata";

    video.style.cssText = `
        display:block;width:100%;height:100%;
        max-width:100%;max-height:100%;
        object-fit:contain;background:#000;
    `;

    const frame = $("#videoFrame");
    if (frame) frame.style.display = "none";

    stage.appendChild(video);

    video.addEventListener("loadeddata", () => {
        if (session !== playerSession) return;

        setPlayerLoading(false);
        removePlayerMessage();
    });

    video.addEventListener("error", () => {
        if (session !== playerSession) return;

        setPlayerLoading(false);

        playerMessage(
            "Playback failed",
            "This video file could not be played. It may be unavailable or encoded in an unsupported format."
        );
    });

    if (isHLS(url)) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = url;
        } else {
            try {
                const Hls = await loadHLSLibrary();

                if (session !== playerSession || !video.isConnected) return;

                if (!Hls.isSupported()) {
                    throw new Error("HLS is not supported.");
                }

                hlsInstance = new Hls();
                hlsInstance.loadSource(url);
                hlsInstance.attachMedia(video);

                hlsInstance.on(
                    Hls.Events.MANIFEST_PARSED,
                    () => {
                        if (session !== playerSession) return;

                        video.play().catch(() => {
                            setPlayerLoading(false);
                        });
                    }
                );

                hlsInstance.on(
                    Hls.Events.ERROR,
                    (event, data) => {
                        if (session !== playerSession) return;

                        if (data.fatal) {
                            setPlayerLoading(false);

                            playerMessage(
                                "Streaming error",
                                "The stream could not be loaded. Please check the video source."
                            );
                        }
                    }
                );

                return;

            } catch (error) {
                console.error("HLS playback error:", error);

                if (session !== playerSession) return;

                setPlayerLoading(false);

                playerMessage(
                    "Streaming unavailable",
                    "This HLS stream could not be played on this device."
                );

                return;
            }
        }
    } else {
        video.src = url;
    }

    video.play().catch(() => {
        if (session !== playerSession) return;

        setPlayerLoading(false);
        video.controls = true;
    });
}

async function closePlayer() {
    playerSession++;

    await exitPlayerFullscreen();
    clearPlayerContent();

    const player = $("#videoPlayer");

    if (player) {
        player.classList.remove("active", "open");
        player.style.display = "none";
        player.setAttribute("aria-hidden", "true");
    }

    document.body.classList.remove("player-open");

    currentPlayerSource = null;

    if (
        !document.hidden &&
        $("#latestSection")?.dataset.view !== "watchlist"
    ) {
        startHeroRotation();
    }
}


/* =========================================================
   14. DOWNLOADS
========================================================= */

function handleDownload(movie) {
    if (!movie) return;

    if (movie.download_enabled === false) {
        showToast("Downloads are not available for this movie.");
        return;
    }

    const paid =
        String(movie.download_type || "").toLowerCase() === "paid";

    if (paid) {
        const amount = Number(movie.download_price);
        const price = Number.isFinite(amount) && amount > 0
            ? `TZS ${amount.toLocaleString("en-TZ")}`
            : "a fee";

        showToast(
            `This movie requires payment (${price}). Payment checkout is not connected yet.`
        );

        return;
    }

    // Prefer a dedicated download URL.
    let downloadUrl = safeURL(movie.download_url);

    // Google Drive links can be opened directly for download.
    if (!downloadUrl && movie.drive_url) {
        const driveId = getDriveId(movie.drive_url);

        if (driveId) {
            downloadUrl =
                `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`;
        }
    }

    // A direct video file can be used if no dedicated URL exists.
    if (!downloadUrl && movie.movie_url) {
        const mainUrl = safeURL(movie.movie_url);

        if (mainUrl && isDirectVideo(mainUrl) && !isHLS(mainUrl)) {
            downloadUrl = mainUrl;
        }
    }

    if (!downloadUrl) {
        showToast("No download link is available for this movie.");
        return;
    }

    window.open(downloadUrl, "_blank", "noopener,noreferrer");
}


/* =========================================================
   15. SEARCH
========================================================= */

function openSearch() {
    const panel = $("#searchPanel");
    if (!panel) return;

    closeNotifications();

    panel.classList.add("active", "open");
    panel.setAttribute("aria-hidden", "false");

    setTimeout(() => $("#movieSearch")?.focus(), 150);
}

function closeSearch() {
    const panel = $("#searchPanel");

    if (panel) {
        panel.classList.remove("active", "open");
        panel.setAttribute("aria-hidden", "true");
    }
}

function searchMovies(query) {
    const term = String(query || "").trim().toLowerCase();

    const container = firstElement([
        "#searchResults",
        ".search-results"
    ]);

    const clearButton = $("#searchClear");

    if (clearButton) clearButton.hidden = !term;
    if (!container) return;

    if (!term) {
        container.innerHTML = `
            <div class="search-empty-state">
                <span class="search-empty-icon">⌕</span>
                <h3>Find your next favourite</h3>
                <p>Search movies, series and categories.</p>
            </div>
        `;
        return;
    }

    const results = allMovies.filter(movie =>
        movie.title.toLowerCase().includes(term) ||
        movie.category.toLowerCase().includes(term) ||
        movie.description.toLowerCase().includes(term)
    );

    container.innerHTML = results.length
        ? results.map(movie => movieCard(movie)).join("")
        : emptyMessage("No movies match your search.");
}


/* =========================================================
   16. NAVIGATION
========================================================= */

function navigateTo(page) {
    $$(".nav-item").forEach(item => {
        const active = item.dataset.page === page;

        item.classList.toggle("active", active);

        if (active) {
            item.setAttribute("aria-current", "page");
        } else {
            item.removeAttribute("aria-current");
        }
    });

    closeSearch();
    closeNotifications();

    if (page === "watchlist") {
        showWatchlist();
        return;
    }

    if (page === "home" || page === "discover") {
        restoreHomeSections();

        if (page === "discover") {
            $("#latestSection")?.scrollIntoView({
                behavior: "smooth"
            });
        } else {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }

        return;
    }

    if (page === "profile") {
        showToast("Welcome to ThaJ_Media TV.");
    }
}


/* =========================================================
   17. EVENT BINDING
========================================================= */

function bindEvents() {
    if (appEventsBound) return;
    appEventsBound = true;

    bindHeroEvents();

    $("#searchOpen")?.addEventListener("click", openSearch);
    $("#searchClose")?.addEventListener("click", closeSearch);

    $("#searchClear")?.addEventListener("click", () => {
        const input = $("#movieSearch");
        if (!input) return;

        input.value = "";
        searchMovies("");
        input.focus();
    });

    $("#movieSearch")?.addEventListener("input", event => {
        searchMovies(event.target.value);
    });

    $("#notificationBtn")?.addEventListener("click", openNotifications);
    $("#notificationClose")?.addEventListener("click", closeNotifications);

    $("#markAllNotificationsRead")?.addEventListener(
        "click",
        markAllNotificationsRead
    );

    $("#notificationList")?.addEventListener("click", event => {
        const item = event.target.closest("[data-notification-movie]");
        if (!item) return;

        const movieId = item.dataset.notificationMovie;
        const movie = findMovie(movieId);

        const notifications = getNotifications().map(notification => ({
            ...notification,
            read: notification.movie_id == movieId
                ? true
                : notification.read
        }));

        saveNotifications(notifications);
        renderNotifications();
        closeNotifications();

        if (movie) openMovieDetails(movie.id);
    });

    $("#playerClose")?.addEventListener("click", closePlayer);
    $("#detailClose")?.addEventListener("click", closeMovieDetails);

    $("#clearHistoryBtn")?.addEventListener("click", () => {
        setStorage(STORAGE_KEYS.history, []);

        renderContinueWatching();
        renderRecentlyWatched();

        showToast("Watch history cleared.");
    });

    $("#editorialExploreBtn")?.addEventListener("click", () => {
        $("#latestSection")?.scrollIntoView({
            behavior: "smooth"
        });
    });

    $("#profileBtn")?.addEventListener("click", () => {
        showToast("Welcome to ThaJ_Media TV.");
    });

    $$(".nav-item").forEach(item => {
        item.addEventListener("click", () => {
            navigateTo(item.dataset.page || "home");
        });
    });

    const categoryContainer = firstElement([
        "#categoryList",
        ".category-list"
    ]);

    categoryContainer?.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (!button) return;

        activeCategory = button.dataset.category.toLowerCase();

        renderCategories();
        renderLatest();

        if ($("#latestSection")?.dataset.view === "watchlist") {
            restoreHomeSections();
            renderCategories();
            renderLatest();
        }

        $("#latestSection")?.scrollIntoView({
            behavior: "smooth"
        });
    });

    // Delegated movie-card actions.
    document.addEventListener("click", event => {
        const card = event.target.closest("[data-movie-id]");
        if (!card) return;

        const movie = findMovie(card.dataset.movieId);
        if (!movie) return;

        const action = event.target
            .closest("[data-action]")?.dataset.action;

        if (action === "save") {
            event.preventDefault();
            event.stopPropagation();
            toggleWatchlist(movie);
            return;
        }

        if (action === "watch") {
            event.preventDefault();
            event.stopPropagation();
            playMovie(movie);
            return;
        }

        if (event.target.closest("button")) return;

        openMovieDetails(movie.id);
    });

    // Keyboard activation for ranked movie cards.
    document.addEventListener("keydown", event => {
        if (
            (event.key === "Enter" || event.key === " ") &&
            event.target.matches(".ranked-movie-card")
        ) {
            event.preventDefault();
            openMovieDetails(event.target.dataset.movieId);
        }
    });

    $("#videoPlayer")?.addEventListener("click", event => {
        if (event.target === $("#videoPlayer")) {
            closePlayer();
        }
    });

    $("#movieDetails")?.addEventListener("click", event => {
        if (event.target === $("#movieDetails")) {
            closeMovieDetails();
        }
    });

    // Close panels when the global overlay is clicked.
    $("#appOverlay")?.addEventListener("click", () => {
        closeSearch();
        closeNotifications();
        closeMovieDetails();
    });

    document.addEventListener("keydown", event => {
        if (event.key !== "Escape") return;

        closeSearch();
        closeNotifications();
        closeMovieDetails();

        if ($("#videoPlayer")?.classList.contains("active")) {
            closePlayer();
        }
    });

    document.addEventListener("fullscreenchange", () => {
        const button = $("#playerFullscreenBtn");

        if (button) {
            button.textContent = document.fullscreenElement
                ? "⛶ Exit Fullscreen"
                : "⛶ Fullscreen";
        }
    });
}


/* =========================================================
   18. APPLICATION STARTUP
========================================================= */

async function startApp() {
    showLoader(true);

    bindEvents();
    updateFooterYear();

    try {
        initialiseSupabase();

        await loadMovies();

        renderContinueWatching();
        renderRecentlyWatched();
        renderNotifications();

        console.info("ThaJ_Media TV V11.0 is ready.");

    } catch (error) {
        console.error("Application startup error:", error);

        const message = `
            <div class="empty-state">
                <h3>Connection unavailable</h3>
                <p>
                    We couldn't load the movie library.
                    Check your internet connection and try again.
                </p>
                <button type="button" onclick="location.reload()">
                    Try Again
                </button>
            </div>
        `;

        const trending = $("#trendingMovies");
        const latest = $("#latestMovies");

        if (trending) trending.innerHTML = message;
        if (latest) latest.innerHTML = message;

        showToast("Unable to connect to the movie library.");

    } finally {
        showLoader(false);
    }
}


/* =========================================================
   19. SERVICE WORKER
========================================================= */

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(registration => {
                console.info(
                    "Service worker registered:",
                    registration.scope
                );
            })
            .catch(error => {
                console.warn(
                    "Service worker registration failed:",
                    error
                );
            });
    });
}


/* =========================================================
   20. LAUNCH
========================================================= */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp);
} else {
    startApp();
}
