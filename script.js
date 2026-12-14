
document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  // PAGE LOADER
  window.addEventListener("load", () => {
    setTimeout(() => {
      $("#pageLoader")?.classList.add("loaded");
    }, 450);
  });

  // HEADER SCROLL EFFECT
  const header = $("#siteHeader");

  function updateHeader() {
    header?.classList.toggle("scrolled", window.scrollY > 40);
  }

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  // MOBILE NAVIGATION
  const menuToggle = $("#menuToggle");
  const mainNav = $("#mainNav");

  menuToggle?.addEventListener("click", () => {
    mainNav?.classList.toggle("open");
    menuToggle.setAttribute(
      "aria-label",
      mainNav?.classList.contains("open") ? "Close navigation" : "Open navigation"
    );
  });

  $$("#mainNav a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav?.classList.remove("open");
    });
  });

  // TANZANIA LIVE CLOCK
  const timeOptions = {
    timeZone: "Africa/Dar_es_Salaam",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  };

  const dateOptions = {
    timeZone: "Africa/Dar_es_Salaam",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  };

  function updateClock() {
    const now = new Date();

    const time = new Intl.DateTimeFormat("en-GB", timeOptions).format(now);
    const date = new Intl.DateTimeFormat("en-GB", dateOptions).format(now);

    const heroClock = $("#heroClock");
    const heroDate = $("#heroDate");
    const floatingTime = $("#floatingTime");
    const floatingDate = $("#floatingDate");

    if (heroClock) heroClock.textContent = time;
    if (heroDate) heroDate.textContent = date;
    if (floatingTime) floatingTime.textContent = time.slice(0, 5);
    if (floatingDate) floatingDate.textContent = "TANZANIA · EAT";
  }

  updateClock();
  setInterval(updateClock, 1000);

  // CURRENT YEAR
  const year = $("#currentYear");
  if (year) year.textContent = new Date().getFullYear();

  // SCROLL REVEAL ANIMATIONS
  const revealElements = $$(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });

    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add("visible"));
  }

  // CEO CINEMATIC SCROLL EXPERIENCE
  const founderSection = $("#founder");
  const founderVisual = $("#founderVisual");
  const founderBackdrop = $("#founderBackdrop");
  const founderDetails = $("#founderDetails");
  const founderCaption = $("#founderCaption");

  let founderFrame = null;

  function updateFounderExperience() {
    founderFrame = null;

    if (!founderSection || !founderVisual) return;

    const rect = founderSection.getBoundingClientRect();
    const viewportHeight = window.innerHeight;

    // Progress starts as the founder section enters the screen.
    const start = viewportHeight * 0.85;
    const end = -rect.height * 0.45;

    let progress = (start - rect.top) / (start - end);
    progress = Math.max(0, Math.min(1, progress));

    // Image begins large and gradually becomes smaller.
    const scale = 1 - (progress * 0.25);
    const moveY = progress * -35;

    founderVisual.style.transform =
      `translate3d(0, ${moveY}px, 0) scale(${scale})`;

    // Background changes gradually as the visitor scrolls.
    const colorOne = [16, 27, 59];
    const colorTwo = [48, 31, 100];
    const colorThree = [12, 67, 91];

    let from;
    let to;
    let localProgress;

    if (progress < 0.5) {
      from = colorOne;
      to = colorTwo;
      localProgress = progress * 2;
    } else {
      from = colorTwo;
      to = colorThree;
      localProgress = (progress - 0.5) * 2;
    }

    const color = from.map((value, index) =>
      Math.round(value + (to[index] - value) * localProgress)
    );

    if (founderBackdrop) {
      founderBackdrop.style.background =
        `linear-gradient(130deg, rgb(${color.join(",")}), #17234b)`;
    }

    // Caption fades while the founder details become visible.
    if (founderCaption) {
      founderCaption.style.opacity = String(Math.max(0.15, 1 - progress * 1.7));
    }

    if (founderDetails) {
      if (progress > 0.42) {
        founderDetails.classList.add("visible");
      } else {
        founderDetails.classList.remove("visible");
      }
    }
  }

  function requestFounderUpdate() {
    if (founderFrame === null) {
      founderFrame = requestAnimationFrame(updateFounderExperience);
    }
  }

  window.addEventListener("scroll", requestFounderUpdate, { passive: true });
  window.addEventListener("resize", requestFounderUpdate);
  updateFounderExperience();

  // MOVIE CATEGORY FILTERS
  const filterButtons = $$(".filter-btn");
  const movieCards = $$(".movie-card");
  const movieSearch = $("#movieSearch");
  const noResults = $("#noResults");

  let selectedCategory = "all";

  function filterMovies() {
    const searchTerm = movieSearch?.value.trim().toLowerCase() || "";
    let visibleCount = 0;

    movieCards.forEach((card) => {
      const category = card.dataset.category || "";
      const title = card.dataset.title || "";

      const categoryMatch =
        selectedCategory === "all" || category === selectedCategory;

      const searchMatch = title.toLowerCase().includes(searchTerm);

      const show = categoryMatch && searchMatch;

      card.classList.toggle("hidden", !show);

      if (show) visibleCount++;
    });

    if (noResults) {
      noResults.hidden = visibleCount !== 0;
    }
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");

      selectedCategory = button.dataset.filter || "all";
      filterMovies();
    });
  });

  movieSearch?.addEventListener("input", filterMovies);

  // MOVIE NOTIFICATION SYSTEM
  const notification = $("#movieNotification");
  const notificationTitle = $("#notificationTitle");
  const notificationMessage = $("#notificationMessage");
  const closeNotification = $("#closeNotification");

  let notificationTimer;

  function showMovieNotification(title, message) {
    if (!notification) return;

    if (notificationTitle) {
      notificationTitle.textContent = title;
    }

    if (notificationMessage) {
      notificationMessage.textContent = message;
    }

    notification.classList.add("show");

    clearTimeout(notificationTimer);

    notificationTimer = setTimeout(() => {
      notification.classList.remove("show");
    }, 7000);
  }

  closeNotification?.addEventListener("click", () => {
    notification?.classList.remove("show");
    clearTimeout(notificationTimer);
  });

  // This function can be called whenever a new movie is published.
  window.showMovieNotification = showMovieNotification;

  // MOVIE REQUEST TO WHATSAPP
  const requestForm = $("#requestForm");

  requestForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = $("#requestName")?.value.trim();
    const title = $("#requestTitle")?.value.trim();
    const category = $("#requestCategory")?.value;
    const details = $("#requestDetails")?.value.trim();

    if (!name || !title || !category) {
      alert("Please complete your name, movie title and category.");
      return;
    }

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
      "Request fee: TZS 1,000",
      "",
      "Please guide me on the next step. Thank you."
    ].join("\n");

    const whatsappURL =
      "https://wa.me/255682992091?text=" + encodeURIComponent(message);

    window.open(whatsappURL, "_blank", "noopener");
  });

  // IMAGE ERROR CHECK
  $$("img").forEach((image) => {
    image.addEventListener("error", () => {
      console.error("Image could not load:", image.getAttribute("src"));
    });
  });
});
