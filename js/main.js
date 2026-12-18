// Builds the sidebar section links, the galleries (index.html, genre.html) and the lightbox from images/photos.json.
// Removing an entry from images/photos.json removes that photo from the site. Photos keep their order in that file.
// The homepage shows only photos with "featured": true (or the whole genre if none are marked);
// genre.html?g=<folder> shows every photo of that genre.

const SECTIONS = [
  'portrait-photography',
  'landscape-photography',
  'nature-and-wildlife',
  'travel-and-street-photography',
  'macro-photography',
  'night-photography',
  'product-photography',
  'event-photography',
  'film-scans',
];

// Projects on projects.html: photo folder -> page title and short sidebar name. Add a line here to add a project.
const PROJECTS = {
  'brochure-portraits': { title: 'Class of 2027 Brochure', nav: 'Brochure' },
  'cults3d-product-photos': { title: 'Cults3D Product Photos', nav: 'Cults3D' },
};

// Sliders on before-after.html, in order. Each needs <file>-original.webp and <file>-edited.webp in images/comparing-pics/,
// same size and lined up. Wide (3:2) unless "shape" says
// "tall" (2:3, two in a row sit side by side), "portrait" (4:5) or "square".
const COMPARE = [
  { file: 'dsc08171', alt: 'Four skateboarders at a skatepark' },
  { file: 'dsc05041', alt: 'Three stunt riders on motorcycles with their back wheels in the air' },
  { file: 'dsc04754', alt: 'Glowing Red Rhino sign on a building at night' },
  { file: 'dsc04697', alt: 'Friends around a restaurant table at night', shape: 'square' },
  { file: 'dsc03525', alt: 'Red roses', shape: 'portrait' },
  { file: 'dsc03283', alt: 'Domed stone tomb behind a tree', shape: 'tall' },
  { file: 'dsc03357', alt: 'Green dome rising above trees', shape: 'tall' },
  { file: 'dsc03362', alt: 'White domed building under a cloudy sky' },
  { file: 'dsc03249', alt: 'Stone building on a hilltop in front of a large cloud' },
];

// Optional one-line note shown under a section heading (may contain HTML).
const NOTES = {
  'brochure-portraits': 'I photographed, colour-graded and edited the portraits and group photos for the Class of 2027 brochure of the M.Tech in Product Design &amp; Management, IIIT Hyderabad. <a href="https://drive.google.com/file/d/1DD0JFZetesNr4TX-wydBR9-LIlzb6bLq/view?usp=sharing" target="_blank" rel="noopener">Open the brochure (PDF)</a>',
  'cults3d-product-photos': 'I designed, 3D-printed and photographed these models for my shop on Cults3D. <a href="https://cults3d.com/en/users/devanshdhaked/3d-models" target="_blank" rel="noopener">See all my models on Cults3D</a>',
  'film-scans': 'Scanned from Kodak colour negatives, then inverted and colour-corrected in Lightroom.',
};

const SMALL_WORDS = new Set(['and', 'of', 'the', 'in']);
const label = (slug) =>
  PROJECTS[slug]?.title || slug.split('-').map((w, i) => (i && SMALL_WORDS.has(w) ? w : w[0].toUpperCase() + w.slice(1))).join(' ');

const CAMERA_NAMES = {
  'SONY ILCE-6700': 'Sony a6700',
  'SONY ILCE-6000': 'Sony a6000',
  'SONY ILCE-7M3': 'Sony a7 III',
};
const LENS_NAMES = {
  '24-70mm F2.8 DG DN | Art 019': 'Sigma 24-70mm F2.8 DG DN Art',
  'E PZ 16-50mm F3.5-5.6 OSS': 'Sony E PZ 16-50mm F3.5-5.6 OSS',
};

const isIndex = document.body.dataset.page === 'index';

