
/* =========================================================
   THAJ_MEDIA TV APP
   APP ENGINE VERSION 3.0
   SUPABASE + CINEMATIC PLAYER + MOVIES
========================================================= */


/* 1. SUPABASE CONFIGURATION */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

let db = null;
let allMovies = [];
let activeMovie = null;
let activeCategory = "All";
let playerFallbackTimer = null;

const WATCHLIST_KEY = "thaj_media_watchlist";

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);


/* 2. SAFE HELPERS */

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
        const url = new URL(value);

        return ["https:", "http:"].includes(url.protocol)
            ? url.href
            : "";

    } catch {
        return "";
    }
}

function getPoster(movie) {
    return safeURL(movie.poster_url) ||
        "https://placehold.co/300x450/111827/d8b46a?text=ThaJ+Media";
}

function getWatchlist() {
    try {
        const value = JSON.parse(
            localStorage.getItem(WATCHLIST_KEY) || "[]"
        );

        return Array.isArray(value)
            ? value.map(String)
            : [];

    } catch {
        return [];
    }
}

function saveWatchlist(list) {
    try {
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
    } catch (error) {
        console.error("Watchlist storage error:", error);
        showToast("Unable to save your list on this device.");
    }
}

function isSaved(id) {
    return getWatchlist().includes(String(id));
}


/* 3. NOTIFICATIONS */

function showToast(message) {
    const toast = $("#toast");

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


/* 4. SUPABASE INITIALIZATION */

function loadSupabase() {
    return new Promise((resolve, reject) => {

        if (window.supabase?.createClient) {
            db = window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_KEY
            );

            resolve();
            return;
        }

        const existingScript = document.querySelector(
            'script[data-supabase-library="true"]'
        );

        if (existingScript) {
            existingScript.addEventListener("load", () => {
                if (!window.supabase?.createClient) {
                    reject(new Error("Supabase library unavailable."));
                    return;
                }

                db = window.supabase.createClient(
                    SUPABASE_URL,
                    SUPABASE_KEY
                );

                resolve();
            }, { once: true });

            existingScript.addEventListener("error", () => {
                reject(new Error("Could not load Supabase library."));
            }, { once: true });

            return;
        }

        const script = document.createElement("script");

        script.src =
            "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

        script.dataset.supabaseLibrary = "true";

        script.onload = () => {
            if (!window.supabase?.createClient) {
                reject(new Error("Supabase library unavailable."));
                return;
            }

            db = window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_KEY
            );

            resolve();
        };

        script.onerror = () => {
            reject(new Error("Could not load Supabase library."));
        };

        document.head.appendChild(script);
    });
}


/* 5. LOAD MOVIES */

async function loadMovies() {
    const trending = $("#trendingMovies");
    const latest = $("#latestMovies");

    try {
        if (!db) {
            await loadSupabase();
        }

        const { data, error } = await db
            .from("movies")
            .select("*")
            .eq("published", true)
            .order("created_at", { ascending: false });

        if (error) throw error;

        allMovies = data || [];

        renderMovies();

    } catch (error) {
        console.error("Movie loading error:", error);

        if (trending) {
            trending.innerHTML = `
                <div class="empty-state">
                    Unable to load movies.
                    Please check your internet connection.
                </div>
            `;
        }

        if (latest) latest.innerHTML = "";

        showToast("Could not load movies.");
    }
}


/* 6. MOVIE CARD */

function movieCard(movie) {
    const poster = getPoster(movie);
    const saved = isSaved(movie.id);

    return `
        <article class="movie-card"
            data-movie-id="${escapeHTML(movie.id)}">

            <div class="movie-poster"
                onclick="openMovie('${escapeHTML(movie.id)}')">

                <img
                    src="${escapeHTML(poster)}"
                    alt="${escapeHTML(movie.title)}"
                    loading="lazy"
                    onerror="this.src='https://placehold.co/300x450/111827/d8b46a?text=No+Poster'"
                >

                ${movie.featured
                    ? '<span class="movie-badge">Featured</span>'
                    : ''
                }

                ${movie.download_enabled &&
                  movie.download_type === "paid"
                    ? '<span class="movie-badge premium">Paid Download</span>'
                    : ''
                }

            </div>

            <div class="movie-info">

                <div class="movie-title">
                    ${escapeHTML(movie.title)}
                </div>

                <div class="movie-meta">
                    ${escapeHTML(movie.category || "Entertainment")}
                </div>

                <button
                    class="icon-btn"
                    style="margin-top:8px;width:32px;height:32px"
                    onclick="toggleWatchlist('${escapeHTML(movie.id)}')"
                    aria-label="Save movie"
                >
                    ${saved ? "♥" : "♡"}
                </button>

            </div>
        </article>
    `;
}


