
/* ==========================================
   THAJ_MEDIA TV NETWORK
   COMPLETE WEBSITE SYSTEM
   Supabase Movies + AI Movie Stories
========================================== */

/* SUPABASE CONNECTION */

const SUPABASE_URL = "https://oebqdjbmemppmurcyufr.supabase.co";
const SUPABASE_KEY = "sb_publishable_z7ljzV_dTIaCtJG5wWVBIg_hxp3yzpU";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

/* GLOBAL DATA */

let movies = [];
let aiStories = [];

let activeFilter = "all";
let activeMovie = null;
let activeStory = null;

let notificationTimer = null;

const WATCHLIST_KEY = "thaj_media_watchlist_v1";

/* DOM ELEMENTS */

const movieGrid = document.getElementById("movieGrid");
const trendingRow = document.getElementById("trendingRow");
const newReleasesRow = document.getElementById("newReleasesRow");
const watchlistRow = document.getElementById("watchlistRow");

const movieSearch = document.getElementById("movieSearch");
const libraryStatus = document.getElementById("libraryStatus");

/* SAFE TEXT HELPER */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

/* SAFE URL HELPER */

function safeURL(value) {
  if (!value) return "";

  try {
    const url = new URL(value, window.location.href);

    if (
      url.protocol === "http:" ||
      url.protocol === "https:"
    ) {
      return url.href;
    }
  } catch (error) {
    return "";
  }

  return "";
}

/* CATEGORY HELPERS */

function normalizeCategory(category) {
  const value = String(category || "").toLowerCase().trim();

  if (
    value.includes("nollywood") ||
    value.includes("african")
  ) return "nollywood";

  if (
    value.includes("korean") ||
    value.includes("k-drama")
  ) return "korean";

  if (
    value.includes("series") ||
    value.includes("tv show")
  ) return "series";

  if (
    value.includes("international") ||
    value.includes("hollywood") ||
    value.includes("world")
  ) return "international";

  return value || "other";
}

function categoryLabel(category) {
  const normalized = normalizeCategory(category);

  const labels = {
    nollywood: "NOLLYWOOD",
    korean: "KOREAN",
    international: "INTERNATIONAL",
    series: "SERIES"
  };

  return labels[normalized] ||
    String(category || "ENTERTAINMENT").toUpperCase();
}

/* WATCHLIST STORAGE */

function getWatchlist() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(WATCHLIST_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];

  } catch (error) {
    return [];
  }
}

function saveWatchlist(list) {
  try {
    localStorage.setItem(
      WATCHLIST_KEY,
      JSON.stringify(list)
    );
  } catch (error) {
    console.error("Watchlist storage error:", error);
  }
}

/* MOVIE CARD */

function movieCard(movie) {
  const id = escapeHTML(movie.id);

  const title = escapeHTML(
    movie.title || "Untitled movie"
  );

  const category = escapeHTML(
    categoryLabel(movie.category)
  );

  const description = escapeHTML(
    movie.description || "Discover this story on ThaJ_Media."
  );

  const poster = safeURL(movie.poster_url);

  const saved = getWatchlist().some(
    item => String(item.id) === String(movie.id)
  );

  const posterContent = poster
    ? `
      <img
        src="${escapeHTML(poster)}"
        alt="${title}"
        loading="lazy"
        onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"
      >
      <div class="poster-fallback" style="display:none">
        ${title}
      </div>
    `
    : `
      <div class="poster-fallback">${title}</div>
    `;

  return `
    <article
      class="movie-card"
      data-movie-id="${id}"
      tabindex="0"
      role="button"
      aria-label="View details for ${title}"
    >

      <div class="movie-poster">
        ${posterContent}
        <span class="movie-badge">${category}</span>
      </div>

      <div class="movie-info">
        <small>${category}</small>

        <h3>${title}</h3>

        <p>
          ${
            description.length > 90
              ? description.slice(0, 90) + "..."
              : description
          }
        </p>

        <div class="movie-card-actions">

          <button
            class="mini-action"
            data-open-movie="${id}"
            type="button"
          >
            View Details ↗
          </button>

          <button
            class="mini-action"
            data-save-movie="${id}"
            type="button"
            aria-label="Save movie"
          >
            ${saved ? "✓ Saved" : "＋ Watchlist"}
          </button>

        </div>
      </div>

    </article>
  `;
}

