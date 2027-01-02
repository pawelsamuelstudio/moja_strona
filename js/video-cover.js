// Filmy na podstronach: okladka z przyciskiem play -> odtwarzacz -> po zakonczeniu znowu okladka
(() => {
  const ALLOW = "accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share";
  let current = null; // { frame, cover }

  const restore = () => {
    if (!current) return;
    const { frame, cover } = current;
    const focused = document.activeElement === frame;
    current = null;
    if (!frame.isConnected) return;
    frame.replaceWith(cover);
    if (focused) cover.focus({ preventScroll: true });
  };

  const send = (frame, data) => {
    if (frame.contentWindow) frame.contentWindow.postMessage(JSON.stringify(data), "*");
  };

  // prosba do odtwarzacza, zeby informowal o koncu filmu
  const listen = (frame) => {
    if (frame.src.includes("player.vimeo.com")) {
      send(frame, { method: "addEventListener", value: "ended" });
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
    const youtubeEnd = (data.event === "onStateChange" && data.info === 0) ||
      (data.event === "infoDelivery" && data.info && data.info.playerState === 0);
    if (youtubeEnd || data.event === "ended" || data.event === "finish") restore();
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
      embed.coverButton = button; // film z pliku wlacza skrypt na podstronie
    }
  }, true);

  // filmy wgrane na strone
  document.addEventListener("ended", (event) => {
    const video = event.target;
    const embed = video.closest(".video-embed--local");
    if (embed && embed.coverButton) {
      embed.replaceChildren(embed.coverButton);
    } else if (current && current.frame === video) {
      restore();
    }
  }, true);
})();
