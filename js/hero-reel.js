/* Przewijany pasek z reelem na stronie glownej.
   Dwa kafelki mp4 (poziomy i pionowy), zaokraglenia i przezroczysty odstep robi CSS.
   Przycisk pauzy zatrzymuje tylko przewijanie - animacje graja dalej. */
(function () {
  const reel = document.querySelector("[data-hero-reel]");
  if (!reel) return;

  const track = reel.querySelector(".hero-reel__track");
  const toggle = reel.querySelector(".hero-reel__toggle");
  const base = reel.dataset.base;
  const duration = parseFloat(reel.dataset.duration || "45");

  reel.classList.add("hero-reel--tiles");

  const makeVideo = (cls, sources, poster) => {
    const v = document.createElement("video");
    v.className = cls;
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.autoplay = true;
    v.preload = "auto";
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-hidden", "true");
    if (poster) v.poster = poster;
    sources.forEach(([src, type]) => {
      const s = document.createElement("source");
      s.src = src;
      s.type = type;
      v.appendChild(s);
    });
    return v;
  };

  let unitIndex = 0;

  const makeUnit = () => {
    const unit = document.createElement("div");
    unit.className = "hero-reel__unit";
    const startAt = (unitIndex * 15) % duration;
    unitIndex += 1;

    const videos = [
      makeVideo("hero-reel__tile hero-reel__tile--h", [[base + "-poziomy.mp4", "video/mp4"]], base + "-poziomy.jpg"),
      makeVideo("hero-reel__tile hero-reel__tile--v", [[base + "-pionowy.mp4", "video/mp4"]], base + "-pionowy.jpg"),
    ];

    videos.forEach((v) => {
      unit.appendChild(v);
      v.addEventListener("loadedmetadata", () => {
        if (startAt > 0 && v.duration > startAt) v.currentTime = startAt;
      }, { once: true });
    });
    return unit;
  };

  const units = () => Array.from(track.children);
  const playAll = () => track.querySelectorAll("video").forEach((v) => { v.play().catch(() => {}); });
  const pauseAll = () => track.querySelectorAll("video").forEach((v) => v.pause());

  const period = () => {
    const first = track.firstElementChild;
    if (!first) return 0;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  };

  const fill = () => {
    const p = period() || reel.clientHeight * 2.4;
    const needed = Math.ceil(reel.clientWidth / p) + 2;
    while (track.children.length < needed) track.appendChild(makeUnit());
  };

  track.appendChild(makeUnit());
  fill();

  // przewijanie
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let userPaused = reduceMotion;
  let hoverPaused = false;
  let visible = true;
  let offset = 0;
  let last = 0;

  const setToggle = () => {
    if (!toggle) return;
    toggle.setAttribute("aria-pressed", userPaused ? "true" : "false");
    toggle.setAttribute("aria-label", userPaused ? toggle.dataset.labelPlay : toggle.dataset.labelPause);
    reel.classList.toggle("is-paused", userPaused);
  };

  const step = (now) => {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;

    if (!userPaused && !hoverPaused && visible) {
      const speed = reel.clientHeight * 0.09; // px na sekunde
      offset += speed * dt;
      const p = period();
      if (p > 0 && offset >= p) {
        offset -= p;
        const first = track.firstElementChild;
        track.appendChild(first); // przeniesienie za ostatni kafelek (jest juz poza ekranem)
        first.querySelectorAll("video").forEach((v) => { v.play().catch(() => {}); });
      }
      track.style.transform = "translate3d(" + (-offset) + "px,0,0)";
    }
    requestAnimationFrame(step);
  };

  if (toggle) {
    toggle.addEventListener("click", () => {
      userPaused = !userPaused;
      setToggle();
    });
  }

  if (window.matchMedia("(hover: hover)").matches) {
    reel.addEventListener("mouseenter", () => { hoverPaused = true; });
    reel.addEventListener("mouseleave", () => { hoverPaused = false; });
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) playAll(); else pauseAll();
    }, { threshold: 0 }).observe(reel);
  }

  window.addEventListener("resize", fill);

  setToggle();
  playAll();
  requestAnimationFrame(step);
})();
