'use strict';
const W = 960, VH = 540, T = 64;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const stage = $('stage'), world = $('world'), lavaEl = $('lava'), playerEl = $('player'),
      layers = { back: $('back'), plats: $('plats'), decor: $('decor'), hb: $('hb'), fx: $('fx') };

/* ---------- fit the 960x540 game to the window ---------- */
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
function sprite(layer, key, cx, y, mode = 'floor', cls = '', z = 0) {
  const [f, w, h, b, t] = SP[key];
  const d = document.createElement('div');
  d.className = 'spr ' + cls;
  d.style.width = w + 'px'; d.style.height = h + 'px';
  if (!cls.includes('torch') && !cls.includes('gnome')) d.style.backgroundImage = `url(${f})`;
  d.style.left = (cx - w / 2) + 'px';
  d.style.top = (mode === 'floor' ? y - b : mode === 'ceil' ? y - t : y) + 'px';
  if (z) d.style.zIndex = z;
  layers[layer].appendChild(d);
  return d;
}

/* ---------- hitbox helpers (press H to see them) ---------- */
function hbox(x, y, w, h, kind) {
  const d = document.createElement('div');
  d.className = 'hb ' + kind;
  d.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  layers.hb.appendChild(d); return d;
}

/* ---------- rock / lava tile info ---------- */
/* TI[id] = [solid x start, solid x end, solid y start, solid y end] measured from each tile's pixels */
const TI = {"1":[13,64,14,64],"2":[0,64,13,64],"3":[0,51,14,64],"4":[13,64,0,64],"5":[0,64,0,64],"6":[0,52,0,64],"7":[0,47,0,45],"8":[0,64,0,54],"9":[17,64,0,43],"10":[0,64,0,64],"11":[0,64,0,64],"12":[0,64,0,64],"13":[0,64,0,64],"14":[0,64,0,64],"15":[0,64,0,64],"16":[0,64,0,64],"17":[0,64,0,64],"18":[0,64,0,64],"19":[0,64,0,64],"20":[0,64,0,64],"21":[0,64,0,64],"22":[0,64,0,64],"23":[17,64,0,43],"24":[0,47,0,45],"25":[13,64,14,64],"26":[0,51,14,64],"27":[0,64,13,51],"28":[3,61,13,50],"29":[13,64,14,50],"30":[0,64,13,51],"31":[0,51,14,51],"32":[14,51,28,64],"33":[22,64,14,46],"34":[0,42,14,46],"35":[14,50,0,64],"36":[19,43,0,26]};
const srcOf = s => typeof s === 'number' ? 'Tiles_rock/tile' + s + '.png'
                 : s[0] === 'L' ? 'Tiles_lava/lava_tile' + s.slice(1) + '.png'
                 : 'Details/bridge' + s.slice(1) + '.png';
const rint = (a, b) => Math.floor(rand(a, b + 1));

/* ---------- structure builder ---------- */
function Ctx(x, surf, y0off = 14) {
  return { x, surf, y0: surf - y0off, tiles: [], solids: [], ow: [], hz: [], walk: [],
           bx0: 1e9, bx1: -1e9, by0: surf - 14, by1: surf, bottom: surf + 40 };
}
function put(c, spec, col, row, dy = 0, bridge = false) {
  const tx = c.x + col * T, ty = c.y0 + row * T + dy;
  c.tiles.push({ spec, tx, ty, bridge });
  c.bx0 = Math.min(c.bx0, tx); c.bx1 = Math.max(c.bx1, tx + T);
  c.by0 = Math.min(c.by0, ty); c.by1 = Math.max(c.by1, ty + T);
}
/* group tiles of one row into runs of neighbouring columns */
function runs(items) {
  items.sort((a, b) => a.col - b.col);
  const out = []; let cur = null;
  for (const it of items) {
    if (cur && it.col === cur[cur.length - 1].col + 1) cur.push(it); else out.push(cur = [it]);
  }
  return out;
}
const xr = (c, run) => [c.x + run[0].col * T + TI[run[0].id][0], c.x + run[run.length - 1].col * T + TI[run[run.length - 1].id][1]];
/* a row of tiles that is walkable on top. solid=true -> blocked from all sides, false -> stand-on-top ledge */
function capRuns(c, items, solid, bottomY) {
  for (const run of runs(items)) {
    const [x0, x1] = xr(c, run);
    const rect = { x: x0, y: c.surf, w: x1 - x0, h: solid ? bottomY - c.surf : 6 };
    (solid ? c.solids : c.ow).push(rect);
    c.walk.push({ x0, x1, top: c.surf });
  }
}
function bodyRuns(c, items, rowTop, hFixed) {
  for (const run of runs(items)) {
    const [x0, x1] = xr(c, run);
    let yt = 1e9, yb = 0;
    for (const it of run) { yt = Math.min(yt, TI[it.id][2]); yb = Math.max(yb, TI[it.id][3]); }
    const top = rowTop + yt, bot = hFixed ? rowTop + hFixed : rowTop + yb;
    c.solids.push({ x: x0, y: top, w: x1 - x0, h: bot - top });
  }
}
const LEFT_EDGE = [4, 4, 4, 11, 13, 15, 17], RIGHT_EDGE = [6, 6, 6, 10, 12, 14];
const WALL_VAR = [10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 22];
const POCKET2 = [['L5', 'L7'], ['L8', 'L10']];