/* FEATURED MOVIE */

function renderFeatured() {
  const container = document.getElementById("featuredMovie");

  if (!container) return;

  const featured = movies.find(
    movie => movie.featured === true
  );

  if (!featured) {
    container.innerHTML = `
      <div class="featured-placeholder-inner">
        <span class="live-dot"></span>
        <p>
          No featured movie has been selected yet.
          Choose a movie as Featured from the admin dashboard.
        </p>
      </div>
    `;

    return;
  }

  const title = escapeHTML(
    featured.title || "Featured movie"
  );

  const description = escapeHTML(
    featured.description ||
    "Discover this selected story from ThaJ_Media."
  );

  const poster = safeURL(featured.poster_url);

  const image = poster
    ? `<img src="${escapeHTML(poster)}" alt="${title}" loading="lazy">`
    : "";

  container.innerHTML = `
    <div class="featured-card">

      <div class="featured-art">
        ${image}
      </div>

      <div class="featured-copy">

        <span class="featured-tag">
          ✦ THAJ_MEDIA FEATURED
        </span>

        <h3>${title}</h3>

        <p>${description}</p>

        <div class="featured-actions">

          <button
            class="btn-primary"
            type="button"
            data-open-movie="${escapeHTML(featured.id)}"
          >
            View Details ↗
          </button>

          <button
            class="btn-outline"
            type="button"
            data-save-movie="${escapeHTML(featured.id)}"
          >
            ＋ Watchlist
          </button>

        </div>

      </div>
    </div>
  `;
}

/* HORIZONTAL MOVIE ROWS */

function renderHorizontalRows() {
  const featured = movies.filter(
    movie => movie.featured === true
  );

  const remaining = movies.filter(
    movie => movie.featured !== true
  );

  const trending = [
    ...featured,
    ...remaining
  ].slice(0, 10);

  const latest = [...movies].slice(0, 10);

  trendingRow.innerHTML = trending.length
    ? trending.map(movieCard).join("")
    : `<div class="row-empty">No published movies are available yet.</div>`;

  newReleasesRow.innerHTML = latest.length
    ? latest.map(movieCard).join("")
    : `<div class="row-empty">New releases will appear here when published.</div>`;
}

/* MAIN MOVIE LIBRARY */

function renderMovies() {
  if (!movieGrid || !movieSearch) return;

  const query = movieSearch.value.toLowerCase().trim();

  const filtered = movies.filter(movie => {
    const category = normalizeCategory(movie.category);

    const matchesCategory =
      activeFilter === "all" ||
      category === activeFilter;

    const searchableText = [
      movie.title,
      movie.category,
      movie.description
    ].join(" ").toLowerCase();

    const matchesSearch =
      searchableText.includes(query);

    return matchesCategory && matchesSearch;
  });

  movieGrid.innerHTML = filtered
    .map(movieCard)
    .join("");

  const noResults = document.getElementById("noResults");

  if (noResults) {
    noResults.hidden = filtered.length !== 0;
  }
}

/* WATCHLIST */

function renderWatchlist() {
  const savedIDs = getWatchlist();

  const savedMovies = savedIDs
    .map(saved =>
      movies.find(
        movie => String(movie.id) === String(saved.id)
      )
    )
    .filter(Boolean);

  watchlistRow.innerHTML = savedMovies.length
    ? savedMovies.map(movieCard).join("")
    : `
      <div class="row-empty">
        Your watchlist is empty.
        Save a movie to see it here.
      </div>
    `;
}