/* 7. RENDER MOVIES */

function renderMovies() {
    const trending = $("#trendingMovies");
    const latest = $("#latestMovies");

    if (!allMovies.length) {
        const empty = `
            <div class="empty-state">
                <div class="empty-icon">🎬</div>
                No published movies available yet.
            </div>
        `;

        if (trending) trending.innerHTML = empty;
        if (latest) latest.innerHTML = empty;

        return;
    }

    const featured = allMovies.filter(movie =>
        movie.featured === true
    );

    const trendingMovies = featured.length
        ? featured
        : allMovies;

    if (trending) {
        trending.innerHTML = trendingMovies
            .slice(0, 10)
            .map(movieCard)
            .join("");
    }

    if (latest) {
        latest.innerHTML = allMovies
            .slice(0, 12)
            .map(movieCard)
            .join("");
    }

    applyCategory(activeCategory);
}


/* 8. CATEGORY FILTER */

function applyCategory(category) {
    activeCategory = category;

    $$(".category-pill").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category === category
        );
    });

    const filtered = category === "All"
        ? allMovies
        : allMovies.filter(movie =>
            String(movie.category || "").toLowerCase() ===
            category.toLowerCase()
        );

    const latest = $("#latestMovies");

    if (latest) {
        latest.innerHTML = filtered.length
            ? filtered.map(movieCard).join("")
            : `<div class="empty-state">No movies in this category.</div>`;
    }
}

$("#categoryList")?.addEventListener("click", event => {
    const button = event.target.closest(".category-pill");

    if (!button) return;

    applyCategory(button.dataset.category);
});


/* 9. MOVIE DETAILS */

function openMovie(id) {
    const movie = allMovies.find(item =>
        String(item.id) === String(id)
    );

    if (!movie) return;

    activeMovie = movie;

    $("#detailBackdrop").src = getPoster(movie);

    $("#detailTitle").textContent =
        movie.title || "Untitled Movie";

    $("#detailMeta").textContent =
        `${movie.category || "Entertainment"} · ` +
        (movie.download_enabled
            ? movie.download_type === "paid"
                ? "Paid Download"
                : "Free Download"
            : "Streaming");

    $("#detailDescription").textContent =
        movie.description ||
        "Discover this movie on ThaJ_Media TV.";

    $("#saveMovieBtn").textContent =
        isSaved(movie.id) ? "♥ Saved" : "♡ Save";

    $("#downloadBtn").style.display =
        movie.download_enabled && movie.drive_url
            ? "inline-flex"
            : "none";

    $("#movieDetails").classList.add("active");

    document.body.style.overflow = "hidden";
}

$("#detailClose")?.addEventListener("click", () => {
    $("#movieDetails").classList.remove("active");

    if (!$("#videoPlayer")?.classList.contains("active")) {
        document.body.style.overflow = "";
    }
});


/* 10. VIDEO SOURCE HELPERS */

function getYouTubeId(url) {
    try {
        const parsed = new URL(url);

        let id = "";
        const host = parsed.hostname.toLowerCase();

        if (
            host === "youtu.be" ||
            host.endsWith(".youtu.be")
        ) {
            id = parsed.pathname.split("/").filter(Boolean)[0] || "";

        } else if (
            host === "youtube.com" ||
            host.endsWith(".youtube.com")
        ) {
            id = parsed.searchParams.get("v") || "";

            if (!id && parsed.pathname.startsWith("/embed/")) {
                id = parsed.pathname.split("/")[2] || "";
            }

            if (!id && parsed.pathname.startsWith("/shorts/")) {
                id = parsed.pathname.split("/")[2] || "";
            }

            if (!id && parsed.pathname.startsWith("/live/")) {
                id = parsed.pathname.split("/")[2] || "";
            }
        }

        return /^[a-zA-Z0-9_-]{11}$/.test(id)
            ? id
            : "";

    } catch {
        return "";
    }
}


function getDriveId(url) {
    try {
        const parsed = new URL(url);

        const host = parsed.hostname.toLowerCase();

        if (
            !host.includes("drive.google.com") &&
            !host.includes("docs.google.com")
        ) {
            return "";
        }

        const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);

        if (match) return match[1];

        return parsed.searchParams.get("id") || "";

    } catch {
        return "";
    }
}


/* 11. BUILD EMBED PLAYER SOURCE */

