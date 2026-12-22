const desktop = window.matchMedia("(min-width: 961px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

for (const controls of document.querySelectorAll("[data-carousel-controls]")) {
  const carousel = document.getElementById(controls.dataset.carouselControls);
  const previous = controls.querySelector('[data-direction="-1"]');
  const next = controls.querySelector('[data-direction="1"]');
  const autoplay = controls.querySelector("[data-autoplay]");
  const originalCount = carousel.children.length;
  let paused = reducedMotion.matches;
  let visible = false;
  let hovered = false;
  let moving = false;
  let activeAnimations = [];
  let direction = 1;
  let steps = 0;

  const updateControls = () => {
    const end = carousel.scrollWidth - carousel.clientWidth;
    controls.hidden = !desktop.matches && end <= 2;
    autoplay.hidden = !desktop.matches;
    previous.disabled = desktop.matches ? moving : carousel.scrollLeft <= 2;
    next.disabled = desktop.matches ? moving : carousel.scrollLeft >= end - 2;
    autoplay.textContent = paused ? "Play" : "Pause";
    autoplay.setAttribute("aria-pressed", String(paused));
    autoplay.setAttribute("aria-label", paused ? "Play automatic project movement" : "Pause automatic project movement");
  };

  const stepWidth = () => {
    const card = carousel.firstElementChild;
    const gap = parseFloat(getComputedStyle(carousel).columnGap) || 0;
    return card.getBoundingClientRect().width + gap;
  };

  const rotateDesktop = async (moveDirection) => {
    if (moving || originalCount < 2) return;
    moving = true;
    const first = carousel.firstElementChild;
    const last = carousel.lastElementChild;
    const clone = (moveDirection > 0 ? first : last).cloneNode(true);
    clone.inert = true;
    clone.setAttribute("aria-hidden", "true");
    clone.dataset.carouselCopy = "";
    const distance = stepWidth();

    if (moveDirection > 0) carousel.append(clone);
    else carousel.prepend(clone);

    carousel.classList.add("is-moving");
    updateControls();
    const start = moveDirection > 0 ? 0 : -distance;
    const end = moveDirection > 0 ? -distance : 0;
    const duration = reducedMotion.matches ? 0 : 650;
    let completed = false;

    try {
      activeAnimations = Array.from(carousel.children, (card) => card.animate(
        [{ transform: `translateX(${start}px)` }, { transform: `translateX(${end}px)` }],
        { duration, easing: "cubic-bezier(.25,.65,.3,1)", fill: "both" }
      ));
      await Promise.all(activeAnimations.map((animation) => animation.finished));
      completed = desktop.matches;
    } catch {
      // Resizing can cancel the animation. Keep the original cards in place.
    } finally {
      clone.remove();
      if (completed) {
        if (moveDirection > 0) carousel.append(first);
        else carousel.prepend(last);
      }
      activeAnimations.forEach((animation) => animation.cancel());
      activeAnimations = [];
      carousel.classList.remove("is-moving");
      moving = false;
      updateControls();
    }
  };

  const move = (moveDirection) => {
    if (desktop.matches) {
      void rotateDesktop(moveDirection);
    } else {
      carousel.scrollBy({ left: moveDirection * stepWidth(), behavior: "auto" });
    }
  };

  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  autoplay.addEventListener("click", () => {
    paused = !paused;
    updateControls();
  });
  carousel.addEventListener("pointerenter", () => { hovered = true; });
  carousel.addEventListener("pointerleave", () => { hovered = false; });
  carousel.addEventListener("scroll", updateControls, { passive: true });

  window.addEventListener("resize", updateControls);
  desktop.addEventListener("change", () => {
    activeAnimations.forEach((animation) => animation.cancel());
    carousel.scrollLeft = 0;
    updateControls();
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) paused = true;
    updateControls();
  });
  carousel.addEventListener("keydown", (event) => {
    if (event.target !== carousel) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.15 }).observe(carousel);

  window.setInterval(() => {
    if (!desktop.matches || paused || moving || !visible || hovered || document.hidden || carousel.contains(document.activeElement) || controls.contains(document.activeElement)) return;
    void rotateDesktop(direction);
    if (++steps >= originalCount - 1) {
      steps = 0;
      direction *= -1;
    }
  }, 5200);

  updateControls();
}