function toggleWatchlist(movieID) {
  const movie = movies.find(
    item => String(item.id) === String(movieID)
  );

  if (!movie) return;

  let list = getWatchlist();

  const exists = list.some(
    item => String(item.id) === String(movieID)
  );

  if (exists) {
    list = list.filter(
      item => String(item.id) !== String(movieID)
    );

    showNotification(
      "Watchlist updated",
      `${movie.title} removed from your watchlist.`
    );

  } else {
    list.push({ id: movie.id });

    showNotification(
      "Saved to your watchlist",
      `${movie.title} is ready for later.`
    );
  }

  saveWatchlist(list);

  renderMovies();
  renderHorizontalRows();
  renderWatchlist();

  if (
    activeMovie &&
    String(activeMovie.id) === String(movieID)
  ) {
    updateModalSaveButton();
  }
}

/* MOVIE DETAILS */

function openMovieDetails(movieID) {
  const movie = movies.find(
    item => String(item.id) === String(movieID)
  );

  if (!movie) return;

  activeMovie = movie;

  const poster = safeURL(movie.poster_url);
  const trailer = safeURL(movie.trailer_url);
  const watchURL = safeURL(movie.movie_url);

  const posterContainer = document.getElementById("modalPoster");

  posterContainer.innerHTML = poster
    ? `
      <img
        src="${escapeHTML(poster)}"
        alt="${escapeHTML(movie.title)}"
      >
    `
    : `
      <div class="poster-fallback">
        ${escapeHTML(movie.title)}
      </div>
    `;

  document.getElementById("modalCategory").textContent =
    categoryLabel(movie.category);

  document.getElementById("modalTitle").textContent =
    movie.title || "Untitled movie";

  document.getElementById("modalDescription").textContent =
    movie.description ||
    "More details about this movie will be available soon.";

  const watchButton = document.getElementById("modalWatch");
  const trailerButton = document.getElementById("modalTrailer");

  if (watchURL) {
    watchButton.href = watchURL;
    watchButton.style.display = "inline-flex";
  } else {
    watchButton.removeAttribute("href");
    watchButton.style.display = "none";
  }

  if (trailer) {
    trailerButton.href = trailer;
    trailerButton.style.display = "inline-flex";
  } else {
    trailerButton.removeAttribute("href");
    trailerButton.style.display = "none";
  }

  document.getElementById("modalNote").textContent =
    watchURL
      ? "Use the watch button to open the available movie link."
      : "A viewing link has not been added for this title yet.";

  updateModalSaveButton();

  const modal = document.getElementById("movieModal");

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");

  document.body.classList.add("modal-open");
}

function closeMovieDetails() {
  const modal = document.getElementById("movieModal");

  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");

  document.body.classList.remove("modal-open");

  activeMovie = null;
}

function updateModalSaveButton() {
  if (!activeMovie) return;

  const saved = getWatchlist().some(
    item => String(item.id) === String(activeMovie.id)
  );

  const button = document.getElementById("modalSave");

  button.textContent = saved
    ? "✓ Remove from Watchlist"
    : "＋ Add to Watchlist";
}

/* NOTIFICATIONS */

function showNotification(title, message) {
  const box = document.getElementById("movieNotification");

  if (!box) return;

  document.getElementById("notificationTitle").textContent = title;

  document.getElementById("notificationMessage").textContent = message;

  box.classList.add("show");

  clearTimeout(notificationTimer);

  notificationTimer = setTimeout(() => {
    box.classList.remove("show");
  }, 6000);
}

/* LOAD MOVIES FROM SUPABASE */

