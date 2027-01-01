/* Sacred Art in Motion: obraz rusza sam bez dźwięku, muzyka dopiero po kliknięciu */
(() => {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const exhibits = Array.from(document.querySelectorAll(".exhibit"));
  const mutes = [];

  exhibits.forEach((el) => {
    const video = el.querySelector("video");
    const audio = el.querySelector("audio");
    const motion = el.querySelector('[data-role="motion"]');
    const sound = el.querySelector('[data-role="sound"]');
    let wanted = !calm;
    let fade = 0;
    let fresh = true;

    video.muted = true;
    el.querySelector(".exhibit__controls").hidden = false;

    const label = () => {
      motion.textContent = wanted ? motion.dataset.pause : motion.dataset.play;
    };

    const start = () => {
      // data-start: pierwsze odtworzenie od podanej sekundy, kolejne pętle od zera
      if (fresh && video.dataset.start) video.currentTime = Number(video.dataset.start);
      fresh = false;
      return video.play().catch(() => {
        wanted = false;
        label();
      });
    };

    motion.addEventListener("click", () => {
      wanted = !wanted;
      label();
      if (wanted) start();
      else video.pause();
    });

    const setSound = (on) => {
      sound.textContent = on ? sound.dataset.off : sound.dataset.on;
      clearInterval(fade);
      if (on) {
        audio.volume = 0;
        audio.play().catch(() => setSound(false));
      }
      fade = setInterval(() => {
        const v = Math.min(1, Math.max(0, audio.volume + (on ? 0.04 : -0.08)));
        audio.volume = v;
        if ((on && v === 1) || (!on && v === 0)) {
          clearInterval(fade);
          if (!on) audio.pause();
        }
      }, 60);
      el.dataset.sound = on ? "on" : "off";
    };

    sound.addEventListener("click", () => {
      const on = el.dataset.sound !== "on";
      if (on) mutes.forEach((m) => m(el));
      setSound(on);
    });

    mutes.push((other) => {
      if (other !== el && el.dataset.sound === "on") setSound(false);
    });

    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (wanted) start();
    }, { threshold: 0.15 }).observe(video);

    label();
  });
})();
