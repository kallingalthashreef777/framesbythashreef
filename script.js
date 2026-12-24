const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Videos (edit this list to add or remove films) ----------
   films = landscape videos, reels = vertical videos.
   Every video also needs a cover picture: images/thumbs/<video ID>.jpg */
const WORK = [
  { name: 'TVC', desc: 'Television commercials.',
    icon: 'images/icon-tvc.jpg',
    films: '6GkTwWIGnJs SGwVwvi7tqs QqEKAYCNrFs CM2vWiU_eC5 T-_vzWArWSf 5j_NhqRb5ng KVZ2PCY7VJE F6_bXxK88-k 6Y9NUEmiZ8R 24H4GzTV-qs 7w_w3bQ3IpK 4P-V5VwUNZc HGUCDNipgu8',
    reels: 'T-JhBg2biaE LAYZBeEkCC2 NgoPmNqqvP- 4K-fafRqN2z' },
  { name: 'Events', desc: 'Live events.',
    icon: 'images/icon-events.jpg',
    films: 'BepwwgwxzDn MSQbxXduZQ6 GZkiNQSzv8G',
    reels: 'LFCJqYqyhGK 7qtcvkNMWFj 4eCgfDGgb6i 9UXy9nFZCJA EEvjmTQ2NV- CeqXGzRBLr4 IzrUzzpgac_ R7ZMewjqucD 3H3miwgg-_Y DfShYA7Sgh_ DRwvuaztHXg DL9vz4pi3jK FHHjcmYa47V 5eejhrbniPx' },
  { name: 'Corporate', desc: 'Corporate films.',
    icon: 'images/icon-corporate.jpg',
    films: '534H5mzV68d 7zPI49AJPIX UYmVbzWfBxz 2gcbfLHB2PH IXZALzNEeLR',
    reels: '' },
  { name: 'Social', desc: 'Social media reels.',
    icon: 'images/icon-social.jpg',
    films: '',
    reels: '2h9rNUH2m3V TYjhSGKWQzS V7mSxs-fUxU 6d7Wd7CGPIe 427xCW7x2Jg 5Xd3-uGx-jr JijYadCEiQM 3xVFbUAQm5r B6pM8cDDmmp 2nM5Fzj3rGw BYRhfUgbHdZ S4643jvqUGd' },
].map(w => {
  const RATIO = { '6Y9NUEmiZ8R': 4 / 3 };       // videos that are not 16:9 or 9:16
  const list = (ids, ratio) => ids.split(' ').filter(Boolean).map(id => ({ id, ratio: RATIO[id] || ratio }));
  const wide = list(w.films, 16 / 9), tall = list(w.reels, 9 / 16);
  // spread the landscape films evenly between the vertical reels
  const place = group => group.map((v, i) => [(i + 0.5) / group.length, v]);
  const videos = [...place(wide), ...place(tall)].sort((a, b) => a[0] - b[0]).map(p => p[1]);
  return { ...w, videos };
});

const art = w => `<svg viewBox="640 240 640 600" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image width="1916" height="1080" href="${w.icon}"/></svg>`;

/* ---------- Work cards + video panel ---------- */
const frames = $('.frames');
const modal = $('.modal');
let opener = null;

WORK.forEach(w => {
  const li = document.createElement('li');
  li.className = 'reveal';
  li.innerHTML = `<button type="button"><span class="arch frame-art">${art(w)}</span><strong>${w.name}</strong><small>${w.videos.length} videos</small></button>`;
  $('button', li).addEventListener('click', e => openModal(w, e.currentTarget));
  frames.append(li);
});

/* equal-height rows: each row fills the full width, nothing is cropped */
const gallery = $('.videos');
let work = null, galleryWidth = 0;

