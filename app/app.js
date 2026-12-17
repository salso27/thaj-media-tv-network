
/* =========================================================
   THAJ_MEDIA TV NETWORK
   V9.0 — CLASSIC CINEMA STREAMING ENGINE
   Premium Trending Top 5
   Supabase • Watchlist • History
   HLS • Fullscreen Player • Mobile Optimisation
========================================================= */

"use strict";

/* =========================================================
   01. CONFIGURATION
========================================================= */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

const STORAGE_KEYS = {
    watchlist: "thaj_tv_watchlist_v9",
    history: "thaj_tv_history_v9"
};

const HERO_INTERVAL = 6500;

let supabaseClient = null;
let allMovies = [];
let featuredMovies = [];
let activeCategory = "all";
let currentMovie = null;
let currentPlayerSource = null;
let heroIndex = 0;
let heroTimer = null;
let playerRetryTimer = null;
let heroControls = null;
let hlsInstance = null;


/* =========================================================
   02. HELPERS
========================================================= */

const $ = (selector, root = document) =>
    root.querySelector(selector);

const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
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
    const date = new Date(movie.updated_at || 0).getTime();
    return Number.isFinite(date) ? date : 0;
}

function isFeatured(movie) {
    return movie.featured === true ||
        movie.featured === 1 ||
        movie.featured === "true";
}


/* =========================================================
   03. SUPABASE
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

    allMovies = (result.data || []).map(normaliseMovie);

    prepareFeaturedMovies();
    renderHome();
}


/* =========================================================
   04. TRENDING ORDER & HERO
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
    featuredMovies = getTrendingMovies().slice(0, 10);
    heroIndex = 0;
}

function createHeroControls() {
    const hero = $(".cinema-hero");
    if (!hero || !featuredMovies.length) return;

    heroControls = $(".hero-slider-controls", hero);

    if (!heroControls) {
        heroControls = document.createElement("div");
        heroControls.className = "hero-slider-controls";
        hero.appendChild(heroControls);
    }

    if (featuredMovies.length <= 1) {
        heroControls.innerHTML = "";
        return;
    }

    heroControls.innerHTML = `
        ${featuredMovies.map((movie, index) => `
            <button
                class="hero-slide-dot ${index === heroIndex ? "active" : ""}"
                type="button"
                data-hero-index="${index}"
                aria-label="Show featured movie ${index + 1}">
            </button>
        `).join("")}

        <span class="hero-slide-count">
            ${String(heroIndex + 1).padStart(2, "0")}
            /
            ${String(featuredMovies.length).padStart(2, "0")}
        </span>
    `;
}

function renderHero(index = 0) {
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

        return;
    }

    heroIndex = (index + featuredMovies.length) % featuredMovies.length;

    const movie = featuredMovies[heroIndex];

    const background = $(".hero-background", hero);
    const title = $("#heroTitle") || $(".hero-content h1", hero);
    const description =
        $("#heroDescription") || $(".hero-content p", hero);

    const watchButton = $("#exploreBtn");
    const saveButton = $("#heroWatchlistBtn");

    if (background) {
        background.style.opacity = "0.35";

        if (movie.poster_url) {
            const image = new Image();

            image.onload = () => {
                background.style.backgroundImage =
                    `url("${movie.poster_url.replace(/"/g, "%22")}")`;

                background.style.opacity = "1";
            };

            image.onerror = () => {
                background.style.backgroundImage = "none";
                background.style.opacity = "1";
            };

            image.src = movie.poster_url;
        } else {
            background.style.backgroundImage = "none";
            background.style.opacity = "1";
        }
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

    if (watchButton) {
        watchButton.onclick = () => playMovie(movie);
    }

    if (saveButton) {
        const saved = getWatchlist().some(
            item => String(item.id) === String(movie.id)
        );

        saveButton.textContent = saved ? "♥ My List" : "＋ My List";
        saveButton.onclick = () => toggleWatchlist(movie);
    }

    createHeroControls();
}

function nextHero() {
    if (featuredMovies.length <= 1) return;
    renderHero(heroIndex + 1);
}

function startHeroRotation() {
    stopHeroRotation();

    if (featuredMovies.length <= 1) return;
    if (document.hidden) return;
    if ($("#videoPlayer")?.classList.contains("active")) return;

    heroTimer = setInterval(nextHero, HERO_INTERVAL);
}

function stopHeroRotation() {
    if (heroTimer) {
        clearInterval(heroTimer);
        heroTimer = null;
    }
}

function restartHeroRotation() {
    stopHeroRotation();
    startHeroRotation();
}

function bindHeroEvents() {
    const hero = $(".cinema-hero");
    if (!hero) return;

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
        if (document.hidden) {
            stopHeroRotation();
        } else {
            startHeroRotation();
        }
    });
}


/* =========================================================
   05. MOVIE CARDS
   Classic Trending Cards + Standard Movie Cards
========================================================= */

