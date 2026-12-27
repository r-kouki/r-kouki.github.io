import fs from 'node:fs';
import crypto from 'node:crypto';
import { site, copy } from './content.mjs';

const out = new URL('./dist/', import.meta.url);
const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(new URL(file, out))).digest('hex').slice(0, 8);
const versions = { css: hash('site.css'), js: hash('site.js'), scene: hash('scene.js') };
const pageUrl = { fr: site.url, en: `${site.url}en/` };

// Which raw batches and which version each training selection in the example comes from.
const LOTS = ['A', 'B', 'C', 'D', 'E'];
const SELECTIONS = [
  { version: 1, lots: [0, 1] },
  { version: 2, lots: [1, 2, 3] },
  { version: 3, lots: [0, 2, 4] },
];
const DEFAULT_SELECTION = 1;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// French spacing: no line break before : ; ? ! % or inside « ».
const frenchSpaces = (html) => html.replace(/ ([:;?!%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const joinLots = (t, lots) => {
  const names = lots.map((i) => LOTS[i]);
  return names.slice(0, -1).join(', ') + t.lineage.and + names.at(-1);
};

function lineage(t) {
  const lotY = (i) => 48 + i * 56;
  const versionY = (i) => 76 + i * 84;
  const curve = (x1, y1, x2, y2) => `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
  const on = (i) => (i === DEFAULT_SELECTION ? ' class="on"' : '');
  const paths = SELECTIONS.map((s, i) => `<g data-s="${i}"${on(i)}>${s.lots.map((l) => `<path pathLength="1" d="${curve(72, lotY(l), 158, versionY(i))}"/>`).join('')}<path pathLength="1" d="${curve(206, versionY(i), 292, versionY(i))}"/></g>`);
  // The chosen path is drawn last so it sits on top.
  paths.push(...paths.splice(DEFAULT_SELECTION, 1));
  const used = SELECTIONS[DEFAULT_SELECTION].lots;
  const node = (x, y, w, label, attrs) => `<g ${attrs}><rect x="${x}" y="${y - 17}" width="${w}" height="34" rx="6"/><text x="${x + w / 2}" y="${y + 5}">${label}</text></g>`;
  const l = t.lineage;
  const sentences = SELECTIONS.map((s, i) => l.sentence(i + 1, s.version, joinLots(t, s.lots)));
  return `<figure class="lineage" id="lineage"><h4>${l.title}</h4>
<p id="pick-hint">${l.hint}</p>
<div class="pick" role="group" aria-labelledby="pick-hint">${SELECTIONS.map((_, i) => `<button type="button" data-pick="${i}" aria-pressed="${i === DEFAULT_SELECTION}" data-lots="${SELECTIONS[i].lots.join(' ')}" data-text="${esc(sentences[i])}">${l.button} ${i + 1}</button>`).join('')}</div>
<svg viewBox="0 0 364 306" aria-hidden="true"><g class="edges">${paths.join('')}</g>${LOTS.map((n, i) => node(2, lotY(i), 70, `${l.lot} ${n}`, `class="node${used.includes(i) ? ' on' : ''}" data-lot="${i}"`)).join('')}${SELECTIONS.map((s, i) => node(158, versionY(i), 48, `v${s.version}`, `class="node${i === DEFAULT_SELECTION ? ' on' : ''}" data-s="${i}"`)).join('')}${SELECTIONS.map((_, i) => node(292, versionY(i), 70, `${l.columns[2].slice(0, 3)}. ${i + 1}`, `class="node${i === DEFAULT_SELECTION ? ' on' : ''}" data-s="${i}"`)).join('')}<g class="cols"><text x="37" y="16">${l.columns[0]}</text><text x="182" y="16">${l.columns[1]}</text><text x="327" y="16">${l.columns[2]}</text></g></svg>
<p class="answer" aria-live="polite">${sentences[DEFAULT_SELECTION]}</p><figcaption>${l.note}</figcaption></figure>`;
}

// The desk under the opening scene. It works on its own: the 3D is loaded later, and only where it can run.
function desk(t, base) {
  const a = t.auto;
  const first = a.tasks[0];
  const data = JSON.stringify({ ...a, tasks: a.tasks, email: site.email }).replace(/</g, '\\u003c');
  return `<div class="desk"><div class="wrap desk-grid">
<div class="run"><div class="tabs" role="group" aria-label="${a.pick}">${a.tasks.map((k, i) => `<button type="button" aria-pressed="${i === 0}">${k.button}</button>`).join('')}</div>
<p class="spotted">${a.spotted}${t === copy.fr ? ' :' : ':'} <mark>${first.name}</mark></p>
<ol class="steps">${first.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
<p class="result" aria-live="polite"><strong>${first.result}</strong> <a href="${first.to}">${a.go}</a></p></div>
<form class="ask"><label for="task">${a.ask}</label><div><input id="task" type="text" autocomplete="off" maxlength="120" placeholder="${esc(a.example)}"><button type="submit">${a.find}</button></div>
<p class="miss" role="status"></p><p class="note">${a.note}</p></form>
</div></div>
<script type="application/json" id="tasks">${data}</script>`;
}

const jobTitle = (c) => `<p class="who"><strong>${c.who}</strong> <span>${c.role}</span> <span>${c.when}</span></p><h3>${c.title}</h3>`;
const jobHead = (c) => `${jobTitle(c)}<p>${c.text}</p>`;
const tools = (t, list) => `<p class="tools"><span>${t.toolsLabel}</span> ${list}</p>`;
const timeline = (rows) => `<ol>${rows.map(([when, what, where, note]) => `<li><span class="when">${when}</span><strong>${what}</strong><span>${where}</span>${note ? `<span>${note}</span>` : ''}</li>`).join('')}</ol>`;

function structuredData(lang, t) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: pageUrl[lang],
    inLanguage: lang,
    mainEntity: {
      '@type': 'Person',
      name: site.name,
      jobTitle: lang === 'fr' ? 'Ingénieur IA et MLOps' : 'AI and MLOps engineer',
      description: t.description,
      url: site.url,
      image: `${site.url}assets/partage-${lang}.jpg`,
      address: { '@type': 'PostalAddress', addressCountry: 'TN' },
      sameAs: [site.linkedin, site.github],
      alumniOf: t.schools.slice(0, 2).map(([, , school]) => ({ '@type': 'CollegeOrUniversity', name: school.split(',')[0] })),
      knowsLanguage: ['fr', 'en', 'ar', 'de'],
      knowsAbout: ['MLOps', 'Machine learning', 'Large language models', 'Retrieval-augmented generation', 'Python'],
    },
  }).replace(/</g, '\\u003c');
}

function page(lang) {
  const t = copy[lang];
  const base = lang === 'fr' ? '' : '../';
  const other = lang === 'fr' ? 'en' : 'fr';
  const otherHref = lang === 'fr' ? 'en/index.html' : '../index.html';
  const share = `${site.url}assets/partage-${lang}.jpg`;
  const d = t.debate;
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${esc(t.description)}">
<link rel="canonical" href="${pageUrl[lang]}">
<link rel="alternate" hreflang="fr" href="${pageUrl.fr}">
<link rel="alternate" hreflang="en" href="${pageUrl.en}">
<link rel="alternate" hreflang="x-default" href="${pageUrl.en}">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.description)}">
<meta property="og:url" content="${pageUrl[lang]}">
<meta property="og:locale" content="${lang === 'fr' ? 'fr_FR' : 'en_GB'}">
<meta property="og:image" content="${share}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#124e9f">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${base}assets/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}site.css?v=${versions.css}">
<script type="application/ld+json">${structuredData(lang, t)}</script>
<script defer src="${base}site.js?v=${versions.js}"></script>
</head>
<body id="top">
<a class="skip" href="#main">${t.skip}</a>
<div class="blue hero">
<canvas class="scene" aria-hidden="true" data-scene="${base}scene.js?v=${versions.scene}"></canvas>
<header class="wrap bar">
<nav aria-label="${t.navLabel}">${t.nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}</nav>
<div class="bar-end"><a href="${otherHref}" lang="${other}" hreflang="${other}">${t.otherLang}</a><a href="${base}${site.cv[lang]}">${t.cv}</a></div>
</header>
<div class="wrap hero-grid">
<div class="hero-text"><h1>${site.name.split(' ').map((w) => `<span>${w}</span>`).join(' ')}</h1>
<p class="lede">${t.lede}</p>
<p class="actions"><a class="button" href="mailto:${site.email}">${t.write}</a><a href="${site.linkedin}">LinkedIn</a><a href="${site.github}">GitHub</a></p></div>
<div class="stage"><img class="portrait" src="${base}assets/portrait.webp" srcset="${base}assets/portrait-s.webp 354w, ${base}assets/portrait.webp 572w" sizes="(max-width:760px) 260px, 420px" width="572" height="965" alt="${t.portraitAlt}" fetchpriority="high"></div>
</div>
${desk(t, base)}
</div>
<main id="main">
<dl class="wrap facts">${t.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>

<section class="wrap" id="work"><h2>${t.workTitle}</h2>
<article class="job" id="anavid"><div class="job-text">${jobHead(t.anavid)}<ul>${t.anavid.items.map((i) => `<li>${i}</li>`).join('')}</ul>${tools(t, t.anavid.tools)}</div>${lineage(t)}</article>
<article class="job flip" id="ds-informatique"><div class="job-text">${jobHead(t.ds)}${tools(t, t.ds.tools)}</div>
<figure class="bars" id="bars"><h4>${t.ds.chartTitle}</h4><dl><div><dt>${t.ds.before}</dt><dd><i></i><b>100</b></dd></div><div class="after"><dt>${t.ds.after}</dt><dd><i></i><b>15</b></dd></div></dl><figcaption>${t.ds.chartNote}</figcaption></figure></article>
<article class="job solo" id="kouki-software"><div class="job-text"><div>${jobTitle(t.ks)}</div><div><p>${t.ks.text}</p>${tools(t, t.ks.tools)}</div></div></article>
<div class="building" id="kouki-software-projects"><h3>${t.building.title}</h3><ul>${t.building.items.map((b) => `<li><div><h4>${b.name}</h4><p class="status">${b.status}</p></div><div><p>${b.text}</p>${b.tools ? tools(t, b.tools) : ''}</div></li>`).join('')}</ul></div>
</section>

<section class="code" id="code"><div class="wrap"><h2>${t.codeTitle}</h2>
<article class="debate"><figure><video src="${base}assets/debate.mp4" poster="${base}assets/debate.webp" width="900" height="594" muted loop playsinline controls preload="none" aria-label="${esc(d.videoLabel)}"></video><figcaption>${d.caption}</figcaption></figure>
<div><h3>${d.title}</h3><p>${d.text}</p><p>${d.text2}</p>${tools(t, d.tools)}<p><a class="see" href="${d.url}" aria-label="${esc(t.see(d.title))}">${t.seeShort}</a></p></div></article>
<ul class="projects">${t.projects.map((p) => `<li><h3>${p.name}</h3><p>${p.text}</p>${tools(t, p.tools)}${p.url ? `<p><a class="see" href="${p.url}" aria-label="${esc(t.see(p.name))}">${t.seeShort}</a></p>` : ''}</li>`).join('')}</ul>
<p class="all"><a class="see" href="${site.github}?tab=repositories">${t.allCode}</a></p></div></section>

<section class="wrap" id="experience"><h2>${t.pathTitle}</h2>
<div class="path"><div><h3>${t.jobsTitle}</h3>${timeline(t.jobs)}</div><div><h3>${t.schoolsTitle}</h3>${timeline(t.schools)}</div></div>
<div class="path"><div><h3>${t.certTitle}</h3><p>${t.certNote}</p><ul class="certs">${t.certificates.map(([n, u]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div><div><h3>${t.alsoTitle}</h3><p>${t.also}</p></div></div></section>
</main>
<footer class="blue" id="contact"><div class="wrap"><h2>${t.endTitle}</h2>
<p class="mail"><a href="mailto:${site.email}">${site.email}</a></p>
<p class="actions"><a href="${site.linkedin}">LinkedIn</a><a href="${site.github}">GitHub</a><a href="${base}${site.cv[lang]}">${t.cv}</a><a href="#top">${t.top}</a></p></div></footer>
</body>
</html>
`;
  return lang === 'fr' ? frenchSpaces(html) : html;
}

fs.mkdirSync(new URL('en/', out), { recursive: true });
fs.writeFileSync(new URL('index.html', out), page('fr'));
fs.writeFileSync(new URL('en/index.html', out), page('en'));
fs.writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`);
const alternates = ['fr', 'en'].map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl[l]}"/>`).join('');
fs.writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${['fr', 'en'].map((l) => `<url><loc>${pageUrl[l]}</loc>${alternates}</url>`).join('\n')}\n</urlset>\n`);
console.log('Built French and English portfolio pages.');
