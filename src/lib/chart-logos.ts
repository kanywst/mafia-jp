// Avoid downloading every logo in the offscreen portions of large SVG charts.
export function loadChartLogos(root: Element) {
  const images = root.querySelectorAll<SVGImageElement>('image[data-src]');
  const load = (image: SVGImageElement) => {
    const fallback = image.previousElementSibling;
    if (fallback?.classList.contains('chip-mono')) {
      image.addEventListener('load', () => fallback.setAttribute('visibility','hidden'), {once:true});
    }
    image.setAttribute('href', image.dataset.src!);
  };
  if (!('IntersectionObserver' in window)) return images.forEach(load);
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      load(entry.target as SVGImageElement);
      observer.unobserve(entry.target);
    }
  }, {root, rootMargin:'300px'});
  images.forEach(image => observer.observe(image));
}
