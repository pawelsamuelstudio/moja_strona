// Filmy na podstronach: okladka z przyciskiem play -> odtwarzacz -> po zakonczeniu znowu okladka
(() => {
  const ALLOW = "accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share";
  const FADE = 700; // okladka
  const FADE_BUTTON = 400; // potem przycisk
  let current = null; // { frame, cover }

  // od razu wraca do okladki
  const restore = () => {
    if (!current) return;
    const { frame, cover, style, timer } = current;
    const focused = document.activeElement === frame;
    clearTimeout(timer);
    clearTimeout(current.early);
    current = null;
    if (timer) {
      cover.style.cssText = style;
      frame.remove();
    } else if (frame.isConnected) {
      frame.replaceWith(cover);
    }
    if (focused) cover.focus({ preventScroll: true });
  };

  // koniec filmu: okladka lagodnie pojawia sie na filmie, po niej przycisk
  const finish = async () => {
    const ending = current;
    if (!ending || ending.ending) return;
    ending.ending = true;
    clearTimeout(ending.early);
    const { frame, cover } = ending;
    if (document.fullscreenElement === frame) await document.exitFullscreen().catch(() => {});
    if (frame.webkitDisplayingFullscreen) frame.webkitExitFullscreen();
    if (current !== ending || !frame.isConnected) return;
    if (!cover.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      restore();
      return;
    }
    ending.style = cover.style.cssText;
    Object.assign(cover.style, {
      position: "absolute",
      left: frame.offsetLeft + "px",
      top: frame.offsetTop + "px",
      width: frame.offsetWidth + "px",
      height: frame.offsetHeight + "px",
      margin: "0",
      zIndex: "1"
    });
    frame.after(cover);
    cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: "ease-in-out" });
    const button = cover.querySelector(".video-cover__play, .video-embed__play");
    if (button) {
      button.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_BUTTON, delay: FADE, easing: "ease-out", fill: "backwards" });
    }
    ending.timer = setTimeout(restore, FADE);
  };

  // YouTube i Vimeo: przejscie zaczyna sie tuz przed koncem, zeby nie mignelo ich okienko koncowe
  const watchTime = (time, duration, state, rate) => {
    const film = current;
    if (duration > 0) film.duration = Math.min(film.duration || Infinity, duration);
    if (state !== undefined) film.state = state;
    if (rate) film.rate = rate;
    if (time !== undefined) film.time = time;
    clearTimeout(film.early);
    if (film.state !== 1 || !film.duration || film.time === undefined) return;
    const left = (film.duration - film.time) / (film.rate || 1) * 1000;
    if (left > 2500) return;
    film.early = setTimeout(() => { if (current === film) finish(); }, Math.max(0, left - FADE - 100));
  };

  const send = (frame, data) => {
    if (frame.contentWindow) frame.contentWindow.postMessage(JSON.stringify(data), "*");
  };

  // prosba do odtwarzacza, zeby informowal o koncu filmu
  const listen = (frame) => {
    if (frame.src.includes("player.vimeo.com")) {
      ["ended", "timeupdate", "pause"].forEach((value) => send(frame, { method: "addEventListener", value }));
    } else {
      send(frame, { event: "listening", id: 1, channel: "widget" });
    }
  };

  const play = (cover, src, title, className) => {
    restore(); // tylko jeden film naraz
    const frame = document.createElement("iframe");
    frame.className = className || "";
    frame.title = title || "";
    frame.allow = ALLOW;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    if (src.includes("youtube")) src += "&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    frame.src = src + "&autoplay=1&playsinline=1";
    frame.addEventListener("load", () => listen(frame));
    current = { frame, cover };
    cover.replaceWith(frame);
    frame.focus({ preventScroll: true });
  };

  // film wgrany na strone
  const playFile = (cover) => {
    restore();
    const video = document.createElement("video");
    video.className = cover.dataset.class || "";
    video.style.cssText = cover.dataset.style || "";
    video.setAttribute("aria-label", cover.dataset.title || "");
    video.controls = true;
    video.playsInline = true;
    video.poster = cover.querySelector("img").currentSrc;
    cover.dataset.file.split(" ").forEach((src) => {
      const source = document.createElement("source");
      source.src = src;
      source.type = src.endsWith(".webm") ? "video/webm" : "video/mp4";
      video.append(source);
    });
    current = { frame: video, cover };
    cover.replaceWith(video);
    video.focus({ preventScroll: true });
    video.play().catch(() => {});
  };

  window.addEventListener("message", (event) => {
    if (!current || event.source !== current.frame.contentWindow) return;
    if (!/^https:\/\/(www\.youtube(-nocookie)?\.com|player\.vimeo\.com)$/.test(event.origin)) return;
    let data = event.data;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch (e) { return; }
    }
    if (!data) return;
    if (data.event === "ready") listen(current.frame);
    if (data.event === "infoDelivery" && data.info) {
      watchTime(data.info.currentTime, data.info.duration, data.info.playerState, data.info.playbackRate);
    } else if (data.data && (data.event === "timeupdate" || data.event === "playProgress")) {
      watchTime(data.data.seconds, data.data.duration, 1);
    } else if (data.event === "pause") {
      watchTime(undefined, 0, 2);
    }
    if (!current) return;
    const youtubeEnd = (data.event === "onStateChange" && data.info === 0) ||
      (data.event === "infoDelivery" && data.info && data.info.playerState === 0);
    if (youtubeEnd || data.event === "ended" || data.event === "finish") finish();
  });

  document.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;

    // podstrony projektow
    const cover = event.target.closest("a.video-cover");
    if (cover) {
      event.preventDefault();
      if (cover.dataset.file) playFile(cover);
      else play(cover, cover.dataset.src, cover.dataset.title, cover.dataset.class);
      return;
    }

    // podstrony tematyczne
    const button = event.target.closest(".video-embed--lite .video-embed__button");
    if (!button) return;
    const embed = button.closest(".video-embed--lite");
    if (embed.dataset.videoId) {
      event.stopPropagation();
      play(button, "https://www.youtube-nocookie.com/embed/" + embed.dataset.videoId + "?rel=0", button.getAttribute("aria-label"));
    } else {
      restore();
      // film z pliku wlacza skrypt na podstronie
      setTimeout(() => {
        const video = embed.querySelector("video");
        if (video) current = { frame: video, cover: button };
      });
    }
  }, true);

  // filmy wgrane na strone
  document.addEventListener("ended", (event) => {
    if (current && current.frame === event.target) finish();
  }, true);
})();
