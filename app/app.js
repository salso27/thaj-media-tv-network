
/* =========================================================
   THAJ_MEDIA TV APP
   V6.0 — PREMIUM STREAMING ENGINE
   Supabase • Trending Top 10 • Watchlist • In-App Player
========================================================= */

"use strict";

/* =========================================================
   1. CONFIGURATION
========================================================= */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

const APP_URL = "https://thaj-media-app.pages.dev/";
const WEBSITE_URL = "https://thaj-media-tv-network.pages.dev/";

const STORAGE_KEYS = {
    watchlist: "thaj_tv_watchlist_v6",
    history: "thaj_tv_history_v6"
};

let supabaseClient = null;
let allMovies = [];
let activeCategory = "all";
let currentMovie = null;
let currentPlayerSource = null;
let playerRetryTimer = null;


/* =========================================================
   2. DOM HELPERS
========================================================= */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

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
        console.warn("Local storage unavailable:", error);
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


/* =========================================================
   3. SUPABASE INITIALIZATION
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


/* =========================================================
   4. MOVIE DATA
========================================================= */

function normaliseMovie(movie) {
    return {
        ...movie,
        id: movie.id,
        title: movie.title || "Untitled Movie",
        category: movie.category || "International",
        description: movie.description || "Discover this title on ThaJ_Media TV.",
        poster_url: movie.poster_url || "",
        trailer_url: movie.trailer_url || "",
        movie_url: movie.movie_url || "",
        featured: movie.featured === true,
        published: movie.published === true
    };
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

    if (result.error) {
        throw result.error;
    }

    allMovies = (result.data || []).map(normaliseMovie);

    renderHome();
}


/* =========================================================
   5. MOVIE CARD
========================================================= */

