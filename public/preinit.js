if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('is-preloading');
} else {
  document.documentElement.classList.add('is-loaded');
}