function lavaBowl2(c, col, row, withRock = true) {            // 2-tile lava pocket
  const [a, b] = pick(POCKET2);
  put(c, a, col, row); put(c, b, col + 1, row);
  const tx = c.x + col * T, ty = c.y0 + row * T;
  c.hz.push({ x: tx + 16, y: ty + 21, w: 2 * T - 32, h: 18 });
  if (withRock) c.solids.push({ x: tx + 12, y: ty + 46, w: 2 * T - 24, h: 18 });
}

function buildGround(c, n) {
  const cap = [];
  for (let i = 0; i < n; i++) { put(c, 2, i, 0); cap.push({ col: i, id: 2 }); }
  for (let r = 1; r <= 4; r++) for (let i = 0; i < n; i++) put(c, pick([5, 5, 5, 10, 11, 12, 13]), i, r);
  capRuns(c, cap, true, c.y0 + 5 * T);
  c.bottom = c.y0 + 5 * T;
}

function buildMass(c, n, o) {
  const rows = o.rows;
  let m = 0, s = -1;
  if (o.inlay === 'pair') { m = 2; s = rint(2, n - 4); }
  else if (o.inlay === 'pit') { m = 1; s = rint(2, n - 3); }
  const segs = m ? [[0, s - 1], [s + m, n - 1]] : [[0, n - 1]];
  const capItems = [];
  for (const [a, b] of segs) for (let i = a; i <= b; i++) {
    const id = i === a ? 1 : i === b ? 3 : 2;
    put(c, id, i, 0); capItems.push({ col: i, id });
  }
  if (m === 2) lavaBowl2(c, s, 0);
  if (m === 1) {
    put(c, pick(['L11', 'L12']), s, 0);
    const tx = c.x + s * T, ty = c.y0;
    c.hz.push({ x: tx + 12, y: ty + 22, w: 40, h: 18 });
    c.solids.push({ x: tx + 10, y: ty + 46, w: 44, h: 18 });
  }
  capRuns(c, capItems, true, c.y0 + T);

  let a = 0, b = n - 1;
  for (let r = 1; r <= rows; r++) {
    const na = a + (Math.random() < .35 ? 1 : 0), nb = b - (Math.random() < .35 ? 1 : 0);
    if (nb - na >= 0 && (!m || (na <= 1 && nb >= n - 2))) { a = na; b = nb; }
    const items = [];
    for (let i = a; i <= b; i++) {
      const id = a === b ? 5 : i === a ? pick(LEFT_EDGE) : i === b ? pick(RIGHT_EDGE)
               : Math.random() < .8 ? 5 : pick(WALL_VAR);
      put(c, id, i, r); items.push({ col: i, id });
    }
    bodyRuns(c, items, c.y0 + r * T, T);
  }
  // hanging row (stalactites) and optional lava pocket hanging underneath
  const hr = rows + 1, hang = [], rowTop = c.y0 + hr * T;
  let bs = -1;
  if (o.belly && b - a + 1 >= 2) bs = rint(a, b - 1);
  for (let i = a; i <= b; i++) {
    if (bs >= 0 && (i === bs || i === bs + 1)) continue;
    if (Math.random() < .15 && i !== a && i !== b) continue;
    const id = a === b ? 8 : i === a ? pick([9, 23]) : i === b ? pick([7, 24]) : 8;
    put(c, id, i, hr); hang.push({ col: i, id });
  }
  bodyRuns(c, hang, rowTop, 30);
  if (bs >= 0) lavaBowl2(c, bs, hr, false);
  c.bottom = rowTop + 50;
}

