for (const controls of document.querySelectorAll("[data-carousel-controls]")) {
  const carousel = document.getElementById(controls.dataset.carouselControls);
  const previous = controls.querySelector('[data-direction="-1"]');
  const next = controls.querySelector('[data-direction="1"]');

  const updateControls = () => {
    const end = carousel.scrollWidth - carousel.clientWidth;
    controls.hidden = end <= 2;
    previous.disabled = carousel.scrollLeft <= 2;
    next.disabled = carousel.scrollLeft >= end - 2;
  };

  const move = (direction) => {
    const card = carousel.querySelector("article");
    if (!card) return;
    const gap = parseFloat(getComputedStyle(carousel).columnGap) || 0;
    carousel.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: "auto" });
  };

  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  carousel.addEventListener("scroll", updateControls, { passive: true });
  window.addEventListener("resize", updateControls);
  carousel.addEventListener("keydown", (event) => {
    if (event.target !== carousel) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  updateControls();
}
