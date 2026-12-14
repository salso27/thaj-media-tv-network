
/* ==========================================
   THAJ_MEDIA TV NETWORK
   MAIN INTERACTION AND SCROLL ANIMATIONS
========================================== */

/* 1. MOBILE NAVIGATION */

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("open");

    menuToggle.textContent = navLinks.classList.contains("open")
      ? "✕"
      : "☰";
  });

  navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.textContent = "☰";
    });
  });
}


/* 2. SCROLL REVEAL ANIMATION */

const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    }
  );

  revealElements.forEach(element => {
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach(element => {
    element.classList.add("visible");
  });
}


/* 3. MOVING CINEMA STRIP */

const stripTrack = document.getElementById("stripTrack");

let lastScrollPosition = window.scrollY;
let stripPosition = 0;
let stripAnimationFrame = false;

function animateCinemaStrip() {
  if (!stripTrack) return;

  const currentScroll = window.scrollY;
  const difference = currentScroll - lastScrollPosition;

  stripPosition -= difference * 0.32;

  const halfWidth = stripTrack.scrollWidth / 2;

  if (halfWidth > 0) {
    if (stripPosition < -halfWidth) {
      stripPosition += halfWidth;
    }

    if (stripPosition > 0) {
      stripPosition -= halfWidth;
    }
  }

  stripTrack.style.transform =
    `translate3d(${stripPosition}px, 0, 0)`;

  lastScrollPosition = currentScroll;
  stripAnimationFrame = false;
}

window.addEventListener("scroll", () => {
  if (!stripAnimationFrame) {
    window.requestAnimationFrame(() => {
      animateCinemaStrip();
    });

    stripAnimationFrame = true;
  }
}, { passive: true });


/* 4. MOVIE CATEGORY FILTERS */

const movieFilters = document.querySelectorAll(".movie-filter");
const movieCards = document.querySelectorAll(".movie-card");

movieFilters.forEach(button => {
  button.addEventListener("click", () => {

    movieFilters.forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    const selectedCategory = button.dataset.filter;

    movieCards.forEach(card => {
      const category = card.dataset.category;

      const shouldShow =
        selectedCategory === "all" ||
        category === selectedCategory;

      if (shouldShow) {
        card.style.display = "";
        card.style.opacity = "1";
      } else {
        card.style.display = "none";
      }
    });
  });
});


/* 5. CEO BACKGROUND CHANGES WITH SCROLL */

const founderSection = document.querySelector(".founder-section");
const founderBackground = document.querySelector(".founder-background");

function updateFounderBackground() {
  if (!founderSection) return;

  const rect = founderSection.getBoundingClientRect();
  const sectionHeight = founderSection.offsetHeight;
  const viewportHeight = window.innerHeight;

  const totalDistance = sectionHeight - viewportHeight;

  let progress = 0;

  if (totalDistance > 0) {
    progress = -rect.top / totalDistance;
  }

  progress = Math.max(0, Math.min(1, progress));

  /*
    Background colours change as the founder section scrolls.

    0.0 = Navy blue
    0.5 = Purple
    1.0 = Deep cyan blue
  */

  let red, green, blue;

  if (progress < 0.5) {
    const amount = progress / 0.5;

    red = Math.round(16 + (47 - 16) * amount);
    green = Math.round(26 + (24 - 26) * amount);
    blue = Math.round(57 + (94 - 57) * amount);

  } else {
    const amount = (progress - 0.5) / 0.5;

    red = Math.round(47 + (9 - 47) * amount);
    green = Math.round(24 + (65 - 24) * amount);
    blue = Math.round(94 + (91 - 94) * amount);
  }

  founderSection.style.backgroundColor =
    `rgb(${red}, ${green}, ${blue})`;

  if (founderBackground) {
    const glowOpacity = 0.55 + (progress * 0.3);

    founderBackground.style.opacity = glowOpacity;
    founderBackground.style.transform =
      `translateY(${progress * -35}px) scale(${1 + progress * 0.08})`;
  }
}

let founderFrame = false;

window.addEventListener("scroll", () => {
  if (!founderFrame) {
    window.requestAnimationFrame(() => {
      updateFounderBackground();
      founderFrame = false;
    });

    founderFrame = true;
  }
}, { passive: true });

updateFounderBackground();


/* 6. MOVIE REQUEST THROUGH WHATSAPP */

const movieForm = document.getElementById("movieForm");

if (movieForm) {
  movieForm.addEventListener("submit", event => {
    event.preventDefault();

    const customerName =
      document.getElementById("customerName").value.trim();

    const movieName =
      document.getElementById("movieName").value.trim();

    const movieCategory =
      document.getElementById("movieCategory").value;

    const movieDetails =
      document.getElementById("movieDetails").value.trim();

    if (!customerName || !movieName || !movieCategory) {
      alert("Please complete all required fields.");
      return;
    }

    const message = [
      "Hello ThaJ_Media TV Network.",
      "",
      "MOVIE REQUEST",
      "Name: " + customerName,
      "Movie/Series: " + movieName,
      "Category: " + movieCategory,
      "Additional details: " + (movieDetails || "None"),
      "",
      "Request fee: TZS 1,000"
    ].join("\n");

    const whatsappNumber = "255682992091";

    const whatsappURL =
      "https://wa.me/" +
      whatsappNumber +
      "?text=" +
      encodeURIComponent(message);

    window.open(whatsappURL, "_blank", "noopener,noreferrer");
  });
}


/* 7. AUTOMATIC COPYRIGHT YEAR */

const yearElement = document.getElementById("year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}


/* 8. IMAGE ERROR HANDLING */

document.querySelectorAll("img").forEach(image => {
  image.addEventListener("error", () => {
    console.warn(
      "Image could not be loaded. Check its GitHub file path:",
      image.getAttribute("src")
    );

    image.classList.add("image-missing");
  });
});


/* 9. INITIAL PAGE SETUP */

document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.add("page-ready");
});
