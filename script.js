const artworkButtons = Array.from(document.querySelectorAll(".artwork"));
const artworks = Array.from(document.querySelectorAll(".artwork img"));
const artworkTitles = Array.from(document.querySelectorAll(".artwork-title"));
const gallery = document.querySelector(".gallery");
const noiseCursor = document.querySelector(".noise-cursor");
const viewer = document.querySelector("#viewer");
const viewerImage = viewer.querySelector(".viewer-image");
const closeButton = viewer.querySelector(".close");
const previousButton = viewer.querySelector(".previous");
const nextButton = viewer.querySelector(".next");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const desktopMode = window.matchMedia("(min-width: 741px)");

let activeIndex = 0;
let lastFocused = null;
let browsedIndex = 0;
let titlePulseTimer = 0;
let parallaxFrame = 0;
let latestPointerX = 0;
let latestPointerY = 0;

const glitchSymbols = ["/", "\\", "|", "[", "]", "{", "}", "~", "*", "^", "_", ":", ";"];
const titleState = artworkTitles.map((title) => title.textContent);
const lockedTitles = new Set();

function showArtwork(index) {
  activeIndex = (index + artworks.length) % artworks.length;
  viewerImage.src = artworks[activeIndex].src;
}

function openViewer(index) {
  lastFocused = document.activeElement;
  showArtwork(index);
  viewer.classList.add("is-open");
  viewer.setAttribute("aria-hidden", "false");
  closeButton.focus();
}

function closeViewer() {
  viewer.classList.remove("is-open");
  viewer.setAttribute("aria-hidden", "true");
  viewerImage.removeAttribute("src");

  if (lastFocused) {
    lastFocused.focus();
  }
}

function focusArtwork(index) {
  browsedIndex = (index + artworkButtons.length) % artworkButtons.length;
  const target = artworkButtons[browsedIndex];

  target.focus({ preventScroll: true });
  target.scrollIntoView({
    block: "center",
    inline: "nearest",
    behavior: reducedMotion.matches ? "auto" : "smooth"
  });
}