/* ---------- Sidebar ---------- */
const navList = document.getElementById('section-nav');
const base = isIndex ? '' : 'index.html';
navList.insertAdjacentHTML(
  'beforeend',
  SECTIONS.map((s) => `<li><a href="${base}#${s}" data-section="${s}">${label(s)}</a></li>`).join('')
);
// Each project, indented under the "Projects" link.
document.querySelector('.nav a[href="projects.html"]').insertAdjacentHTML('afterend',
  `<ul class="nav-sub">${Object.entries(PROJECTS).map(([f, p]) =>
    `<li><a href="projects.html#${f}" data-section="${f}">${p.nav}</a></li>`).join('')}</ul>`);

const nav = document.getElementById('nav');
const menuBtn = document.querySelector('.menu-btn');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
  document.body.classList.toggle('no-scroll', open);
};
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

/* ---------- Back to top (shows after one screen of scrolling) ---------- */
const toTop = document.querySelector('.to-top');
if (toTop) {
  const onScroll = () => toTop.classList.toggle('show', scrollY > innerHeight);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', (e) => {
    e.preventDefault();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', location.pathname);
  });
}

/* ---------- Galleries ---------- */
if (isIndex) buildGalleries();
if (document.body.dataset.page === 'genre') buildGenrePage();
if (document.body.dataset.page === 'projects') buildProjects();
if (document.body.dataset.page === 'compare') COMPARE.forEach((c) => addCompare(document.getElementById('compare'), c));

// Loads photos.json grouped by folder, or shows an error in `box` and returns null.
async function loadPhotos(box) {
  try {
    const photos = await (await fetch('images/photos.json')).json();
    const bySection = {};
    for (const p of photos) (bySection[p.src.split('/')[1]] ||= []).push(p);
    return bySection;
  } catch (err) {
    box.innerHTML = '<p class="status">Photos could not be loaded. Please refresh the page.</p>';
    console.error(err);
    return null;
  }
}

// Fills `gallery` with tiles; the lightbox steps through exactly this list.
function renderGallery(gallery, list, folder) {
  list.forEach((p, i) => gallery.appendChild(tile(p, folder, list, i)));
}

// Heading, note, featured photos and a "View all" tile for one folder (homepage and projects page).
function addSection(main, folder, all, titleClass) {
  const featured = all.filter((p) => p.featured);
  const shown = featured.length ? featured : all;
  const section = document.createElement('section');
  section.className = 'gallery-section';
  section.id = folder;
  const note = NOTES[folder] ? `<p class="section-note">${NOTES[folder]}</p>` : '';
  section.innerHTML = `<h2 class="${titleClass}">${label(folder)}</h2>${note}<div class="gallery"></div>`;
  const gallery = section.querySelector('.gallery');
  renderGallery(gallery, shown, folder);
  if (all.length > shown.length) {
    const preview = all.find((p) => !shown.includes(p));
    const more = navTile(`genre.html?g=${folder}`, preview, '+ View all', `${all.length} photos &rarr;`,
      `View all ${all.length} ${label(folder)} photos`);
    more.addEventListener('click', () => sessionStorage.setItem('homeScroll', String(scrollY))); // resume point
    gallery.appendChild(more);
  }
  main.appendChild(section);
}

// Original and edited versions of one photo, stacked, with a bar to drag between them.
// The range input is for keyboard and screen readers; mouse and touch are handled on the whole photo.
function addCompare(main, { file, alt, shape = 'wide' }) {
  const [w, h] = { wide: [2000, 1333], tall: [1333, 2000], portrait: [1600, 2000], square: [1500, 1500] }[shape];
  const size = `width="${w}" height="${h}" loading="lazy" decoding="async"`;
  const box = document.createElement('div');
  box.className = `compare ${shape}`;
  box.innerHTML = `<img src="images/comparing-pics/${file}-edited.webp" ${size} alt="${alt}, edited photo">
    <span class="compare-tag">Edited</span>
    <div class="compare-original">
      <img src="images/comparing-pics/${file}-original.webp" ${size} alt="The same photo, unedited">
      <span class="compare-tag">Original</span>
    </div>
    <span class="compare-bar"></span>
    <input type="range" min="0" max="100" value="50" aria-label="${alt}: percentage of the original photo shown">`;
  const range = box.querySelector('input');
  const update = () => box.style.setProperty('--pos', `${range.value}%`);
  const drag = (e) => {
    const r = box.getBoundingClientRect();
    range.value = ((e.clientX - r.left) / r.width) * 100;
    update();
  };
  range.step = 'any'; // smooth dragging
  range.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key];
    if (!move) return;
    e.preventDefault();
    range.value = Number(range.value) + move;
    update();
  });
  range.addEventListener('input', update);
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    box.setPointerCapture(e.pointerId);
    drag(e);
  });
  box.addEventListener('pointermove', (e) => { if (box.hasPointerCapture(e.pointerId)) drag(e); });
  main.appendChild(box);
}

