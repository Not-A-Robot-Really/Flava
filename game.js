'use strict';
const W = 960, VH = 540, T = 64;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const stage = $('stage'), world = $('world'), lavaEl = $('lava'), playerEl = $('player'),
      layers = { back: $('back'), plats: $('plats'), decor: $('decor'), fx: $('fx') };

/* ---------- this line of code fit the 960x540 game to the window ---------- */
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / VH);
  stage.style.transform = `scale(${s})`;
  stage.style.left = (innerWidth - W * s) / 2 + 'px';
  stage.style.top = (innerHeight - VH * s) / 2 + 'px';
}
addEventListener('resize', fit); fit();

/* ---------- sprite table: [file, width, height, art bottom, art top] ---------- */
const D = 'Details/';
const SP = {
  stal1: [D + 'stalagmite1.png', 32, 32, 27, 4],  stal2: [D + 'stalagmite2.png', 64, 64, 56, 8],
  stal3: [D + 'stalagmite3.png', 64, 64, 64, 0],  stal4: [D + 'stalagmite4.png', 128, 128, 105, 22],
  stal5: [D + 'stalagmite5.png', 128, 128, 118, 10],
  mush1: [D + 'mushrum1.png', 32, 32, 28, 3],     mush2: [D + 'mushrum2.png', 32, 32, 25, 6],
  mush3: [D + 'mushrum3.png', 32, 32, 24, 7],     mush4: [D + 'mushrum4.png', 32, 32, 31, 0],
  mush5: [D + 'mushrum5.png', 64, 64, 53, 10],    mush6: [D + 'mushrum6.png', 64, 64, 61, 3],
  mush7: [D + 'mushrum7.png', 64, 64, 62, 1],
  stac1: [D + 'stalactite1.png', 32, 32, 26, 6],  stac2: [D + 'stalactite2.png', 64, 64, 56, 8],
  stac3: [D + 'stalactite3.png', 128, 128, 99, 28], stac4: [D + 'stalactite4.png', 128, 128, 107, 21],
  stac5: [D + 'stalactite5.png', 128, 128, 118, 9],
  hole2: [D + 'hole2.png', 64, 64, 53, 10],       door:  [D + 'door.png', 128, 128, 106, 21],
  trap2: [D + 'trap2.png', 128, 128, 96, 32],     trap3: [D + 'trap3.png', 128, 128, 98, 35],
  torch1: [D + 'torch1_1.png', 64, 64, 50, 13],   torch2: [D + 'torch2_1.png', 64, 64, 60, 9],
  gnome: [D + 'marker_statue3.png', 64, 64, 62, 2]
};

/* place a sprite. 'floor': art bottom sits on y.  'ceil': art top hangs from y.  'mid': y is top of box */
function sprite(layer, key, cx, y, mode = 'floor', cls = '') {
  const [f, w, h, b, t] = SP[key];
  const d = document.createElement('div');
  d.className = 'spr ' + cls;
  d.style.width = w + 'px'; d.style.height = h + 'px';
  if (!cls.includes('torch') && !cls.includes('gnome')) d.style.backgroundImage = `url(${f})`;
  d.style.left = (cx - w / 2) + 'px';
  d.style.top = (mode === 'floor' ? y - b : mode === 'ceil' ? y - t : y) + 'px';
  layers[layer].appendChild(d);
  return d;
}
function tile(n, x, y) {
  const i = document.createElement('img');
  i.className = 'tile'; i.src = 'Tiles_rock/tile' + n + '.png'; i.draggable = false;
  i.style.left = x + 'px'; i.style.top = y + 'px';
  layers.plats.appendChild(i);
  return i;
}

/* ---------- parallax background (images from Background/Bright) ---------- */
const BG = [
  { f: 'bg.png', k: 0.04 }, { f: 'rock5.png', k: 0.10 },
  { f: 'rock3.png', k: 0.20 }, { f: 'myst.png', k: 0.32 }
].map(l => {
  l.els = [0, 1].map(() => {
    const e = document.createElement('div');
    e.className = 'bgtile'; e.style.backgroundImage = `url(Background/Bright/${l.f})`;
    $('bg').appendChild(e); return e;
  });
  return l;
});
function updateBg(camY) {
  const depth = -camY;
  for (const l of BG) {
    const s = depth * l.k, k0 = Math.floor(-s / VH);
    l.els.forEach((e, i) => {
      const k = k0 + i;
      e.style.transform = `translateY(${k * VH + s}px) scaleY(${((k % 2) + 2) % 2 ? -1 : 1})`; // mirrored tiles = no seams
    });
  }
}