function getMoviePlayerSource(movie) {
    const source = String(movie.media_source || "").toLowerCase();

    const youtubeURL = safeURL(
        movie.youtube_url || movie.movie_url
    );

    const driveURL = safeURL(movie.drive_url);

    const youtubeId = getYouTubeId(youtubeURL);
    const driveId = getDriveId(driveURL);

    /*
       If the selected source is YouTube,
       use the YouTube embedded player.
    */

    if (
        source === "youtube" ||
        (source === "both" && youtubeId)
    ) {
        if (youtubeId) {
            const embedURL = new URL(
                `https://www.youtube-nocookie.com/embed/${youtubeId}`
            );

            embedURL.searchParams.set("autoplay", "1");
            embedURL.searchParams.set("playsinline", "1");
            embedURL.searchParams.set("rel", "0");
            embedURL.searchParams.set("controls", "1");

            return {
                type: "youtube",
                embed: embedURL.href,
                original: youtubeURL
            };
        }
    }

    /*
       Google Drive preview player.
    */

    if (
        source === "drive" ||
        (source === "both" && !youtubeId)
    ) {
        if (driveId) {
            return {
                type: "drive",
                embed:
                    `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`,
                original: driveURL
            };
        }
    }

    /*
       Automatic fallback for older movie records
       where media_source may not have been set.
    */

    if (youtubeId) {
        const embedURL = new URL(
            `https://www.youtube-nocookie.com/embed/${youtubeId}`
        );

        embedURL.searchParams.set("autoplay", "1");
        embedURL.searchParams.set("playsinline", "1");
        embedURL.searchParams.set("rel", "0");
        embedURL.searchParams.set("controls", "1");

        return {
            type: "youtube",
            embed: embedURL.href,
            original: youtubeURL
        };
    }

    if (driveId) {
        return {
            type: "drive",
            embed:
                `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`,
            original: driveURL
        };
    }

    return null;
}


/* 12. OPEN IN-APP VIDEO PLAYER */

function watchMovie() {
    if (!activeMovie) return;

    const movie = activeMovie;

    const source = getMoviePlayerSource(movie);

    if (!source) {
        showToast("Movie streaming link is unavailable.");
        return;
    }

    const player = $("#videoPlayer");
    const frame = $("#videoFrame");
    const title = $("#playerTitle");
    const loading = $("#playerLoading");
    const externalLink = $("#playerExternalLink");

    if (!player || !frame) {
        showToast("Video player is unavailable.");
        return;
    }

    clearTimeout(playerFallbackTimer);

    title.textContent = movie.title || "Now Playing";

    loading?.classList.remove("hide");

    /*
       Provide the original video link as a fallback.
       Some videos do not permit embedded playback.
    */

    if (externalLink) {
        if (source.original) {
            externalLink.href = source.original;
            externalLink.hidden = false;
            externalLink.textContent =
                "If playback does not work, open the original video";
        } else {
            externalLink.hidden = true;
            externalLink.removeAttribute("href");
        }
    }

    /*
       Prepare the iframe before displaying the player.
    */

    frame.onload = () => {
        loading?.classList.add("hide");
    };

    frame.onerror = () => {
        loading?.classList.add("hide");
        showToast("The video could not be loaded.");
    };

    player.classList.add("active");
    player.setAttribute("aria-hidden", "false");

    document.body.classList.add("player-open");
    document.body.style.overflow = "hidden";

    frame.src = source.embed;

    /*
       Do not leave the loading animation forever.
       Keep the fallback link available.
    */

    playerFallbackTimer = setTimeout(() => {
        loading?.classList.add("hide");
    }, 12000);
}

$("#watchNowBtn")?.addEventListener("click", watchMovie);


/* 13. CLOSE VIDEO PLAYER */

function closeVideoPlayer() {
    const player = $("#videoPlayer");
    const frame = $("#videoFrame");
    const loading = $("#playerLoading");

    if (!player || !frame) return;

    clearTimeout(playerFallbackTimer);

    /*
       Removing the iframe source stops playback.
    */

    frame.onload = null;
    frame.onerror = null;
    frame.src = "about:blank";

    loading?.classList.remove("hide");

    player.classList.remove("active");
    player.setAttribute("aria-hidden", "true");

    document.body.classList.remove("player-open");

    if ($("#movieDetails")?.classList.contains("active")) {
        document.body.style.overflow = "hidden";
    } else {
        document.body.style.overflow = "";
    }
}

$("#playerClose")?.addEventListener(
    "click",
    closeVideoPlayer
);


/* Close player using Escape key */

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        $("#videoPlayer")?.classList.contains("active")
    ) {
        closeVideoPlayer();
    }
});


/* 14. DOWNLOAD MOVIE */

function downloadMovie() {
    if (!activeMovie) return;

    const movie = activeMovie;

    if (!movie.download_enabled || !movie.drive_url) {
        showToast("Download is unavailable.");
        return;
    }

    /*
       Paid downloads must not expose their links
       before a verified payment system is connected.
    */

    if (movie.download_type === "paid") {
        showToast(
            `Paid download: TZS ${Number(
                movie.download_price || 0
            ).toLocaleString()}`
        );

        return;
    }

    const driveId = getDriveId(movie.drive_url);

    if (!driveId) {
        showToast("Invalid Google Drive download link.");
        return;
    }

    const downloadUrl =
        `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`;

    window.open(
        downloadUrl,
        "_blank",
        "noopener,noreferrer"
    );
}

