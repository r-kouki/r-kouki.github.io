const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');

// Lineage example: picking a selection lights up the version and batches behind it.
const figure = document.getElementById('lineage');
const buttons = [...figure.querySelectorAll('button')];
const answer = figure.querySelector('.answer');
buttons.forEach((button) => button.addEventListener('click', () => {
  const picked = button.dataset.pick;
  const lots = button.dataset.lots.split(' ');
  buttons.forEach((b) => b.setAttribute('aria-pressed', b === button));
  figure.querySelectorAll('[data-s]').forEach((el) => el.classList.toggle('on', el.dataset.s === picked));
  figure.querySelectorAll('[data-lot]').forEach((el) => el.classList.toggle('on', lots.includes(el.dataset.lot)));
  const edges = figure.querySelector('.edges');
  edges.append(edges.querySelector('.on'));
  answer.textContent = button.dataset.text;
}));

if ('IntersectionObserver' in window && !calm) {
  // The payroll bar shrinks once, when it is first seen.
  const bars = document.getElementById('bars');
  bars.classList.add('wait');
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    bars.classList.remove('wait');
    observer.disconnect();
  }, { threshold: 0.6 }).observe(bars);

  // The debate recording plays only while it is on screen, unless the visitor paused it.
  const video = document.querySelector('.debate video');
  let pausedByPage = true;
  let stopped = false;
  video.addEventListener('pause', () => { if (!pausedByPage) stopped = true; });
  video.addEventListener('play', () => { stopped = false; pausedByPage = false; });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !stopped) video.play().catch(() => {});
    else if (!entry.isIntersecting && !video.paused) { pausedByPage = true; video.pause(); }
  }, { threshold: 0.5 }).observe(video);
}
