(() => {
  const cuts = [...document.querySelectorAll(".cut")];
  const viewer = document.querySelector(".viewer");
  if (!viewer || !viewer.showModal || !cuts.length) return;

  const photo = viewer.querySelector(".viewer-photo img");
  const closeButton = viewer.querySelector(".viewer-close");
  const previous = viewer.querySelector(".viewer-previous");
  const next = viewer.querySelector(".viewer-next");
  let selected = 0;
  let openingCut = null;
  let swipeStart = null;
  let adjacentPhoto = null;

  function renderCut(index) {
    selected = index;
    const cut = cuts[index];
    photo.src = cut.href;
    photo.alt = cut.querySelector("img").alt;
    previous.disabled = selected === 0;
    next.disabled = selected === cuts.length - 1;
    viewer.scrollTop = 0;

    const followingCut = cuts[selected + 1];
    if (followingCut) {
      adjacentPhoto = new Image();
      adjacentPhoto.fetchPriority = "low";
      adjacentPhoto.src = followingCut.href;
    }
  }

  function showCut(index, openingLink) {
    if (!viewer.open) {
      openingCut = openingLink ?? cuts[index];
      document.documentElement.classList.add("viewer-open");
      viewer.showModal();
      closeButton.focus();
    }
    renderCut(index);
  }

  function hideViewer() {
    if (!viewer.open) return;
    viewer.close();
    document.documentElement.classList.remove("viewer-open");
    openingCut?.focus({ preventScroll: true });
    openingCut = null;
  }

  function syncLocation() {
    const match = /^#photo-(\d+)$/.exec(location.hash);
    const index = match ? Number(match[1]) - 1 : -1;
    if (index >= 0 && index < cuts.length) showCut(index);
    else hideViewer();
  }

  function move(offset) {
    const destination = selected + offset;
    if (destination < 0 || destination >= cuts.length) return;
    history.replaceState(history.state, "", "#photo-" + (destination + 1));
    renderCut(destination);
  }

  function dismiss() {
    if (history.state?.lookbookViewer) history.back();
    else {
      history.replaceState(null, "", location.pathname + location.search);
      hideViewer();
    }
  }

  cuts.forEach((cut, index) => {
    cut.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState({ lookbookViewer: true }, "", "#photo-" + (index + 1));
      showCut(index, cut);
    });
  });
  closeButton.addEventListener("click", dismiss);
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  viewer.addEventListener("cancel", (event) => {
    event.preventDefault();
    dismiss();
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  const touchArea = photo.parentElement;
  touchArea.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && event.isPrimary) {
      swipeStart = [event.clientX, event.clientY];
    }
  });
  touchArea.addEventListener("pointerup", (event) => {
    if (!swipeStart || event.pointerType !== "touch" || !event.isPrimary) return;
    const distanceX = event.clientX - swipeStart[0];
    const distanceY = event.clientY - swipeStart[1];
    swipeStart = null;
    if (Math.abs(distanceX) > 52 && Math.abs(distanceX) > Math.abs(distanceY) * 1.5) {
      move(distanceX > 0 ? -1 : 1);
    }
  });
  touchArea.addEventListener("pointercancel", () => { swipeStart = null; });
  addEventListener("popstate", syncLocation);
  syncLocation();
})();