$("#downloadBtn")?.addEventListener(
    "click",
    downloadMovie
);


/* 15. WATCHLIST */

function toggleWatchlist(id) {
    let list = getWatchlist();

    const exists = list.includes(String(id));

    list = exists
        ? list.filter(item => item !== String(id))
        : [...list, String(id)];

    saveWatchlist(list);

    if (
        activeMovie &&
        String(activeMovie.id) === String(id)
    ) {
        $("#saveMovieBtn").textContent =
            exists ? "♡ Save" : "♥ Saved";
    }

    renderMovies();

    showToast(
        exists
            ? "Removed from My List."
            : "Added to My List."
    );
}

$("#saveMovieBtn")?.addEventListener("click", () => {
    if (activeMovie) {
        toggleWatchlist(activeMovie.id);
    }
});

$("#watchlistBtn")?.addEventListener(
    "click",
    showWatchlist
);

function showWatchlist() {
    const ids = getWatchlist();

    const movies = allMovies.filter(movie =>
        ids.includes(String(movie.id))
    );

    const latest = $("#latestMovies");

    if (!latest) return;

    latest.innerHTML = movies.length
        ? movies.map(movieCard).join("")
        : `<div class="empty-state">Your watchlist is empty.</div>`;

    $("#latestMovies")?.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    showToast("Your saved movies.");
}


/* 16. SEARCH */

$("#searchOpen")?.addEventListener("click", () => {
    $("#searchPanel").classList.add("active");

    setTimeout(() => {
        $("#movieSearch")?.focus();
    }, 300);
});

$("#searchClose")?.addEventListener("click", () => {
    $("#searchPanel").classList.remove("active");
});

$("#movieSearch")?.addEventListener("input", event => {
    const query = event.target.value.toLowerCase().trim();

    const results = allMovies.filter(movie =>
        String(movie.title || "").toLowerCase().includes(query) ||
        String(movie.category || "").toLowerCase().includes(query) ||
        String(movie.description || "").toLowerCase().includes(query)
    );

    $("#searchResults").innerHTML = query
        ? results.length
            ? `
                <div class="movie-row">
                    ${results.map(movieCard).join("")}
                </div>
              `
            : `<div class="empty-state">No matching movies found.</div>`
        : "";
});


/* 17. NAVIGATION */

$$(".nav-item").forEach(button => {
    button.addEventListener("click", () => {

        $$(".nav-item").forEach(item =>
            item.classList.remove("active")
        );

        button.classList.add("active");

        const page = button.dataset.page;

        if (page === "home") {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

            renderMovies();
        }

        if (page === "discover") {
            $("#searchPanel").classList.add("active");

            setTimeout(() => {
                $("#movieSearch")?.focus();
            }, 300);
        }

        if (page === "watchlist") {
            showWatchlist();
        }

        if (page === "profile") {
            showToast("Profile section is coming soon.");
        }
    });
});


/* 18. EXPLORE BUTTON */

$("#exploreBtn")?.addEventListener("click", () => {
    $("#categoryList")?.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
});


/* 19. NOTIFICATION BUTTON */

$("#notificationBtn")?.addEventListener("click", () => {
    showToast("You are all caught up!");
});


/* 20. SCROLL REVEAL */

if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver(entries => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }

        });

    }, {
        threshold: 0.12
    });

    $$(".reveal").forEach(element => {
        observer.observe(element);
    });

} else {

    $$(".reveal").forEach(element => {
        element.classList.add("visible");
    });

}


/* 21. APP LOADER */

function hideLoader() {
    $("#appLoader")?.classList.add("hide");
}

window.addEventListener("load", () => {
    setTimeout(hideLoader, 900);
});

setTimeout(hideLoader, 7000);


/* 22. START APP */

document.addEventListener("DOMContentLoaded", async () => {

    try {
        await loadSupabase();
        await loadMovies();

    } catch (error) {
        console.error("App initialization error:", error);

        showToast("App initialization failed.");

        hideLoader();
    }

});


/* 23. SERVICE WORKER REGISTRATION */

if ("serviceWorker" in navigator) {

    window.addEventListener("load", async () => {

        try {
            const registration =
                await navigator.serviceWorker.register("./sw.js", {
                    scope: "./"
                });

            console.log(
                "ThaJ_Media Service Worker registered:",
                registration.scope
            );

        } catch (error) {

            console.error(
                "Service Worker registration failed:",
                error
            );

        }

    });

}