async function loadMovies(showStatus = true) {
  if (showStatus && libraryStatus) {
    libraryStatus.textContent =
      "Loading movies from ThaJ_Media library...";

    libraryStatus.classList.remove("error");
  }

  try {
    const { data, error } = await db
      .from("movies")
      .select("*")
      .eq("published", true)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    movies = data || [];

    renderFeatured();
    renderMovies();
    renderHorizontalRows();
    renderWatchlist();

    if (libraryStatus) {
      libraryStatus.textContent = movies.length
        ? `${movies.length} published ${
            movies.length === 1 ? "title" : "titles"
          } in the ThaJ_Media library.`
        : "The movie library is ready. No published movies yet.";
    }

  } catch (error) {
    console.error("Supabase movie loading error:", error);

    if (libraryStatus) {
      libraryStatus.textContent =
        "Unable to load movies. Check your Supabase connection and database permissions.";

      libraryStatus.classList.add("error");
    }

    movieGrid.innerHTML = "";

    trendingRow.innerHTML = `
      <div class="row-empty">
        Movie library is currently unavailable.
      </div>
    `;

    newReleasesRow.innerHTML = `
      <div class="row-empty">
        Movie library is currently unavailable.
      </div>
    `;

    renderWatchlist();
  }
}

/* ==========================================
   AI MOVIE STORIES
========================================== */

/* LOAD PUBLISHED STORIES FROM SUPABASE */

async function loadAIStories() {
  const grid = document.getElementById("aiStoriesGrid");
  const empty = document.getElementById("aiStoriesEmpty");

  if (!grid || !empty) return;

  grid.innerHTML = `
    <div class="ai-stories-loading">
      Loading AI Movie Stories...
    </div>
  `;

  empty.hidden = true;

  try {
    const { data, error } = await db
      .from("movie_stories")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error) throw error;

    aiStories = (data || []).filter(story => {
      return movies.some(
        movie => String(movie.id) === String(story.movie_id)
      );
    });

    renderAIStories();

  } catch (error) {
    console.error(
      "AI Movie Stories loading error:",
      error
    );

    grid.innerHTML = `
      <div class="ai-stories-loading">
        AI Movie Stories are temporarily unavailable.
        Please try again later.
      </div>
    `;
  }
}

/* RENDER AI STORY CARDS */

