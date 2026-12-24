// Every beetle is drawn from these few settings.
const BUGS = [
  { a: '#1668d9', b: '#8fd0ff', pat: 'stripes', w: 22, ant: 'long' },
  { a: '#12935f', b: '#d2f36b', pat: 'chevron', w: 26, ant: 'club' },
  { a: '#d6124f', b: '#2b0f3a', pat: 'spots', w: 31, ant: 'short' },
  { a: '#7a2bbf', b: '#ff9ad0', pat: 'bands', w: 24, ant: 'jaws' },
  { a: '#2b0f3a', b: '#19b5a5', pat: 'split', w: 28, ant: 'horn' },
  { a: '#f0541e', b: '#fff0c2', pat: 'spots', w: 24, ant: 'long' },
  { a: '#0e8fa0', b: '#ffffff', pat: 'bands', w: 29, ant: 'club' },
  { a: '#a5146b', b: '#ffb03a', pat: 'stripes', w: 27, ant: 'jaws' },
];
const EXTRA = { a: '#ffffff', b: '#d6124f', pat: 'spots', w: 30, ant: 'club' };

const ANT = {
  long: '<path d="M44 26C36 8 20 4 6 14M56 26C64 8 80 4 94 14"/>',
  club: '<path d="M44 26 32 10M56 26 68 10"/><circle cx="31" cy="9" r="4"/><circle cx="69" cy="9" r="4"/>',
  short: '<path d="M45 26 38 15M55 26 62 15"/>',
  jaws: '<path d="M43 24C28 16 32 2 44 4M57 24C72 16 68 2 56 4" stroke-width="6"/>',
  horn: '<path d="M50 26C48 14 52 6 60 2" stroke-width="7"/><path d="M42 26 32 18M58 26 68 18"/>',
};
let uid = 0;

function pattern(kind, w) {
  if (kind === 'stripes') return [-0.55, 0.55].map(k => `<path d="M${50 + k * w} 38V112" stroke="var(--b)" stroke-width="6"/>`).join('');
  if (kind === 'chevron') return [58, 76, 94].map(y => `<path d="M14 ${y - 10} 50 ${y + 6} 86 ${y - 10}" fill="none" stroke="var(--b)" stroke-width="6"/>`).join('');
  if (kind === 'bands') return [60, 80].map(y => `<rect x="10" y="${y}" width="80" height="9" fill="var(--b)"/>`).join('');
  if (kind === 'split') return '<path d="M50 40 10 112H90Z" fill="var(--b)"/>';
  return [[-0.5, 58, 5], [0.5, 58, 5], [-0.55, 80, 6], [0.55, 80, 6], [-0.3, 99, 4], [0.3, 99, 4]]
    .map(([k, y, r]) => `<circle cx="${50 + k * w}" cy="${y}" r="${r}" fill="var(--b)"/>`).join('');
}

function beetle({ a, b, pat, w, ant }) {
  const id = 'shell' + uid++, l = 50 - w, r = 50 + w;
  return `<svg viewBox="0 0 100 120" style="--a:${a};--b:${b}" aria-hidden="true">
  <g fill="none" stroke="var(--k,#2b0f3a)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
    <g class="la"><path d="M${l + 5} 52 ${l - 13} 44 ${l - 17} 32M${r - 1} 72 ${r + 14} 74 ${r + 19} 84M${l + 5} 90 ${l - 9} 101 ${l - 10} 114"/></g>
    <g class="lb"><path d="M${r - 5} 52 ${r + 13} 44 ${r + 17} 32M${l + 1} 72 ${l - 14} 74 ${l - 19} 84M${r - 5} 90 ${r + 9} 101 ${r + 10} 114"/></g>
    <g fill="var(--k,#2b0f3a)">${ant === 'short' || ant === 'club' ? ANT[ant] : ANT[ant].replaceAll('<path', '<path fill="none"')}</g>
  </g>
  <ellipse cx="50" cy="32" rx="${w * 0.62}" ry="13" fill="var(--k,#2b0f3a)"/>
  <circle cx="${50 - w * 0.34}" cy="27" r="3.4" fill="#fff"/><circle cx="${50 + w * 0.34}" cy="27" r="3.4" fill="#fff"/>
  <clipPath id="${id}"><ellipse cx="50" cy="76" rx="${w}" ry="37"/></clipPath>
  <g clip-path="url(#${id})">
    <rect width="100" height="120" fill="var(--a)"/>${pattern(pat, w)}
    <path d="M50 30h50v90H${50 + w * 0.45}C${50 + w * 1.05} 90 ${50 + w} 55 50 30Z" fill="#2b0f3a" opacity=".18"/>
    <ellipse cx="${50 - w * 0.5}" cy="56" rx="4" ry="9" fill="#fff" opacity=".55" transform="rotate(20 ${50 - w * 0.5} 56)"/>
  </g>
  <path d="M50 40V113" stroke="var(--k,#2b0f3a)" stroke-width="2.5"/>
  <ellipse cx="50" cy="76" rx="${w}" ry="37" fill="none" stroke="var(--k,#2b0f3a)" stroke-width="4"/>
</svg>`;
}

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the collection and the hunt ---------- */
const cards = [...document.querySelectorAll('.tray article')];
cards.forEach((card, i) => {
  const pin = document.createElement('div');
  pin.className = 'pin';
  pin.innerHTML = beetle(BUGS[i]);
  card.prepend(pin);
});

