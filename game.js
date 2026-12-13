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
  hole1: [D + 'hole1.png', 32, 32, 31, 1],        hole2: [D + 'hole2.png', 64, 64, 53, 10],
  door:  [D + 'door.png', 128, 128, 106, 21],     chest: [D + 'chest.png', 64, 64, 49, 14],
  trap2: [D + 'trap2.png', 128, 128, 96, 32],     trap3: [D + 'trap3.png', 128, 128, 98, 35],
  torch1: [D + 'torch1_1.png', 64, 64, 50, 13],   torch2: [D + 'torch2_1.png', 64, 64, 60, 9],
  torch3: [D + 'torch3_1.png', 64, 64, 60, 9],    gnome: [D + 'marker_statue3.png', 64, 64, 62, 2],
  statue1: [D + 'marker_statue1.png', 64, 64, 62, 2], statue2: [D + 'marker_statue2.png', 64, 64, 62, 2],
  statue4: [D + 'marker_statue4.png', 64, 64, 62, 2],
  stalag1: [D + 'stalagnate1.png', 128, 128, 104, 23], stalag2: [D + 'stalagnate2.png', 256, 256, 204, 52]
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
           bx0: 1e9, bx1: -1e9, by0: surf - 14, by1: surf, bottom: surf + 40, back: [] };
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

const POCKET3 = [['L5', 'L6', 'L7'], ['L8', 'L9', 'L10']];
function lavaBowl(c, col, row, m = 2, withRock = true) {        // lava pool, 2 or 3 tiles wide
  const tiles = m === 3 ? pick(POCKET3) : pick(POCKET2);
  tiles.forEach((id, k) => put(c, id, col + k, row));
  const tx = c.x + col * T, ty = c.y0 + row * T;
  c.hz.push({ x: tx + 16, y: ty + 21, w: m * T - 32, h: 18 });
  if (withRock) c.solids.push({ x: tx + 12, y: ty + 46, w: m * T - 24, h: 18 });
}

function buildGround(c, n) {
  const P0 = 11, PM = 2;                                      // big lava pool in the floor, right side
  const cap = [];
  for (let i = 0; i < n; i++) {
    if (i >= P0 && i < P0 + PM) continue;
    const id = i === P0 - 1 ? 3 : i === P0 + PM ? 1 : 2;
    put(c, id, i, 0); cap.push({ col: i, id });
  }
  lavaBowl(c, P0, 0, PM, true);
  for (let r = 1; r <= 4; r++) for (let i = 0; i < n; i++) put(c, pick([5, 5, 5, 10, 11, 12, 13]), i, r);
  capRuns(c, cap, true, c.y0 + 5 * T);
  c.bottom = c.y0 + 5 * T;
}