function buildRows() {
  galleryWidth = gallery.clientWidth;
  const narrow = galleryWidth < 600;
  const list = work.videos, gap = 8, target = narrow ? 200 : 270;
  const height = (a, b) => (galleryWidth - gap * (b - a - 1)) / list.slice(a, b).reduce((sum, v) => sum + v.ratio, 0);
  // choose the row breaks that keep every row closest to the target height
  const best = [0], cut = [0];
  for (let b = 1; b <= list.length; b++) {
    best[b] = Infinity;
    for (let a = 0; a < b; a++) {
      const h = height(a, b);
      // on phones a too-short row means tiny thumbnails, so it costs more than a tall one
      const cost = best[a] + Math.log(h / target) ** 2 * (narrow && h < target * 0.9 ? 3 : 1);
      if (cost < best[b]) { best[b] = cost; cut[b] = a; }
    }
  }
  const rows = [];
  for (let b = list.length; b > 0; b = cut[b]) rows.unshift([cut[b], b]);
  gallery.innerHTML = rows.map(([a, b]) => `<div class="row">${list.slice(a, b).map((v, j) =>
    `<button type="button" class="thumb" data-i="${a + j}" style="flex:${v.ratio * 10} 1 0;aspect-ratio:${v.ratio}" aria-label="Play ${work.name} video ${a + j + 1}">` +
    `<img src="images/thumbs/${v.id}.jpg" alt="" loading="lazy" onerror="this.remove()"><span>▶ ${String(a + j + 1).padStart(2, '0')}</span></button>`).join('')}</div>`).join('');
}

function openModal(w, from) {
  opener = from;
  work = w;
  $('.frame-art', modal).innerHTML = art(w);
  $('#modal-title').textContent = w.name;
  $('.modal-desc').textContent = w.desc;
  $('.tag-count').textContent = `${w.videos.length} videos`;
  modal.hidden = false;
  buildRows();                                   // needs the popup visible to measure it
  modal.scrollTop = 0;
  document.body.classList.add('locked');
  $('main').inert = true;
  $('.close').focus();
}
function closeModal() {
  if (modal.hidden) return;
  modal.hidden = true;
  gallery.innerHTML = '';
  document.body.classList.remove('locked');
  $('main').inert = false;
  opener?.focus({ preventScroll: true });
}

/* one video at a time, in its own shape */
const player = $('.player');
let current = 0;

function play(i) {
  const n = work.videos.length;
  current = (i + n) % n;
  const v = work.videos[current];
  $('.screen', player).innerHTML =
    `<iframe style="--r:${v.ratio}" title="${work.name} video ${current + 1}" allow="fullscreen; autoplay; encrypted-media; picture-in-picture" src="https://www-ccv.adobe.io/v1/player/ccv/${v.id}/embed?bgcolor=%230B0B0B&lazyLoading=true&api_key=BehancePro2View"></iframe>`;
  $('.count', player).textContent = `${work.name} ${current + 1} / ${n}`;
}
function openPlayer(i) {
  player.hidden = false;
  modal.inert = true;
  play(i);
  $('.player-close').focus();
}
function closePlayer() {
  player.hidden = true;
  $('.screen', player).innerHTML = '';
  modal.inert = false;
  $(`.thumb[data-i="${current}"]`, gallery)?.focus();
}

gallery.addEventListener('click', e => {
  const thumb = e.target.closest('.thumb');
  if (thumb) openPlayer(+thumb.dataset.i);
});
player.addEventListener('click', e => {
  if (e.target === player || e.target.closest('.player-close')) closePlayer();
  else if (e.target.closest('.prev')) play(current - 1);
  else if (e.target.closest('.next')) play(current + 1);
});
$('.close').addEventListener('click', closeModal);
addEventListener('keydown', e => {
  if (!player.hidden) {
    if (e.key === 'Escape') closePlayer();
    else if (e.key === 'ArrowLeft') play(current - 1);
    else if (e.key === 'ArrowRight') play(current + 1);
  } else if (e.key === 'Escape') closeModal();
});
addEventListener('resize', () => {
  if (!modal.hidden && gallery.clientWidth !== galleryWidth) buildRows();
});

/* ---------- Clients (edit this list to add or remove logos) ----------
   [name, file in images/clients/, shaded]. No file: the name is shown as text. */