function buildSlab(c, n) {
  const cap = [];
  for (let i = 0; i < n; i++) { const id = i === 0 ? 25 : i === n - 1 ? 26 : 27; put(c, id, i, 0); cap.push({ col: i, id }); }
  put(c, 23, 0, 1); put(c, 24, n - 1, 1);
  capRuns(c, cap, false);
  c.bottom = c.y0 + T + 46;
}
function buildThin(c, n) {
  const cap = [];
  if (n === 1) { put(c, 28, 0, 0); cap.push({ col: 0, id: 28 }); }
  else for (let i = 0; i < n; i++) { const id = i === 0 ? 29 : i === n - 1 ? 31 : 30; put(c, id, i, 0); cap.push({ col: i, id }); }
  capRuns(c, cap, false);
  c.bottom = c.y0 + 48;
}
function buildFloat(c, n) {
  const cap = [];
  for (let i = 0; i < n; i++) { const id = i === 0 ? 33 : i === n - 1 ? 34 : pick([27, 30]); put(c, id, i, 0); cap.push({ col: i, id }); }
  capRuns(c, cap, false);
  c.bottom = c.y0 + 44;
}
function buildBridge(c, n) {
  c.y0 = c.surf - 44;                                      // rope walking line is 44px into the 2x bridge sprite
  for (let i = 0; i < n; i++) put(c, 'B' + (i === 0 ? 1 : i === n - 1 ? 3 : 2), i, 0, 0, true);
  c.ow.push({ x: c.x, y: c.surf, w: n * T, h: 6 });
  c.walk.push({ x0: c.x, x1: c.x + n * T, top: c.surf });
  c.bottom = c.surf + 20; c.by0 = c.surf - 44;
}
function buildPillar(c) {
  c.y0 = c.surf - 28;
  const k = rint(1, 4);
  put(c, 32, 0, 0);
  for (let r = 1; r <= k; r++) put(c, 35, 0, r);
  put(c, 36, 0, k + 1);
  c.solids.push({ x: c.x + 14, y: c.surf, w: 37, h: (k + 1) * T + 24 - 0 });
  c.walk.push({ x0: c.x + 14, x1: c.x + 51, top: c.surf });
  c.bottom = c.y0 + (k + 1) * T + 26; c.by0 = c.y0;
}
function buildTable(c, n) {
  const cap = [];
  for (let i = 0; i < n; i++) { const id = i === 0 ? 29 : i === n - 1 ? 31 : 30; put(c, id, i, 0); cap.push({ col: i, id }); }
  capRuns(c, cap, false);
  const k = rint(1, 3);
  for (const col of [0, n - 1]) {
    for (let r = 0; r < k; r++) put(c, 35, col, 0, 50 + r * T - 0);
    put(c, 36, col, 0, 50 + k * T);
    c.solids.push({ x: c.x + col * T + 14, y: c.y0 + 50, w: 36, h: k * T + 26 });
  }
  c.bx0 = Math.min(c.bx0, c.x); c.by1 = Math.max(c.by1, c.y0 + 50 + (k + 1) * T);
  c.bottom = c.y0 + 48;
}

function build(type, n, x, surf, opt = {}) {
  const c = Ctx(x, surf); c.type = type; c.n = n;
  if (type === 'ground') buildGround(c, n);
  else if (type === 'mass') buildMass(c, n, opt);
  else if (type === 'slab') buildSlab(c, n);
  else if (type === 'thin') buildThin(c, n);
  else if (type === 'float') buildFloat(c, n);
  else if (type === 'bridge') buildBridge(c, n);
  else if (type === 'pillar') buildPillar(c);
  else if (type === 'table') buildTable(c, n);
  c.x0 = Math.min(...c.walk.map(w => w.x0)); c.x1 = Math.max(...c.walk.map(w => w.x1));
  return c;
}

