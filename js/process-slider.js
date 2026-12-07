/* Karuzela procesu (strona glowna) - przesuwana tylko recznie:
   strzalki, przeciagniecie palcem, klawisze strzalek, kropki.
   Bez zapetlenia: na poczatku lewa strzalka, a na koncu prawa sa wyszarzone. */
(function () {
  const slider = document.querySelector("[data-process-slider]");
  if (!slider) return;

  const list = slider.querySelector(".process-grid");
  const items = Array.from(list.children);
  const prev = slider.querySelector(".process-slider__nav--prev");
  const next = slider.querySelector(".process-slider__nav--next");
  const dotsWrap = slider.querySelector(".process-slider__dots") ||
    (slider.parentElement && slider.parentElement.querySelector(".process-slider__dots"));
  const label = dotsWrap ? dotsWrap.dataset.label || "Krok" : "Krok";

  const step = () => {
    const a = items[0], b = items[1];
    return b ? b.offsetLeft - a.offsetLeft : list.clientWidth;
  };

  const visibleCount = () => Math.max(1, Math.round(list.clientWidth / step()));
  const maxIndex = () => Math.max(0, items.length - visibleCount());
  const scrolledIndex = () => {
    // na samym koncu przewijania zawsze traktujemy pozycje jako ostatnia
    if (list.scrollLeft + list.clientWidth >= list.scrollWidth - 4) return maxIndex();
    return Math.min(maxIndex(), Math.round(list.scrollLeft / step()));
  };

  let pos = 0;

  const dots = items.map((_, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "process-slider__dot";
    d.setAttribute("aria-label", label + " " + (i + 1));
    d.addEventListener("click", () => goTo(i));
    if (dotsWrap) dotsWrap.appendChild(d);
    return d;
  });

  const paint = (idx) => {
    const vis = visibleCount();
    dots.forEach((d, i) => {
      d.classList.toggle("is-active", i >= idx && i < idx + vis);
      d.setAttribute("aria-current", i === idx ? "true" : "false");
    });
    // strzalki wyszarzone od razu na poczatku i na koncu
    if (prev) prev.disabled = idx <= 0;
    if (next) next.disabled = idx >= maxIndex();
  };

  const goTo = (i) => {
    pos = Math.max(0, Math.min(i, maxIndex()));
    list.scrollTo({ left: pos * step(), behavior: "smooth" });
    paint(pos);
  };

  const forward = () => goTo(pos + 1);
  const backward = () => goTo(pos - 1);

  if (prev) prev.addEventListener("click", backward);
  if (next) next.addEventListener("click", forward);

  list.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); forward(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); backward(); }
  });

  // po recznym przesunieciu (palcem / gladzikiem) uaktualnij pozycje
  let t;
  list.addEventListener("scroll", () => {
    clearTimeout(t);
    t = setTimeout(() => { pos = scrolledIndex(); paint(pos); }, 120);
  }, { passive: true });

  window.addEventListener("resize", () => { pos = scrolledIndex(); paint(pos); });
  paint(0);
})();