/* ---------- level generation (endless, upward) ---------- */
const S = 14;                      // walkable top inside a rock cap tile
let platforms = [], gen, mainCount;

function makePlatform(type, n, x, surf, extra = {}) {
  const p = { x: x + 6, w: n * T - 12, top: surf, els: [], cx: x + n * T / 2 };
  const y0 = surf - S, add = (id, i, row) => p.els.push(tile(id, x + i * T, y0 + row * T));
  const last = n - 1;
  if (type === 'ground') {
    for (let i = 0; i < n; i++) add(2, i, 0);
    for (let r = 1; r <= 4; r++) for (let i = 0; i < n; i++) add(pick([5, 5, 5, 10, 11, 12, 13]), i, r);
    p.bottom = y0 + 5 * T;
  } else if (type === 'thick') {
    const body = extra.body ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const c = i === 0 ? 0 : i === last ? 2 : 1;            // left / mid / right
      add([1, 2, 3][c], i, 0);
      if (body) add([4, 5, 6][c], i, 1);
      add([9, 8, 7][c], i, 1 + body);
    }
    p.bottom = y0 + (2 + body) * T - 10;
  } else if (type === 'slab') {
    for (let i = 0; i < n; i++) {
      add(i === 0 ? 25 : i === last ? 26 : 27, i, 0);
      if (i === 0) add(23, i, 1); else if (i === last) add(24, i, 1);
    }
    p.bottom = y0 + T + 50;
  } else if (type === 'thin') {
    for (let i = 0; i < n; i++) add(i === 0 ? 29 : i === last ? 31 : 30, i, 0);
    p.bottom = y0 + 52;
  } else if (type === 'float') {
    for (let i = 0; i < n; i++) add(i === 0 ? 33 : i === last ? 34 : 30, i, 0);
    p.bottom = y0 + 50;
  }
  return p;
}

function decorate(p, type, n, x, surf) {
  if (type === 'ground') return;
  const w = n * T, spot = () => x + rand(28, w - 28);
  if (n >= 3 && Math.random() < 0.4) {                                   // torch
    const k = Math.random() < 0.5 ? 'torch1' : 'torch2';
    p.els.push(sprite('decor', k, spot(), surf, 'floor', k));
  }
  if (Math.random() < 0.55) p.els.push(sprite('decor', pick(['mush1', 'mush2', 'mush3', 'mush4', 'mush5', 'mush6', 'mush7']), spot(), surf));
  if (Math.random() < 0.35) p.els.push(sprite('decor', pick(['stal1', 'stal2', 'stal3']), spot(), surf));
  if (n >= 4 && Math.random() < 0.15) p.els.push(sprite('decor', pick(['trap2', 'trap3']), spot(), surf));
  if (type !== 'thick' && Math.random() < 0.7)                           // stalactites hang below thin rock
    p.els.push(sprite('decor', pick(['stac1', 'stac2', 'stac2', 'stac3', 'stac4', 'stac5']), spot(), p.bottom - 6, 'ceil'));
  if (Math.random() < 0.15)                                              // holes in the cave wall
    p.els.push(sprite('back', 'hole2', rand(60, W - 60), surf - rand(100, 180), 'floor'));


}

function addMain() {
  mainCount++;
  const isCp = mainCount % 10 === 0;
  const n = isCp ? 5 : Math.floor(rand(2, 6));
  const w = n * T, prevW = gen.w;
  const maxDx = Math.min(300, (prevW + w) / 2 + 80);
  let cx = gen.cx + rand(-maxDx, maxDx);
  cx = Math.max(w / 2, Math.min(W - w / 2, cx));
  const x = Math.round(cx - w / 2), surf = Math.round(gen.surf - rand(78, 104));
  const r = Math.random();
  const type = isCp ? 'thick' : r < 0.42 ? 'thick' : r < 0.62 ? 'slab' : r < 0.82 ? 'thin' : (n === 2 ? 'float' : 'thin');
  const p = makePlatform(type, n, x, surf, { body: Math.random() < 0.5 });
  p.main = true;
  decorate(p, type, n, x, surf);
  if (isCp) 
  {          // the checkpoint
    const g = sprite('decor', 'gnome', p.cx, surf, 'floor', 'gnome');
    p.els.push(g); p.gnome = { el: g, x: p.cx - 16, y: surf - 60, w: 32, h: 60, on: false, surf, cx: p.cx };
  }
  platforms.push(p);
  gen = { cx: x + w / 2, w, surf };

  if (!isCp && Math.random() < 0.35) {                                   // optional side platform
    const n2 = Math.floor(rand(2, 4)), w2 = n2 * T;
    const left = x + w / 2 > W / 2;
    const x2 = left ? Math.round(rand(10, Math.max(11, x - w2 - 70))) : Math.round(rand(x + w + 70, Math.max(x + w + 71, W - w2 - 10)));
    if (x2 >= 0 && x2 + w2 <= W && (x2 + w2 < x - 40 || x2 > x + w + 40)) {
      const t2 = pick(['thick', 'slab', 'thin']);
      const p2 = makePlatform(t2, n2, x2, surf - Math.round(rand(-30, 30)), { body: false });
      decorate(p2, t2, n2, x2, p2.top);
      platforms.push(p2);
    }
  }
}