/* ---------- turn a built structure into page elements ---------- */
let platforms = [], gen, mainCount;
function commit(c) {
  const z = 10000000 + Math.round(c.surf);                // lower structures are drawn in front of higher ones
  const p = { c, els: [], solids: c.solids, ow: c.ow, hz: c.hz, x0: c.x0, x1: c.x1, top: c.surf, by0: c.by0 };
  for (const t of c.tiles) {
    const i = document.createElement('img');
    i.className = 'tile' + (t.bridge ? ' bridge' : ''); i.src = srcOf(t.spec); i.draggable = false;
    i.style.left = t.tx + 'px'; i.style.top = t.ty + 'px'; i.style.zIndex = z;
    layers.plats.appendChild(i); p.els.push(i);
  }
  for (const s of c.solids) p.els.push(hbox(s.x, s.y, s.w, s.h, 'solid'));
  for (const s of c.ow) p.els.push(hbox(s.x, s.y, s.w, 6, 'ow'));
  for (const s of c.hz) p.els.push(hbox(s.x, s.y, s.w, s.h, 'hz'));
  c.z = z;
  platforms.push(p);
  return p;
}

function decorate(p, opt = {}) {
  const c = p.c, z = c.z + 1;
  if (c.type === 'ground' || !c.walk.length) return;
  const seg = () => { const s = pick(c.walk); return { s, x: rand(s.x0 + 18, Math.max(s.x0 + 19, s.x1 - 18)) }; };
  const add = (key, cls = '', mode = 'floor', y = null, cx = null) => {
    const q = seg();
    p.els.push(sprite('decor', key, cx ?? q.x, y ?? q.s.top, mode, cls, z));
  };
  const wide = c.walk.some(w => w.x1 - w.x0 >= 110);
  if (wide && Math.random() < .4) { const k = Math.random() < .5 ? 'torch1' : 'torch2'; add(k, k); }
  if (Math.random() < .55) add(pick(['mush1', 'mush2', 'mush3', 'mush4', 'mush5', 'mush6', 'mush7']));
  if (Math.random() < .35) add(pick(['stal1', 'stal2', 'stal3']));
  if (c.walk.some(w => w.x1 - w.x0 >= 200) && Math.random() < .15) add(pick(['trap2', 'trap3']));
  if (c.type !== 'mass' && c.type !== 'pillar' && Math.random() < .75)
    add(pick(['stac1', 'stac2', 'stac2', 'stac3', 'stac4', 'stac5']), '', 'ceil', c.bottom - 6, c.x + rand(20, (c.n || 1) * T - 20));
  // small lava bowls sitting on a ledge (touching them burns)
  if (!opt.noBowl) for (const s of c.walk) if (s.x1 - s.x0 >= 150 && Math.random() < .22) {
    const bx = Math.round(rand(s.x0 + 30, s.x1 - 72)), ty = s.top - 36, id = pick(['L13', 'L14']);
    const i = document.createElement('img');
    i.className = 'tile'; i.src = srcOf(id); i.style.left = bx + 'px'; i.style.top = ty + 'px'; i.style.zIndex = z;
    layers.plats.appendChild(i); p.els.push(i);
    const hz = { x: bx + 12, y: ty + 17, w: 28, h: 16 }; p.hz.push(hz); p.els.push(hbox(hz.x, hz.y, hz.w, hz.h, 'hz'));
    break;
  }
  if (Math.random() < .15) p.els.push(sprite('back', 'hole2', rand(60, W - 60), c.surf - rand(100, 180), 'floor'));
}

