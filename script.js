const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dpr = Math.min(devicePixelRatio || 1, 2);

/* ---------- beetles, drawn as light and shade, then turned into dots ---------- */
// tint is a faint shell colour that some of the dots take.
const BUGS = [
  { tint: '#8fb4ff', pat: 'stripes', w: 22, ant: 'long' },
  { tint: '#9be3b4', pat: 'chevron', w: 26, ant: 'club' },
  { tint: '#ff9db0', pat: 'spots', w: 31, ant: 'short' },
  { tint: '#c9a6ff', pat: 'bands', w: 24, ant: 'jaws' },
  { tint: '#86ddd6', pat: 'split', w: 28, ant: 'horn' },
  { tint: '#ffb48a', pat: 'spots', w: 24, ant: 'long' },
  { tint: '#8fd3f0', pat: 'bands', w: 29, ant: 'club' },
  { tint: '#f0a3dc', pat: 'stripes', w: 27, ant: 'jaws' },
];
const LAST = { tint: '#ffffff', pat: 'chevron', w: 31, ant: 'long' };
const ANT = {
  long: 'M44 24C36 8 20 4 6 14M56 24C64 8 80 4 94 14',
  club: 'M44 24 32 10M56 24 68 10M29 8h5M66 8h5',
  short: 'M45 24 38 13M55 24 62 13',
  jaws: 'M43 22C28 16 32 2 44 4M57 22C72 16 68 2 56 4',
  horn: 'M50 24C48 14 52 6 60 2M42 25 32 18M58 25 68 18',
};

function paint(g, { pat, w, ant }) { // on a 100 by 120 field
  const l = 50 - w, r = 50 + w, line = (d, width, grey) => { g.lineWidth = width; g.strokeStyle = grey; g.stroke(new Path2D(d)); };
  g.lineCap = g.lineJoin = 'round';
  line(`M${l + 5} 52 ${l - 13} 44 ${l - 17} 32M${r - 1} 72 ${r + 14} 74 ${r + 19} 84M${l + 5} 90 ${l - 9} 101 ${l - 10} 114
        M${r - 5} 52 ${r + 13} 44 ${r + 17} 32M${l + 1} 72 ${l - 14} 74 ${l - 19} 84M${r - 5} 90 ${r + 9} 101 ${r + 10} 114`, 2.6, '#ddd');
  line(ANT[ant], 2.2, '#ddd');
  const shell = new Path2D();
  shell.ellipse(50, 76, w, 37, 0, 0, 7);
  g.save();
  g.clip(shell);
  const light = g.createRadialGradient(50 - w * .5, 54, 2, 50, 76, 46);
  light.addColorStop(0, '#bbb'); light.addColorStop(.45, '#5a5a5a'); light.addColorStop(1, '#262626');
  g.fillStyle = light; g.fillRect(0, 0, 100, 120);
  const mark = '#fff';
  if (pat === 'stripes') [-.55, .55].forEach(k => line(`M${50 + k * w} 38V112`, 5, mark));
  if (pat === 'chevron') [58, 76, 94].forEach(y => line(`M14 ${y - 10} 50 ${y + 6} 86 ${y - 10}`, 5, mark));
  if (pat === 'bands') [57, 78, 99].forEach(y => line(`M10 ${y}H90`, 6, mark));
  if (pat === 'split') { g.fillStyle = '#ddd'; g.fill(new Path2D('M50 42 14 112H86Z')); }
  if (pat === 'spots') [[-.5, 58, 5], [.5, 58, 5], [-.55, 80, 6], [.55, 80, 6], [-.3, 99, 4], [.3, 99, 4]].forEach(([k, y, s]) => {
    g.fillStyle = mark; g.beginPath(); g.arc(50 + k * w, y, s, 0, 7); g.fill();
  });
  line('M50 38V114', 2.6, '#000');
  g.restore();
  g.lineWidth = 1.8; g.strokeStyle = '#eee'; g.stroke(shell);
  g.fillStyle = '#999'; g.beginPath(); g.ellipse(50, 31, w * .6, 11, 0, 0, 7); g.fill();
  g.fillStyle = '#000'; [-1, 1].forEach(k => { g.beginPath(); g.arc(50 + k * w * .33, 27, 2.6, 0, 7); g.fill(); });
}

