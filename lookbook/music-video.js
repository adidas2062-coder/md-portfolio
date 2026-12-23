// Click-to-play music video. Until the cover is pressed the page makes no YouTube
// request; without JavaScript the cover is a plain link to the video on YouTube.
(() => {
  document.querySelectorAll(".mv-stage > a[data-video-id]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const id = link.dataset.videoId;
      if (!/^[\w-]{11}$/.test(id)) return;
      event.preventDefault();
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
      frame.title = link.dataset.videoTitle;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      link.replaceWith(frame);
      frame.focus({ preventScroll: true });
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      frame.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    });
  });
})();