function renderAIStories() {
  const grid = document.getElementById("aiStoriesGrid");
  const empty = document.getElementById("aiStoriesEmpty");

  if (!grid || !empty) return;

  if (!aiStories.length) {
    grid.innerHTML = "";
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  grid.innerHTML = aiStories.map(story => {
    const movie = movies.find(
      item => String(item.id) === String(story.movie_id)
    );

    if (!movie) return "";

    const poster = safeURL(movie.poster_url);

    const image = poster
      ? `
        <img
          src="${escapeHTML(poster)}"
          alt="${escapeHTML(movie.title)}"
          loading="lazy"
        >
      `
      : `
        <div class="poster-fallback">
          ${escapeHTML(movie.title)}
        </div>
      `;

    const title = escapeHTML(
      story.title || "Untitled Movie Story"
    );

    const introduction = escapeHTML(
      story.introduction ||
      "Discover the story behind this movie."
    );

    const movieTitle = escapeHTML(
      movie.title || "Movie"
    );

    const shortIntroduction =
      introduction.length > 155
        ? introduction.slice(0, 155) + "..."
        : introduction;

    return `
      <article class="ai-story-card">

        <div class="ai-story-art">

          ${image}

          <span class="ai-story-tag">
            ✦ AI MOVIE STORY
          </span>

        </div>

        <div class="ai-story-card-body">

          <div class="ai-story-movie">
            ${movieTitle}
          </div>

          <h3>${title}</h3>

          <p>${shortIntroduction}</p>

          <div class="ai-story-card-footer">

            <small>THAJ_MEDIA ORIGINAL</small>

            <button
              class="ai-story-read"
              type="button"
              data-open-story="${escapeHTML(story.id)}"
            >
              READ FULL STORY ↗
            </button>

          </div>

        </div>

      </article>
    `;
  }).join("");
}

/* OPEN FULL STORY */

function openAIStory(storyID) {
  const story = aiStories.find(
    item => String(item.id) === String(storyID)
  );

  if (!story) return;

  const movie = movies.find(
    item => String(item.id) === String(story.movie_id)
  );

  if (!movie) return;

  activeStory = story;

  const poster = safeURL(movie.poster_url);

  const posterContainer =
    document.getElementById("storyModalPoster");

  posterContainer.innerHTML = poster
    ? `
      <img
        src="${escapeHTML(poster)}"
        alt="${escapeHTML(movie.title)}"
      >
    `
    : `
      <div class="poster-fallback">
        ${escapeHTML(movie.title)}
      </div>
    `;

  document.getElementById("storyMovieName").textContent =
    movie.title || "ThaJ_Media Movie";

  document.getElementById("storyModalTitle").textContent =
    story.title || "Movie Story";

  document.getElementById("storyIntroduction").textContent =
    story.introduction || "";

  document.getElementById("storyFullContent").textContent =
    story.story_content ||
    "The full story is not available yet.";

  const modal = document.getElementById("storyModal");

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");

  document.body.classList.add("story-open");
}

/* CLOSE FULL STORY */

function closeAIStory() {
  const modal = document.getElementById("storyModal");

  if (!modal) return;

  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");

  document.body.classList.remove("story-open");

  activeStory = null;
}

/* STORY BUTTON EVENTS */

document.addEventListener("click", event => {
  const storyButton = event.target.closest("[data-open-story]");

  if (storyButton) {
    openAIStory(storyButton.dataset.openStory);
  }
});

document.getElementById("storyModalClose")
  .addEventListener("click", closeAIStory);

document.getElementById("storyCloseButton")
  .addEventListener("click", closeAIStory);

document.getElementById("storyModal")
  .addEventListener("click", event => {
    if (event.target.id === "storyModal") {
      closeAIStory();
    }
  });

/* OPEN RELATED MOVIE FROM STORY */

document.getElementById("storyOpenMovie")
  .addEventListener("click", () => {
    if (!activeStory) return;

    const movieID = activeStory.movie_id;

    closeAIStory();

    openMovieDetails(movieID);
  });

/* ==========================================
   REALTIME SUPABASE UPDATES
========================================== */

/* MOVIE REALTIME */

function startMovieRealtime() {
  db.channel("thaj-media-live-movies")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "movies"
      },
      async payload => {
        const newMovie = payload.new || {};
        const oldMovie = payload.old || {};

        await loadMovies(false);
        await loadAIStories();

        if (
          payload.eventType === "INSERT" &&
          newMovie.published === true
        ) {
          showNotification(
            "New movie released",
            `${newMovie.title || "A new title"} has just been added to ThaJ_Media.`
          );
        }

        if (
          payload.eventType === "UPDATE" &&
          newMovie.published === true &&
          oldMovie.published !== true
        ) {
          showNotification(
            "New movie released",
            `${newMovie.title || "A new title"} is now available.`
          );
        }
      }
    )
    .subscribe(status => {
      console.log("ThaJ_Media Movie Realtime:", status);
    });
}

/* AI STORY REALTIME */

function startStoryRealtime() {
  db.channel("thaj-media-live-stories")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "movie_stories"
      },
      async payload => {
        await loadAIStories();

        if (
          payload.eventType === "INSERT" &&
          payload.new?.status === "published"
        ) {
          showNotification(
            "New AI Movie Story",
            `${payload.new.title || "A new story"} is now available.`
          );
        }

        if (
          payload.eventType === "UPDATE" &&
          payload.new?.status === "published"
        ) {
          showNotification(
            "Movie Story Updated",
            `${payload.new.title || "A movie story"} has been updated.`
          );
        }
      }
    )
    .subscribe(status => {
      console.log("ThaJ_Media Story Realtime:", status);
    });
}

/* ==========================================
   WEBSITE INTERACTIONS
========================================== */