const CLIENTS = [
  ['Emarat', 'emarat.svg'], ['Empower'], ['ENOC', 'enoc.svg'], ['Dubai Police', 'dubai-police.png'],
  ['Sharjah Police', 'sharjah-police.png'], ['Department of Culture and Tourism – Abu Dhabi', 'dct.png'],
  ['The Founder’s Office'], ['Zayed Authority for People of Determination', 'zayed.png'],
  ['flydubai', 'flydubai.svg'], ['Emirates', 'emirates.svg'], ['Commercial Bank of Dubai', 'cbd.svg', true],
  ['Dell', 'dell.svg'], ['Agthia', 'agthia.png'], ['Al Rostamani Group', 'rostamani.svg'], ['Wahl', 'wahl.png'],
  ['Pam Cargo', 'pam.svg'],
];

// redraw a colour logo as a white one: the further a pixel is from white, the more solid it becomes
function whiten(canvas, img, shaded) {
  const h = 120, w = Math.round(h * img.naturalWidth / img.naturalHeight);
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h), d = px.data;
  let ink = 0, pale = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) Math.min(d[i], d[i + 1], d[i + 2]) > 235 ? pale++ : ink++;
  const alreadyWhite = pale > ink * 4;
  for (let i = 0; i < d.length; i += 4) {
    // shaded keeps light and dark parts apart, for marks that are a solid coloured block
    const away = shaded ? Math.max(0, 1 - (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255)
      : 1 - Math.min(d[i], d[i + 1], d[i + 2]) / 255;
    if (!alreadyWhite) d[i + 3] *= Math.min(1, away * 1.7);
    d[i] = d[i + 1] = d[i + 2] = 236;
  }
  g.putImageData(px, 0, 0);
}

function logo([name, file, shaded], copy) {
  const el = document.createElement('div');
  el.className = 'logo';
  el.title = name;
  if (copy) el.setAttribute('aria-hidden', 'true');       // repeats only keep the loop seamless
  else { el.tabIndex = 0; el.setAttribute('role', 'img'); el.setAttribute('aria-label', name); }
  if (!file) { el.innerHTML = `<span class="name">${name}</span>`; return el; }
  const img = new Image(), canvas = document.createElement('canvas');
  img.alt = '';
  img.onload = () => whiten(canvas, img, shaded);
  img.src = `images/clients/${file}`;
  el.append(canvas, img);
  return el;
}

// each row is laid out four times so it stays filled on wide screens while it rolls
$$('.clients .track').forEach((track, row) => {
  const items = CLIENTS.slice(row * 8, row * 8 + 8);
  for (let n = 0; n < 4; n++) track.append(...items.map(c => logo(c, n > 0)));
});

/* ---------- Contact form: opens the visitor's mail app or WhatsApp ---------- */
$('.panel').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const name = f.get('name').trim(), msg = f.get('message').trim();
  const text = [msg, name && `— ${name}`].filter(Boolean).join('\n\n');
  if (e.submitter?.value === 'whatsapp') {
    open(`https://wa.me/971505448986?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  } else {
    const subject = name ? `Project enquiry from ${name}` : 'Project enquiry';
    location.href = `mailto:kallingalthashreef@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }
});

/* ---------- Warped glowing title ---------- */
const title = $('#title');
function drawTitle() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = Math.round(title.clientWidth * dpr), H = Math.round(title.clientHeight * dpr);
  if (!W || !H) return;
  title.width = W; title.height = H;
  const src = document.createElement('canvas');
  src.width = 2000; src.height = 600;
  const s = src.getContext('2d');
  s.font = '500px "Instrument Serif", Georgia, serif';
  s.fillStyle = '#CEE49F';
  s.textBaseline = 'alphabetic';
  const m = s.measureText('THASHREEF');
  const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
  src.width = Math.ceil(m.width) + 8; src.height = Math.ceil(asc + desc);
  s.font = '500px "Instrument Serif", Georgia, serif';
  s.fillStyle = '#CEE49F';
  s.fillText('THASHREEF', 4, asc);

  const c = title.getContext('2d');
  const pad = W * 0.03, span = W - pad * 2, step = 2;
  for (let x = 0; x < span; x += step) {
    const u = (x / span) * 2 - 1;                 // -1 … 1 across the word
    const top = H * (0.10 + 0.09 * u * u);
    const bottom = H * (0.66 + 0.27 * u * u);
    c.drawImage(src, (x / span) * src.width, 0, (step / span) * src.width, src.height,
      pad + x, top, step + 0.6, bottom - top);
  }
}