function buildMass(c, n, o) {
  const rows = o.rows;
  let m = 0, s = -1;
  if (o.inlay === 'triple') { m = 3; s = rint(2, n - 5); }
  else if (o.inlay === 'pair') { m = 2; s = rint(2, n - 4); }
  else if (o.inlay === 'pit') { m = 1; s = rint(2, n - 3); }
  const segs = m ? [[0, s - 1], [s + m, n - 1]] : [[0, n - 1]];
  const capItems = [];
  for (const [a, b] of segs) for (let i = a; i <= b; i++) {
    const id = i === a ? 1 : i === b ? 3 : 2;
    put(c, id, i, 0); capItems.push({ col: i, id });
  }
  if (m >= 2) lavaBowl(c, s, 0, m, true);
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
  const bm = (b - a + 1 >= 3 && Math.random() < .4) ? 3 : 2;
  if (o.belly && b - a + 1 >= 2) bs = rint(a, b - bm + 1);
  for (let i = a; i <= b; i++) {
    if (bs >= 0 && i >= bs && i < bs + bm) continue;
    if (Math.random() < .15 && i !== a && i !== b) continue;
    const id = a === b ? 8 : i === a ? pick([9, 23]) : i === b ? pick([7, 24]) : 8;
    put(c, id, i, hr); hang.push({ col: i, id });
  }
  bodyRuns(c, hang, rowTop, 30);
  if (bs >= 0) lavaBowl(c, bs, hr, bm, false);
  c.bottom = rowTop + 50;
  if (rows >= 1 && Math.random() < .5) {                   // darker rock mass behind the structure for depth
    for (let r = 1; r <= rows + 1; r++) for (let i = 0; i < n; i++) {
      if (Math.random() < .75)
        c.back.push({ spec: Math.random() < .8 ? 5 : pick(WALL_VAR), tx: c.x + i * T, ty: c.y0 + r * T });
    }
  }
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

function buildArch(c, n) {
  const m = Math.max(4, n);
  // left and right anchored rock piers
  put(c, 1, 0, 0); put(c, 4, 0, 1); put(c, 9, 0, 2);
  put(c, 3, m - 1, 0); put(c, 6, m - 1, 1); put(c, 7, m - 1, 2);
  c.solids.push(
    { x: c.x + TI[1][0], y: c.surf, w: T - TI[1][0], h: 2 * T - 14 + 30 },
    { x: c.x + (m - 1) * T, y: c.surf, w: TI[3][1], h: 2 * T - 14 + 30 }
  );
  // rope bridge spanning between the piers (walkable line matches c.surf)
  const bCols = m - 2;
  for (let i = 0; i < bCols; i++) {
    const bId = i === 0 ? 'B1' : i === bCols - 1 ? 'B3' : 'B2';
    put(c, bId, 1 + i, 0, -30, true);
  }
  c.ow.push({ x: c.x + T, y: c.surf, w: bCols * T, h: 6 });
  c.walk.push({ x0: c.x + TI[1][0], x1: c.x + (m - 1) * T + TI[3][1], top: c.surf });
  c.bottom = c.y0 + 2 * T + 44;
}
function buildTiered(c, n) {
  const m = Math.max(4, n);
  // lower solid rock base
  const cap = [];
  for (let i = 0; i < m; i++) {
    const id = i === 0 ? 1 : i === m - 1 ? 3 : 2;
    put(c, id, i, 0); cap.push({ col: i, id });
  }
  for (let i = 0; i < m; i++) {
    const id = i === 0 ? pick([9, 23]) : i === m - 1 ? pick([7, 24]) : 8;
    put(c, id, i, 1);
  }
  capRuns(c, cap, true, c.y0 + T + 28);
  // upper one-way terrace offset to left or right
  const upN = Math.min(3, Math.max(2, m - 2));
  const onRight = Math.random() < .5;
  const upCol = onRight ? m - upN : 0;
  const tierH = 118;
  const upSurf = c.surf - tierH;
  const upY0 = upSurf - 14;
  for (let i = 0; i < upN; i++) {
    const id = i === 0 ? 29 : i === upN - 1 ? 31 : 30;
    const tx = c.x + (upCol + i) * T, ty = upY0;
    c.tiles.push({ spec: id, tx, ty, bridge: false });
    c.bx0 = Math.min(c.bx0, tx); c.bx1 = Math.max(c.bx1, tx + T);
    c.by0 = Math.min(c.by0, ty);
  }
  const ux0 = c.x + upCol * T + TI[29][0], ux1 = c.x + (upCol + upN - 1) * T + TI[31][1];
  c.ow.push({ x: ux0, y: upSurf, w: ux1 - ux0, h: 6 });
  c.walk.push({ x0: ux0, x1: ux1, top: upSurf });
  // connected ladder linking lower deck to upper terrace
  const lx = onRight ? ux0 + 28 : ux1 - 28;
  c.ladderSpec = { cx: lx, topY: upSurf, bottomY: c.surf };
  c.topSurf = upSurf; c.topX0 = ux0; c.topX1 = ux1;
  c.bottom = c.y0 + T + 48;
}
function buildSteps(c, n) {
  const dir = Math.random() < .5 ? 1 : -1;
  const w1 = 2, w2 = 2, stepH = 74;
  const col1 = dir > 0 ? 0 : Math.max(2, n - w1);
  const col2 = dir > 0 ? col1 + 2 : Math.max(0, col1 - 2);
  // lower ledge
  for (let i = 0; i < w1; i++) {
    const id = i === 0 ? 29 : 31;
    put(c, id, col1 + i, 0);
  }
  const lx0 = c.x + col1 * T + TI[29][0], lx1 = c.x + (col1 + w1 - 1) * T + TI[31][1];
  c.ow.push({ x: lx0, y: c.surf, w: lx1 - lx0, h: 6 });
  c.walk.push({ x0: lx0, x1: lx1, top: c.surf });
  // upper ledge
  const upSurf = c.surf - stepH, upY0 = upSurf - 14;
  for (let i = 0; i < w2; i++) {
    const id = i === 0 ? 29 : 31;
    const tx = c.x + (col2 + i) * T, ty = upY0;
    c.tiles.push({ spec: id, tx, ty, bridge: false });
    c.bx0 = Math.min(c.bx0, tx); c.bx1 = Math.max(c.bx1, tx + T);
    c.by0 = Math.min(c.by0, ty);
  }
  const ux0 = c.x + col2 * T + TI[29][0], ux1 = c.x + (col2 + w2 - 1) * T + TI[31][1];
  c.ow.push({ x: ux0, y: upSurf, w: ux1 - ux0, h: 6 });
  c.walk.push({ x0: ux0, x1: ux1, top: upSurf });
  c.topSurf = upSurf; c.topX0 = ux0; c.topX1 = ux1;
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
  else if (type === 'arch') buildArch(c, n);
  else if (type === 'tiered') buildTiered(c, n);
  else if (type === 'steps') buildSteps(c, n);
  c.x0 = Math.min(...c.walk.map(w => w.x0)); c.x1 = Math.max(...c.walk.map(w => w.x1));
  // overlap checks use the real collision shapes, not the dangling stalactite tips
  let yb = c.surf + 10;
  for (const r of [...c.solids, ...c.hz, ...c.ow]) yb = Math.max(yb, r.y + r.h);
  c.by1 = yb;
  return c;
}

/* ---------- turn a built structure into page elements ---------- */
let platforms = [], gen, mainCount;
function commit(c) {
  const z = (10000000 + Math.round(c.surf)) * 5;           // lower structures are drawn in front of higher ones
  const p = { c, els: [], solids: c.solids, ow: c.ow, hz: c.hz, ladders: [], items: [], x0: c.x0, x1: c.x1, top: c.surf, by0: c.by0 };
  for (const t of c.back) {
    const i = document.createElement('img');
    i.className = 'tile dark'; i.src = srcOf(t.spec); i.draggable = false;
    i.style.left = t.tx + 'px'; i.style.top = t.ty + 'px'; i.style.zIndex = z + 1;
    layers.plats.appendChild(i); p.els.push(i);
  }
  for (const t of c.tiles) {
    const i = document.createElement('img');
    i.className = 'tile' + (t.bridge ? ' bridge' : ''); i.src = srcOf(t.spec); i.draggable = false;
    i.style.left = t.tx + 'px'; i.style.top = t.ty + 'px'; i.style.zIndex = z + 2;
    layers.plats.appendChild(i); p.els.push(i);
  }
  for (const s of c.solids) p.els.push(hbox(s.x, s.y, s.w, s.h, 'solid'));
  for (const s of c.ow) p.els.push(hbox(s.x, s.y, s.w, 6, 'ow'));
  for (const s of c.hz) p.els.push(hbox(s.x, s.y, s.w, s.h, 'hz'));
  c.z = z;
  if (c.ladderSpec) addLadder(p, c.ladderSpec.cx, c.ladderSpec.topY, c.ladderSpec.bottomY, z + 3, true);
  platforms.push(p);
  return p;
}

/* seamless climbable ladder connecting topY down to bottomY, clipped flush on bottomY */
function addLadder(p, cx, topY, bottomY, z, withCoins = false) {
  const span = bottomY - topY;
  if (span < 52) return null;
  const LW = 44, topPad = 16, totalH = Math.round(span + topPad);
  const segs = Math.max(2, Math.ceil(totalH / LW));
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:absolute;left:${Math.round(cx - LW / 2)}px;top:${Math.round(topY - topPad)}px;width:${LW}px;height:${totalH}px;overflow:hidden;pointer-events:none;z-index:${z}`;
  for (let i = 0; i < segs; i++) {
    const img = i === 0 ? 'stair1.png' : i === segs - 1 ? 'stair3.png' : 'stair2.png';
    const d = document.createElement('div');
    d.className = 'spr';
    d.style.cssText = `left:0;top:${i * LW}px;width:${LW}px;height:${LW}px;background-image:url(${D + img});background-size:${LW}px ${LW}px`;
    wrap.appendChild(d);
  }
  layers.decor.appendChild(wrap); p.els.push(wrap);
  const lb = { x: Math.round(cx - 14), y: Math.round(topY - 10), w: 28, h: Math.round(span + 12) };
  p.ladders.push(lb);
  p.els.push(hbox(lb.x, lb.y, lb.w, lb.h, 'lad'));
  p.c.by1 = Math.max(p.c.by1, lb.y + lb.h);
  if (withCoins && span >= 92) {
    const count = Math.min(3, Math.floor(span / 46));
    for (let k = 1; k <= count; k++) {
      const cy = topY + (span * k) / (count + 1);
      if (freeSpot(cx, cy)) item(p, 'coin', cx, cy, z + 1);
    }
  }
  return lb;
}

/* collectibles: animated coins and stars from the Items folder */
function item(p, kind, cx, cy, z) {
  const d = document.createElement('div');
  d.className = 'item ' + kind;
  d.style.left = (cx - 16) + 'px'; d.style.top = (cy - 16) + 'px'; d.style.zIndex = z;
  layers.decor.appendChild(d); p.els.push(d);
  p.items.push({ x: cx - 12, y: cy - 12, w: 24, h: 24, el: d, kind, got: false });
}
const MUSH = ['mush1', 'mush2', 'mush3', 'mush4', 'mush5', 'mush6', 'mush7'];
/* mushrooms, torches, stalagmites, chests/statues and collectibles along walkable surfaces without overlapping */
function sprinkle(p, segs, z, noItems) {
  if (!segs.length) return;
  const used = [];
  if (p.ladders) for (const l of p.ladders) used.push(l.x + l.w / 2);
  const pickSpot = (minW = 40) => {
    const valid = segs.filter(s => s.x1 - s.x0 >= minW);
    if (!valid.length) return null;
    for (let k = 0; k < 8; k++) {
      const s = pick(valid), x = rand(s.x0 + 22, s.x1 - 22);
      if (used.every(ux => Math.abs(ux - x) >= 44) && freeSpot(x, s.top - 16)) {
        used.push(x);
        return { s, x };
      }
    }
    return null;
  };
  const add = (key, cls = '', minW = 44) => {
    const q = pickSpot(minW);
    if (q) p.els.push(sprite('decor', key, q.x, q.s.top, 'floor', cls, z));
  };
  if (Math.random() < .32) { const k = pick(['torch1', 'torch2', 'torch3']); add(k, k, 96); }
  if (Math.random() < .26) add(pick(MUSH), '', 44);
  if (Math.random() < .16) add(pick(['stal1', 'stal2', 'stal3']), '', 56);
  if (Math.random() < .16) add(pick(['chest', 'statue1', 'statue2', 'statue4']), '', 140);
  if (noItems) return;
  if (p.c && p.c.type === 'tiered' && p.c.topSurf !== undefined && Math.random() < .6) {
    const sx = (p.c.topX0 + p.c.topX1) / 2;
    if (freeSpot(sx, p.c.topSurf - 36)) item(p, 'star', sx, p.c.topSurf - 36, z + 1);
    return;
  }
  if (Math.random() < .45) {
    const valid = segs.filter(s => s.x1 - s.x0 >= 64);
    if (valid.length) {
      const s = pick(valid), maxN = Math.min(3, Math.floor((s.x1 - s.x0 - 24) / 34));
      const n = rint(1, Math.max(1, maxN));
      const cx = rand(s.x0 + 18 + (n - 1) * 17, s.x1 - 18 - (n - 1) * 17);
      const x0 = cx - (n - 1) * 17;
      for (let i = 0; i < n; i++) {
        const ix = x0 + i * 34, iy = s.top - 26;
        if (freeSpot(ix, iy)) item(p, 'coin', ix, iy, z + 1);
      }
    }
  } else if (Math.random() < .24) {
    const q = pickSpot(56);
    if (q && freeSpot(q.x, q.s.top - 38)) item(p, 'star', q.x, q.s.top - 38, z + 1);
  }
}

function decorate(p, opt = {}) {
  const c = p.c, z = c.z + 3;
  if (c.type === 'ground' || !c.walk.length) return;
  sprinkle(p, c.walk, z, opt.noItems);
  if (c.type !== 'arch' && c.walk.some(w => w.x1 - w.x0 >= 200) && Math.random() < .08)
    p.els.push(sprite('decor', pick(['trap2', 'trap3']), rand(c.x0 + 48, c.x1 - 48), c.surf, 'floor', '', z));
  if (c.type !== 'mass' && c.type !== 'pillar' && c.type !== 'arch' && Math.random() < .35)
    p.els.push(sprite('decor', pick(['stac1', 'stac2', 'stac2', 'stac3']), c.x + rand(24, Math.max(25, (c.n || 1) * T - 24)), c.bottom - 6, 'ceil', '', z));
  if (Math.random() < .1) p.els.push(sprite('back', pick(['hole1', 'hole2']), rand(160, W - 160), c.surf - rand(100, 170), 'floor'));
  if (Math.random() < .08) p.els.push(sprite('back', pick(['stalag1', 'stalag2']), rand(170, W - 170), c.surf - rand(40, 110), 'floor'));
}

/* ---------- cave walls (left and right) with rock ledges ---------- */
const WALLZ = 40000000;
let WD = {}, wallLow = 0;
const clampW = v => Math.max(1, Math.min(2, v));
function resetWalls() { WD = { 0: { l: 1, r: 1 } }; wallLow = 0; }
function genWalls(topY) {
  while (wallLow * T > topY) {
    const prev = WD[wallLow], r = --wallLow;
    WD[r] = { l: clampW(prev.l + pick([-1, 0, 0, 0, 1])), r: clampW(prev.r + pick([-1, 0, 0, 0, 1])) };
    if (r + 1 <= -1) buildWallRow(r + 1);
  }
}
function wallExtent(y0, y1) {                            // widest wall (px) beside a height range
  let l = 0, r = 0;
  for (let k = Math.floor(y0 / T) - 1; k <= Math.floor(y1 / T) + 1; k++) {
    const w = WD[k]; if (w && k <= -1) { l = Math.max(l, w.l); r = Math.max(r, w.r); }
  }
  return [l * T, r * T];
}
function buildWallRow(r) {
  const cur = WD[r], above = WD[r - 1], rowTop = r * T;
  for (const side of ['l', 'r']) {
    const k = cur[side], ka = above[side], left = side === 'l';
    const p = { c: { bx0: left ? 0 : W - k * T, bx1: left ? k * T : W, by0: rowTop, by1: rowTop + T, type: 'wall', z: WALLZ },
                els: [], solids: [], ow: [], hz: [], ladders: [], items: [], top: rowTop, wall: true };
    const exp = k > ka, a = Math.min(ka, k);
    let innerId = 5;
    for (let i = 0; i < k; i++) {
      const inner = i === k - 1, ex = exp && i >= a;
      const id = ex ? (inner ? (left ? 3 : 1) : 2)
               : inner ? pick(left ? RIGHT_EDGE : LEFT_EDGE) : (Math.random() < .8 ? 5 : pick(WALL_VAR));
      if (inner) innerId = id;
      const x = left ? i * T : W - (i + 1) * T;
      const im = document.createElement('img');
      im.className = 'tile'; im.src = srcOf(id); im.draggable = false;
      im.style.left = x + 'px'; im.style.top = rowTop + 'px'; im.style.zIndex = WALLZ;
      layers.plats.appendChild(im); p.els.push(im);
    }
    const walk = [];
    if (left) {
      const edge = (k - 1) * T + TI[innerId][1];
      if (exp) {
        p.solids.push({ x: 0, y: rowTop, w: a * T, h: T }, { x: a * T, y: rowTop + 14, w: edge - a * T, h: T - 14 });
        walk.push({ x0: a * T, x1: edge, top: rowTop + 14 });
      } else p.solids.push({ x: 0, y: rowTop, w: edge, h: T });
    } else {
      const edge = W - k * T + TI[innerId][0];
      if (exp) {
        p.solids.push({ x: W - a * T, y: rowTop, w: a * T, h: T }, { x: edge, y: rowTop + 14, w: W - a * T - edge, h: T - 14 });
        walk.push({ x0: edge, x1: W - a * T, top: rowTop + 14 });
      } else p.solids.push({ x: edge, y: rowTop, w: W - edge, h: T });
    }
    for (const s of p.solids) p.els.push(hbox(s.x, s.y, s.w, s.h, 'solid'));
    sprinkle(p, walk.filter(w => w.x1 - w.x0 > 40), WALLZ + 1);
    platforms.push(p);
  }
}

/* ---------- endless generation ---------- */
const difficulty = () => Math.min(1, mainCount / 50);
const clamp01 = v => Math.max(0, Math.min(1, v));
/* type, weight when easy, weight when hard, min n, max n (hard levels favour small, precarious pieces) */
const TYPES = [
  ['mass', .24, .14, 3, 7], ['slab', .10, .09, 2, 4], ['thin', .07, .16, 2, 3], ['float', .06, .12, 2, 3],
  ['arch', .13, .11, 4, 6], ['tiered', .15, .13, 4, 6], ['steps', .12, .11, 4, 5],
  ['pillar', .06, .07, 1, 1], ['table', .07, .07, 3, 5]
];
/* short memory of what was just built, so the generator can avoid repeating itself and clumping */
let hist = [], lastDirs = [], lastType = '', lastN = 0, lastPool = -99, lastDip = false;
function chooseType(d) {
  const ws = TYPES.map(t => t[1] + (t[2] - t[1]) * d).map((w, i) => TYPES[i][0] === lastType ? w * .2 : w);
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < TYPES.length; i++) {
    if ((r -= ws[i]) < 0) {
      const [name, , , lo, hi] = TYPES[i], top = Math.max(lo, hi - Math.round((hi - lo) * .4 * d));
      let n = rint(lo, top);
      if (n === lastN && top > lo && Math.random() < .6) n = rint(lo, top);      // dodge same-size repeats
      return [name, n];
    }
  }
  return ['mass', 3];
}
function massOpts(n, d) {
  const r = Math.random(), rows = r < .2 ? 0 : r < .7 ? 1 : 2;
  const o = { rows, belly: Math.random() < .18 + .15 * d };
  if (n >= 7 && Math.random() < .55 + .25 * d) o.inlay = Math.random() < .5 ? 'triple' : 'pair';
  else if (n >= 6 && Math.random() < .5 + .25 * d) o.inlay = 'pair';
  else if (n >= 5 && Math.random() < .35 + .3 * d) o.inlay = 'pit';
  return o;
}
/* pick an x in [lo,hi]: sample several spots and favour the one furthest from the last few platforms,
   with plenty of noise so it never settles into a pattern and never hugs one side */
function pickX(lo, hi, w, d = 0) {
  if (Math.random() < .12) return Math.round(rand(lo, hi));
  const recent = hist.slice(-4), mid = (gen.x0 + gen.x1) / 2;
  let best = lo, bestS = -1e9;
  for (let k = 0; k < 8; k++) {
    const x = Math.round(rand(lo, hi)), cx = x + w / 2;
    const near = recent.length ? Math.min(380, ...recent.map(h => Math.abs(cx - h))) : 380;
    const dir = cx >= mid ? 1 : -1;
    const streak = lastDirs.length >= 2 && lastDirs.slice(-2).every(v => v === dir);
    const gx = Math.max(0, x > gen.x1 ? x - gen.x1 : gen.x0 - (x + w));     // jump distance this spot would demand
    const sc = near + rand(0, 130) - (streak ? 90 : 0) + d * 1.3 * Math.min(gx, 170);
    if (sc > bestS) { bestS = sc; best = x; }
  }
  return best;
}
const remember = (cx, mid) => {
  hist.push(cx); if (hist.length > 8) hist.shift();
  lastDirs.push(cx >= mid ? 1 : -1); if (lastDirs.length > 3) lastDirs.shift();
};
function blocked(c, m = 36) {
  return platforms.some(q => q.c.bx1 + m > c.bx0 && q.c.bx0 - m < c.bx1 && q.c.by1 + m > c.by0 && q.c.by0 - m < c.by1);
}
function freeSpot(x, y) {
  const b = { x: x - 14, y: y - 14, w: 28, h: 28 };
  return !platforms.some(q =>
    q.solids.some(s => s.x < b.x + b.w && s.x + s.w > b.x && s.y < b.y + b.h && s.y + s.h > b.y) ||
    q.hz.some(h => h.x - 8 < b.x + b.w && h.x + h.w + 8 > b.x && h.y - 24 < b.y + b.h && h.y + h.h > b.y) ||
    q.items.some(it => Math.abs(it.x + 12 - x) < 26 && Math.abs(it.y + 12 - y) < 26)
  );
}
/* connect a seamless ladder from an upper platform down to a real walkable surface below */
function tryConnectLadder(p, c) {
  if (!c.walk.length || c.ladderSpec) return;
  let best = null;
  for (const seg of c.walk) {
    if (seg.x1 - seg.x0 < 56) continue;
    for (const q of platforms) {
      if (q === p || q.wall || !q.c || !q.c.walk) continue;
      for (const low of q.c.walk) {
        const span = low.top - seg.top;
        if (span < 72 || span > 260) continue;
        const ox0 = Math.max(seg.x0 + 24, low.x0 + 24);
        const ox1 = Math.min(seg.x1 - 24, low.x1 - 24);
        if (ox1 < ox0) continue;
        const cx = Math.round((ox0 + ox1) / 2);
        // ensure ladder shaft doesn't cut through a solid rock block or lava hazard
        const shaft = { x: cx - 16, y: seg.top + 8, w: 32, h: span - 14 };
        const blockedShaft = platforms.some(pl =>
          (pl !== p && pl.solids.some(s => s.x < shaft.x + shaft.w && s.x + s.w > shaft.x && s.y < shaft.y + shaft.h && s.y + s.h > shaft.y)) ||
          pl.hz.some(h => h.x < shaft.x + shaft.w + 8 && h.x + h.w > shaft.x - 8 && h.y < low.top + 10 && h.y + h.h > seg.top - 10)
        );
        if (blockedShaft) continue;
        if (!best || span < best.span) best = { cx, topY: seg.top, bottomY: low.top, span };
      }
    }
  }
  if (best) addLadder(p, best.cx, best.topY, best.bottomY, c.z + 3, Math.random() < .55);
}
/* a short arc of coins across the jump to the next platform */
function coinArc(p, c, surf) {
  if (Math.random() > .3) return;
  let px, nx;
  if (c.x1 < gen.x0) { px = gen.x0; nx = c.x1; } else if (c.x0 > gen.x1) { px = gen.x1; nx = c.x0; } else return;
  if (Math.abs(nx - px) < 50) return;
  for (const t of [.25, .5, .75]) {
    const x = px + (nx - px) * t, y = gen.surf + (surf - gen.surf) * t - 34 - 55 * Math.sin(Math.PI * t);
    if (freeSpot(x, y)) item(p, 'coin', x, y, c.z + 3);
  }
}

function addMain() {
  mainCount++;
  const isCp = mainCount % 10 === 0;
  const d0 = difficulty();
  const d = clamp01(d0 + rand(-.18, .18));                 // each step has its own difficulty: easy and brutal stretches mix
  const poolWanted = !isCp && mainCount - lastPool >= 4 && Math.random() < .16 + .1 * d0;   // random big lava pools, no fixed rhythm
  const dipWanted = !isCp && mainCount > 4 && !lastDip && Math.random() < .08;              // now and then the route steps down
  for (let attempt = 0; attempt < 16; attempt++) {
    const pool = poolWanted && attempt < 12;
    let [type, n] = isCp ? ['mass', 5] : pool ? ['mass', rint(6, 8)] : chooseType(d);
    if (attempt > 12) { type = 'thin'; n = rint(2, 4); }
    const w = n * T;
    // vertical step: skewed towards small steps early and big climbs late; later attempts ease off
    const dip = dipWanted && attempt < 8;
    const hiRise = 122 + 14 * d;
    const rise = dip ? -rand(15, 36)
               : 84 + (hiRise - 84) * Math.pow(Math.random(), 1.25 - d * 0.7) - Math.min(attempt, 8) * 3;
    const surf = Math.round(gen.surf - rise);
    // horizontal reach tightly coupled to rise so every jump is comfortably reachable
    const G = Math.min(132, 165 - Math.max(rise, 0) * 0.55);
    const [lw, rw] = wallExtent(surf - 130, surf + 290);
    const lo = Math.max(lw + 8, gen.x0 - G - w), hi = Math.min(W - rw - w - 8, gen.x1 + G);
    if (hi < lo) continue;
    const x = pickX(lo, hi, w, d);
    let opt = {};
    if (type === 'mass') {
      if (isCp) opt = { rows: 1 };
      else if (pool) opt = { rows: rint(0, 1), inlay: n >= 7 && Math.random() < .5 ? 'triple' : 'pair', belly: Math.random() < .2 + .15 * d };
      else { opt = massOpts(n, d); if (attempt >= 5) opt.rows = Math.min(opt.rows, 1); }
    }
    const c = build(type, n, x, surf, opt);
    if (blocked(c)) continue;
    // prevent solid-ceiling softlocks directly over the previous ledge
    if (c.solids.length && c.x0 <= gen.x0 + 48 && c.x1 >= gen.x1 - 48) continue;
    const p = commit(c);
    // connect a real platform-to-platform ladder when overlapping a lower ledge
    if (!isCp && !c.ladderSpec && Math.random() < .55) tryConnectLadder(p, c);
    decorate(p, { noItems: isCp });
    coinArc(p, c, surf);
    if (isCp) {
      const s = c.walk[0], cx = (s.x0 + s.x1) / 2;
      const g = sprite('decor', 'gnome', cx, c.surf, 'floor', 'gnome', c.z + 4);
      p.els.push(g); p.gnome = { el: g, x: cx - 16, y: c.surf - 60, w: 32, h: 60, on: false, surf: c.surf, cx };
      const hbx = hbox(cx - 16, c.surf - 60, 32, 60, 'cp'); p.els.push(hbx);
    }
    const mid = (gen.x0 + gen.x1) / 2;
    const nextX0 = c.topX0 !== undefined ? c.topX0 : c.x0;
    const nextX1 = c.topX1 !== undefined ? c.topX1 : c.x1;
    const nextSurf = c.topSurf !== undefined ? c.topSurf : surf;
    gen = { x0: nextX0, x1: nextX1, surf: nextSurf };
    remember((nextX0 + nextX1) / 2, mid);
    lastType = type; lastN = n; lastDip = rise < 0; if (pool) lastPool = mainCount;
    // optional extra platform off to the side (a side route or a decoy); rarer as the game gets harder
    if (!isCp && Math.random() < .18 - .06 * d0) {
      for (let k = 0; k < 6; k++) {
        const [t2, n2] = pick([['thin', rint(2, 3)], ['slab', rint(2, 3)], ['float', 2], ['bridge', 3], ['pillar', 1], ['table', 3]]);
        const s2 = Math.round(surf + rand(-70, 50)), [lw2, rw2] = wallExtent(s2 - 130, s2 + 290);
        const lo2 = lw2 + 12, hi2 = W - rw2 - n2 * T - 12;
        if (hi2 < lo2) continue;
        const x2 = pickX(lo2, hi2, n2 * T);
        const c2 = build(t2, n2, x2, s2, t2 === 'mass' ? { rows: rint(0, 1) } : {});
        if (blocked(c2, 48) || (c2.bx1 > c.bx0 - 56 && c2.bx0 < c.bx1 + 56)) continue;
        const p2 = commit(c2); decorate(p2);
        hist.push((c2.x0 + c2.x1) / 2); if (hist.length > 8) hist.shift();
        break;
      }
    }
    return;
  }
  // guaranteed reachable fallback one-way ledge so generation never stalls or leaves an unjumpable gap
  const fbN = 3, fbW = fbN * T, fbSurf = Math.round(gen.surf - 102);
  const [lw, rw] = wallExtent(fbSurf - 120, fbSurf + 220);
  const midX = (gen.x0 + gen.x1) / 2;
  const fbX = Math.round(Math.max(lw + 12, Math.min(W - rw - fbW - 12, midX - fbW / 2 + (midX > W / 2 ? -90 : 90))));
  const c = build('thin', fbN, fbX, fbSurf, {});
  const p = commit(c);
  tryConnectLadder(p, c);
  decorate(p, { noItems: isCp });
  gen = { x0: c.x0, x1: c.x1, surf: fbSurf };
  remember((c.x0 + c.x1) / 2, midX);
  lastType = 'thin'; lastN = fbN; lastDip = false;
}

function buildLevel() {
  for (const k in layers) layers[k].innerHTML = '';
  platforms = [];
  const c = build('ground', 15, 0, 0);
  const g = commit(c);
  resetWalls(); genWalls(-1900);
  g.els.push(sprite('decor', 'door', 120, 0, 'floor', '', c.z + 3));
  g.els.push(sprite('decor', 'stal5', 905, 0, 'floor', '', c.z + 3));
  g.els.push(sprite('decor', 'stal4', 60, 0, 'floor', '', c.z + 3));
  g.els.push(sprite('decor', 'torch2', 300, 0, 'floor', 'torch2', c.z + 3));
  g.els.push(sprite('decor', 'torch2', 640, 0, 'floor', 'torch2', c.z + 3));
  g.els.push(sprite('decor', 'mush6', 470, 0, 'floor', '', c.z + 3));
  gen = { x0: 330, x1: 630, surf: 0 }; mainCount = 0;
  hist = []; lastDirs = []; lastType = ''; lastN = 0; lastPool = -99; lastDip = false;
}

/* ---------- player ---------- */
const STAND_H = 58, STAND_OY = 2, CROUCH_H = 36, CROUCH_OY = 24;
const P = { x: 0, y: 0, vx: 0, vy: 0, w: 28, h: STAND_H, ox: 18, oy: STAND_OY, on: false, face: 1 };
const SPEED = 270, CROUCH_SPEED = 120, CLIMB_SPEED = 210, JUMP = 740, GRAV = 2000;
const DASH_SPEED = 720, DASH_TIME = 0.16, DASH_CD = 0.75;
let lavaY = 450, playTime = 0, state = 'play', coyote = 0, jumpsLeft = 2, prevJ = false;
let dashT = 0, dashCd = 0, dashDir = 1, prevDash = false, crouching = false, climbing = false, runDustT = 0;
let bestM = 0, camY = -380, coins = 0, stars = 0;
let coinBank = 0, unlocked = new Set([0]);
try { coinBank = Math.max(0, parseInt(localStorage.getItem('lavaCoins'), 10) || 0); } catch (e) {}
try {
  const raw = JSON.parse(localStorage.getItem('lavaUnlocked') || '[0]');
  if (Array.isArray(raw)) unlocked = new Set([0, ...raw.filter(n => Number.isInteger(n))]);
} catch (e) {}
function saveProgress() {
  try {
    localStorage.setItem('lavaCoins', String(coinBank));
    localStorage.setItem('lavaUnlocked', JSON.stringify([...unlocked]));
  } catch (e) {}
}
const lavaSpeed = () => Math.min(260, 22 + playTime * 0.35 + playTime * playTime * 0.0035);   // keeps getting faster
const starBonus = () => stars * 50;
const score = () => bestM + starBonus();
const playerHb = hbox(0, 0, P.w, P.h, 'player');

/* ---------- heroes (sprite sheets are 32x32 frames, drawn at 2x) ---------- */
/* to rename a hero or change the order, edit this list */
const HEROES = [
  { name: 'James',  dir: '1 Pink_Monster',  file: 'Pink_Monster',  cost: 0 },
  { name: 'George', dir: '2 Owlet_Monster', file: 'Owlet_Monster', cost: 100 },
  { name: 'Hanna',  dir: '3 Dude_Monster',  file: 'Dude_Monster',  cost: 250 }
];
const ANIM = { idle: ['Idle', 4, 6], run: ['Run', 6, 12], dash: ['Run', 6, 28], climb: ['Climb', 4, 8], jump: ['Jump', 8, 0], death: ['Death', 8, 9] };   // file part, frames, fps
const sheetUrl = (h, a) => encodeURI(`${h.dir}/${h.file}_${ANIM[a][0]}_${ANIM[a][1]}.png`);
const dustUrl = h => encodeURI(`${h.dir}/Walk_Run_Push_Dust_6.png`);
const djDustUrl = h => encodeURI(`${h.dir}/Double_Jump_Dust_5.png`);
let heroIdx = 0;
try { const v = parseInt(localStorage.getItem('lavaHero'), 10); if (v >= 0 && v < HEROES.length && unlocked.has(v)) heroIdx = v; } catch (e) {}
HEROES.forEach(h => { Object.keys(ANIM).forEach(a => { new Image().src = sheetUrl(h, a); }); new Image().src = dustUrl(h); new Image().src = djDustUrl(h); });
let animName = '', animT = 0;
function spawnDashDust(x, y, dir) {
  const d = document.createElement('div');
  d.className = 'dash-dust';
  d.style.backgroundImage = `url("${dustUrl(HEROES[heroIdx])}")`;
  d.style.left = (x - dir * 14) + 'px';
  d.style.top = (y + 2) + 'px';
  d.style.transform = `scaleX(${dir})`;
  layers.fx.appendChild(d);
  setTimeout(() => d.remove(), 300);
}
function spawnRunDust(x, y, dir) {
  const d = document.createElement('div');
  d.className = 'run-dust';
  d.style.backgroundImage = `url("${dustUrl(HEROES[heroIdx])}")`;
  d.style.left = (x + 10 - dir * 16) + 'px';
  d.style.top = (y + 18) + 'px';
  d.style.transform = `scaleX(${dir})`;
  layers.fx.appendChild(d);
  setTimeout(() => d.remove(), 320);
}
function spawnDjDust(x, y) {
  const d = document.createElement('div');
  d.className = 'dj-dust';
  d.style.backgroundImage = `url("${djDustUrl(HEROES[heroIdx])}")`;
  d.style.left = (x + 4) + 'px';
  d.style.top = (y + 16) + 'px';
  layers.fx.appendChild(d);
  setTimeout(() => d.remove(), 300);
}
function drawPlayer(dt) {
  const name = state === 'dead' ? 'death' : dashT > 0 ? 'dash' : climbing ? 'climb' : !P.on ? 'jump' : P.vx ? 'run' : 'idle';
  if (name !== animName) {
    animName = name; animT = 0;
    playerEl.style.backgroundImage = `url("${sheetUrl(HEROES[heroIdx], name)}")`;
    playerEl.style.backgroundSize = `${ANIM[name][1] * 64}px 64px`;
  }
  if (name !== 'climb' || Math.abs(P.vy) > 5) animT += dt;
  const [, n, fps] = ANIM[name];
  const f = name === 'jump' ? (P.vy < -250 ? 3 : P.vy < 0 ? 4 : P.vy < 250 ? 5 : 6)      // pose follows how fast we rise or fall
          : name === 'death' ? Math.min(n - 1, Math.floor(animT * fps))
          : Math.floor(animT * fps) % n;
  playerEl.style.backgroundPosition = `${-f * 64}px 0`;
}

function newGame() {
  buildLevel(); bestM = 0; playTime = 0; coins = 0; stars = 0; camY = -380;
  dashT = 0; dashCd = 0; crouching = false; climbing = false; runDustT = 0; P.h = STAND_H; P.oy = STAND_OY;
  tremorT = 0; tremorCd = 7; debrisT = 0; shakeX = 0; shakeY = 0; clearDebris();
  playerEl.classList.remove('dash', 'crouch');
  P.x = 480 - P.ox - P.w / 2; P.y = -P.h - P.oy; P.vx = P.vy = 0; P.on = true;
  lavaY = 450; state = 'play'; $('msg').style.display = 'none';
}

/* ---------- input ---------- */
const keys = {}, swallow = new Set();
let lastTapDir = 0, lastTapTime = 0, tapDashDir = 0;
addEventListener('keydown', e => {
  if (swallow.has(e.code)) return;                          // a key the menu used must be released before it counts in-game
  if (state === 'menu') { if (menuKey(e.code)) { swallow.add(e.code); e.preventDefault(); } return; }
  if (!e.repeat && (e.code === 'KeyA' || e.code === 'ArrowLeft' || e.code === 'KeyD' || e.code === 'ArrowRight')) {
    const dir = (e.code === 'KeyD' || e.code === 'ArrowRight') ? 1 : -1;
    const now = performance.now();
    if (dir === lastTapDir && now - lastTapTime < 260) {
      tapDashDir = dir;
      lastTapDir = 0;
    } else {
      lastTapDir = dir;
      lastTapTime = now;
    }
  }
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if ((e.code === 'KeyR' || e.code === 'Enter') && state === 'dead') newGame();
  if (e.code === 'KeyH') document.body.classList.toggle('debug');
});
addEventListener('keyup', e => { keys[e.code] = false; swallow.delete(e.code); });
const hold = (id, code) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => { keys[code] = true; e.preventDefault(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => keys[code] = false));
};
hold('bl', 'ArrowLeft'); hold('br', 'ArrowRight'); hold('bj', 'Space');
$('again').onclick = newGame;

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

/* ---------- avalanche shake + falling debris particles (assets from the zip) ---------- */
const AV_ASSETS = [
  encodeURI('1 Pink_Monster/Rock1.png'),
  encodeURI('1 Pink_Monster/Rock2.png'),
  D + 'stalactite1.png'
];
const AV_DUST_URL = encodeURI('1 Pink_Monster/Walk_Run_Push_Dust_6.png');
const debris = [];
let tremorT = 0, tremorCd = 7, debrisT = 0, shakeX = 0, shakeY = 0;

function clearDebris() {
  for (const d of debris) d.el.remove();
  debris.length = 0;
}
function spawnDebris() {
  const x = rand(70, W - 70), sz = rint(18, 30);
  const el = document.createElement('div');
  el.className = 'spr';
  el.style.width = sz + 'px'; el.style.height = sz + 'px';
  el.style.backgroundImage = `url("${pick(AV_ASSETS)}")`;
  el.style.backgroundSize = 'contain';
  layers.fx.appendChild(el);
  debris.push({ x, y: camY - 36, vx: rand(-45, 45), vy: rand(120, 260), rot: rand(0, 360), vr: rand(-260, 260), el });
}
function spawnCeilingDust() {
  const el = document.createElement('div');
  el.className = 'av-dust';
  el.style.backgroundImage = `url("${AV_DUST_URL}")`;
  el.style.left = rand(60, W - 120) + 'px';
  el.style.top = (camY - 10) + 'px';
  layers.fx.appendChild(el);
  setTimeout(() => el.remove(), 580);
}
function updateAvalanche(dt) {
  const intensity = state === 'play' ? clamp01((lavaSpeed() - 28) / 130) : 0;
  if (state === 'play' && intensity > 0.06) {
    if (tremorT > 0) {
      tremorT = Math.max(0, tremorT - dt);
    } else {
      tremorCd -= dt;
      if (tremorCd <= 0) {
        tremorT = rand(0.75, 1.35);
        tremorCd = Math.max(3.5, 10 - intensity * 5.5) + rand(0, 2.5);
        for (let i = 0; i < 3 + Math.round(intensity * 3); i++) spawnCeilingDust();
      }
    }
    const amp = intensity * 4.2 + (tremorT > 0 ? 3.2 + intensity * 4.5 : 0);
    shakeX = rand(-amp, amp);
    shakeY = rand(-amp, amp);

    debrisT -= dt;
    const interval = tremorT > 0 ? Math.max(0.05, 0.16 - intensity * 0.09) : Math.max(0.12, 0.65 - intensity * 0.48);
    if (debrisT <= 0 && debris.length < 28) {
      spawnDebris();
      if (tremorT > 0 && Math.random() < 0.45) spawnCeilingDust();
      debrisT = interval;
    }
  } else {
    shakeX = 0; shakeY = 0; tremorT = 0;
  }

  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    d.vy += 880 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.rot += d.vr * dt;
    d.el.style.left = d.x + 'px';
    d.el.style.top = d.y + 'px';
    d.el.style.transform = `rotate(${d.rot.toFixed(0)}deg)`;
    if (d.y > Math.min(lavaY + 30, camY + VH + 90)) {
      d.el.remove();
      debris.splice(i, 1);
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

/* ---------- collect effect ---------- */
function popItem(it, pts) {
  it.el.classList.add('pop');
  const t = document.createElement('div');
  t.className = 'pts'; t.textContent = '+' + pts;
  t.style.left = (it.x - 4) + 'px'; t.style.top = (it.y - 6) + 'px';
  layers.fx.appendChild(t);
  setTimeout(() => { it.el.remove(); t.remove(); }, 650);
}

/* ---------- music: the file sits next to index.html (not embedded in the code) ---------- */
const MUSIC_FILE = 'rhapsody_reaper_renderv2.m4a';
const music = new Audio(MUSIC_FILE);
music.loop = true; music.volume = 0.5;
let musicOn = true, musicStarted = false;
function musicBtn() { $('mute').textContent = 'Music: ' + (musicOn ? 'On' : 'Off'); }
function startMusic() {
  if (musicStarted || !musicOn) return;
  music.play().then(() => { musicStarted = true; }).catch(() => {});   // browsers need a key press or click first
}
function toggleMusic() {
  musicOn = !musicOn;
  if (musicOn) { musicStarted = false; startMusic(); } else music.pause();
  musicBtn();
}
['keydown', 'pointerdown'].forEach(ev => addEventListener(ev, startMusic));
addEventListener('keydown', e => { if (e.code === 'KeyM') toggleMusic(); });
$('mute').addEventListener('pointerdown', e => { e.stopPropagation(); toggleMusic(); });
musicBtn();

/* ---------- main loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now;

  if (state === 'play') {
    playTime += dt;
    let speed = lavaSpeed();
    if (P.y - lavaY < -650) speed *= 1.4;                    // lava hurries if you are far ahead
    lavaY -= speed * dt;
    const rate = Math.min(1.6, 1 + (lavaSpeed() - 22) / 400);                 // music speeds up as the lava does
    if (Math.abs(music.playbackRate - rate) > .005) music.playbackRate = rate;

    const L = keys.ArrowLeft || keys.KeyA, R = keys.ArrowRight || keys.KeyD,
          UP = keys.ArrowUp || keys.KeyW,
          J = keys.Space || UP,
          DWN = keys.ArrowDown || keys.KeyS,
          DSH = keys.ShiftLeft || keys.ShiftRight || keys.KeyX || keys.KeyK;

    // gather nearby structures
    const near = platforms.filter(p => p.c.by1 > P.y - 500 && p.c.by0 < P.y + 500);
    const solids = [], ows = [], hzs = [], ladders = [];
    for (const p of near) { solids.push(...p.solids); ows.push(...p.ow); hzs.push(...p.hz); if (p.ladders) ladders.push(...p.ladders); }

    // dash trigger & timers (Shift/X/K or double-tap A/D / Left/Right)
    if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
    const dashPressed = (!!DSH && !prevDash) || tapDashDir !== 0; prevDash = !!DSH;
    const queuedDir = tapDashDir; tapDashDir = 0;
    if (dashPressed && dashCd <= 0 && dashT <= 0) {
      climbing = false;
      dashDir = queuedDir || (R ? 1 : L ? -1 : P.face);
      P.face = dashDir;
      dashT = DASH_TIME; dashCd = DASH_CD; P.vy = 0;
      spawnDashDust(P.x, P.y, dashDir);
    }

    // ladder climbing (Up/W to climb up, Down/S to climb down, Space to jump off)
    const onLadder = ladders.some(l => overlap(hitbox(), l));
    const jumpPressed = !!J && !prevJ; prevJ = !!J;
    if (onLadder && (UP || DWN) && dashT <= 0) {
      climbing = true; crouching = false; P.h = STAND_H; P.oy = STAND_OY; jumpsLeft = 2;
    } else if (!onLadder || dashT > 0) {
      climbing = false;
    }
    if (climbing && keys.Space && jumpPressed) {
      climbing = false; P.vy = -JUMP * 0.92; jumpsLeft = 1;
    }

    // crouch state (only on ground and not dashing/climbing; checks ceiling before standing)
    const wantCrouch = !!(P.on && DWN && dashT <= 0 && !climbing);
    if (wantCrouch) {
      crouching = true; P.h = CROUCH_H; P.oy = CROUCH_OY;
    } else if (crouching) {
      const standBox = { x: P.x + P.ox, y: P.y + STAND_OY, w: P.w, h: STAND_H };
      if (!solids.some(s => overlap(standBox, s))) { crouching = false; P.h = STAND_H; P.oy = STAND_OY; }
    }
    playerEl.classList.toggle('dash', dashT > 0);
    playerEl.classList.toggle('crouch', crouching);

    if (dashT > 0) {
      dashT = Math.max(0, dashT - dt);
      P.vx = dashDir * DASH_SPEED;
      P.vy = 0;
    } else if (climbing) {
      P.vx = (R ? SPEED * 0.65 : 0) - (L ? SPEED * 0.65 : 0);
      P.vy = (DWN ? CLIMB_SPEED : 0) - (UP ? CLIMB_SPEED : 0);
      if (P.vx) P.face = P.vx > 0 ? 1 : -1;
    } else {
      const spd = crouching ? CROUCH_SPEED : SPEED;
      P.vx = (R ? spd : 0) - (L ? spd : 0);
      if (P.vx) P.face = P.vx > 0 ? 1 : -1;
    }

    if (P.on) { coyote = .08; jumpsLeft = 2; }
    else { coyote -= dt; if (coyote <= 0 && jumpsLeft === 2) jumpsLeft = 1; }   // walking off a ledge uses up the ground jump
    if (dashT <= 0 && !crouching && !climbing) {
      if (J && coyote > 0 && jumpsLeft === 2) { P.vy = -JUMP; P.on = false; coyote = 0; jumpsLeft = 1; }
      else if (jumpPressed && jumpsLeft > 0 && coyote <= 0) {                   // double jump (press jump again in the air)
        P.vy = -JUMP * 0.92; jumpsLeft--;
        playerEl.classList.remove('dj'); void playerEl.offsetWidth; playerEl.classList.add('dj');
        spawnDjDust(P.x, P.y);
      }
    }

    // running dust particles on the ground
    if (P.on && Math.abs(P.vx) > 40 && dashT <= 0 && !crouching && !climbing) {
      runDustT -= dt;
      if (runDustT <= 0) { spawnRunDust(P.x, P.y, P.face); runDustT = 0.18; }
    } else {
      runDustT = 0;
    }

    // horizontal move, blocked by solid structures
    P.x += P.vx * dt;
    P.x = Math.max(-P.ox, Math.min(W - P.ox - P.w, P.x));
    for (const s of solids) {
      if (overlap(hitbox(), s)) { if (P.vx > 0) P.x = s.x - P.w - P.ox; else if (P.vx < 0) P.x = s.x + s.w - P.ox; }
    }
    // vertical move: land on tops, bump heads on undersides, one-way ledges
    const prevB = P.y + P.oy + P.h;
    if (dashT <= 0 && !climbing) P.vy += GRAV * dt;
    P.y += P.vy * dt; P.on = false;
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

    // landmark gnomes (wayfinding only; no checkpoint respawn)
    for (const p of near) {
      const g = p.gnome;
      if (g && !g.on && overlap(hb, g)) {
        g.on = true; g.el.classList.add('on');
        toast('Keep climbing!');
      }
    }

    // collect coins (for shop) and stars (for final score bonus)
    for (const p of near) for (const it of p.items) {
      if (!it.got && overlap(hb, it)) {
        it.got = true;
        if (it.kind === 'star') {
          stars++;
          popItem(it, '+50★');
        } else {
          coins++; coinBank++; saveProgress();
          popItem(it, '+1');
        }
      }
    }

    // endless generation + cleanup
    genWalls(camY - 1500);
    while (gen.surf > camY - 900) addMain();
    platforms = platforms.filter(p => {
      if (p.c.by0 > lavaY + 900) { p.els.forEach(e => e.remove()); return false; }
      return true;
    });

    const m = Math.max(0, Math.floor(-(P.y + P.oy + P.h) / 32));
    if (m > bestM) bestM = m;
    if (burned || P.y + P.oy + P.h - 10 > lavaY) {
      state = 'dead';
      $('sub').textContent = `Height: ${bestM} m  +  Star Bonus: ${starBonus()} (${stars}★)  =  Final Score: ${score()}`;
      $('sub2').textContent = `Coins collected: +${coins}   (Total bank: ${coinBank})`;
      $('msg').style.display = 'flex';
    }
    $('h').textContent = m; $('score').textContent = score(); $('coins').textContent = coinBank;
    $('stars').textContent = stars;
  }

  updateFx(dt);
  updateAvalanche(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('show'); }

  drawPlayer(dt);
  playerEl.style.transform = `translate(${P.x}px,${P.y - 4}px) scaleX(${P.face})${crouching ? ' scaleY(0.68)' : ''}`;
  playerHb.style.left = (P.x + P.ox) + 'px'; playerHb.style.top = (P.y + P.oy) + 'px'; playerHb.style.height = P.h + 'px';
  lavaEl.style.top = (lavaY - 17) + 'px';
  const target = Math.min(-VH * 0.3, P.y - VH * 0.55);
  camY += (target - camY) * Math.min(1, dt * 6);
  world.style.transform = `translate(${shakeX.toFixed(1)}px,${(-camY + shakeY).toFixed(1)}px)`;
  $('bg').style.transform = `translate(${(shakeX * 0.45).toFixed(1)}px,${(shakeY * 0.45).toFixed(1)}px)`;
  updateBg(camY);
  requestAnimationFrame(frame);
}

/* ---------- menu, character select, and shop ---------- */
let screen = 'title';
const cardsEl = $('cards'), shopCardsEl = $('shopCards');

function renderHeroCards() {
  cardsEl.innerHTML = '';
  HEROES.forEach((h, i) => {
    const own = unlocked.has(i);
    const c = document.createElement('div');
    c.className = 'card' + (own ? '' : ' locked') + (i === heroIdx ? ' sel' : '');
    c.style.setProperty('--idle', `url("${sheetUrl(h, 'idle')}")`);
    c.style.setProperty('--run', `url("${sheetUrl(h, 'run')}")`);
    c.innerHTML = `<div class="sp"></div><div class="nm"></div>${own ? '<div class="owned">Unlocked</div>' : `<div class="price"><i class="ico coin"></i> ${h.cost}</div>`}`;
    c.querySelector('.nm').textContent = h.name;
    c.onclick = () => {
      if (unlocked.has(i)) pickHero(i);
      else showScreen('shop');
    };
    cardsEl.appendChild(c);
  });
}

function renderShop() {
  $('shopCoins').textContent = coinBank;
  shopCardsEl.innerHTML = '';
  HEROES.forEach((h, i) => {
    const own = unlocked.has(i);
    const c = document.createElement('div');
    c.className = 'card' + (own ? '' : ' locked') + (i === heroIdx ? ' sel' : '');
    c.style.setProperty('--idle', `url("${sheetUrl(h, 'idle')}")`);
    c.style.setProperty('--run', `url("${sheetUrl(h, 'run')}")`);
    c.innerHTML = `<div class="sp"></div><div class="nm"></div>${own ? '<div class="owned">Owned</div>' : `<div class="price"><i class="ico coin"></i> Buy: ${h.cost}</div>`}`;
    c.querySelector('.nm').textContent = h.name;
    c.onclick = () => {
      if (unlocked.has(i)) {
        pickHero(i);
        $('shopMsg').textContent = `${h.name} selected!`;
      } else if (coinBank >= h.cost) {
        coinBank -= h.cost;
        unlocked.add(i);
        saveProgress();
        pickHero(i);
        $('shopMsg').textContent = `Unlocked ${h.name}!`;
      } else {
        $('shopMsg').textContent = `Need ${h.cost - coinBank} more coins to unlock ${h.name}!`;
      }
      renderShop();
    };
    shopCardsEl.appendChild(c);
  });
}

function pickHero(i) {
  const idx = (i + HEROES.length) % HEROES.length;
  if (!unlocked.has(idx)) return;
  heroIdx = idx; animName = '';
  $('mascot').style.setProperty('--idle', `url("${sheetUrl(HEROES[heroIdx], 'idle')}")`);
  try { localStorage.setItem('lavaHero', heroIdx); } catch (e) {}
  renderHeroCards();
}
function showScreen(name) {
  screen = name; $('how').classList.add('hidden');
  $('title-screen').classList.toggle('hidden', name !== 'title');
  $('pick-screen').classList.toggle('hidden', name !== 'pick');
  $('shop-screen').classList.toggle('hidden', name !== 'shop');
  if (name === 'pick') renderHeroCards();
  if (name === 'shop') { $('shopMsg').textContent = ''; renderShop(); }
}
function goToMenu() {
  state = 'menu'; $('msg').style.display = 'none'; music.playbackRate = 1;
  for (const k in keys) keys[k] = false;
  showScreen('title'); $('menu').classList.remove('hidden');
}
function startGame() { $('menu').classList.add('hidden'); newGame(); }
function menuKey(code) {
  const go = code === 'Enter' || code === 'Space';
  if (screen === 'title') {
    if (code === 'Escape' && !$('how').classList.contains('hidden')) { $('how').classList.add('hidden'); return true; }
    if (go) { showScreen('pick'); return true; }
  } else if (screen === 'shop') {
    if (code === 'Escape' || code === 'Backspace') { showScreen('title'); return true; }
  } else {
    if (code === 'ArrowLeft' || code === 'KeyA') {
      for (let step = 1; step <= HEROES.length; step++) {
        const cand = (heroIdx - step + HEROES.length) % HEROES.length;
        if (unlocked.has(cand)) { pickHero(cand); break; }
      }
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      for (let step = 1; step <= HEROES.length; step++) {
        const cand = (heroIdx + step) % HEROES.length;
        if (unlocked.has(cand)) { pickHero(cand); break; }
      }
      return true;
    }
    if (go) { startGame(); return true; }
    if (code === 'Escape' || code === 'Backspace') { showScreen('title'); return true; }
  }
  return false;
}
$('btnPlay').onclick = () => showScreen('pick');
$('btnShop').onclick = () => showScreen('shop');
$('btnShopBack').onclick = () => showScreen('title');
$('btnHow').onclick = () => $('how').classList.toggle('hidden');
$('how').onclick = () => $('how').classList.add('hidden');
$('btnBack').onclick = () => showScreen('title');
$('btnGo').onclick = startGame;
$('tomenu').onclick = goToMenu;

newGame();
pickHero(heroIdx);
goToMenu();
requestAnimationFrame(frame);