const field = $('field'), hero = field.parentElement, glass = $('glass');
const walkers = [...BUGS, EXTRA].map((bug, i) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.innerHTML = `<div class="in">${beetle(bug)}</div>`;
  el.setAttribute('aria-label', 'Catch ' + (cards[i] ? 'the ' + cards[i].querySelector('h3').textContent.toLowerCase() : 'one more bug'));
  el.onclick = () => caught(i);
  el.onfocus = () => { walkers[i].held = true; };
  el.onblur = () => { walkers[i].held = false; };
  if (i === 8) el.className = 'got';
  field.append(el);
  return { el, inner: el.firstChild, x: 0, y: 0, dir: 0, turn: 0, speed: 0, held: false };
});

let box = { w: 0, h: 0, cx: 0, cy: 0, r: 0 };
function measure() {
  const f = field.getBoundingClientRect(), g = glass.getBoundingClientRect();
  box = { w: f.width, h: f.height, cx: g.left - f.left + g.width / 2, cy: g.top - f.top + g.height / 2, r: g.width / 2 };
}
const inLens = w => Math.hypot(w.x - box.cx, w.y - box.cy) < box.r;

function place() {
  walkers.forEach((w, i) => {
    const angle = i * 0.7 + 0.5;
    if (i % 2) { // around the magnifying glass
      w.x = box.cx + Math.cos(angle * 2) * box.r * 1.02;
      w.y = box.cy + Math.sin(angle * 2) * box.r * 1.02;
    } else { // out on the yellow
      w.x = box.w * (0.08 + 0.12 * i);
      w.y = box.h * (i % 4 ? 0.8 : 0.13);
    }
    w.dir = angle * 3;
    w.speed = 34 + (i * 17) % 40;
    clamp(w);
    draw(w);
  });
}
function clamp(w) {
  w.x = Math.min(Math.max(w.x, 40), box.w - 40);
  w.y = Math.min(Math.max(w.y, 90), box.h - 130);
}
function draw(w) {
  const half = w.el.offsetWidth / 2;
  w.el.style.transform = `translate(${w.x - half}px,${w.y - half}px) rotate(${w.dir + Math.PI / 2}rad)`;
  w.inner.style.transform = inLens(w) ? 'scale(1.55)' : '';
}

let last = 0, seen = true, frame = 0;
function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  for (const w of walkers) {
    if (w.held || w.el.classList.contains('got')) continue;
    w.turn = Math.max(-1.6, Math.min(1.6, w.turn + (Math.random() - 0.5) * 9 * dt));
    w.dir += w.turn * dt;
    const dx = w.x - box.cx, dy = w.y - box.cy;
    const nearEdge = w.x < 60 || w.x > box.w - 60 || w.y < 110 || w.y > box.h - 150;
    const onFace = Math.hypot(dx, dy) < box.r * 0.86;
    if (nearEdge || onFace) { // steer to open ground, and keep off the portrait
      const goal = onFace ? Math.atan2(dy, dx) : Math.atan2(box.h / 2 - w.y, box.w / 2 - w.x);
      w.dir += Math.sin(goal - w.dir) * 4 * dt;
    }
    w.x += Math.cos(w.dir) * w.speed * dt;
    w.y += Math.sin(w.dir) * w.speed * dt;
    clamp(w);
    draw(w);
  }
  frame = seen ? requestAnimationFrame(tick) : 0;
}

