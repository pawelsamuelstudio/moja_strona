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
    // nie startujemy od razu: film rusza dopiero po przeskoku do swojego miejsca,
    // a do tego czasu widac statyczny kadr z tego samego miejsca (poster)
    v.autoplay = false;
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

  // na telefonie lzejsze pliki
  const small = window.matchMedia("(max-width: 768px)").matches;
  const sfx = small ? "-m" : "";
  const VER = "?v=3";
  const POSTERS = 4; // kadry statyczne z 4 miejsc startu: 0, 1/4, 2/4, 3/4 dlugosci

  const posterFor = (kind, t) => `${base}-${kind}-${Math.round((t / duration) * POSTERS) % POSTERS}.webp${VER}`;

  const makeUnit = () => {
    const unit = document.createElement("div");
    unit.className = "hero-reel__unit";
    unit.appendChild(makeVideo("hero-reel__tile hero-reel__tile--h", [[`${base}-poziomy${sfx}.mp4${VER}`, "video/mp4"]], posterFor("poziomy", 0)));
    unit.appendChild(makeVideo("hero-reel__tile hero-reel__tile--v", [[`${base}-pionowy${sfx}.mp4${VER}`, "video/mp4"]], posterFor("pionowy", 0)));
    return unit;
  };

  let visible = true;
  const startIfReady = (v) => {
    if (visible && v.dataset.synced !== undefined) v.play().catch(() => {});
  };

  // Kopie krecą się w kolko, wiec przesuniecia rozkladamy rowno na wszystkie:
  // sasiednie kafelki zawsze dzieli duration / liczba kopii (np. 45 s / 4 = ok. 11 s).
  // Przeskok udaje sie dopiero, gdy dany fragment filmu jest dostepny,
  // wiec ponawiamy go przy kolejnych zdarzeniach, az sie uda.
  const seekTo = (v, t) => {
    v.dataset.offset = String(t);
    if (v._seekHandler) return v._seekHandler();

    const handler = () => {
      const target = parseFloat(v.dataset.offset || "0");
      if (v.dataset.synced === target.toFixed(1)) return;
      if (target <= 0.05) { v.dataset.synced = target.toFixed(1); startIfReady(v); return; }
      const r = v.seekable;
      for (let i = 0; i < r.length; i++) {
        if (r.start(i) <= target && r.end(i) >= target) {
          try {
            v.addEventListener("seeked", () => startIfReady(v), { once: true });
            v.currentTime = target;
            v.dataset.synced = target.toFixed(1);
          } catch (e) {}
          return;
        }
      }
    };
    v._seekHandler = handler;
    ["loadedmetadata", "canplay", "progress"].forEach((ev) => v.addEventListener(ev, handler));
    handler();
  };

  const spreadOffsets = () => {
    const list = Array.from(track.children);
    const n = list.length;
    list.forEach((unit, i) => {
      const t = (i * duration) / n;
      unit.querySelectorAll("video").forEach((v) => {
        const kind = v.classList.contains("hero-reel__tile--v") ? "pionowy" : "poziomy";
        v.poster = posterFor(kind, t);
        seekTo(v, t);
      });
    });
  };

  const units = () => Array.from(track.children);
  const playAll = () => track.querySelectorAll("video").forEach(startIfReady);
  const pauseAll = () => track.querySelectorAll("video").forEach((v) => v.pause());

  const period = () => {
    const first = track.firstElementChild;
    if (!first) return 0;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  };

  const fill = () => {
    const p = period() || reel.clientHeight * 2.4;
    const needed = Math.max(4, Math.ceil(reel.clientWidth / p) + 2);
    if (track.children.length >= needed) return;
    while (track.children.length < needed) track.appendChild(makeUnit());
    spreadOffsets();
  };

  track.appendChild(makeUnit());
  fill();

  // przewijanie
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let userPaused = reduceMotion;
  let hoverPaused = false;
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