function buildLevel() {
  for (const k in layers) layers[k].innerHTML = '';
  platforms = [];
  const ground = makePlatform('ground', 15, 0, 0);
  platforms.push(ground);
  ground.els.push(sprite('decor', 'door', 120, 0, 'floor'));
  ground.els.push(sprite('decor', 'stal5', 820, 0, 'floor'));
  ground.els.push(sprite('decor', 'stal4', 60, 0, 'floor'));
  ground.els.push(sprite('decor', 'torch2', 300, 0, 'floor', 'torch2'));
  ground.els.push(sprite('decor', 'torch2', 640, 0, 'floor', 'torch2'));
  ground.els.push(sprite('decor', 'mush6', 470, 0, 'floor'));
  gen = { cx: 480, w: 15 * T, surf: 0 }; mainCount = 0;
}

/* ---------- player ---------- */
const P = { x: 0, y: 0, vx: 0, vy: 0, w: 28, h: 58, ox: 18, oy: 2, on: false, face: 1 };
const SPEED = 270, JUMP = 740, GRAV = 2000;
let lavaY = 450, playTime = 0, state = 'play', coyote = 0;
let cp = { cx: 480, surf: 0, drop: 450 };
let cpCount = 0, bestM = 0, camY = -380;

function respawn() {
  P.x = cp.cx - P.ox - P.w / 2; P.y = cp.surf - P.h - P.oy; P.vx = P.vy = 0; P.on = true;
  lavaY = cp.surf + cp.drop;
  state = 'play'; $('msg').style.display = 'none';
}
function newGame() {
  buildLevel(); cp = { cx: 480, surf: 0, drop: 450 }; cpCount = 0; bestM = 0; playTime = 0;
  camY = -380; respawn();
}

/* ---------- input ---------- */
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if ((e.code === 'KeyR' || e.code === 'Enter') && state === 'dead') respawn();
});
addEventListener('keyup', e => keys[e.code] = false);
const hold = (id, code) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => { keys[code] = true; e.preventDefault(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => keys[code] = false));
};
hold('bl', 'ArrowLeft'); hold('br', 'ArrowRight'); hold('bj', 'Space');
$('again').onclick = respawn;

/* ---------- lava drop effects (sprites from the zip) ---------- */
const drops = [];
function dropEl(file, w, h) {
  const d = document.createElement('div');
  d.className = 'spr'; d.style.width = w + 'px'; d.style.height = h + 'px';
  d.style.backgroundImage = `url(${D + file})`; layers.fx.appendChild(d); return d;
}
function spawnDrop() {
  const x = rand(10, W - 10);
  drops.push({ kind: 'drop', x, y: lavaY, vx: rand(-60, 60), vy: -rand(320, 640), el: dropEl('lava_drop3_1.png', 64, 64), t: 0 });
}
function spawnBig() {
  const x = rand(40, W - 40);
  drops.push({ kind: 'big', x, t: 0, el: dropEl('lava_drop1_1.png', 128, 128) });
}
const SPLASH = ['lava_drop2_6.png', 'lava_drop2_7.png', 'lava_drop2_8.png', 'lava_drop2_9.png'];
const BIG = ['lava_drop1_1.png', 'lava_drop1_2.png', 'lava_drop1_3.png', 'lava_drop1_4.png'];
let dropTimer = 0, bigTimer = 1;