/* ---------- Character-art background that reshapes per section ---------- */
const bg = $('#bg');
const ctx = bg.getContext('2d');
const GLYPHS = '01+×†;:.·øx¦|';
const SHAPE_SIZE = 600;
let W = 0, H = 0, particles = [], shapeName = 'hero';
const cache = {};

const SHAPES = {
  hero(g) {   // film-set horizon with a doorway of light
    g.beginPath(); g.moveTo(0, 600); g.lineTo(0, 390);
    [[70, 350], [130, 420], [200, 470], [250, 540], [350, 540], [420, 470], [480, 430], [540, 370], [600, 330]].forEach(p => g.lineTo(...p));
    g.lineTo(600, 600); g.fill();
    g.globalAlpha = .45; g.lineWidth = 46;
    g.beginPath(); g.moveTo(195, 470); g.lineTo(195, 190); g.arc(300, 190, 105, Math.PI, 0); g.lineTo(405, 470); g.stroke();
  },
  aperture(g) {
    g.lineWidth = 34; g.beginPath(); g.arc(300, 300, 260, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 16;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, b = a + 1.9;
      g.beginPath();
      g.moveTo(300 + 95 * Math.cos(a), 300 + 95 * Math.sin(a));
      g.lineTo(300 + 245 * Math.cos(b), 300 + 245 * Math.sin(b));
      g.stroke();
    }
  },
  clapper(g) {
    g.fillRect(100, 250, 400, 270);
    g.save(); g.translate(100, 230); g.rotate(-0.24);
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 68, -62); g.lineTo(i * 68 + 40, -62); g.lineTo(i * 68 + 10, 0); g.lineTo(i * 68 - 30, 0); g.fill(); }
    g.restore();
    g.globalCompositeOperation = 'destination-out';
    g.fillRect(130, 330, 340, 14); g.fillRect(130, 420, 340, 14); g.fillRect(300, 344, 14, 150);
  },
  reel(g) {
    g.beginPath(); g.arc(300, 300, 250, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(300, 300, 34, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.arc(300 + 145 * Math.cos(a), 300 + 145 * Math.sin(a), 62, 0, Math.PI * 2); g.fill(); }
  },
  camera(g) {
    g.fillRect(150, 190, 250, 150);                       // body
    g.fillRect(400, 225, 70, 80);                         // lens
    g.beginPath(); g.moveTo(470, 215); g.lineTo(560, 180); g.lineTo(560, 350); g.lineTo(470, 315); g.fill(); // matte box
    g.fillRect(80, 215, 70, 100);                         // battery
    g.fillRect(200, 130, 160, 24); g.fillRect(215, 150, 20, 45); g.fillRect(325, 150, 20, 45); // top handle
    g.lineWidth = 22; g.beginPath();
    g.moveTo(280, 340); g.lineTo(280, 380); g.lineTo(160, 580);
    g.moveTo(280, 380); g.lineTo(300, 580);
    g.moveTo(280, 380); g.lineTo(420, 580); g.stroke();
  },
  lens(g) {
    g.lineWidth = 42; g.beginPath(); g.ellipse(300, 300, 215, 275, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](300 + 70 * Math.cos(a), 300 + 70 * Math.sin(a)); }
    g.fill();
  },
};

function points(name) {
  if (cache[name]) return cache[name];
  const c = document.createElement('canvas');
  c.width = c.height = SHAPE_SIZE;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#fff';
  SHAPES[name](g);
  const data = g.getImageData(0, 0, SHAPE_SIZE, SHAPE_SIZE).data, out = [];
  for (let y = 4; y < SHAPE_SIZE; y += 9)
    for (let x = 4; x < SHAPE_SIZE; x += 7) {
      const a = data[(y * SHAPE_SIZE + x) * 4 + 3];
      if (a > 60) out.push([x, y, a / 255]);
    }
  out.sort(() => Math.random() - 0.5);
  return (cache[name] = out);
}

