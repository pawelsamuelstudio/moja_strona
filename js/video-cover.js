document.addEventListener("click", (event) => {
  const cover = event.target.closest("a.video-cover");
  if (!cover || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
  event.preventDefault();

  // tylko jeden film naraz: poprzedni wraca do okladki
  document.querySelectorAll("iframe[data-video-cover]").forEach((frame) => {
    if (frame.coverElement) frame.replaceWith(frame.coverElement);
  });

  const frame = document.createElement("iframe");
  frame.className = cover.dataset.class || "";
  frame.dataset.videoCover = "";
  frame.coverElement = cover;
  frame.title = cover.dataset.title;
  frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share";
  frame.allowFullscreen = true;
  frame.src = cover.dataset.src + "&autoplay=1&playsinline=1";
  cover.replaceWith(frame);
  frame.focus();
});