function updateFx(dt) {
  const visible = lavaY < camY + VH + 120 && lavaY > camY - 60;
  dropTimer -= dt; bigTimer -= dt;
  if (visible && dropTimer <= 0 && drops.length < 24) { spawnDrop(); dropTimer = rand(.08, .25); }
  if (visible && bigTimer <= 0) { spawnBig(); bigTimer = rand(1.2, 2.6); }
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.t += dt;
    if (d.kind === 'drop') {
      if (d.splash === undefined) {
        d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        d.el.style.backgroundImage = `url(${D}${d.vy < 0 ? 'lava_drop3_1.png' : 'lava_drop2_5.png'})`;
        const big = d.vy < 0;
        d.el.style.width = d.el.style.height = (big ? 64 : 32) + 'px';
        d.el.style.left = (d.x - (big ? 32 : 16)) + 'px'; d.el.style.top = (d.y - (big ? 24 : 15)) + 'px';
        if (d.vy > 0 && d.y >= lavaY) {
          d.splash = 0; d.t = 0; d.el.style.width = d.el.style.height = '64px';
          d.el.style.left = (d.x - 32) + 'px'; d.el.style.top = (lavaY - 32) + 'px';
        }
      } else {
        const f = Math.floor(d.t / .08);
        if (f >= SPLASH.length) { d.el.remove(); drops.splice(i, 1); continue; }
        d.el.style.backgroundImage = `url(${D}${SPLASH[f]})`;
        d.el.style.top = (lavaY - 32) + 'px';
      }
    } else {                                                      // big eruption
      const f = Math.floor(d.t / .1);
      if (f >= BIG.length) { d.el.remove(); drops.splice(i, 1); continue; }
      d.el.style.backgroundImage = `url(${D}${BIG[f]})`;
      d.el.style.left = (d.x - 64) + 'px'; d.el.style.top = (lavaY - 112) + 'px';
    }
  }
}

/* ---------- HUD ---------- */
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); toastT = 1.6; }

/* ---------- main loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now;

  if (state === 'play') {
    playTime += dt;
    let speed = Math.min(72, 24 + playTime * 0.2);
    if (P.y - lavaY < -650) speed *= 1.5;                    // lava hurries if you are far ahead
    lavaY -= speed * dt;

    const L = keys.ArrowLeft || keys.KeyA, R = keys.ArrowRight || keys.KeyD,
          J = keys.Space || keys.ArrowUp || keys.KeyW;
    P.vx = (R ? SPEED : 0) - (L ? SPEED : 0);
    if (P.vx) P.face = P.vx > 0 ? 1 : -1;
    if (P.on) coyote = .08; else coyote -= dt;
    if (J && coyote > 0) { P.vy = -JUMP; P.on = false; coyote = 0; }

    P.vy += GRAV * dt;
    const prevBottom = P.y + P.oy + P.h;
    P.x += P.vx * dt; P.y += P.vy * dt;
    P.x = Math.max(-P.ox, Math.min(W - P.ox - P.w, P.x));

    P.on = false;
    const hx = P.x + P.ox, bottom = P.y + P.oy + P.h;
    if (P.vy >= 0) {
      for (const p of platforms) {
        if (hx + P.w > p.x && hx < p.x + p.w && prevBottom <= p.top + 4 && bottom >= p.top) {
          P.y = p.top - P.h - P.oy; P.vy = 0; P.on = true; break;
        }
      }
    }

    // checkpoints
    const py = P.y + P.oy;
    for (const p of platforms) {
      const g = p.gnome;
      if (g && !g.on && hx < g.x + g.w && hx + P.w > g.x && py < g.y + g.h && py + P.h > g.y) {
        g.on = true; g.el.classList.add('on');
        cp = { cx: g.cx, surf: g.surf, drop: 420 }; cpCount++; toast('Checkpoint reached');
      }
    }

    // endless generation + cleanup
    while (gen.surf > camY - 900) addMain();
    platforms = platforms.filter(p => {
      if (p.top > lavaY + 900) { p.els.forEach(e => e.remove()); return false; }
      return true;
    });

    // lava
    if (P.y + P.oy + P.h - 10 > lavaY) {
      state = 'dead';
      $('sub').textContent = 'You climbed ' + Math.max(0, Math.floor(-(cp.surf) / 32)) + ' m before your last checkpoint.';
      $('sub').textContent = 'Best height: ' + bestM + ' m';
      $('msg').style.display = 'flex';
    }
    const m = Math.max(0, Math.floor(-(P.y + P.oy + P.h) / 32));
    if (m > bestM) bestM = m;
    $('h').textContent = m; $('best').textContent = bestM; $('cps').textContent = cpCount;
  }

  updateFx(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('show'); }

  playerEl.style.transform = `translate(${P.x}px,${P.y}px) scaleX(${P.face})`;
  lavaEl.style.top = lavaY + 'px';
  const target = Math.min(-VH * 0.3 + 0, P.y - VH * 0.55);
  camY += (target - camY) * Math.min(1, dt * 6);
  world.style.transform = `translateY(${-camY}px)`;
  updateBg(camY);
  requestAnimationFrame(frame);
}

newGame();
requestAnimationFrame(frame);