/* FILTER BUTTONS */

document.getElementById("movieFilters")
  .addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");

    if (!button) return;

    activeFilter = button.dataset.filter;

    document.querySelectorAll(".filter-btn").forEach(item => {
      item.classList.toggle(
        "active",
        item === button
      );
    });

    renderMovies();
  });

/* MOVIE SEARCH */

movieSearch.addEventListener("input", renderMovies);

/* CATEGORY SHORTCUTS */

document.querySelectorAll("[data-category-link]")
  .forEach(button => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.categoryLink;

      document.querySelectorAll(".filter-btn").forEach(item => {
        item.classList.toggle(
          "active",
          item.dataset.filter === activeFilter
        );
      });

      renderMovies();

      document.getElementById("movies")
        .scrollIntoView({ behavior: "smooth" });
    });
  });

/* MOVIE BUTTONS */

document.addEventListener("click", event => {
  const openButton = event.target.closest("[data-open-movie]");

  if (openButton) {
    event.stopPropagation();

    openMovieDetails(openButton.dataset.openMovie);

    return;
  }

  const saveButton = event.target.closest("[data-save-movie]");

  if (saveButton) {
    event.stopPropagation();

    toggleWatchlist(saveButton.dataset.saveMovie);

    return;
  }

  const card = event.target.closest(
    ".movie-card[data-movie-id]"
  );

  if (card) {
    openMovieDetails(card.dataset.movieId);
  }
});

/* KEYBOARD MOVIE CARD SUPPORT */

document.addEventListener("keydown", event => {
  if (
    event.key === "Enter" &&
    event.target.matches(".movie-card[data-movie-id]")
  ) {
    openMovieDetails(event.target.dataset.movieId);
  }
});

/* MODAL CONTROLS */

document.getElementById("modalClose")
  .addEventListener("click", closeMovieDetails);

document.getElementById("movieModal")
  .addEventListener("click", event => {
    if (event.target.id === "movieModal") {
      closeMovieDetails();
    }
  });

document.getElementById("modalSave")
  .addEventListener("click", () => {
    if (activeMovie) {
      toggleWatchlist(activeMovie.id);
    }
  });

/* ESCAPE KEY */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeMovieDetails();
    closeAIStory();
  }
});

/* HORIZONTAL SCROLL BUTTONS */

document.querySelectorAll("[data-scroll-target]")
  .forEach(button => {
    button.addEventListener("click", () => {
      const target = document.getElementById(
        button.dataset.scrollTarget
      );

      if (!target) return;

      const direction = Number(
        button.dataset.direction || 1
      );

      target.scrollBy({
        left: direction * Math.max(
          300,
          target.clientWidth * 0.75
        ),
        behavior: "smooth"
      });
    });
  });

/* MOBILE MENU */

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

menuToggle.addEventListener("click", () => {
  mainNav.classList.toggle("open");
});

mainNav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
  });
});

/* STICKY HEADER */

const siteHeader = document.getElementById("siteHeader");

function updateHeader() {
  siteHeader.classList.toggle(
    "scrolled",
    window.scrollY > 35
  );
}

window.addEventListener(
  "scroll",
  updateHeader,
  { passive: true }
);

updateHeader();

/* SCROLL REVEAL */

const revealObserver = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");

        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

function observeRevealElements() {
  document.querySelectorAll(".reveal:not(.visible)")
    .forEach(element => {
      revealObserver.observe(element);
    });
}

observeRevealElements();

/* PARALLAX + FOUNDER PRESENTATION */

const founderSection = document.getElementById("founder");
const founderImageWrap = document.getElementById("founderImageWrap");
const founderBackdrop = document.getElementById("founderBackdrop");
const founderDetails = document.getElementById("founderDetails");