async function buildGalleries() {
  const main = document.getElementById('galleries');
  const bySection = await loadPhotos(main);
  if (!bySection) return;
  // Folders not listed in SECTIONS (except personal-pic and projects) still show, at the end, so no photo is ever hidden.
  const order = [...SECTIONS, ...Object.keys(bySection).filter((f) => !SECTIONS.includes(f) && !(f in PROJECTS) && f !== 'personal-pic')];

  for (const folder of order) {
    const all = bySection[folder];
    if (!all) continue;
    addSection(main, folder, all, 'section-title');
  }
  restoreScroll();
  watchSections();
}

// Coming back from a genre page: return to the exact spot the visitor left, else to the #section in the URL.
// Needed because the galleries are built after the page loads, so the browser cannot jump there itself.
function restoreScroll() {
  const saved = sessionStorage.getItem('homeScroll');
  sessionStorage.removeItem('homeScroll');
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (saved !== null && target) scrollTo({ top: Number(saved), behavior: 'instant' });
  else if (target) target.scrollIntoView({ behavior: 'instant' });
}

// Square link tile at the end of a gallery, over a dimmed preview photo:
// "View all" on the homepage, "Back to portfolio" on a genre page.
function navTile(href, preview, title, sub, aria) {
  const a = document.createElement('a');
  a.className = 'tile more-tile';
  a.href = href;
  a.style.setProperty('--r', '1');
  a.style.setProperty('--ar', '1 / 1');
  a.innerHTML = `<img src="${preview.src.replace(/^images\//, 'images/thumbs/')}" alt="" loading="lazy" decoding="async">`
    + `<span class="more-label"><strong>${title}</strong>${sub}</span>`;
  a.setAttribute('aria-label', aria);
  return a;
}

async function buildProjects() {
  const main = document.getElementById('projects');
  const bySection = await loadPhotos(main);
  if (!bySection) return;
  for (const folder of Object.keys(PROJECTS)) {
    if (bySection[folder]) addSection(main, folder, bySection[folder], 'project-title');
  }
  restoreScroll();
}

async function buildGenrePage() {
  const box = document.getElementById('genre-gallery');
  const bySection = await loadPhotos(box);
  if (!bySection) return;
  const folder = new URLSearchParams(location.search).get('g');
  const list = folder !== 'personal-pic' && bySection[folder];
  if (!list) {
    box.innerHTML = '<p class="status">This gallery does not exist. <a href="index.html">Back to the portfolio</a>.</p>';
    return;
  }
  const name = label(folder);
  document.title = `${name} | Devansh Singh | Photography`;
  document.getElementById('genre-title').textContent = name;
  document.getElementById('genre-count').textContent = `${list.length} photos`;
  document.getElementById('genre-note').innerHTML = NOTES[folder] || '';
  const isProject = folder in PROJECTS;
  const home = `${isProject ? 'projects' : 'index'}.html#${folder}`;
  const backText = `Back to ${isProject ? 'projects' : 'portfolio'}`;
  const back = document.querySelector('.back-link');
  back.href = home;
  back.innerHTML = `&larr; ${backText}`;
  const canonical = document.querySelector('link[rel=canonical]');
  canonical.href = new URL(`genre.html?g=${folder}`, canonical.href).href;
  document.querySelectorAll('.nav a[data-section]').forEach((a) => a.classList.toggle('active', a.dataset.section === folder));
  renderGallery(box, list, folder);
  const preview = list.find((p) => p.featured) || list[0];
  box.appendChild(navTile(home, preview, backText, '&larr; where you left off',
    `${backText}, where you left off`));
}