function movieCard(movie, options = {}) {
    const rank = options.rank || null;

    const isSaved = getWatchlist().some(
        item => String(item.id) === String(movie.id)
    );

    const poster = movie.poster_url
        ? escapeHTML(movie.poster_url)
        : "";

    if (rank) {
        return `
            <article
                class="movie-card ranked-movie-card classic-trending-card"
                data-movie-id="${escapeHTML(movie.id)}">

                <div class="trending-poster-wrap">

                    <span class="trending-rank">
                        ${rank}
                    </span>

                    <div class="movie-poster trending-poster">

                        ${
                            poster
                            ? `<img
                                src="${poster}"
                                alt="${escapeHTML(movie.title)}"
                                loading="lazy"
                                onerror="this.style.display='none'">`
                            : `<div class="poster-placeholder">
                                THAJ<br>MEDIA
                               </div>`
                        }

                    </div>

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
            data-movie-id="${escapeHTML(movie.id)}">

            <div class="movie-poster">

                ${
                    poster
                    ? `<img
                        src="${poster}"
                        alt="${escapeHTML(movie.title)}"
                        loading="lazy"
                        onerror="this.style.display='none'">`
                    : `<div class="poster-placeholder">
                        THAJ<br>MEDIA
                       </div>`
                }

                <div class="movie-card-overlay">
                    <button
                        class="movie-play-button"
                        type="button"
                        data-action="watch"
                        aria-label="Watch movie">
                        ▶
                    </button>
                </div>

                <button
                    class="movie-save-button ${isSaved ? "saved" : ""}"
                    type="button"
                    data-action="save"
                    aria-label="Add to My List">
                    ${isSaved ? "♥" : "＋"}
                </button>

            </div>

            <div class="movie-card-info">
                <h3>${escapeHTML(movie.title)}</h3>
                <p>${escapeHTML(movie.category)}</p>
            </div>

        </article>
    `;
}


/* =========================================================
   06. HOME PAGE
========================================================= */

function renderHome() {
    prepareFeaturedMovies();

    renderHero();
    renderCategories();
    renderTrending();
    renderLatest();
    renderContinueWatching();
    renderRecentlyWatched();

    updateFooterYear();
    startHeroRotation();
}

function renderCategories() {
    $$("#categoryList [data-category]").forEach(button => {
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
        ? movies.map(movie => movieCard(movie)).join("")
        : emptyMessage("No movies found in this category.");
}


/* =========================================================
   07. WATCHLIST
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
        item => String(item.id) === String(movie.id)
    );

    if (exists) {
        list = list.filter(
            item => String(item.id) !== String(movie.id)
        );

        showToast("Removed from My List");
    } else {
        list.unshift(saveMovieData(movie));
        showToast("Added to My List");
    }

    setStorage(STORAGE_KEYS.watchlist, list);

    renderTrending();
    renderLatest();

    if ($("#latestSection")?.dataset.view === "watchlist") {
        renderWatchlist();
    }

    if (currentMovie &&
        String(currentMovie.id) === String(movie.id)) {
        updateDetailSaveButton();
    }

    renderHero();
}

function renderWatchlist() {
    const container = $("#latestMovies");
    if (!container) return;

    const list = getWatchlist();

    container.innerHTML = list.length
        ? list.map(movie => movieCard(movie)).join("")
        : emptyMessage("Your watchlist is empty. Save movies to watch later.");
}

function updateDetailSaveButton() {
    const saveButton = $("#saveMovieBtn");
    if (!saveButton || !currentMovie) return;

    const saved = getWatchlist().some(
        item => String(item.id) === String(currentMovie.id)
    );

    saveButton.textContent = saved
        ? "Remove from My List"
        : "Add to My List";
}

function showWatchlist() {
    stopHeroRotation();
    closeSearch();
    closeMovieDetails();

    const heading = $("#latestSection");

    if (heading) {
        heading.style.display = "block";
        heading.dataset.view = "watchlist";

        const title = $("h2", heading);
        if (title) title.textContent = "My Watchlist";
    }

    [
        "#continueWatchingSection",
        "#trendingSection",
        ".cinema-hero",
        "#editorialBanner",
        ".editorial-banner",
        "#recentlyWatchedSection"
    ].forEach(selector => {
        const element = $(selector);
        if (element) element.style.display = "none";
    });

    renderWatchlist();
    heading?.scrollIntoView({ behavior: "smooth" });
}

function restoreHomeSections() {
    const heading = $("#latestSection");

    if (heading) {
        heading.dataset.view = "home";
        heading.style.display = "";

        const title = $("h2", heading);
        if (title) title.textContent = "Latest Releases";
    }

    [
        "#continueWatchingSection",
        "#trendingSection",
        ".cinema-hero",
        "#editorialBanner",
        ".editorial-banner",
        "#recentlyWatchedSection"
    ].forEach(selector => {
        const element = $(selector);
        if (element) element.style.display = "";
    });

    renderHome();
}


/* =========================================================
   08. WATCH HISTORY
========================================================= */

function getHistory() {
    return getStorage(STORAGE_KEYS.history);
}

function addToHistory(movie) {
    let history = getHistory();

    history = history.filter(
        item => String(item.id) !== String(movie.id)
    );

    history.unshift({
        ...saveMovieData(movie),
        watched_at: Date.now()
    });

    setStorage(STORAGE_KEYS.history, history.slice(0, 20));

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
   09. MOVIE DETAILS
========================================================= */

function findMovie(id) {
    const databaseMovie = allMovies.find(
        movie => String(movie.id) === String(id)
    );

    if (databaseMovie) return databaseMovie;

    return [
        ...getWatchlist(),
        ...getHistory()
    ].find(item => String(item.id) === String(id));
}

function openMovieDetails(id) {
    const movie = findMovie(id);
    if (!movie) return;

    currentMovie = movie;

    const panel = $("#movieDetails");
    if (!panel) return;

    const backdrop = $("#detailBackdrop");

    if (backdrop) {
        backdrop.style.backgroundImage = movie.poster_url
            ? `linear-gradient(0deg, #070910, transparent), url("${movie.poster_url.replace(/"/g, "%22")}")`
            : "";
    }

    const title = $("#detailTitle");
    const meta = $("#detailMeta");
    const description = $("#detailDescription");

    if (title) title.textContent = movie.title;
    if (meta) meta.textContent = movie.category;
    if (description) description.textContent = movie.description;

    panel.classList.add("active", "open");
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

    if (panel) panel.classList.remove("active", "open");

    document.body.classList.remove("modal-open");
}


/* =========================================================
   10. VIDEO SOURCE DETECTION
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
        candidates.push(youtube, main);
    } else if (preferred.includes("drive")) {
        candidates.push(drive, main);
    } else if (
        preferred.includes("direct") ||
        preferred.includes("video")
    ) {
        candidates.push(main, youtube, drive);
    }

    candidates.push(youtube, drive, main);

    for (const url of [...new Set(candidates.filter(Boolean))]) {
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
            try {
                const parsed = new URL(url);

                if (!["http:", "https:"].includes(parsed.protocol)) {
                    continue;
                }

                return {
                    type: "direct",
                    url,
                    hls: isHLS(url)
                };
            } catch {
                continue;
            }
        }
    }

    return null;
}


/* =========================================================
   11. PLAYER UI
========================================================= */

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

    overlay.innerHTML = `
        <div class="thaj-player-message-content">
            <div class="thaj-player-logo">TM</div>
            <h3>${escapeHTML(title)}</h3>
            <p>${escapeHTML(message)}</p>

            ${
                retry
                ? `<button type="button"
                    class="thaj-player-retry"
                    id="playerRetryBtn">
                    Try Again
                   </button>`
                : ""
            }

            <small>THAJ_MEDIA TV NETWORK</small>
        </div>
    `;

    stage.appendChild(overlay);

    $("#playerRetryBtn")?.addEventListener("click", () => {
        if (currentMovie) playMovie(currentMovie);
    });
}

function createFullscreenButton() {
    const header = $(".player-header", $("#videoPlayer") || document);
    if (!header) return;

    if ($("#playerFullscreenBtn")) return;

    const button = document.createElement("button");

    button.id = "playerFullscreenBtn";
    button.className = "player-fullscreen-btn";
    button.type = "button";
    button.textContent = "⛶ Fullscreen";
    button.setAttribute("aria-label", "Open fullscreen player");

    button.style.cssText = `
        border: 1px solid rgba(255,255,255,.2);
        background: rgba(255,255,255,.08);
        color: #fff;
        border-radius: 8px;
        padding: 9px 13px;
        margin-left: 10px;
        cursor: pointer;
        font-size: 13px;
    `;

    button.addEventListener("click", enterPlayerFullscreen);

    header.appendChild(button);
}

async function enterPlayerFullscreen() {
    const stage = $("#playerStage");
    if (!stage) return;

    try {
        if (!document.fullscreenElement) {
            await stage.requestFullscreen();
        }

        if (screen.orientation?.lock) {
            try {
                await screen.orientation.lock("landscape");
            } catch {
                // Optional device capability.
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
        // Optional device capability.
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
   12. PLAY MOVIE
========================================================= */

function playMovie(movie) {
    if (!movie) return;

    currentMovie = movie;
    currentPlayerSource = getPlayerSource(movie);

    closeMovieDetails();

    const player = $("#videoPlayer");
    const stage = $("#playerStage");
    const title = $("#playerTitle");

    if (!player || !stage) {
        showToast("Player could not be opened.");
        return;
    }

    clearPlayerContent();

    if (title) title.textContent = movie.title;

    player.style.display = "flex";
    player.style.position = "fixed";
    player.style.inset = "0";
    player.style.width = "100%";
    player.style.height = "100dvh";
    player.style.zIndex = "10000";

    player.classList.add("active", "open");
    document.body.classList.add("player-open");

    createFullscreenButton();
    stopHeroRotation();

    addToHistory(movie);

    const externalLink = $("#playerExternalLink");
    if (externalLink) externalLink.style.display = "none";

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
        playDirectVideo(currentPlayerSource.url);
    } else {
        playEmbeddedVideo(currentPlayerSource);
    }
}

function playEmbeddedVideo(source) {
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
    frame.setAttribute(
        "referrerpolicy",
        "strict-origin-when-cross-origin"
    );

    frame.onload = () => {
        setPlayerLoading(false);
    };

    frame.onerror = () => {
        setPlayerLoading(false);

        playerMessage(
            "Unable to load video",
            "The video provider could not load this video. Check the link permissions or try again."
        );
    };

    frame.src = source.url;

    clearTimeout(playerRetryTimer);

    playerRetryTimer = setTimeout(() => {
        setPlayerLoading(false);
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
            if (window.Hls) {
                resolve(window.Hls);
            } else {
                reject(new Error("HLS library unavailable."));
            }
        };

        script.onerror = () => reject(
            new Error("Could not load HLS library.")
        );

        document.head.appendChild(script);
    });

    return window.thajHlsLoading;
}

async function playDirectVideo(url) {
    const stage = $("#playerStage");
    if (!stage) return;

    const video = document.createElement("video");

    video.className = "thaj-direct-video";
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "metadata";

    video.style.cssText = `
        display: block;
        width: 100%;
        height: 100%;
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        background: #000;
    `;

    const frame = $("#videoFrame");
    if (frame) frame.style.display = "none";

    stage.appendChild(video);

    video.addEventListener("loadeddata", () => {
        setPlayerLoading(false);
        removePlayerMessage();
    });

    video.addEventListener("error", () => {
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

                if (!video.isConnected) return;

                if (Hls.isSupported()) {
                    hlsInstance = new Hls();

                    hlsInstance.loadSource(url);
                    hlsInstance.attachMedia(video);

                    hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
                        video.play().catch(() => {
                            setPlayerLoading(false);
                        });
                    });

                    hlsInstance.on(Hls.Events.ERROR, (event, data) => {
                        if (data.fatal) {
                            setPlayerLoading(false);

                            playerMessage(
                                "Streaming error",
                                "The stream could not be loaded. Please check the video source."
                            );
                        }
                    });

                    return;
                }

                throw new Error("HLS is not supported.");
            } catch (error) {
                console.error("HLS playback error:", error);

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
        setPlayerLoading(false);
        video.controls = true;
    });
}

async function closePlayer() {
    await exitPlayerFullscreen();

    clearPlayerContent();

    const player = $("#videoPlayer");

    if (player) {
        player.classList.remove("active", "open");
        player.style.display = "none";
    }

    document.body.classList.remove("player-open");

    currentPlayerSource = null;

    if (!document.hidden &&
        $("#latestSection")?.dataset.view !== "watchlist") {
        startHeroRotation();
    }
}


/* =========================================================
   13. DOWNLOADS
========================================================= */

function handleDownload(movie) {
    if (!movie) return;

    if (movie.download_enabled === false) {
        showToast("Downloads are not available for this movie.");
        return;
    }

    const downloadUrl =
        movie.download_url ||
        movie.movie_url ||
        movie.drive_url ||
        movie.youtube_url;

    if (!downloadUrl) {
        showToast("No download link is available.");
        return;
    }

    const paid =
        String(movie.download_type || "").toLowerCase() === "paid";

    if (paid) {
        const price = movie.download_price
            ? `TZS ${Number(movie.download_price).toLocaleString()}`
            : "a fee";

        showToast(
            `This movie requires payment (${price}). Payment checkout is not connected yet.`
        );

        return;
    }

    window.open(downloadUrl, "_blank", "noopener,noreferrer");
}


/* =========================================================
   14. SEARCH
========================================================= */

function openSearch() {
    const panel = $("#searchPanel");
    if (!panel) return;

    panel.classList.add("active", "open");

    setTimeout(() => $("#movieSearch")?.focus(), 150);
}

function closeSearch() {
    $("#searchPanel")?.classList.remove("active", "open");
}

function searchMovies(query) {
    const term = query.trim().toLowerCase();
    const container = $("#searchResults");

    if (!container) return;

    if (!term) {
        container.innerHTML = "";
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
   15. NAVIGATION
========================================================= */

function navigateTo(page) {
    $$(".nav-item").forEach(item => {
        item.classList.toggle("active", item.dataset.page === page);
    });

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
   16. EVENTS
========================================================= */

function bindEvents() {
    bindHeroEvents();

    $("#searchOpen")?.addEventListener("click", openSearch);
    $("#searchClose")?.addEventListener("click", closeSearch);

    $("#movieSearch")?.addEventListener("input", event => {
        searchMovies(event.target.value);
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

    $("#notificationBtn")?.addEventListener("click", () => {
        showToast("You're all caught up!");
    });

    $("#profileBtn")?.addEventListener("click", () => {
        showToast("Welcome to ThaJ_Media TV.");
    });

    $$(".nav-item").forEach(item => {
        item.addEventListener("click", () => {
            navigateTo(item.dataset.page || "home");
        });
    });

    $("#categoryList")?.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");
        if (!button) return;

        activeCategory = button.dataset.category.toLowerCase();

        renderCategories();
        renderLatest();

        $("#latestSection")?.scrollIntoView({
            behavior: "smooth"
        });
    });

    document.addEventListener("click", event => {
        const card = event.target.closest("[data-movie-id]");
        if (!card) return;

        const movie = findMovie(card.dataset.movieId);
        if (!movie) return;

        const action =
            event.target.closest("[data-action]")?.dataset.action;

        if (action === "save") {
            event.stopPropagation();
            toggleWatchlist(movie);
            return;
        }

        if (action === "watch") {
            event.stopPropagation();
            playMovie(movie);
            return;
        }

        if (event.target.closest("button")) return;

        openMovieDetails(movie.id);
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

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeSearch();
            closeMovieDetails();

            if ($("#videoPlayer")?.classList.contains("active")) {
                closePlayer();
            }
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
   17. START APPLICATION
========================================================= */

async function startApp() {
    showLoader(true);

    bindEvents();

    try {
        initialiseSupabase();

        await loadMovies();

        renderContinueWatching();
        renderRecentlyWatched();

        console.info("ThaJ_Media TV V9 is ready.");

    } catch (error) {
        console.error("Application startup error:", error);

        const message = `
            <div class="empty-state">
                <h3>Connection unavailable</h3>
                <p>We couldn't load the movie library. Check your internet connection and try again.</p>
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
   18. SERVICE WORKER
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
   19. LAUNCH
========================================================= */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp);
} else {
    startApp();
}

/* =========================================
   THAJ_MEDIA — CLASSIC TRENDING DESIGN
   Replace the old Trending appearance
========================================= */

.trending-top-ten,
#trendingMovies {
    display: flex;
    align-items: flex-start;
    gap: 22px;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 12px 5px 24px;
    scrollbar-width: none;
}

.trending-top-ten::-webkit-scrollbar,
#trendingMovies::-webkit-scrollbar {
    display: none;
}

/* Each trending card */
#trendingMovies .ranked-movie-card {
    flex: 0 0 190px;
    width: 190px;
    min-height: unset;
    padding: 0;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    position: relative;
    gap: 0;
    text-align: left;
    overflow: visible;
}

/* Ranking number above poster */
#trendingMovies .trending-rank {
    position: relative;
    inset: auto;
    display: block;
    order: 0;
    width: 100%;
    margin: 0 0 9px;
    padding: 0;
    font-family: Outfit, sans-serif;
    font-size: 13px;
    line-height: 1.2;
    font-weight: 800;
    font-style: normal;
    letter-spacing: 2px;
    color: var(--gold);
    -webkit-text-stroke: 0;
    text-shadow: none;
}

/* Poster frame */
#trendingMovies .ranked-movie-card .movie-poster {
    display: block;
    position: relative;
    width: 100%;
    height: auto;
    aspect-ratio: 2 / 3;
    overflow: hidden;
    border-radius: 9px;
    background: #151b28;
    box-shadow: 0 8px 24px rgba(0,0,0,.35);
}

/* Same poster size for every movie */
#trendingMovies .ranked-movie-card .movie-poster img {
    display: block !important;
    width: 100% !important;
    height: 100% !important;
    aspect-ratio: auto;
    object-fit: cover;
    border-radius: 9px;
}

/* Remove the plus/save button from poster appearance */
#trendingMovies .movie-save-button {
    display: none !important;
}

/* Movie title below poster */
#trendingMovies .ranked-movie-card .movie-card-info {
    display: block;
    width: 100%;
    padding: 11px 2px 0;
    text-align: left;
}

#trendingMovies .ranked-movie-card .movie-card-info h3 {
    display: block;
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
    font-weight: 800;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: #fff;
}

#trendingMovies .ranked-movie-card .movie-card-info p {
    margin-top: 5px;
    font-size: 11px;
    color: #a5adbd;
}

/* Mobile */
@media (max-width: 600px) {
    #trendingMovies {
        gap: 17px;
        padding: 10px 3px 22px;
    }

    #trendingMovies .ranked-movie-card {
        flex: 0 0 170px;
        width: 170px;
    }

    #trendingMovies .ranked-movie-card .movie-poster {
        aspect-ratio: 2 / 3;
    }

    #trendingMovies .ranked-movie-card .movie-card-info h3 {
        font-size: 13px;
    }
}

/* Desktop */
@media (min-width: 1000px) {
    #trendingMovies .ranked-movie-card {
        flex-basis: 205px;
        width: 205px;
    }
}
