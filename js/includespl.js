(async function () {
  async function inject(id, file) {
    const el = document.getElementById(id);
    if (!el) return;

    const res = await fetch(file, { cache: "no-cache" });
    if (!res.ok) {
      console.error("Nie mogę wczytać:", file, res.status);
      return;
    }

    el.innerHTML = await res.text();
  }

  // Footer
  await inject("site-footer", "/pl/footer.html");
  initFooterAccordion();

  // Opinie
  await inject("opinie", "/pl/opinie.html");

  // Karuzela opinii
  initReviewCarousel();
  initReviewVideos();

  // Rok w stopce
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
})();

function initFooterAccordion() {
  const accordions = document.querySelectorAll(".footer-accordion");
  if (!accordions.length) return;

  const mobileBreakpoint = 760;
  const isMobileOrTablet = () => window.innerWidth <= mobileBreakpoint;

  function closeAccordion(item) {
    const button = item.querySelector(".footer-accordion-toggle");
    const content = item.querySelector(".footer-accordion-content");
    if (!button || !content) return;

    item.classList.remove("active");
    button.setAttribute("aria-expanded", "false");
    content.style.maxHeight = "0px";
    content.style.marginTop = "0px";
  }

  function openAccordion(item) {
    const button = item.querySelector(".footer-accordion-toggle");
    const content = item.querySelector(".footer-accordion-content");
    if (!button || !content) return;

    item.classList.add("active");
    button.setAttribute("aria-expanded", "true");
    content.style.marginTop = "14px";
    content.style.maxHeight = content.scrollHeight + "px";
  }

  function resetAccordionState() {
    accordions.forEach((item) => {
      const button = item.querySelector(".footer-accordion-toggle");
      const content = item.querySelector(".footer-accordion-content");
      if (!button || !content) return;

      if (isMobileOrTablet()) {
        item.classList.remove("active");
        button.setAttribute("aria-expanded", "false");
        content.style.maxHeight = "0px";
        content.style.marginTop = "0px";
      } else {
        item.classList.remove("active");
        button.setAttribute("aria-expanded", "true");
        content.style.maxHeight = "none";
        content.style.marginTop = "18px";
      }
    });
  }

  accordions.forEach((item) => {
    const button = item.querySelector(".footer-accordion-toggle");
    if (!button) return;

    button.addEventListener("click", () => {
      if (!isMobileOrTablet()) return;

      const isOpen = item.classList.contains("active");

      if (isOpen) {
        closeAccordion(item);
      } else {
        openAccordion(item);
      }
    });
  });

  window.addEventListener("resize", resetAccordionState);
  resetAccordionState();
}

function initReviewCarousel() {
  const reviewCarousel = document.querySelector(".review-carousel");
  if (!reviewCarousel) return;

  const reviewTrack = reviewCarousel.querySelector(".review-carousel__track");
  const reviewSlides = Array.from(reviewCarousel.querySelectorAll(".review-slide"));
  const reviewPrev = reviewCarousel.querySelector(".review-carousel__arrow--prev");
  const reviewNext = reviewCarousel.querySelector(".review-carousel__arrow--next");

  if (!reviewTrack || !reviewSlides.length) return;

  let reviewIndex = 0;
  let reviewInterval = null;

  function showReview(index) {
    reviewIndex = (index + reviewSlides.length) % reviewSlides.length;
    reviewTrack.style.transform = `translateX(-${reviewIndex * 100}%)`;
  }

  function stopAutoplay() {
    if (reviewInterval) {
      clearInterval(reviewInterval);
      reviewInterval = null;
    }
  }

  function startAutoplay() {
    stopAutoplay();
    reviewInterval = setInterval(() => {
      showReview(reviewIndex + 1);
    }, 10000);
  }

  if (reviewPrev) {
    reviewPrev.addEventListener("click", () => {
      showReview(reviewIndex - 1);
      startAutoplay();
    });
  }

  if (reviewNext) {
    reviewNext.addEventListener("click", () => {
      showReview(reviewIndex + 1);
      startAutoplay();
    });
  }

  reviewCarousel.addEventListener("mouseenter", stopAutoplay);
  reviewCarousel.addEventListener("mouseleave", startAutoplay);

  showReview(0);
  startAutoplay();
}

// Rekomendacje wideo: jeden maly przycisk zamiast paska odtwarzacza
function initReviewVideos() {
  const videos = Array.from(document.querySelectorAll(".has-review-video .review-video__player"));

  videos.forEach((video) => {
    const button = video.parentElement.querySelector(".review-video__toggle");
    if (!button) return;

    video.removeAttribute("controls");
    button.hidden = false;

    const update = () => {
      const playing = !video.paused && !video.ended;
      button.classList.toggle("is-playing", playing);
      button.setAttribute("aria-label", playing ? button.dataset.labelPause : button.dataset.labelPlay);
    };

    const toggle = () => {
      if (video.paused) {
        videos.forEach((other) => { if (other !== video) other.pause(); });
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    button.addEventListener("click", toggle);
    video.addEventListener("click", toggle);
    video.addEventListener("play", update);
    video.addEventListener("pause", update);
    video.addEventListener("ended", () => {
      // lagodny powrot do zdjecia startowego, potem przycisk
      if (!video.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        video.load();
        update();
        return;
      }
      const poster = new Image();
      poster.src = video.poster;
      poster.alt = "";
      poster.style.cssText = `position:absolute;left:${video.offsetLeft}px;top:${video.offsetTop}px;width:${video.offsetWidth}px;height:${video.offsetHeight}px;object-fit:cover;pointer-events:none;`;
      video.after(poster);
      poster.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-in-out" });
      button.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 700, easing: "ease-out", fill: "backwards" });
      update();
      setTimeout(() => {
        if (video.ended) video.load();
        setTimeout(() => poster.remove(), 150);
      }, 700);
    });
  });
}