function tile(p, folder, list, index) {
  const a = document.createElement('a');
  a.className = 'tile';
  a.href = p.src;
  const r = p.width / p.height;
  a.style.setProperty('--r', r.toFixed(4));
  a.style.setProperty('--ar', `${p.width} / ${p.height}`);
  const img = document.createElement('img');
  // Gallery shows the small preview (made by tools/make_thumbs.py); falls back to the full image if missing.
  img.src = p.src.replace(/^images\//, 'images/thumbs/');
  img.addEventListener('error', () => { if (img.src !== new URL(p.src, location.href).href) img.src = p.src; }, { once: true });
  img.width = p.width;
  img.height = p.height;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = p.alt || [`${label(folder)} photo`, [p.focal, p.aperture].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const show = () => img.classList.add('loaded');
  img.complete ? show() : img.addEventListener('load', show, { once: true });
  img.addEventListener('error', show, { once: true });
  a.appendChild(img);
  a.addEventListener('click', (e) => { e.preventDefault(); openLightbox(list, index, a); });
  return a;
}

/* ---------- Active section highlight ---------- */
function watchSections() {
  const links = [...document.querySelectorAll('#section-nav a')];
  const targets = links.map((l) => document.getElementById(l.hash.slice(1))).filter(Boolean);
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((l) => l.classList.toggle('active', l.hash === `#${e.target.id}`));
      }
    },
    { rootMargin: '-35% 0px -60% 0px' }
  );
  targets.forEach((t) => io.observe(t));
}

/* ---------- Lightbox ---------- */
const lb = document.getElementById('lightbox');
const lbImg = lb && lb.querySelector('.lb-img');
const lbMeta = lb && lb.querySelector('.lb-meta');
const lbExif = lb && lb.querySelector('.lb-exif');
let lbList = [], lbIndex = 0, lbTrigger = null;

function caption(p) {
  const camera = p.camera && (CAMERA_NAMES[p.camera] || p.camera);
  const lens = p.lens && (LENS_NAMES[p.lens] || p.lens);
  return [camera, lens, p.focal, p.aperture, p.shutter, p.iso && `ISO ${p.iso}`].filter(Boolean).join(', ');
}

function show(i) {
  lbIndex = (i + lbList.length) % lbList.length;
  const p = lbList[lbIndex];
  lbImg.src = p.src;
  lbImg.alt = p.alt || `Photo ${lbIndex + 1} of ${lbList.length}`;
  // Optional "title" in photos.json (a known place or occasion) shows first; leave it out when unknown.
  const meta = [p.title, label(p.src.split('/')[1]), `${lbIndex + 1} / ${lbList.length}`].filter(Boolean).join(' · ');
  lbMeta.textContent = meta;
  lbExif.textContent = caption(p);
  // Preload neighbours so arrows feel instant.
  [lbIndex - 1, lbIndex + 1].forEach((n) => { new Image().src = lbList[(n + lbList.length) % lbList.length].src; });
}

function openLightbox(list, index, trigger) {
  lbList = list;
  lbTrigger = trigger;
  show(index);
  document.body.classList.add('no-scroll');
  lb.showModal();
}

if (lb) {
  lb.addEventListener('close', () => {
    document.body.classList.remove('no-scroll');
    lbImg.removeAttribute('src');
    if (lbTrigger) lbTrigger.focus();
  });
  lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
  lb.querySelector('.lb-prev').addEventListener('click', () => show(lbIndex - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(lbIndex + 1));
  let swipedAt = 0;
  lb.addEventListener('click', (e) => {
    if (Date.now() - swipedAt < 500) return; // the tap that ends a swipe is not a "click outside"
    if (e.target === lb || e.target.classList.contains('lb-stage')) lb.close();
  });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(lbIndex - 1);
    else if (e.key === 'ArrowRight') show(lbIndex + 1);
  });
  let startX = null;
  lb.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) { show(lbIndex + (dx < 0 ? 1 : -1)); swipedAt = Date.now(); }
    startX = null;
  });
}