/* ---------- endless generation ---------- */
const GAP = 88;
const TYPES = [                               // type, weight, min n, max n
  ['mass', .30, 2, 7], ['slab', .12, 2, 6], ['thin', .11, 1, 5], ['float', .10, 2, 4],
  ['bridge', .10, 3, 6], ['pillar', .07, 1, 1], ['table', .10, 3, 6]
];
function chooseType() {
  let r = Math.random() * TYPES.reduce((s, t) => s + t[1], 0);
  for (const t of TYPES) { if ((r -= t[1]) < 0) return [t[0], rint(t[2], t[3])]; }
  return ['mass', 3];
}
function massOpts(n) {
  const r = Math.random(), rows = r < .2 ? 0 : r < .55 ? 1 : r < .85 ? 2 : 3;
  const o = { rows, belly: Math.random() < .22 };
  if (n >= 6 && Math.random() < .4) o.inlay = 'pair';
  else if (n >= 5 && Math.random() < .3) o.inlay = 'pit';
  return o;
}
function blocked(c) {
  const m = 8;
  return platforms.some(q => q.c.bx1 + m > c.bx0 && q.c.bx0 - m < c.bx1 && q.c.by1 + m > c.by0 && q.c.by0 - m < c.by1);
}
function addMain() {
  mainCount++;
  const isCp = mainCount % 10 === 0;
  for (let attempt = 0; attempt < 16; attempt++) {
    let [type, n] = isCp ? ['mass', 5] : chooseType();
    if (attempt > 9) { type = 'thin'; n = rint(2, 4); }
    const surf = Math.round(gen.surf - rand(70, 104)), w = n * T;
    const lo = Math.max(0, gen.x0 - GAP - w), hi = Math.min(W - w, gen.x1 + GAP);
    if (hi < lo) continue;
    const r = Math.random();
    const x = Math.round(Math.max(lo, Math.min(hi, r < .5 ? rand(lo, hi) : r < .75 ? lo + rand(0, 50) : hi - rand(0, 50))));
    const opt = type === 'mass' ? (isCp ? { rows: 1 } : massOpts(n)) : {};
    const c = build(type, n, x, surf, opt);
    if (blocked(c)) continue;
    const p = commit(c);
    decorate(p, { noBowl: isCp });
    if (isCp) {
      const s = c.walk[0], cx = (s.x0 + s.x1) / 2;
      const g = sprite('decor', 'gnome', cx, c.surf, 'floor', 'gnome', c.z + 2);
      p.els.push(g); p.gnome = { el: g, x: cx - 16, y: c.surf - 60, w: 32, h: 60, on: false, surf: c.surf, cx };
      const hbx = hbox(cx - 16, c.surf - 60, 32, 60, 'cp'); p.els.push(hbx);
    }
    gen = { x0: c.x0, x1: c.x1, surf };
    // optional extra platform off to the side
    if (!isCp && Math.random() < .35) {
      for (let k = 0; k < 6; k++) {
        const [t2, n2] = pick([['thin', rint(2, 3)], ['slab', rint(2, 4)], ['float', 2], ['mass', rint(2, 3)], ['pillar', 1]]);
        const x2 = Math.round(rand(10, W - n2 * T - 10)), s2 = Math.round(surf + rand(-40, 40));
        const c2 = build(t2, n2, x2, s2, t2 === 'mass' ? { rows: rint(0, 1) } : {});
        if (blocked(c2) || (c2.bx1 > c.bx0 - 30 && c2.bx0 < c.bx1 + 30)) continue;
        const p2 = commit(c2); decorate(p2); break;
      }
    }
    return;
  }
}

function buildLevel() {
  for (const k in layers) layers[k].innerHTML = '';
  platforms = [];
  const c = build('ground', 15, 0, 0);
  const g = commit(c);
  g.els.push(sprite('decor', 'door', 120, 0, 'floor', '', c.z + 1));
  g.els.push(sprite('decor', 'stal5', 820, 0, 'floor', '', c.z + 1));
  g.els.push(sprite('decor', 'stal4', 60, 0, 'floor', '', c.z + 1));
  g.els.push(sprite('decor', 'torch2', 300, 0, 'floor', 'torch2', c.z + 1));
  g.els.push(sprite('decor', 'torch2', 640, 0, 'floor', 'torch2', c.z + 1));
  g.els.push(sprite('decor', 'mush6', 470, 0, 'floor', '', c.z + 1));
  gen = { x0: 330, x1: 630, surf: 0 }; mainCount = 0;
}

