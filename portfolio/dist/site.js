const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');

// The desk: pick a task, or describe one, and watch it being automated.
const auto = JSON.parse(document.getElementById('tasks').textContent);
const tabs = [...document.querySelectorAll('.tabs button')];
const steps = [...document.querySelectorAll('.steps li')];
const result = document.querySelector('.result');
const miss = document.querySelector('.miss');
const finished = new Set();
let scene = null;
let timers = [];
function run(index) {
  const task = auto.tasks[index];
  timers.forEach(clearTimeout);
  miss.textContent = '';
  tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === index));
  document.querySelector('.spotted mark').textContent = task.name;
  const link = document.createElement('a');
  link.href = task.to;
  link.textContent = auto.go;
  const text = document.createElement('strong');
  finished.add(index);
  text.textContent = finished.size === tabs.length ? `${task.result} ${auto.allDone}` : task.result;
  const end = () => result.replaceChildren(text, ' ', link);
  steps.forEach((li, i) => { li.textContent = task.steps[i]; li.classList.toggle('todo', Boolean(scene) && !calm); });
  scene?.run(index);
  if (!scene || calm) { end(); return; }
  result.replaceChildren();
  // Marked, through the gate, on the pile.
  timers = [450, 1500, 2900].map((ms, i) => setTimeout(() => steps[i].classList.remove('todo'), ms));
  timers.push(setTimeout(end, 3000));
}
tabs.forEach((button, i) => button.addEventListener('click', () => run(i)));

const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
document.querySelector('.ask').addEventListener('submit', (event) => {
  event.preventDefault();
  const asked = document.getElementById('task').value.trim();
  const said = plain(asked).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (!said.length) return;
  const scores = auto.tasks.map((task) => said.filter((w) => task.words.split(' ').some((k) => w.startsWith(k) || (w.length > 3 && k.startsWith(w)))).length);
  const best = Math.max(...scores);
  if (best) {
    const found = scores.indexOf(best);
    run(found);
    // On a phone the desk is above the form: close the keyboard and go back up to watch.
    if (tabs[found].getBoundingClientRect().top < 200) {
      document.activeElement.blur();
      tabs[found].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }
    return;
  }
  const mail = document.createElement('a');
  mail.href = `mailto:${auto.email}?subject=${encodeURIComponent(auto.subject)}&body=${encodeURIComponent(asked)}`;
  mail.textContent = auto.missLink;
  miss.replaceChildren(auto.miss, ' ', mail);
});

// The 3D comes after everything else, so the text never waits for it.
// Data-saver visitors and very small phones keep the portrait.
const canvas = document.querySelector('.scene');
const portrait = document.querySelector('.portrait');
async function open3d() {
  if (navigator.connection?.saveData || (navigator.deviceMemory || 4) < 2 || !window.WebGLRenderingContext) return;
  const { start } = await import(new URL(canvas.dataset.scene, document.baseURI));
  await Promise.all([portrait.decode(), document.fonts.load('700 20px Archivo')]);
  const close = () => { scene = null; root.classList.remove('live'); };
  const started = start({ canvas, stage: document.querySelector('.stage'), portrait, buttons: tabs, words: auto.sheets, calm, onFail: close });
  if (!started) return;
  scene = started;
  root.classList.add('live');
  // The first task runs by itself once, unless the visitor has already picked one.
  if (calm) scene.run(0);
  else timers.push(setTimeout(() => { if (!finished.size) run(0); }, 1300));
  dispatchEvent(new CustomEvent('scene', { detail: scene }));
}
const begin = () => (window.requestIdleCallback || setTimeout)(() => open3d().catch(() => root.classList.remove('live')));
if (document.readyState === 'complete') begin(); else addEventListener('load', begin);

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