const got = new Set();
function show(name, text, href, bug) {
  $('tpic').innerHTML = beetle(bug);
  $('tname').textContent = name;
  $('ttext').textContent = text;
  $('tlink').hidden = !href;
  if (href) $('tlink').href = href;
  $('toast').hidden = false;
}
function score() {
  const left = 8 - got.size;
  $('count').textContent = !got.size ? '8 bugs are loose up here.' : left ? `${got.size} of 8 caught.` : 'All 8 caught.';
  $('hint').textContent = !got.size ? 'I fixed every one of them for real. Catch one to see what it did.'
    : left ? 'They are pinned in the collection below.'
    : 'But testing can only show that bugs are there, never that they are gone. Here is one more.';
  $('all').textContent = left ? 'Catch them all' : 'Let them out again';
}
function pinUp(i) {
  got.add(i);
  cards[i].classList.add('got');
  walkers[i].el.classList.add('got');
}
function caught(i) {
  const hadFocus = document.activeElement === walkers[i].el;
  if (i === 8) {
    walkers[8].el.classList.add('got');
    $('hint').textContent = 'You even caught the extra one. You should be in QA.';
    show('Bug number nine', 'Not in any report. I put this one here myself to see if you would keep looking.', '', EXTRA);
  } else {
    pinUp(i);
    score();
    show(cards[i].querySelector('h3').textContent, cards[i].querySelector('p').textContent, cards[i].querySelector('a').href, BUGS[i]);
    if (got.size === 8) walkers[8].el.classList.remove('got');
  }
  if (hadFocus) (walkers.find(w => !w.el.classList.contains('got'))?.el || $('all')).focus({ preventScroll: true });
}
$('all').onclick = () => {
  $('toast').hidden = true;
  if (got.size < 8) {
    BUGS.forEach((_, i) => pinUp(i));
    walkers[8].el.classList.remove('got');
  } else {
    got.clear();
    cards.forEach(c => c.classList.remove('got'));
    walkers.forEach((w, i) => w.el.classList.toggle('got', i === 8));
    place();
  }
  score();
};
$('tclose').onclick = () => { $('toast').hidden = true; };
addEventListener('keydown', e => { if (e.key === 'Escape') $('toast').hidden = true; });

measure();
place();
new ResizeObserver(() => {
  measure();
  walkers.forEach(w => { clamp(w); draw(w); });
}).observe(hero);
if (!calm) {
  field.classList.add('walk');
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }).observe(hero);
}

/* ---------- one beetle per merged pull request ---------- */
const search = repo => 'https://github.com/search?type=pullrequests&q=' + encodeURIComponent('author:Mochxd is:pr is:merged ' + repo);
const GROUPS = [
  { name: 'Appium MCP', n: 70, q: 'repo:appium/appium-mcp', bug: { ...BUGS[1], a: '#2fc48a' } },
  { name: 'Appium', n: 55, q: 'repo:appium/appium', bug: { ...BUGS[5], a: '#ff7a3d', b: '#fff0c2' } },
  { name: 'SHAFT', n: 24, q: 'repo:AutomatestHQ/shaft', bug: { ...BUGS[2], a: '#ff5a8c' } },
  { name: 'Selenium', n: 10, q: 'repo:SeleniumHQ/selenium', bug: { ...BUGS[0], a: '#5aa9ff' } },
  { name: 'Appium drivers and SHAFT docs', n: 4, q: 'repo:appium/appium-xcuitest-driver repo:appium/appium-ios repo:ShaftHQ/shafthq.github.io', bug: { ...BUGS[3], a: '#ffc61a', b: '#fff' } },
];
$('groups').innerHTML = GROUPS.map(g =>
  `<div class="grp" style="--k:#cdb3dc"><b>${g.n}</b><a href="${search(g.q)}">${g.name}</a><div aria-hidden="true">${beetle(g.bug).repeat(g.n)}</div></div>`).join('');

/* ---------- the phone ---------- */
const MOVES = [
  ['swipe', 'Swipe', 49, 'Swipes in any direction and works out the coordinates from the screen size.'],
  ['press', 'Long press', 53, 'Holds a finger down for as long as you ask. Two seconds is the default.'],
  ['drag', 'Drag and drop', 55, 'Drags from an element or a point, and drops on another element or point.'],
  ['alert', 'Handle an alert', 57, 'Accepts or dismisses system alerts and permission dialogs.'],
  ['rotate', 'Rotate', 167, 'Reads the orientation and turns the screen to portrait or landscape.'],
  ['shake', 'Shake', 187, 'Gives an iPhone simulator a good shake.'],
];
const phone = $('phone'), say = $('say');
$('pet').innerHTML = beetle(BUGS[2]);
$('chips').innerHTML = MOVES.map(m => `<button type="button" data-m="${m[0]}" aria-pressed="false">${m[1]}</button>`).join('');
function perform(key) {
  const m = MOVES.find(x => x[0] === key);
  phone.removeAttribute('data-do');
  void phone.offsetWidth; // restart the animation when the same gesture is picked twice
  phone.dataset.do = key;
  document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === key));
  say.innerHTML = `${m[3]} <a href="https://github.com/appium/appium-mcp/pull/${m[2]}">See pull request #${m[2]}</a>`;
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) perform(b.dataset.m); };
perform('swipe');

$('footbugs').innerHTML = BUGS.slice(0, 5).map(b => `<span>${beetle(b)}</span>`).join('');