function retarget() {
  const pts = points(shapeName);
  const hero = shapeName === 'hero';
  const scale = hero ? Math.max(W / SHAPE_SIZE, H / SHAPE_SIZE) : Math.min(W, H) * 0.95 / SHAPE_SIZE;
  const ox = (W - SHAPE_SIZE * scale) / 2;
  const oy = hero ? H - SHAPE_SIZE * scale : (H - SHAPE_SIZE * scale) / 2;
  particles.forEach((p, i) => {
    const t = pts[i % pts.length];
    const spare = i >= pts.length;               // extra particles drift as dust
    p.tx = spare ? Math.random() * W : ox + t[0] * scale;
    p.ty = spare ? Math.random() * H : oy + t[1] * scale;
    p.ta = spare ? 0.08 : t[2];
  });
}

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  W = innerWidth; H = innerHeight;
  bg.width = W * dpr; bg.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = W < 700 ? 1100 : 2400;
  particles = Array.from({ length: n }, (_, i) => particles[i] || {
    x: Math.random() * W, y: Math.random() * H, a: 0,
    ch: GLYPHS[(Math.random() * GLYPHS.length) | 0], phase: Math.random() * 6.3,
    ease: 0.025 + Math.random() * 0.045,
  });
  retarget();
}

function paint(time) {
  ctx.clearRect(0, 0, W, H);
  ctx.font = '10px "IBM Plex Mono", monospace';
  const strength = shapeName === 'hero' || shapeName === 'lens' ? 0.55 : 0.3;
  for (const p of particles) {
    const k = reduceMotion ? 1 : p.ease;
    p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.a += (p.ta - p.a) * k;
    const wobble = reduceMotion ? 0 : Math.sin(time / 900 + p.phase) * 2.5;
    if (!reduceMotion && Math.random() < 0.004) p.ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
    ctx.fillStyle = p.phase < 1.6 ? `rgba(206,228,159,${p.a * strength})` : `rgba(255,255,255,${p.a * strength * 0.8})`;
    ctx.fillText(p.ch, p.x + wobble, p.y + wobble * 0.5);
  }
}
function loop(time) { paint(time); requestAnimationFrame(loop); }

/* ---------- Scroll: section label, background shape, reveals ---------- */
const label = $('.section-label');
const sections = $$('[data-shape]');
function onScroll() {
  const mid = innerHeight * 0.5;
  let current = sections[0];
  for (const s of sections) if (s.getBoundingClientRect().top <= mid) current = s;
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) current = sections.at(-1);
  label.textContent = current.dataset.label;
  if (current.dataset.shape !== shapeName) {
    shapeName = current.dataset.shape;
    retarget();
    if (reduceMotion) paint(0);
  }
}

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.12 });
$$('.reveal').forEach(el => io.observe(el));

/* ---------- Start ---------- */
function runLoader() {
  const loader = $('#loader'), bar = $('.loader-bar i'), pct = $('.loader-pct');
  const done = () => { loader.classList.add('done'); document.body.classList.remove('loading'); };
  if (reduceMotion) return done();
  const start = performance.now(), length = 1600;
  const timer = setInterval(() => {
    const t = Math.min(1, (performance.now() - start) / length);
    bar.style.width = pct.textContent = `${Math.round(t * 100)}%`;
    if (t === 1) { clearInterval(timer); done(); }
  }, 40);
}

runLoader();
resize();
drawTitle();
document.fonts.load('500px "Instrument Serif"').then(drawTitle, drawTitle);
if (reduceMotion) paint(0); else requestAnimationFrame(loop);
addEventListener('scroll', onScroll, { passive: true });
let resizeTimer, lastWidth = innerWidth;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    // phones fire resize when the address bar hides; only rebuild on real changes
    if (innerWidth === lastWidth && Math.abs(innerHeight - H) < 150) return;
    lastWidth = innerWidth; resize(); drawTitle(); if (reduceMotion) paint(0);
  }, 150);
});
onScroll();