function updateFounderEffect() {
  const rect = founderSection.getBoundingClientRect();
  const windowHeight = window.innerHeight;

  if (
    rect.top < windowHeight &&
    rect.bottom > 0
  ) {
    const progress = Math.min(
      1,
      Math.max(
        0,
        (windowHeight - rect.top) /
        (windowHeight + rect.height * 0.35)
      )
    );

    const scale = 1 - (progress * 0.34);

    founderImageWrap.style.transform =
      `scale(${scale})`;

    founderBackdrop.style.background =
      `radial-gradient(ellipse at 50% ${25 + progress * 35}%, #34336e 0%, #131a3a 42%, #080d20 78%)`;

    if (progress > 0.48) {
      founderDetails.classList.add("visible");
    }
  }
}

window.addEventListener(
  "scroll",
  updateFounderEffect,
  { passive: true }
);

updateFounderEffect();

/* HERO PARALLAX */

const hero = document.querySelector(".hero");
const heroContent = document.querySelector(".hero-content");
const heroOrbs = document.querySelectorAll(".hero-orb");

function updateHeroParallax() {
  if (!hero) return;

  const rect = hero.getBoundingClientRect();

  if (
    rect.bottom < 0 ||
    rect.top > window.innerHeight
  ) return;

  const movement = Math.max(0, -rect.top);

  if (heroContent) {
    heroContent.style.transform =
      `translateY(${movement * 0.16}px)`;
  }

  heroOrbs.forEach((orb, index) => {
    orb.style.transform =
      `translateY(${movement * (index + 1) * 0.12}px)`;
  });
}

window.addEventListener(
  "scroll",
  updateHeroParallax,
  { passive: true }
);

/* TANZANIA CLOCK */

function updateClock() {
  const now = new Date();

  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(now);

  const shortTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    hour: "2-digit",
    minute: "2-digit"
  }).format(now);

  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(now);

  document.getElementById("heroClock").textContent = time;
  document.getElementById("heroDate").textContent = date;

  document.getElementById("floatingTime").textContent =
    shortTime;

  document.getElementById("floatingDate").textContent =
    "TANZANIA";
}

updateClock();

setInterval(updateClock, 1000);

/* MOVIE REQUEST TO WHATSAPP */

document.getElementById("requestForm")
  .addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("requestName").value.trim();
    const title = document.getElementById("requestTitle").value.trim();
    const category = document.getElementById("requestCategory").value;
    const details = document.getElementById("requestDetails").value.trim();

    const message = [
      "Hello ThaJ_Media TV Network,",
      "",
      "I would like to request a movie or series.",
      "",
      `Name: ${name}`,
      `Movie / Series: ${title}`,
      `Category: ${category}`,
      `Additional details: ${details || "None"}`,
      "",
      "I understand the movie request fee is TZS 1,000.",
      "Please guide me on the next step."
    ].join("\n");

    const whatsappURL =
      `https://wa.me/255682992091?text=${encodeURIComponent(message)}`;

    window.open(
      whatsappURL,
      "_blank",
      "noopener"
    );
  });

/* FOOTER YEAR */

document.getElementById("currentYear").textContent =
  new Date().getFullYear();

/* CLOSE NOTIFICATION */

document.getElementById("closeNotification")
  .addEventListener("click", () => {
    document.getElementById("movieNotification")
      .classList.remove("show");
  });

/* ==========================================
   START WEBSITE
========================================== */

async function startThaJMedia() {
  try {
    await loadMovies();

    await loadAIStories();

    startMovieRealtime();

    startStoryRealtime();

  } catch (error) {
    console.error("Website startup error:", error);

  } finally {
    setTimeout(() => {
      document.getElementById("pageLoader")
        ?.classList.add("loaded");
    }, 400);

    observeRevealElements();
  }
}

/* START AFTER PAGE LOAD */

window.addEventListener("load", () => {
  startThaJMedia();
});

/* LOADER FALLBACK */

setTimeout(() => {
  const loader = document.getElementById("pageLoader");

  if (loader) {
    loader.classList.add("loaded");
  }
}, 5000);