function movieCard(movie, options = {}) {
    const rank = options.rank || null;
    const isSaved = getWatchlist().some(item => String(item.id) === String(movie.id));

    const poster = movie.poster_url
        ? escapeHTML(movie.poster_url)
        : "";

    return `
        <article class="movie-card ${rank ? "ranked-movie-card" : ""}"
                 data-movie-id="${escapeHTML(movie.id)}">

            ${rank ? `<span class="trending-rank">${rank}</span>` : ""}

            <div class="movie-poster">
                ${
                    poster
                    ? `<img src="${poster}" alt="${escapeHTML(movie.title)}"
                            loading="lazy"
                            onerror="this.style.display='none'">`
                    : `<div class="poster-placeholder">THAJ<br>MEDIA</div>`
                }

                <div class="movie-card-overlay">
                    <button class="movie-play-button"
                            type="button"
                            data-action="watch"
                            aria-label="Watch ${escapeHTML(movie.title)}">
                        <span>▶</span>
                    </button>
                </div>

                <button class="movie-save-button ${isSaved ? "saved" : ""}"
                        type="button"
                        data-action="save"
                        aria-label="Add to watchlist">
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
   6. HOME PAGE RENDERING
========================================================= */

function renderHome() {
    renderHero();
    renderCategories();
    renderTrending();
    renderLatest();
    renderContinueWatching();
    renderRecentlyWatched();
    updateFooterYear();
}

function renderHero() {
    const hero = $(".cinema-hero");
    if (!hero) return;

    const featured = allMovies.find(movie => movie.featured) || allMovies[0];

    if (!featured) return;

    const background = $(".hero-background");

    if (background && featured.poster_url) {
        background.style.backgroundImage =
            `linear-gradient(90deg, rgba(5,7,13,.96), rgba(5,7,13,.48)), url("${featured.poster_url}")`;
    }

    const title = $(".hero-content h1, #heroTitle");
    if (title) title.textContent = featured.title;

    const description = $(".hero-content p, #heroDescription");
    if (description) {
        description.textContent = featured.description;
    }

    const watchButton = $("#exploreBtn");

    if (watchButton) {
        watchButton.onclick = () => openMovieDetails(featured.id);
    }

    const saveButton = $("#heroWatchlistBtn");

    if (saveButton) {
        saveButton.onclick = () => toggleWatchlist(featured);
    }
}

function renderCategories() {
    const container = $("#categoryList");
    if (!container) return;

    $$("#categoryList [data-category]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category.toLowerCase() === activeCategory.toLowerCase()
        );
    });
}

function renderTrending() {
    const container = $("#trendingMovies");
    if (!container) return;

    const trending = [...allMovies]
        .sort((a, b) => {
            if (a.featured !== b.featured) return Number(b.featured) - Number(a.featured);

            return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
        })
        .slice(0, 10);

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
            movie.category.toLowerCase().includes(activeCategory.toLowerCase())
        );
    }

    movies.sort((a, b) =>
        new Date(b.updated_at || 0) - new Date(a.updated_at || 0)
    );

    container.innerHTML = movies.length
        ? movies.map(movie => movieCard(movie)).join("")
        : emptyMessage("No movies found in this category.");
}

function emptyMessage(message) {
    return `<div class="empty-state">${escapeHTML(message)}</div>`;
}

function updateFooterYear() {
    const year = $("#footerYear");
    if (year) year.textContent = new Date().getFullYear();
}


/* =========================================================
   7. WATCHLIST
========================================================= */

function getWatchlist() {
    return getStorage(STORAGE_KEYS.watchlist);
}

function toggleWatchlist(movie) {
    if (!movie) return;

    let list = getWatchlist();

    const exists = list.some(item => String(item.id) === String(movie.id));

    if (exists) {
        list = list.filter(item => String(item.id) !== String(movie.id));
        showToast("Removed from My List");
    } else {
        list.unshift({
            id: movie.id,
            title: movie.title,
            category: movie.category,
            description: movie.description,
            poster_url: movie.poster_url,
            movie_url: movie.movie_url,
            youtube_url: movie.youtube_url,
            drive_url: movie.drive_url,
            media_source: movie.media_source
        });

        showToast("Added to My List");
    }

    setStorage(STORAGE_KEYS.watchlist, list);

    renderTrending();
    renderLatest();

    if ($("#watchlistPage")?.classList.contains("active")) {
        renderWatchlist();
    }
}

function renderWatchlist() {
    const container = $("#latestMovies");
    if (!container) return;

    const list = getWatchlist();

    container.innerHTML = list.length
        ? list.map(movie => movieCard(movie)).join("")
        : emptyMessage("Your watchlist is empty. Save movies to watch them later.");
}

function showWatchlist() {
    closeSearch();
    closeMovieDetails();

    const heading = $("#latestSection");
    if (heading) {
        heading.style.display = "block";
        const title = $("h2", heading);
        if (title) title.textContent = "My Watchlist";
    }

    [
        "#continueWatchingSection",
        "#trendingSection",
        ".cinema-hero",
        "#editorialBanner",
        "#recentlyWatchedSection"
    ].forEach(selector => {
        const element = $(selector);
        if (element) element.style.display = "none";
    });

    renderWatchlist();
}

function restoreHomeSections() {
    [
        "#continueWatchingSection",
        "#trendingSection",
        ".cinema-hero",
        "#editorialBanner",
        "#recentlyWatchedSection"
    ].forEach(selector => {
        const element = $(selector);
        if (element) element.style.display = "";
    });

    const heading = $("#latestSection");
    const title = heading ? $("h2", heading) : null;

    if (title) title.textContent = "Latest Releases";

    renderHome();
}


/* =========================================================
   8. WATCH HISTORY
========================================================= */

function getHistory() {
    return getStorage(STORAGE_KEYS.history);
}

function addToHistory(movie) {
    let history = getHistory();

    history = history.filter(item => String(item.id) !== String(movie.id));

    history.unshift({
        id: movie.id,
        title: movie.title,
        category: movie.category,
        description: movie.description,
        poster_url: movie.poster_url,
        movie_url: movie.movie_url,
        youtube_url: movie.youtube_url,
        drive_url: movie.drive_url,
        media_source: movie.media_source,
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
   9. MOVIE DETAILS
========================================================= */

function findMovie(id) {
    const fromDatabase = allMovies.find(movie => String(movie.id) === String(id));
    if (fromDatabase) return fromDatabase;

    return [
        ...getWatchlist(),
        ...getHistory()
    ].find(movie => String(movie.id) === String(id));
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
            ? `linear-gradient(0deg, #070910, transparent), url("${movie.poster_url}")`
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
        const saved = getWatchlist().some(item => String(item.id) === String(movie.id));
        saveButton.textContent = saved ? "Remove from My List" : "Add to My List";

        saveButton.onclick = () => {
            toggleWatchlist(movie);
            const nowSaved = getWatchlist().some(item => String(item.id) === String(movie.id));
            saveButton.textContent = nowSaved ? "Remove from My List" : "Add to My List";
        };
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

        if (host.includes("youtube.com")) {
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
    if (!url) return false;

    return /\.(mp4|webm|ogg|m3u8)(\?|#|$)/i.test(url);
}

function getPlayerSource(movie) {
    const youtube = movie.youtube_url || "";
    const drive = movie.drive_url || "";
    const main = movie.movie_url || "";
    const preferred = String(movie.media_source || "").toLowerCase();

    const candidates = [];

    if (preferred.includes("youtube")) candidates.push(youtube, main);
    if (preferred.includes("drive")) candidates.push(drive, main);
    if (preferred.includes("direct") || preferred.includes("video")) {
        candidates.push(main, youtube, drive);
    }

    candidates.push(youtube, drive, main);

    for (const url of candidates.filter(Boolean)) {
        const youtubeId = getYouTubeId(url);

        if (youtubeId) {
            return {
                type: "youtube",
                id: youtubeId,
                url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
            };
        }

        const driveId = getDriveId(url);

        if (driveId) {
            return {
                type: "drive",
                id: driveId,
                url: `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`
            };
        }

        if (isDirectVideo(url)) {
            return {
                type: "direct",
                url
            };
        }
    }

    return null;
}


/* =========================================================
   11. THAJ_Media BRANDED PLAYER
========================================================= */

function playerMessage(title, message, retry = true) {
    const stage = $("#playerStage");
    if (!stage) return;

    let overlay = $("#thajPlayerMessage");

    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "thajPlayerMessage";
        overlay.className = "thaj-player-message";
        stage.appendChild(overlay);
    }

    overlay.innerHTML = `
        <div class="thaj-player-message-content">
            <div class="thaj-player-logo">TM</div>
            <h3>${escapeHTML(title)}</h3>
            <p>${escapeHTML(message)}</p>
            ${
                retry
                ? `<button type="button" class="thaj-player-retry" id="playerRetryBtn">
                       Try Again
                   </button>`
                : ""
            }
            <small>THAJ_MEDIA TV NETWORK</small>
        </div>
    `;

    const retryButton = $("#playerRetryBtn");

    if (retryButton) {
        retryButton.addEventListener("click", () => {
            if (currentMovie) playMovie(currentMovie);
        });
    }
}

function removePlayerMessage() {
    $("#thajPlayerMessage")?.remove();
}

function setPlayerLoading(loading) {
    const element = $("#playerLoading");
    if (element) element.style.display = loading ? "flex" : "none";
}

function clearPlayerContent() {
    clearTimeout(playerRetryTimer);

    const stage = $("#playerStage");
    if (!stage) return;

    const frame = $("#videoFrame");

    if (frame) {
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

function playMovie(movie) {
    if (!movie) return;

    currentMovie = movie;
    currentPlayerSource = getPlayerSource(movie);

    closeMovieDetails();

    const player = $("#videoPlayer");
    const title = $("#playerTitle");

    if (!player || !$("#playerStage")) {
        showToast("Player could not be opened.");
        return;
    }

    clearPlayerContent();

    if (title) title.textContent = movie.title;

    player.classList.add("active", "open");
    player.style.display = "flex";
    document.body.classList.add("player-open");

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
    frame.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");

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

    /*
      An iframe load event does not prove that playback works.
      This timer only removes the loading indicator; it does not
      automatically redirect the viewer outside the app.
    */
    clearTimeout(playerRetryTimer);

    playerRetryTimer = setTimeout(() => {
        setPlayerLoading(false);
    }, 12000);
}

function playDirectVideo(url) {
    const stage = $("#playerStage");
    if (!stage) return;

    const video = document.createElement("video");

    video.className = "thaj-direct-video";
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "metadata";

    video.innerHTML = `
        <source src="${escapeHTML(url)}">
        Your browser does not support HTML video.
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
            "This video file could not be played. The file may be unavailable or encoded in an unsupported format."
        );
    });

    video.play().catch(() => {
        setPlayerLoading(false);

        playerMessage(
            "Tap to play",
            "Your browser may require a manual tap before video playback can begin.",
            false
        );

        video.controls = true;
    });
}

function closePlayer() {
    clearPlayerContent();

    const player = $("#videoPlayer");

    if (player) {
        player.classList.remove("active", "open");
        player.style.display = "none";
    }

    document.body.classList.remove("player-open");

    currentPlayerSource = null;
}


/* =========================================================
   12. DOWNLOAD HANDLING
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

    const paid = String(movie.download_type || "").toLowerCase() === "paid";

    if (paid) {
        const price = movie.download_price
            ? `TZS ${Number(movie.download_price).toLocaleString()}`
            : "a fee";

        showToast(`This movie requires payment (${price}). Payment checkout is not connected yet.`);
        return;
    }

    window.open(downloadUrl, "_blank", "noopener,noreferrer");
}


/* =========================================================
   13. SEARCH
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
   14. NAVIGATION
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
            $("#latestSection")?.scrollIntoView({ behavior: "smooth" });
        } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }

        return;
    }

    if (page === "profile") {
        showToast("ThaJ_Media TV — Entertainment Without Borders");
        return;
    }
}


/* =========================================================
   15. EVENT LISTENERS
========================================================= */

function bindEvents() {
    $("#searchOpen")?.addEventListener("click", openSearch);
    $("#searchClose")?.addEventListener("click", closeSearch);

    $("#movieSearch")?.addEventListener("input", event => {
        searchMovies(event.target.value);
    });

    $("#playerClose")?.addEventListener("click", closePlayer);
    $("#detailClose")?.addEventListener("click", closeMovieDetails);

    $("#watchlistBtn")?.addEventListener("click", () => {
        navigateTo("watchlist");
    });

    $("#clearHistoryBtn")?.addEventListener("click", () => {
        setStorage(STORAGE_KEYS.history, []);
        renderContinueWatching();
        renderRecentlyWatched();
        showToast("Watch history cleared.");
    });

    $("#editorialExploreBtn")?.addEventListener("click", () => {
        $("#latestSection")?.scrollIntoView({ behavior: "smooth" });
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

        $$("#categoryList [data-category]").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        renderLatest();

        $("#latestSection")?.scrollIntoView({ behavior: "smooth" });
    });

    document.addEventListener("click", event => {
        const card = event.target.closest("[data-movie-id]");
        if (!card) return;

        const movie = findMovie(card.dataset.movieId);
        if (!movie) return;

        const action = event.target.closest("[data-action]")?.dataset.action;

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

        if (
            event.target.closest("button") &&
            !event.target.closest("[data-action]")
        ) {
            return;
        }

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
            closePlayer();
        }
    });
}


/* =========================================================
   16. APP STARTUP
========================================================= */

async function startApp() {
    showLoader(true);

    bindEvents();

    try {
        initialiseSupabase();
        await loadMovies();

        renderContinueWatching();
        renderRecentlyWatched();

        console.info("ThaJ_Media TV V6 is ready.");
    } catch (error) {
        console.error("App startup error:", error);

        const trending = $("#trendingMovies");
        const latest = $("#latestMovies");

        const message = `
            <div class="empty-state">
                <h3>Connection unavailable</h3>
                <p>We couldn't load the movie library. Please check your internet connection and try again.</p>
                <button type="button" onclick="location.reload()">Try Again</button>
            </div>
        `;

        if (trending) trending.innerHTML = message;
        if (latest) latest.innerHTML = message;

        showToast("Unable to connect to the movie library.");
    } finally {
        showLoader(false);
    }
}


/* =========================================================
   17. SERVICE WORKER
========================================================= */

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(registration => {
                console.info("Service worker registered:", registration.scope);
            })
            .catch(error => {
                console.warn("Service worker registration failed:", error);
            });
    });
}


/* =========================================================
   18. LAUNCH
========================================================= */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startApp);
} else {
    startApp();
}