function findDirectionalArtworkIndex(direction) {
  const current = artworkButtons[browsedIndex];

  if (!current) {
    return browsedIndex;
  }

  const currentRect = current.getBoundingClientRect();
  const currentCenterX = currentRect.left + currentRect.width / 2;
  const currentCenterY = currentRect.top + currentRect.height / 2;
  let bestIndex = browsedIndex;
  let bestScore = Number.POSITIVE_INFINITY;

  artworkButtons.forEach((button, index) => {
    if (index === browsedIndex) {
      return;
    }

    const rect = button.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const deltaX = centerX - currentCenterX;
    const deltaY = centerY - currentCenterY;
    let primaryDistance = 0;
    let secondaryDistance = 0;
    let alignmentPenalty = 0;

    if (direction === "left" && deltaX < -12) {
      primaryDistance = Math.abs(deltaX);
      secondaryDistance = Math.abs(deltaY);
      alignmentPenalty = Math.max(0, secondaryDistance - rect.height * 0.35);
    } else if (direction === "right" && deltaX > 12) {
      primaryDistance = Math.abs(deltaX);
      secondaryDistance = Math.abs(deltaY);
      alignmentPenalty = Math.max(0, secondaryDistance - rect.height * 0.35);
    } else if (direction === "up" && deltaY < -12) {
      primaryDistance = Math.abs(deltaY);
      secondaryDistance = Math.abs(deltaX);
      alignmentPenalty = Math.max(0, secondaryDistance - rect.width * 0.35);
    } else if (direction === "down" && deltaY > 12) {
      primaryDistance = Math.abs(deltaY);
      secondaryDistance = Math.abs(deltaX);
      alignmentPenalty = Math.max(0, secondaryDistance - rect.width * 0.35);
    } else {
      return;
    }

    const score = primaryDistance + secondaryDistance * 0.45 + alignmentPenalty * 3.2;

    if (score < bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  return bestIndex;
}

artworkButtons.forEach((button, index) => {
  button.addEventListener("click", () => {
    browsedIndex = index;
    openViewer(index);
  });

  button.addEventListener("focus", () => {
    browsedIndex = index;
  });

  button.addEventListener("mouseenter", () => {
    lockedTitles.add(index);
    artworkTitles[index].textContent = titleState[index];
    button.classList.add("is-locked");
  });

  button.addEventListener("mouseleave", () => {
    lockedTitles.delete(index);
    button.classList.remove("is-locked");
  });

  button.addEventListener("focusin", () => {
    lockedTitles.add(index);
    artworkTitles[index].textContent = titleState[index];
    button.classList.add("is-locked");
  });

  button.addEventListener("focusout", (event) => {
    if (button.contains(event.relatedTarget)) {
      return;
    }

    lockedTitles.delete(index);
    button.classList.remove("is-locked");
  });
});

previousButton.addEventListener("click", () => showArtwork(activeIndex - 1));
nextButton.addEventListener("click", () => showArtwork(activeIndex + 1));
closeButton.addEventListener("click", closeViewer);

viewer.addEventListener("click", (event) => {
  if (event.target === viewer) {
    closeViewer();
  }
});

document.addEventListener("keydown", (event) => {
  const isViewerOpen = viewer.classList.contains("is-open");
  const isTypingTarget = event.target instanceof HTMLElement && (
    event.target.tagName === "INPUT" ||
    event.target.tagName === "TEXTAREA" ||
    event.target.isContentEditable
  );

  if (isTypingTarget) {
    return;
  }

  if (!isViewerOpen) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusArtwork(findDirectionalArtworkIndex("left"));
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusArtwork(findDirectionalArtworkIndex("right"));
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      focusArtwork(findDirectionalArtworkIndex("up"));
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusArtwork(findDirectionalArtworkIndex("down"));
    }

    if ((event.key === "Enter" || event.key === " ") && document.activeElement?.classList.contains("artwork")) {
      event.preventDefault();
      openViewer(browsedIndex);
    }

    return;
  }

  if (event.key === "Escape") {
    closeViewer();
  }

  if (event.key === "ArrowLeft") {
    showArtwork(activeIndex - 1);
  }

  if (event.key === "ArrowRight") {
    showArtwork(activeIndex + 1);
  }
});

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function glitchTitle(title, original) {
  const titleIndex = artworkTitles.indexOf(title);

  if (lockedTitles.has(titleIndex)) {
    title.textContent = original;
    return;
  }

  const chars = original.split("");
  const letterIndexes = chars
    .map((char, index) => ({ char, index }))
    .filter(({ char }) => /[A-Za-z]/.test(char))
    .map(({ index }) => index);

  if (!letterIndexes.length) {
    return;
  }

  const swaps = Math.min(randomInt(1, 2), letterIndexes.length);
  const chosen = new Set();

  while (chosen.size < swaps) {
    chosen.add(letterIndexes[randomInt(0, letterIndexes.length - 1)]);
  }

  chosen.forEach((index) => {
    chars[index] = glitchSymbols[randomInt(0, glitchSymbols.length - 1)];
  });

  title.textContent = chars.join("");

  window.setTimeout(() => {
    title.textContent = original;
  }, randomInt(120, 250));
}

function scheduleTitlePulse() {
  if (reducedMotion.matches || !artworkTitles.length) {
    artworkTitles.forEach((title, index) => {
      title.textContent = titleState[index];
    });
    return;
  }

  const nextDelay = randomInt(1400, 3200);

  window.clearTimeout(titlePulseTimer);
  titlePulseTimer = window.setTimeout(() => {
    const availableIndexes = artworkTitles
      .map((_, index) => index)
      .filter((index) => !lockedTitles.has(index));

    if (availableIndexes.length) {
      const titleIndex = availableIndexes[randomInt(0, availableIndexes.length - 1)];
      glitchTitle(artworkTitles[titleIndex], titleState[titleIndex]);
    }

    scheduleTitlePulse();
  }, nextDelay);
}

function updateParallax() {
  parallaxFrame = 0;

  if (reducedMotion.matches || !desktopMode.matches) {
    artworkButtons.forEach((button) => {
      button.style.setProperty("--parallax-x", "0px");
      button.style.setProperty("--parallax-y", "0px");
    });
    return;
  }

  artworkButtons.forEach((button, index) => {
    const rect = button.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const offsetX = (latestPointerX - centerX) / window.innerWidth;
    const offsetY = (latestPointerY - centerY) / window.innerHeight;
    const intensity = 8 + (index % 4) * 1.5;

    button.style.setProperty("--parallax-x", `${(-offsetX * intensity).toFixed(2)}px`);
    button.style.setProperty("--parallax-y", `${(-offsetY * intensity).toFixed(2)}px`);
  });
}

function queueParallax(event) {
  latestPointerX = event.clientX;
  latestPointerY = event.clientY;

  if (!desktopMode.matches || reducedMotion.matches) {
    return;
  }

  if (!parallaxFrame) {
    parallaxFrame = window.requestAnimationFrame(updateParallax);
  }
}

function resetParallax() {
  artworkButtons.forEach((button) => {
    button.style.setProperty("--parallax-x", "0px");
    button.style.setProperty("--parallax-y", "0px");
  });
}

function updateNoiseCursor(event) {
  if (!noiseCursor || !desktopMode.matches || reducedMotion.matches) {
    return;
  }

  noiseCursor.classList.add("is-visible");
  noiseCursor.style.left = `${event.clientX}px`;
  noiseCursor.style.top = `${event.clientY}px`;
}

window.addEventListener("pointermove", (event) => {
  updateNoiseCursor(event);
  queueParallax(event);
});

window.addEventListener("pointerleave", () => {
  if (noiseCursor) {
    noiseCursor.classList.remove("is-visible");
  }

  resetParallax();
});

gallery.addEventListener("mouseleave", resetParallax);

desktopMode.addEventListener("change", () => {
  if (!desktopMode.matches && noiseCursor) {
    noiseCursor.classList.remove("is-visible");
  }

  resetParallax();
});

reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches && noiseCursor) {
    noiseCursor.classList.remove("is-visible");
  }

  resetParallax();
  scheduleTitlePulse();
});

scheduleTitlePulse();