// Returns n dots as [x, y, brightness], x and y in units of the beetle's height, centred on 0.
function stipple(bug, n) {
  const k = 4, c = document.createElement('canvas');
  c.width = 100 * k; c.height = 120 * k;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.scale(k, k);
  paint(g, bug);
  const px = g.getImageData(0, 0, c.width, c.height).data, sum = new Float32Array(px.length / 4);
  let total = 0;
  for (let i = 0; i < sum.length; i++) sum[i] = total += (px[i * 4] / 255) ** 1.3;
  const dots = [];
  for (let i = 0; i < n; i++) {
    const want = (i + Math.random()) / n * total;
    let lo = 0, hi = sum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (sum[mid] < want) lo = mid + 1; else hi = mid; }
    const loose = Math.random() < .06 ? 14 : 1.6; // a few dots drift off the edge
    dots.push([((lo % c.width) / k - 50 + (Math.random() - .5) * loose) / 120, (Math.floor(lo / c.width) / k - 60 + (Math.random() - .5) * loose) / 120, .45 + .55 * Math.random()]);
  }
  return dots;
}

function fit(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  return [g, w, h];
}

/* ---------- a cloud of dots that holds a shape and runs from the pointer ---------- */
class Cloud {
  constructor(canvas, layout, size) {
    Object.assign(this, { canvas, layout, size, dots: [], tint: '#fff', mx: -999, my: -999, running: false, last: 0 });
    const at = e => { const b = canvas.getBoundingClientRect(); this.mx = e.clientX - b.left; this.my = e.clientY - b.top; };
    canvas.addEventListener('pointermove', at);
    canvas.addEventListener('pointerdown', at);
    ['pointerleave', 'pointercancel'].forEach(t => canvas.addEventListener(t, () => { this.mx = this.my = -999; }));
    canvas.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') this.mx = this.my = -999; });
    this.watcher = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.run(); });
    this.watcher.observe(canvas);
    this.sizer = new ResizeObserver(() => { this.aim(); if (calm) { this.jump(); this.draw(); } });
    this.sizer.observe(canvas);
  }
  shape(points, tint) {
    this.points = points; this.tint = tint;
    const first = !this.dots.length;
    if (first) this.dots = points.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, a: 1, p: Math.random() * 7, c: Math.random() < .38 }));
    this.aim();
    if (first) for (const d of this.dots) { const t = Math.random() * 7, r = Math.random() * 26; d.x = d.tx + Math.cos(t) * r; d.y = d.ty + Math.sin(t) * r; }
    if (calm) { this.jump(); this.draw(); }
  }
  aim() {
    if (!this.points) return;
    const { x, y, s } = this.layout(this.canvas.clientWidth, this.canvas.clientHeight);
    this.dots.forEach((d, i) => { const p = this.points[i % this.points.length]; d.tx = x + p[0] * s; d.ty = y + p[1] * s; d.a = p[2]; });
  }
  jump() { for (const d of this.dots) { d.x = d.tx; d.y = d.ty; } }
  burst() {
    const { x, y } = this.layout(this.canvas.clientWidth, this.canvas.clientHeight);
    for (const d of this.dots) { const t = Math.atan2(d.y - y, d.x - x) + (Math.random() - .5), v = 4 + Math.random() * 20; d.vx += Math.cos(t) * v; d.vy += Math.sin(t) * v; }
  }
  run() {
    if (this.running || !this.seen || calm) return;
    this.running = true; this.last = performance.now();
    const step = now => {
      if (!this.seen) { this.running = false; return; }
      // slow screens take several small steps, so the shape settles just as fast
      const k = Math.min((now - this.last) / 16.7, 12), n = Math.ceil(k / 2);
      for (let i = 0; i < n; i++) this.move(k / n, now / 1000);
      this.last = now;
      this.draw();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  move(k, t) {
    const drag = .86 ** k, R = 84;
    for (const d of this.dots) {
      d.vx += (d.tx + Math.sin(t * 1.3 + d.p) * 1.1 - d.x) * .022 * k;
      d.vy += (d.ty + Math.cos(t * 1.1 + d.p * 2) * 1.1 - d.y) * .022 * k;
      const dx = d.x - this.mx, dy = d.y - this.my, q = dx * dx + dy * dy;
      if (q < R * R) { const r = Math.sqrt(q) || 1, f = (1 - r / R) * 2.6 * k; d.vx += dx / r * f; d.vy += dy / r * f; }
      d.vx *= drag; d.vy *= drag;
      d.x += d.vx * k; d.y += d.vy * k;
    }
  }
  draw() {
    const [g] = fit(this.canvas), s = this.size;
    for (const tinted of [false, true]) {
      g.fillStyle = tinted ? this.tint : '#f1f1f5';
      for (const d of this.dots) if (d.c === tinted) { g.globalAlpha = d.a; g.fillRect(d.x, d.y, s, s); }
    }
  }
}

/* ---------- first screen ---------- */
const fixes = [...document.querySelectorAll('.fixes li')];
const small = innerWidth < 720;
const COUNT = small ? 4200 : 8500;
const shapes = {};
const shapeOf = i => shapes[i] ||= stipple(BUGS[i] || LAST, COUNT);
const hero = new Cloud($('bug'), (w, h) => w < 720
  ? { x: w / 2, y: 108 + Math.min(w * .5, 175), s: Math.min(w * .92, 320) }
  : w < 1180 ? { x: w / 2, y: 84 + (h - 370) / 2, s: Math.max(h - 370, 270) } // above the text
  : { x: w / 2, y: h * .48, s: Math.min(h * .74, w * .44) }, small ? 1.3 : 1.5);

let now = 0, busy = false;
function caption() {
  const li = fixes[now];
  $('num').textContent = li ? `Bug ${now + 1} of 8, fixed` : 'That was all 8';
  $('name').textContent = li ? li.querySelector('h3').textContent : 'One more, of course';
  $('text').textContent = li ? li.querySelector('p').textContent : 'Testing can show that bugs are there. It can never show that they are gone.';
  $('pr').hidden = !li;
  if (li) { $('pr').href = li.querySelector('a').href; $('pr').textContent = 'Read the fix, ' + li.querySelector('a').textContent; }
  $('next').textContent = li ? 'Squash it' : 'Start again';
}
function next() {
  if (busy) return;
  busy = true;
  now = (now + 1) % 9;
  if (!calm) hero.burst();
  setTimeout(() => { hero.shape(shapeOf(now), (BUGS[now] || LAST).tint); caption(); busy = false; }, calm ? 0 : 330);
}
hero.shape(shapeOf(0), BUGS[0].tint);
caption();
$('next').onclick = next;
$('bug').onclick = next;

/* ---------- small still beetles ---------- */
function still(canvas, bug, n, size) {
  const [g, w, h] = fit(canvas);
  stipple(bug, n).forEach(([x, y, a], i) => {
    g.fillStyle = i % 3 ? '#f1f1f5' : bug.tint; g.globalAlpha = a;
    g.fillRect(w / 2 + x * h * .92, h / 2 + y * h * .92, size, size);
  });
}
fixes.forEach((li, i) => still(li.querySelector('canvas'), BUGS[i], 1500, .8));
still($('pet'), BUGS[2], 1500, .8);

/* ---------- one dot per merged pull request ---------- */
const search = repo => 'https://github.com/search?type=pullrequests&q=' + encodeURIComponent('author:Mochxd is:pr is:merged ' + repo);
$('groups').innerHTML = [
  ['Appium MCP', 70, 'repo:appium/appium-mcp', BUGS[1].tint],
  ['Appium', 55, 'repo:appium/appium', BUGS[3].tint],
  ['SHAFT', 24, 'repo:AutomatestHQ/shaft', BUGS[5].tint],
  ['Selenium', 10, 'repo:SeleniumHQ/selenium', BUGS[0].tint],
  ['Appium drivers and SHAFT docs', 4, 'repo:appium/appium-xcuitest-driver repo:appium/appium-ios repo:ShaftHQ/shafthq.github.io', '#e9e9ee'],
].map(([name, n, q, c]) => `<div class="grp" style="--c:${c}"><strong>${n}</strong><a href="${search(q)}">${name}</a><div aria-hidden="true">${'<i></i>'.repeat(n)}</div></div>`).join('');

/* ---------- the phone ---------- */
const MOVES = [
  ['swipe', 'Swipe', 49, 'Swipes in any direction and works out the coordinates from the screen size.'],
  ['press', 'Long press', 53, 'Holds a finger down for as long as you ask. Two seconds is the default.'],
  ['drag', 'Drag and drop', 55, 'Drags from an element or a point, and drops on another element or point.'],
  ['alert', 'Handle an alert', 57, 'Accepts or dismisses system alerts and permission dialogs.'],
  ['rotate', 'Rotate', 167, 'Reads the orientation and turns the screen to portrait or landscape.'],
  ['shake', 'Shake', 187, 'Gives an iPhone simulator a good shake.'],
];
const phone = $('phone');
$('chips').innerHTML = MOVES.map(m => `<button type="button" data-m="${m[0]}" aria-pressed="false">${m[1]}</button>`).join('');
function perform(key) {
  const m = MOVES.find(x => x[0] === key);
  phone.removeAttribute('data-do');
  void phone.offsetWidth; // restart the animation when the same gesture is picked twice
  phone.dataset.do = key;
  document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === key));
  $('say').innerHTML = `${m[3]} <a href="https://github.com/appium/appium-mcp/pull/${m[2]}">See pull request #${m[2]}</a>`;
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (b) perform(b.dataset.m); };
perform('press');

