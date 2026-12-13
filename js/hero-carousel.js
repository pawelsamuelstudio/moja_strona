/* Przewijany pasek realizacji w hero (podstrona social media),
   w stylu paska z reelem na stronie glownej.
   Kafelki 16:9, 9:16 i 1:1 o rownej wysokosci plyna w kolko od prawej do lewej.
   Przycisk pauzy (i najechanie kursorem) zatrzymuje tylko przewijanie.
   Odtwarzane sa tylko filmy widoczne w pasku. */
(function () {
  const reel = document.querySelector("[data-hero-carousel]");
  if (!reel) return;

  const viewport = reel.querySelector(".social-reel__viewport");
  const track = reel.querySelector(".social-reel__track");
  const toggle = reel.querySelector(".social-reel__toggle");
  const originals = Array.from(track.children);

  // obserwator widocznosci kafelkow - gra tylko to, co widac
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target.querySelector("video");
      if (!v) return;
      if (e.isIntersecting && visible) {
        if (v.preload === "none") v.preload = "auto";
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, { root: viewport, threshold: 0.05 }) : null;

  const watch = (tile) => {
    if (io) io.observe(tile);
    else { const v = tile.querySelector("video"); if (v) { v.preload = "auto"; v.play().catch(() => {}); } }
  };

  // kopie dla ciaglosci: klony sa ukryte przed czytnikami ekranu i klawiatura
  const cloneSet = () => {
    originals.forEach((tile) => {
      const c = tile.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      c.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
      track.appendChild(c);
      watch(c);
    });
  };

  let visible = true;
  originals.forEach(watch);

  const fill = () => {
    // pasek musi byc co najmniej dwa razy szerszy od okna, zeby nie bylo przerwy
    let guard = 0;
    while (track.scrollWidth < viewport.clientWidth * 2 + 200 && guard++ < 6) cloneSet();
  };
  fill();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let userPaused = reduceMotion;
  let hoverPaused = false;
  let offset = 0;
  let last = 0;

  const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;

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
      offset += reel.clientHeight * 0.09 * dt; // px na sekunde - jak na stronie glownej
      const first = track.firstElementChild;
      const w = first ? first.getBoundingClientRect().width + gap() : 0;
      if (w > 0 && offset >= w) {
        offset -= w;
        track.appendChild(first); // przenies za ostatni (jest juz poza ekranem)
      }
      track.style.transform = "translate3d(" + (-offset) + "px,0,0)";
    }
    requestAnimationFrame(step);
  };

  if (toggle) {
    toggle.addEventListener("click", () => { userPaused = !userPaused; setToggle(); });
  }

  if (window.matchMedia("(hover: hover)").matches) {
    reel.addEventListener("mouseenter", () => { hoverPaused = true; });
    reel.addEventListener("mouseleave", () => { hoverPaused = false; });
  }
  reel.addEventListener("focusin", () => { hoverPaused = true; });
  reel.addEventListener("focusout", () => { hoverPaused = false; });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      track.querySelectorAll("video").forEach((v) => { if (!visible) v.pause(); });
    }, { threshold: 0 }).observe(reel);
  }

  window.addEventListener("resize", fill);

  setToggle();
  requestAnimationFrame(step);
})();