/* ---------- player ---------- */
const P = { x: 0, y: 0, vx: 0, vy: 0, w: 28, h: 58, ox: 18, oy: 2, on: false, face: 1 };
const SPEED = 270, JUMP = 740, GRAV = 2000;
let lavaY = 450, playTime = 0, state = 'play', coyote = 0;
let cp = { cx: 480, surf: 0, drop: 450 };
let cpCount = 0, bestM = 0, camY = -380;
const playerHb = hbox(0, 0, P.w, P.h, 'player');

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
  if (e.code === 'KeyH') document.body.classList.toggle('debug');
});
addEventListener('keyup', e => keys[e.code] = false);
const hold = (id, code) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => { keys[code] = true; e.preventDefault(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => keys[code] = false));
};
hold('bl', 'ArrowLeft'); hold('br', 'ArrowRight'); hold('bj', 'Space');
$('again').onclick = respawn;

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

/* ---------- lava surface: the wavy lava tiles (3 and 4) over a lava fill ---------- */
(function buildLava() {
  lavaEl.innerHTML = '<div class="lsurf"></div><div class="lfill"></div>';
  const row = lavaEl.firstChild;
  for (let i = 0; i < 19; i++) {
    const t = document.createElement('img');
    t.src = 'Tiles_lava/lava_tile' + (i % 2 ? 4 : 3) + '.png'; t.draggable = false; row.appendChild(t);
  }
})();

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const hitbox = () => ({ x: P.x + P.ox, y: P.y + P.oy, w: P.w, h: P.h });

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

    // gather nearby structures
    const near = platforms.filter(p => p.c.by1 > P.y - 500 && p.c.by0 < P.y + 500);
    const solids = [], ows = [], hzs = [];
    for (const p of near) { solids.push(...p.solids); ows.push(...p.ow); hzs.push(...p.hz); }

    // horizontal move, blocked by solid structures
    P.x += P.vx * dt;
    P.x = Math.max(-P.ox, Math.min(W - P.ox - P.w, P.x));
    for (const s of solids) {
      if (overlap(hitbox(), s)) { if (P.vx > 0) P.x = s.x - P.w - P.ox; else if (P.vx < 0) P.x = s.x + s.w - P.ox; }
    }
    // vertical move: land on tops, bump heads on undersides, one-way ledges
    const prevB = P.y + P.oy + P.h;
    P.vy += GRAV * dt; P.y += P.vy * dt; P.on = false;
    for (const s of solids) {
      if (overlap(hitbox(), s)) {
        if (P.vy > 0 || prevB <= s.y + 1) { P.y = s.y - P.h - P.oy; P.vy = 0; P.on = true; }
        else if (P.vy < 0) { P.y = s.y + s.h - P.oy; P.vy = 0; }
      }
    }
    if (P.vy >= 0) {
      const b = hitbox();
      for (const o of ows) {
        if (b.x + b.w > o.x && b.x < o.x + o.w && prevB <= o.y + 4 && b.y + b.h >= o.y) {
          P.y = o.y - P.h - P.oy; P.vy = 0; P.on = true; break;
        }
      }
    }

    // lava pockets burn too
    const hb = hitbox(), sm = { x: hb.x + 3, y: hb.y + 3, w: hb.w - 6, h: hb.h - 6 };
    const burned = hzs.some(h => overlap(sm, h));

    // checkpoints
    for (const p of near) {
      const g = p.gnome;
      if (g && !g.on && overlap(hb, g)) {
        g.on = true; g.el.classList.add('on');
        cp = { cx: g.cx, surf: g.surf, drop: 420 }; cpCount++; toast('Checkpoint reached');
      }
    }

    // endless generation + cleanup
    while (gen.surf > camY - 900) addMain();
    platforms = platforms.filter(p => {
      if (p.c.by0 > lavaY + 900) { p.els.forEach(e => e.remove()); return false; }
      return true;
    });

    if (burned || P.y + P.oy + P.h - 10 > lavaY) {
      state = 'dead';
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
  playerHb.style.left = (P.x + P.ox) + 'px'; playerHb.style.top = (P.y + P.oy) + 'px';
  lavaEl.style.top = (lavaY - 17) + 'px';
  const target = Math.min(-VH * 0.3, P.y - VH * 0.55);
  camY += (target - camY) * Math.min(1, dt * 6);
  world.style.transform = `translateY(${-camY}px)`;
  updateBg(camY);
  requestAnimationFrame(frame);
}

newGame();
requestAnimationFrame(frame);