/* ---------- portrait ---------- */
{
  const raw = atob(PORTRAIT.dots), pts = [];
  for (let i = 0; i < raw.length; i += 3) pts.push([(raw.charCodeAt(i) + Math.random() * .5) / PORTRAIT.h - PORTRAIT.w / PORTRAIT.h / 2, raw.charCodeAt(i + 1) / PORTRAIT.h - .5, raw.charCodeAt(i + 2) / 255]);
  const face = new Cloud($('face'), (w, h) => ({ x: w / 2, y: h / 2, s: Math.min(h * .96, w / .74) }), small ? 1.25 : 1.6);
  face.shape(pts, '#fff');
}

/* ---------- the path that draws itself as you scroll ---------- */
{
  const canvas = $('line'), trail = canvas.parentElement, stops = [...document.querySelectorAll('#stops li')];
  let dust = [], glowY = 0;
  const spine = (y, x0) => x0 + Math.sin(y / 170) * 4 + Math.sin(y / 61) * 1.5;
  function build() {
    const w = trail.clientWidth, narrow = w < 640, x0 = narrow ? 20 : w / 2, end = trail.clientHeight - 20;
    dust = [];
    const add = (x, y) => dust.push([x + (Math.random() + Math.random() - 1) * 3, y + Math.random() * 2, .35 + Math.random() * .65]);
    const top = trail.getBoundingClientRect().top;
    for (let y = 0; y < end; y += .8) add(spine(y, x0), y);
    stops.forEach((li, i) => {
      const y1 = li.getBoundingClientRect().top - top + 14, side = narrow || i % 2 === 0 ? 1 : -1, reach = narrow ? 42 : 66;
      for (let t = 0; t < 1; t += .009) { // leaves the line, then bends towards the date
        const y = y1 - 60 * (1 - t) ** 2;
        add(spine(y, x0) + side * reach * t * t, y);
      }
    });
    dust.sort((a, b) => a[1] - b[1]);
    draw();
  }
  function draw() {
    const [g, , h] = fit(canvas), box = trail.getBoundingClientRect(), off = canvas.getBoundingClientRect().top - box.top;
    glowY = calm ? Infinity : innerHeight * .6 - box.top;
    g.fillStyle = '#fff';
    for (const [x, y, a] of dust) {
      if (y < off) continue;
      if (y > off + h) break;
      g.globalAlpha = y < glowY ? a : a * .2;
      g.fillRect(x, y - off, 1.4, 1.4);
    }
    if (glowY > 0 && glowY < trail.clientHeight - 20) {
      const w = trail.clientWidth, x = spine(glowY, w < 640 ? 20 : w / 2), y = glowY - off;
      const glow = g.createRadialGradient(x, y, 0, x, y, 20);
      glow.addColorStop(0, '#fff'); glow.addColorStop(.18, '#ffffffb0'); glow.addColorStop(1, '#fff0');
      g.globalAlpha = 1; g.fillStyle = glow; g.fillRect(x - 20, y - 20, 40, 40);
    }
  }
  const sizer = new ResizeObserver(build);
  sizer.observe(trail);
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } }, { passive: true });
}

// the big words in the stories act out their bug once, when they are scrolled into view
const act = new IntersectionObserver(seen => seen.forEach(e => {
  if (e.isIntersecting) { e.target.classList.remove('wait'); act.unobserve(e.target); }
}), { threshold: .9 });
document.querySelectorAll('.drop, .mask').forEach(el => { el.classList.add('wait'); act.observe(el); });
