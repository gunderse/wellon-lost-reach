// The Lost Reach: the map, the menus beside a tapped tile, the top bar, speeds and the cards.
import * as G from './sim.js';
import * as Snd from './sound.js';

const $ = (id) => document.getElementById(id);
const cv = $('map');
const ctx = cv.getContext('2d');
const TILE = 44;
const LIBRARY_URL = 'https://gunderse.github.io/wellon-library/';

let S = null; // the game
let speedIx = 0;
let paused = false;
let cardOpen = true;
let W = 0, H = 0, dpr = 1;
const cam = { x: 0, y: 0, z: 1 };
// Two ways to look at the Reach: the low drone view, or straight down on the grid like a map.
let topDown = (() => { try { return localStorage.getItem('lr-view') === 'top'; } catch { return false; } })();
let sel = null; // selected tile {x, y}
let dirty = true;
let seenLog = 0;
let demolishArm = 0; // building id armed for a second tap, until demolishAt
let demolishAt = 0;
let newArm = 0;
let popUnit = null; // { type: 'band' | 'foe' | 'eyrie', id }
let sendArm = 0; // the id of a band waiting for a tap that says where to go

// ---------- small helpers ----------
const hash = (x, y, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}
const shade = (hex, t) => (t >= 0 ? mix(hex, '#ffffff', t) : mix(hex, '#000000', -t));
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const month = () => (S ? G.monthOf(S) : 0);
const winter = () => G.WINTER_MONTHS.includes(month());

// Grass through the Wellon year, Seedfall to Thawrise.
const GRASS = ['#6f7f3c', '#6e9441', '#73983f', '#83983f', '#97953f', '#a39245', '#9b8644', '#8b7c4a', '#7d7350', '#dfe3de', '#e7ebe9', '#b3b8a0'];

// ---------- screen and camera ----------
// A low camera, like a drone a little above the fields, looking north in true perspective.
// cam.x, cam.y is the spot on the ground it looks at; it stands BACK units south of it, HIGH up.
const BACK = 420, HIGH = 210, NEAR = 60, FAR = 1700;
const short = () => H <= 520;
// Wide screens put the stores, the map overview and the controls in a panel at the right.
let side = false;
const PANEL = () => (short() ? 280 : 300);
const viewW = () => (side ? W - PANEL() : W);
const topBand = () => (side ? 8 : short() ? 64 : W >= 760 ? 96 : 118);
const botBand = () => (side ? 34 : short() ? 62 : 86);
const midY = () => (topBand() + (H - botBand())) / 2;
const focal = () => 360 * cam.z * clamp(Math.min(viewW() / 390, (H - topBand() - botBand()) / 400), 0.7, 1.9);
// The spot the camera looks at sits a little below the middle of the view; the horizon is above it.
const topK = () => cam.z * clamp(Math.min(viewW() / (TILE * 12), (H - topBand() - botBand()) / (TILE * 11)), 0.65, 1.7);
const horizon = () => { if (topDown) return topBand() - 40; const top = topBand(), avail = H - botBand() - top; return top + avail * 0.64 - HIGH * focal() / BACK; };
const camY = () => cam.y + BACK;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); // 3x phones paint 2.25 times the pixels for little gain
  W = window.innerWidth; H = window.innerHeight;
  const was = side;
  side = W >= 900 || (W > H && W >= 700);
  document.body.classList.toggle('side', side);
  if (side !== was) dockControls();
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  // Safari can keep a canvas layer at low resolution until it is rebuilt (found in Defend the Realm).
  cv.style.display = 'none'; void cv.offsetHeight; cv.style.display = 'block';
  popPin = null; clampCam(); dirty = true; placePop(); sizeMini(); if (typeof viewUi === 'function' && $('view')) viewUi();
}
function clampCam() {
  cam.x = clamp(cam.x, 0, G.MAP_W * TILE);
  cam.y = clamp(cam.y, -TILE * 3, G.MAP_H * TILE + TILE * 4);
}
function fitToReach() {
  const k = G.keepOf(S);
  cam.z = 1;
  cam.x = (k.x + 1) * TILE; cam.y = (k.y + 0.6) * TILE;
  clampCam();
}
// Ground point to screen: [x, y, scale], or null when it is behind or too near the camera.
function proj(wx, wy) {
  if (topDown) { const k = topK(); return [viewW() / 2 + (wx - cam.x) * k, midY() + (wy - cam.y) * k, k]; }
  const f = camY() - wy;
  if (f < NEAR) return null;
  const k = focal() / f;
  return [viewW() / 2 + (wx - cam.x) * k, horizon() + HIGH * k, k];
}
const toScreen = (wx, wy) => { const p = proj(wx, topDown ? wy : Math.min(wy, camY() - NEAR)); return [p[0], p[1]]; };
// Screen point to the ground under it (below the horizon only).
function toWorld(sx, sy) {
  if (topDown) { const k = topK(); return [cam.x + (sx - viewW() / 2) / k, cam.y + (sy - midY()) / k]; }
  const dy = Math.max(1, sy - horizon());
  const f = HIGH * focal() / dy;
  return [cam.x + (sx - viewW() / 2) * f / focal(), camY() - f];
}
// Draw upright things standing on the ground at (fx, fy), at that spot's size.
function upright(c, fx, fy) {
  const p = proj(fx, fy);
  if (!p) return false;
  const [sx, sy, k] = p;
  c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (sx - fx * k), dpr * (sy - fy * k));
  return true;
}

// ---------- drawing the land ----------
function drawTile(c, tx, ty, kind, m) {
  const px = tx * TILE, py = ty * TILE;
  const j = hash(tx, ty) - 0.5;
  const grass = GRASS[m];
  const snow = m === 9 || m === 10;
  c.fillStyle = shade(grass, j * 0.035);
  c.fillRect(px - 0.5, py - 0.5, TILE + 1, TILE + 1);
  if (kind === 'grass' || kind === 'hill') {
    // tufts
    c.strokeStyle = snow ? 'rgba(120,130,120,.35)' : shade(grass, -0.22);
    c.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const gx = px + 6 + hash(tx, ty, i) * (TILE - 12), gy = py + 8 + hash(tx, ty, i + 9) * (TILE - 14);
      c.beginPath(); c.moveTo(gx - 3, gy + 3); c.lineTo(gx - 1, gy - 2); c.moveTo(gx, gy + 3); c.lineTo(gx + 1, gy - 4); c.moveTo(gx + 3, gy + 3); c.lineTo(gx + 4, gy - 1); c.stroke();
    }
  }
  if (kind === 'hill') {
    const g = c.createRadialGradient(px + TILE * 0.4, py + TILE * 0.35, 2, px + TILE * 0.5, py + TILE * 0.55, TILE * 0.62);
    g.addColorStop(0, shade(grass, snow ? 0.1 : 0.18)); g.addColorStop(0.7, shade(grass, -0.05)); g.addColorStop(1, shade(grass, -0.2));
    c.fillStyle = g;
    c.beginPath(); c.ellipse(px + TILE / 2, py + TILE * 0.58, TILE * 0.5, TILE * 0.36, 0, 0, Math.PI * 2); c.fill();
  } else if (kind === 'forest') {
    c.fillStyle = 'rgba(20,40,20,.28)'; c.fillRect(px - 0.5, py - 0.5, TILE + 1, TILE + 1);
  } else if (kind === 'rock') {
    c.fillStyle = shade('#8d877c', j * 0.1); c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    for (let i = 0; i < 3; i++) {
      const rx = px + 8 + hash(tx, ty, i + 11) * (TILE - 16), ry = py + 10 + hash(tx, ty, i + 13) * (TILE - 18), r = 5 + hash(tx, ty, i) * 6;
      c.fillStyle = '#6f6a61'; c.beginPath(); c.ellipse(rx + 1, ry + 2, r, r * 0.72, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = snow ? '#e8ecea' : '#aaa497'; c.beginPath(); c.ellipse(rx, ry, r * 0.85, r * 0.6, 0, 0, Math.PI * 2); c.fill();
    }
  } else if (kind === 'water' || kind === 'ford') {
    const ice = snow;
    c.fillStyle = ice ? '#a9c2c9' : shade('#3e6a80', j * 0.06); c.fillRect(px, py, TILE + 0.5, TILE + 0.5);
    c.strokeStyle = ice ? 'rgba(255,255,255,.55)' : 'rgba(190,220,230,.35)'; c.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) {
      const wy = py + 12 + i * 16 + hash(tx, ty, i) * 6, wx = px + 6 + hash(tx, ty, i + 2) * 14;
      c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 6, wy - 3, wx + 12, wy); c.stroke();
    }
    if (kind === 'ford') {
      for (let i = 0; i < 4; i++) { c.fillStyle = '#9c9282'; c.beginPath(); c.ellipse(px + 7 + i * 10, py + TILE / 2 + (i % 2 ? 4 : -4), 5, 3.5, 0, 0, Math.PI * 2); c.fill(); }
    }
  }
}

// Trees stand up out of the ground, so they are drawn with the buildings, back to front.
function trees(tx, ty) {
  const out = [];
  const px = tx * TILE, py = ty * TILE;
  for (let i = 0; i < 4; i++) {
    const fx = px + 8 + hash(tx, ty, i + 3) * (TILE - 16), fy = py + 10 + hash(tx, ty, i + 5) * (TILE - 16);
    const s = 10 + hash(tx, ty, i + 7) * 6;
    out.push({ x: fx, foot: fy, fn: (c, m) => {
      if (S && G.withered(S, tx, ty) && pieceW(c, hash(tx, ty, i + 9) < 0.6 ? 'lr-deadpine' : 'lr-deadtree', fx, fy + s * 0.2, s * 1.9, m)) return;
      if (hash(tx, ty, i + 13) < 0.2 && pieceW(c, 'lr-oak-' + ['spring', 'summer', 'autumn', 'winter'][Math.floor(m / 3)], fx, fy + s * 0.2, s * 2.7, m)) return;
      if ((m === 9 || m === 10) && pieceW(c, 'lr-snowpine', fx, fy + s * 0.25, s * 2.0)) return;
      if (S && G.withered(S, tx, ty)) {
        // a dead gray tree in the Wither
        c.strokeStyle = '#6d6a64'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - s * 1.7); c.moveTo(fx, fy - s * 0.9); c.lineTo(fx - s * 0.45, fy - s * 1.4); c.moveTo(fx, fy - s * 1.2); c.lineTo(fx + s * 0.4, fy - s * 1.7); c.stroke();
        return;
      }
      if (piece(c, hash(tx, ty, i + 9) < 0.5 ? 'hs-pine' : 'hs-pine2', fx, fy + s * 0.25, s * 2.7, m)) return;
      const snow = m === 9 || m === 10 || m === 11;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(fx + 2, fy, s * 0.7, s * 0.22, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5a3d25'; c.fillRect(fx - 1.5, fy - s * 0.5, 3, s * 0.5);
      c.fillStyle = shade('#2f4a2c', (hash(tx, ty, i) - 0.5) * 0.2);
      c.beginPath(); c.moveTo(fx, fy - s * 2.1); c.lineTo(fx + s * 0.72, fy - s * 0.4); c.lineTo(fx - s * 0.72, fy - s * 0.4); c.closePath(); c.fill();
      c.fillStyle = shade('#3d5e36', 0.05);
      c.beginPath(); c.moveTo(fx, fy - s * 2.1); c.lineTo(fx + s * 0.3, fy - s * 1.2); c.lineTo(fx - s * 0.55, fy - s * 0.7); c.closePath(); c.fill();
      if (snow) { c.fillStyle = 'rgba(245,248,248,.88)'; c.beginPath(); c.moveTo(fx, fy - s * 2.1); c.lineTo(fx + s * 0.32, fy - s * 1.45); c.lineTo(fx - s * 0.32, fy - s * 1.45); c.closePath(); c.fill(); }
    } });
  }
  return out;
}

// ---------- the sky and the mountains in the north ----------
const SKY = [['#9fb6c4', '#e3d9c2'], ['#8fb3cc', '#e8e0c8'], ['#86b0d0', '#efe3c4'], ['#7aaad4', '#f2e2b8'], ['#82a9cc', '#f0d9a8'], ['#93a9bd', '#eccf9c'],
  ['#9aa3ad', '#e2c49a'], ['#8f969c', '#cfbfa3'], ['#7f8890', '#b9ab95'], ['#9aa5ad', '#d9dcd8'], ['#8d99a3', '#d0d6d6'], ['#a3afb6', '#dcd8c8']];
function sky(c, edge, m) {
  const vw = viewW();
  if (edge <= 0) return;
  const pano = art('lr-sky-' + G.SEASONS[m]);
  if (pano) {
    // the painted sky for the season, its far forest line meeting the land at the horizon; mirrored copies side by side
    const h = edge + 2 + Math.min(18, edge * 0.06), w = h * pano.naturalWidth / pano.naturalHeight;
    let x = -((((cam.x * cam.z * 0.05) % (2 * w)) + 2 * w) % (2 * w));
    for (let i = 0; x < vw; i++, x += w) {
      if (i % 2 === 0) c.drawImage(pano, x, 0, w + 0.5, h);
      else { c.save(); c.translate(x + w, 0); c.scale(-1, 1); c.drawImage(pano, 0, 0, w + 0.5, h); c.restore(); }
    }
    return;
  }
  const g = c.createLinearGradient(0, 0, 0, edge);
  g.addColorStop(0, SKY[m][0]); g.addColorStop(1, SKY[m][1]);
  c.fillStyle = g; c.fillRect(0, 0, vw, edge + 2);
  // soft clouds, drifting slowly with the camera
  c.fillStyle = 'rgba(255,255,255,.22)';
  for (let i = 0; i < 5; i++) {
    const cx = ((hash(i, 1, 7) * 1.6 * vw - cam.x * 0.08) % (vw * 1.6) + vw * 1.6) % (vw * 1.6) - vw * 0.3;
    const cy = edge * (0.12 + hash(i, 2, 7) * 0.35), r = 16 + hash(i, 3, 7) * 22;
    c.beginPath(); c.ellipse(cx, cy, r * 1.8, r * 0.45, 0, 0, Math.PI * 2); c.ellipse(cx + r, cy + 6, r * 1.1, r * 0.35, 0, 0, Math.PI * 2); c.fill();
  }
  // the snow peaks of the north, then darker foothills in front, each a ragged ridge
  const ridge = (x, seed, scale) => {
    const t = x / scale;
    const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
    const a = hash(i, seed, 5), b = hash(i + 1, seed, 5);
    const i2 = Math.floor(t * 3.1), f2 = t * 3.1 - i2;
    const c = hash(i2, seed + 9, 5), d = hash(i2 + 1, seed + 9, 5);
    return (a + (b - a) * u) * 0.75 + (c + (d - c) * f2) * 0.25;
  };
  const base = edge + 2;
  const layers = [
    { h: Math.min(170, edge * 0.55), col: m >= 9 || m <= 0 ? '#9aa6b4' : '#7f8c9c', par: 0.05, sc: 120, seed: 1, snow: m >= 9 || m <= 1 ? 0.55 : 0.32 },
    { h: Math.min(70, edge * 0.22), col: m >= 9 ? '#a9b0ae' : shade(GRASS[m], -0.45), par: 0.14, sc: 70, seed: 2, snow: m === 9 || m === 10 ? 0.6 : 0 },
  ];
  for (const L of layers) {
    const off = cam.x * cam.z * L.par;
    const top = base - L.h;
    const g2 = c.createLinearGradient(0, top, 0, base);
    g2.addColorStop(0, L.col); g2.addColorStop(1, shade(L.col.startsWith('#') ? L.col : '#7f8c9c', -0.12));
    c.fillStyle = L.col;
    c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= vw + 8; x += 6) c.lineTo(x, base - L.h * (0.35 + 0.65 * ridge(x + off, L.seed, L.sc)));
    c.lineTo(vw, base); c.closePath(); c.fill();
    if (L.snow) {
      c.save(); c.clip();
      const sg = c.createLinearGradient(0, top, 0, top + L.h * L.snow);
      sg.addColorStop(0, 'rgba(250,252,253,.92)'); sg.addColorStop(1, 'rgba(250,252,253,0)');
      c.fillStyle = sg; c.fillRect(0, top, vw, L.h * L.snow);
      c.restore();
    }
  }
}

// ---------- drawing buildings ----------
function roof(c, x, y, w, h, col, snowy) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x - 3, y + h); c.lineTo(x + w / 2, y); c.lineTo(x + w + 3, y + h); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.stroke();
  if (snowy) { c.fillStyle = 'rgba(248,250,250,.92)'; c.beginPath(); c.moveTo(x + 2, y + h * 0.75); c.lineTo(x + w / 2, y); c.lineTo(x + w - 2, y + h * 0.75); c.lineTo(x + w / 2, y + h * 0.35); c.closePath(); c.fill(); }
}
function shadow(c, x, y, w, h) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); c.fill(); }

function drawField(c, px, py, level, m) {
  const T = TILE;
  if (typeof fieldTex === 'function') { const g = fieldTex(m, level); c.drawImage(g.canvas, px + 2, py + 2, T - 4, T - 4); return; }
  let soil = '#6e5232', crop = null;
  if (m <= 1) crop = m === 1 ? '#7aa648' : null;
  else if (m <= 4) crop = mix('#6f9a3a', '#c7a845', (m - 2) / 2);
  else if (m <= 6) crop = '#d4b24c';
  else if (m <= 8) { soil = '#8e7448'; crop = '#b79a58'; }
  const snowy = m === 9 || m === 10;
  c.fillStyle = snowy ? '#e9ecea' : soil;
  c.fillRect(px + 3, py + 3, T - 6, T - 6);
  for (let i = 0; i < 5; i++) {
    const y = py + 7 + i * 7.5;
    c.fillStyle = snowy ? 'rgba(150,140,120,.35)' : 'rgba(0,0,0,.18)'; c.fillRect(px + 5, y + 3, T - 10, 2);
    if (crop && !snowy) {
      c.fillStyle = crop;
      if (m >= 5 && m <= 6) { for (let k = 0; k < 6; k++) { c.fillRect(px + 6 + k * 6, y - 1, 3, 4); } }
      else if (m >= 7) c.fillRect(px + 5, y + 1, T - 10, 1.5);
      else c.fillRect(px + 5, y, T - 10, 3);
    }
  }
  if (level >= 1) {
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 2; c.strokeRect(px + 2, py + 2, T - 4, T - 4);
    c.fillStyle = '#5a3d22'; for (const [ax, ay] of [[2, 2], [T - 2, 2], [2, T - 2], [T - 2, T - 2], [T / 2, 2], [T / 2, T - 2]]) c.fillRect(px + ax - 2, py + ay - 2, 4, 4);
  }
  if (level >= 2) { // a small barn in the corner
    c.fillStyle = '#8a3a26'; c.fillRect(px + T - 17, py + T - 15, 13, 10);
    roof(c, px + T - 17, py + T - 23, 13, 8, '#4a3020', snowy);
  }
}
function drawCottage(c, px, py, level, m) {
  if (level < 2 && piece(c, level ? 'hs-cottage2' : 'hs-cottage1', px + TILE / 2, py + TILE + 2, TILE * 1.08, m)) return;
  const snowy = m === 9 || m === 10;
  const T = TILE;
  if (level === 2) {
    shadow(c, px + T / 2, py + T - 6, T * 0.48, 5);
    c.fillStyle = '#d6c296'; c.fillRect(px + 3, py + 19, T - 6, 18);
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.5; c.strokeRect(px + 3, py + 19, T - 6, 18);
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px + 3 + i * (T - 6) / 4, py + 19); c.lineTo(px + 3 + i * (T - 6) / 4, py + 37); c.stroke(); }
    c.fillStyle = '#a57d3f'; c.beginPath(); c.moveTo(px, py + 20); c.lineTo(px + 8, py + 6); c.lineTo(px + T - 8, py + 6); c.lineTo(px + T, py + 20); c.closePath(); c.fill();
    if (snowy) { c.fillStyle = 'rgba(248,250,250,.9)'; c.fillRect(px + 7, py + 6, T - 14, 6); }
    c.fillStyle = '#3b2719'; c.fillRect(px + T / 2 - 3, py + 29, 6, 8);
    return;
  }
  const w = level ? 30 : 24, h = level ? 18 : 15;
  const x = px + (T - w) / 2, y = py + T - h - 7;
  shadow(c, px + T / 2, py + T - 6, w * 0.6, 4);
  c.fillStyle = '#d8c49a'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.4; c.strokeRect(x, y, w, h);
  c.beginPath(); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke();
  c.fillStyle = '#3b2719'; c.fillRect(x + w / 2 - 3, y + h - 8, 6, 8);
  c.fillStyle = '#f3d48a'; c.fillRect(x + 4, y + 4, 4, 4);
  if (level) { c.fillStyle = '#7a6a5a'; c.fillRect(x + w - 8, y - 15, 5, 10); }
  roof(c, x, y - (level ? 15 : 13), w, level ? 15 : 13, '#a57d3f', snowy);
}
function drawGranary(c, px, py, level, m) {
  const snowy = m === 9 || m === 10;
  const T = TILE;
  const r = [11, 13, 15][level];
  const cx = px + T / 2, base = py + T - 7;
  shadow(c, cx, base + 1, r + 3, 4);
  c.fillStyle = '#b3a58c'; c.fillRect(cx - r, base - r * 1.3, r * 2, r * 1.3);
  c.fillStyle = '#9a8c74'; c.beginPath(); c.ellipse(cx, base, r, r * 0.35, 0, 0, Math.PI); c.fill();
  c.strokeStyle = 'rgba(60,40,20,.35)'; c.lineWidth = 1;
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(cx - r, base - i * r * 0.43); c.lineTo(cx + r, base - i * r * 0.43); c.stroke(); }
  c.fillStyle = '#3b2719'; c.fillRect(cx - 3, base - 9, 6, 9);
  roof(c, cx - r, base - r * 1.3 - r * 1.05, r * 2, r * 1.05, '#b8913f', snowy);
  if (level >= 1) { c.fillStyle = '#b3a58c'; c.fillRect(px + 3, base - 12, 7, 12); roof(c, px + 3, base - 18, 7, 6, '#a57d3f', snowy); }
  if (level >= 2) { c.fillStyle = '#b3a58c'; c.fillRect(px + T - 10, base - 12, 7, 12); roof(c, px + T - 10, base - 18, 7, 6, '#a57d3f', snowy); }
}
// A pasture until Eric's painted one comes: a rail fence with the flock inside, sheep first, then cows.
function drawPasture(c, px, py, level, m) {
  const T = TILE, snowy = m === 9 || m === 10;
  c.fillStyle = snowy ? 'rgba(235,238,240,.55)' : 'rgba(96,130,58,.55)';
  c.beginPath(); c.moveTo(px + 4, py + T * 0.5); c.lineTo(px + T - 4, py + T * 0.5); c.lineTo(px + T, py + T - 3); c.lineTo(px, py + T - 3); c.closePath(); c.fill();
  const rail = (y0, y1) => { c.beginPath(); c.moveTo(px + 4, y0); c.lineTo(px + T - 4, y0); c.moveTo(px + 1, y1); c.lineTo(px + T - 1, y1); c.stroke(); };
  c.strokeStyle = '#6b4a2c'; c.lineWidth = 1.4; rail(py + T * 0.5 - 4, py + T * 0.5);
  const herd = [['fg-sheep', 0.32, 0.8, 0.36], ['fg-sheep', 0.66, 0.72, 0.32], ['fg-cows', 0.5, 0.9, 0.44]].slice(0, 2 + (level > 0 ? 1 : 0));
  if (level === 2) herd[1] = ['fg-cows', 0.7, 0.74, 0.4];
  for (const [n, fx, fy, w] of herd) if (!pieceW(c, n, px + T * fx, py + T * fy, T * w, m, fx > 0.5)) { c.fillStyle = '#eee8dc'; c.beginPath(); c.ellipse(px + T * fx, py + T * fy - 4, 5, 3.4, 0, 0, Math.PI * 2); c.fill(); }
  c.lineWidth = 2; rail(py + T - 9, py + T - 4);
  c.fillStyle = '#4e351f'; for (let i = 0; i <= 4; i++) { const x = px + 1 + i * (T - 2) / 4; c.fillRect(x - 1.2, py + T - 12, 2.4, 10); }
  if (level > 0) { c.fillStyle = '#8a6a3e'; c.fillRect(px + T - 16, py + T * 0.5 - 12, 12, 9); c.fillStyle = '#5c3b22'; c.beginPath(); c.moveTo(px + T - 18, py + T * 0.5 - 11); c.lineTo(px + T - 10, py + T * 0.5 - 18); c.lineTo(px + T - 2, py + T * 0.5 - 11); c.closePath(); c.fill(); }
}
function drawWoodcut(c, px, py, level, m) {
  const snowy = m === 9 || m === 10;
  const T = TILE;
  shadow(c, px + T / 2, py + T - 6, T * 0.42, 4);
  // log pile
  const logs = [3, 5, 7][level];
  for (let i = 0; i < logs; i++) {
    const lx = px + 6 + (i % 3) * 7, ly = py + T - 10 - Math.floor(i / 3) * 5;
    c.fillStyle = '#8a5a30'; c.fillRect(lx, ly - 3, 14, 5);
    c.fillStyle = '#e0bf86'; c.beginPath(); c.arc(lx + 14, ly - 0.5, 2.5, 0, Math.PI * 2); c.fill();
  }
  // hut
  const x = px + T - 22, y = py + T - 22;
  c.fillStyle = '#9a7048'; c.fillRect(x, y, 16, 14);
  c.strokeStyle = '#4a3020'; c.lineWidth = 1; c.strokeRect(x, y, 16, 14);
  roof(c, x, y - 9, 16, 9, '#6a4a2a', snowy);
  // stump and axe
  c.fillStyle = '#7a5530'; c.fillRect(px + 8, py + 12, 8, 6); c.fillStyle = '#d8b783'; c.beginPath(); c.ellipse(px + 12, py + 12, 4, 2, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#5a3d22'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px + 12, py + 12); c.lineTo(px + 17, py + 5); c.stroke();
  c.fillStyle = '#8f949a'; c.fillRect(px + 15, py + 3, 4, 4);
  if (level >= 2) { c.fillStyle = '#9a7048'; c.fillRect(px + 4, py + 18, 12, 10); roof(c, px + 4, py + 12, 12, 6, '#6a4a2a', snowy); }
}
function drawQuarry(c, px, py, level, m) {
  const snowy = m === 9 || m === 10;
  const T = TILE;
  shadow(c, px + T / 2, py + T - 6, T * 0.44, 4);
  // cut face of stone
  c.fillStyle = '#8f897e'; c.beginPath(); c.moveTo(px + 4, py + T - 6); c.lineTo(px + 8, py + 14); c.lineTo(px + 22, py + 10); c.lineTo(px + 26, py + T - 6); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(40,35,30,.45)'; c.lineWidth = 1;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(px + 7, py + 18 + i * 7); c.lineTo(px + 24, py + 17 + i * 7); c.stroke(); }
  if (snowy) { c.fillStyle = 'rgba(248,250,250,.9)'; c.beginPath(); c.moveTo(px + 8, py + 14); c.lineTo(px + 22, py + 10); c.lineTo(px + 21, py + 14); c.lineTo(px + 9, py + 17); c.closePath(); c.fill(); }
  // blocks ready to haul
  const blocks = [2, 4, 6][level];
  for (let i = 0; i < blocks; i++) {
    const bx = px + 24 + (i % 3) * 6, by = py + T - 10 - Math.floor(i / 3) * 5;
    c.fillStyle = '#bdb6a8'; c.fillRect(bx, by, 6, 5); c.strokeStyle = '#6f6a61'; c.strokeRect(bx, by, 6, 5);
  }
  // a wooden lifting frame
  c.strokeStyle = '#6a4a2a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(px + 28, py + T - 10); c.lineTo(px + 34, py + 8); c.lineTo(px + 40, py + T - 10); c.moveTo(px + 34, py + 8); c.lineTo(px + 22, py + 12); c.stroke();
  c.strokeStyle = '#3b2719'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + 22, py + 12); c.lineTo(px + 22, py + 20); c.stroke();
}
function drawCounting(c, px, py, level, m) {
  const snowy = m === 9 || m === 10;
  const T = TILE;
  const w = [26, 30, 32][level], h = [16, 20, 20][level];
  const x = px + (T - w) / 2, y = py + T - h - 6;
  shadow(c, px + T / 2, py + T - 5, w * 0.62, 4);
  c.fillStyle = '#b4ab9a'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#5c554b'; c.lineWidth = 1.4; c.strokeRect(x, y, w, h);
  c.fillStyle = '#4a3020'; c.fillRect(x + w / 2 - 4, y + h - 10, 8, 10);
  c.strokeStyle = '#2b2118'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + w / 2 - 4, y + h - 6); c.lineTo(x + w / 2 + 4, y + h - 6); c.stroke();
  c.fillStyle = '#2b2118'; c.fillRect(x + 4, y + 5, 4, 5); c.fillRect(x + w - 8, y + 5, 4, 5);
  roof(c, x, y - 12, w, 12, '#5f6670', snowy);
  if (level >= 2) { c.fillStyle = '#b4ab9a'; c.fillRect(x + w - 9, y - 22, 9, 12); roof(c, x + w - 9, y - 30, 9, 8, '#5f6670', snowy); }
  // the sign of a crown
  c.fillStyle = '#e2b44c'; c.beginPath(); c.arc(x - 1, y + 6, 3.5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#6a4a2a'; c.beginPath(); c.moveTo(x - 1, y + 2); c.lineTo(x + 3, y + 2); c.stroke();
}
function drawMarket(c, px, py, level, m) {
  const snowy = m === 9 || m === 10;
  const T = TILE;
  shadow(c, px + T / 2, py + T - 5, T * 0.46, 4);
  const stalls = [[px + 4, '#a8402e'], [px + 24, '#3f6e3a'], [px + 14, '#c08a2e']].slice(0, level + 1 >= 2 ? (level >= 2 ? 3 : 2) : 2);
  const ys = [py + T - 20, py + T - 20, py + T - 30];
  stalls.forEach(([sx, col], i) => {
    const sy = ys[i];
    c.fillStyle = '#8a6a44'; c.fillRect(sx + 1, sy + 6, 2, 12); c.fillRect(sx + 13, sy + 6, 2, 12);
    c.fillStyle = '#c9a26a'; c.fillRect(sx, sy + 11, 16, 5);
    // striped awning
    for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#efe4cc' : col; c.fillRect(sx - 1 + k * 4.5, sy, 4.5, 7); }
    if (snowy) { c.fillStyle = 'rgba(248,250,250,.9)'; c.fillRect(sx - 1, sy - 1, 18, 2); }
    c.fillStyle = '#d8b04a'; c.beginPath(); c.arc(sx + 5, sy + 10, 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7aa648'; c.beginPath(); c.arc(sx + 10, sy + 10, 2, 0, Math.PI * 2); c.fill();
  });
}
function drawKeep(c, px, py, m) {
  const snowy = m === 9 || m === 10;
  const T = TILE * 2;
  shadow(c, px + T / 2, py + T - 8, T * 0.46, 8);
  c.fillStyle = 'rgba(120,95,60,.55)'; c.beginPath(); c.ellipse(px + T / 2, py + T * 0.62, T * 0.46, T * 0.3, 0, 0, Math.PI * 2); c.fill();
  // curtain wall
  const wx = px + 10, wy = py + 30, ww = T - 20, wh = 40;
  c.fillStyle = '#a49b8b'; c.fillRect(wx, wy, ww, wh);
  c.strokeStyle = '#5c554b'; c.lineWidth = 1.6; c.strokeRect(wx, wy, ww, wh);
  c.fillStyle = '#a49b8b';
  for (let i = 0; i < 7; i++) c.fillRect(wx + i * (ww / 6.5), wy - 5, ww / 13, 5);
  // gate
  c.fillStyle = '#3b2719'; c.beginPath(); c.moveTo(wx + ww / 2 - 7, wy + wh); c.lineTo(wx + ww / 2 - 7, wy + wh - 12); c.arc(wx + ww / 2, wy + wh - 12, 7, Math.PI, 0); c.lineTo(wx + ww / 2 + 7, wy + wh); c.fill();
  // tower
  const tx = px + T / 2 - 13, ty = py + 6;
  c.fillStyle = '#b8af9e'; c.fillRect(tx, ty, 26, 38);
  c.strokeStyle = '#5c554b'; c.strokeRect(tx, ty, 26, 38);
  for (let i = 0; i < 4; i++) { c.fillStyle = '#b8af9e'; c.fillRect(tx + i * 7.3, ty - 5, 4.4, 5); }
  c.fillStyle = '#2b2118'; c.fillRect(tx + 10, ty + 12, 5, 8);
  if (snowy) { c.fillStyle = 'rgba(248,250,250,.92)'; c.fillRect(tx, ty - 5, 26, 3); c.fillRect(wx, wy - 5, ww, 3); }
  // pennant
  c.strokeStyle = '#3b2719'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tx + 13, ty - 5); c.lineTo(tx + 13, ty - 22); c.stroke();
  c.fillStyle = '#9e2b22'; c.beginPath(); c.moveTo(tx + 13, ty - 22); c.lineTo(tx + 27, ty - 18); c.lineTo(tx + 13, ty - 14); c.closePath(); c.fill();
}
function drawBuilding(c, kind, level, px, py, m) {
  if (paintedBuilding(c, kind, level, px, py, m)) return;
  if (kind === 'keep') return drawKeep(c, px, py, m);
  if (kind === 'field') return drawField(c, px, py, level, m);
  if (kind === 'cottage') return drawCottage(c, px, py, level, m);
  if (kind === 'granary') return drawGranary(c, px, py, level, m);
  if (kind === 'woodcut') return drawWoodcut(c, px, py, level, m);
  if (kind === 'pasture') return drawPasture(c, px, py, level, m);
  if (kind === 'quarry') return drawQuarry(c, px, py, level, m);
  if (kind === 'counting') return drawCounting(c, px, py, level, m);
  if (kind === 'market') return drawMarket(c, px, py, level, m);
  if (kind === 'forge') return drawForge(c, px, py, level, m);
  if (kind === 'dock') return drawDock(c, px, py, level, m);
  if (kind === 'roofs') return drawRoofs(c, px, py, level, m);
  if (kind === 'hall') return drawHall(c, px, py, level, m);
  if (G.BUILDINGS[kind] && G.BUILDINGS[kind].train) return drawYard(c, kind, px, py, level, m);
  if (kind === 'wall' || kind === 'stakes' || kind === 'archers') return drawDefense(c, kind, px, py, level, m);
}
// Training grounds (drafts until painted): a fenced yard of beaten earth, with what that kind of band drills with.
// A shed comes with the second level, and a banner with the third.
const YARD_FIG = { drill: 'fg-c-farmhands', butts: 'fg-c-hunters', course: 'fg-c-scouts', staffs: 'fg-c-wardens' };
function drawYard(c, kind, px, py, level, m) {
  const T = TILE, snowy = m === 9 || m === 10;
  c.fillStyle = snowy ? 'rgba(232,236,236,.75)' : 'rgba(176,146,98,.8)';
  c.beginPath(); c.moveTo(px + 3, py + T * 0.48); c.lineTo(px + T - 3, py + T * 0.48); c.lineTo(px + T, py + T - 3); c.lineTo(px, py + T - 3); c.closePath(); c.fill();
  if (level > 0) { // a shed at the back
    c.fillStyle = '#7d5f3a'; c.fillRect(px + T * 0.62, py + T * 0.3, T * 0.3, T * 0.2);
    c.fillStyle = snowy ? '#e9eef0' : '#5b3a22'; c.beginPath(); c.moveTo(px + T * 0.58, py + T * 0.31); c.lineTo(px + T * 0.77, py + T * 0.16); c.lineTo(px + T * 0.96, py + T * 0.31); c.closePath(); c.fill();
  }
  if (level > 1) { c.fillStyle = '#4e351f'; c.fillRect(px + T * 0.12, py + T * 0.12, 2, T * 0.38); c.fillStyle = '#9b2b22'; c.beginPath(); c.moveTo(px + T * 0.12 + 2, py + T * 0.13); c.lineTo(px + T * 0.34, py + T * 0.18); c.lineTo(px + T * 0.12 + 2, py + T * 0.24); c.closePath(); c.fill(); }
  const post = (x, y, h) => { c.fillStyle = '#4e351f'; c.fillRect(x - 1.2, y - h, 2.4, h); };
  if (kind === 'butts') for (const [fx, fy] of [[0.3, 0.66], [0.7, 0.7]]) { const x = px + T * fx, y = py + T * fy; post(x - 4, y + 6, 10); post(x + 4, y + 6, 10); for (const [r, col] of [[6.5, '#d9c48a'], [5, '#f1ece0'], [3.4, '#a3322a'], [1.6, '#f1ece0']]) { c.fillStyle = col; c.beginPath(); c.arc(x, y - 4, r, 0, Math.PI * 2); c.fill(); } }
  else if (kind === 'course') { c.strokeStyle = '#6b4a2c'; c.lineWidth = 1.6; for (const fx of [0.28, 0.5, 0.72]) { const x = px + T * fx, y = py + T * (0.62 + fx * 0.2); post(x - 5, y, 7); post(x + 5, y, 7); c.beginPath(); c.moveTo(x - 6, y - 5); c.lineTo(x + 6, y - 5); c.stroke(); } }
  else { for (const fx of kind === 'staffs' ? [0.3] : [0.26, 0.48]) { const x = px + T * fx, y = py + T * 0.8; post(x, y, 14); c.fillStyle = '#c8a86a'; c.beginPath(); c.ellipse(x, y - 13, 4, 5.5, 0, 0, Math.PI * 2); c.fill(); c.fillRect(x - 6, y - 10, 12, 2.2); } }
  const fig = YARD_FIG[kind];
  pieceW(c, fig, px + T * (kind === 'butts' ? 0.5 : 0.72), py + T * 0.94, T * 0.32, m, kind !== 'butts');
  if (level > 0) pieceW(c, fig, px + T * 0.86, py + T * 0.86, T * 0.28, m, true);
  // a low fence along the front
  c.strokeStyle = '#6b4a2c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px + 1, py + T - 7); c.lineTo(px + T - 1, py + T - 7); c.stroke();
  c.fillStyle = '#4e351f'; for (let i = 0; i <= 4; i++) c.fillRect(px + 1 + i * (T - 2) / 4 - 1, py + T - 10, 2, 8);
}
// Defenses (drafts until painted): a wall section that joins its neighbors, a bed of stakes, an archers' post.
function drawDefense(c, kind, px, py, level, m, bb) {
  const T = TILE, snowy = m === 9 || m === 10;
  if (kind === 'stakes') {
    c.strokeStyle = '#4e351f'; c.lineWidth = 2.2; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = px + 8 + (i % 3) * (T - 16) / 2 + (i > 2 && i < 6 ? 6 : 0), y = py + T * 0.45 + Math.floor(i / 3) * T * 0.2; c.beginPath(); c.moveTo(x - 4, y + 4); c.lineTo(x + 3, y - 9); c.stroke(); c.fillStyle = snowy ? '#eef1f1' : '#c9a66b'; c.beginPath(); c.arc(x + 3, y - 9, 1.2, 0, Math.PI * 2); c.fill(); }
    c.lineCap = 'butt'; return;
  }
  if (kind === 'archers') {
    const h = 30 + level * 10, w = 22 + level * 4, x = px + T / 2 - w / 2, by = py + T - 4;
    shadow(c, px + T / 2, by, w * 0.7, 4);
    c.fillStyle = level ? '#8a8780' : '#7d5f3a'; c.fillRect(x + 3, by - h, w - 6, h);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (let yy = by - h + 6; yy < by; yy += 6) { c.beginPath(); c.moveTo(x + 3, yy); c.lineTo(x + w - 3, yy); c.stroke(); }
    c.fillStyle = level ? '#6f6c66' : '#5c4128'; c.fillRect(x, by - h - 6, w, 7);
    for (let i = 0; i < 4; i++) c.fillRect(x + i * (w / 4), by - h - 11, w / 8, 5);
    pieceW(c, 'fg-archer', px + T / 2, by - h - 4, T * 0.3, m);
    return;
  }
  // a wall section
  const pal = level === 0, hgt = [18, 22, 26][level];
  const x0 = px, x1 = px + T, y = py + T * 0.72;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x0, y, T, 4);
  if (pal) { for (let x = x0 + 2; x < x1; x += 6) { c.fillStyle = (x / 6) % 2 ? '#7a5634' : '#6b4a2c'; c.fillRect(x, y - hgt, 5, hgt); c.beginPath(); c.moveTo(x, y - hgt); c.lineTo(x + 2.5, y - hgt - 5); c.lineTo(x + 5, y - hgt); c.fill(); } c.fillStyle = '#4e351f'; c.fillRect(x0, y - hgt * 0.55, T, 2.5); }
  else {
    c.fillStyle = '#9a968c'; c.fillRect(x0, y - hgt, T, hgt);
    c.strokeStyle = 'rgba(40,36,30,.35)'; c.lineWidth = 1;
    for (let r = 0; r < hgt / 6; r++) { const yy = y - hgt + r * 6; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke(); for (let x = x0 + (r % 2) * 6; x < x1; x += 12) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy + 6); c.stroke(); } }
    if (level === 2) { c.fillStyle = '#8a867c'; for (let x = x0 + 1; x < x1; x += 10) c.fillRect(x, y - hgt - 6, 6, 6); }
    if (snowy) { c.fillStyle = 'rgba(240,244,244,.85)'; c.fillRect(x0, y - hgt - (level === 2 ? 6 : 0) - 2, T, 3); }
  }
}
function drawBreach(c, b, m) {
  const px = b.x * TILE, py = b.y * TILE;
  if (pieceW(c, 'lr-wall-broken', px + TILE / 2, py + TILE * 0.78, TILE * 1.1, m)) return;
  const y = py + TILE * 0.72;
  for (let x = px + 2, i = 0; x < px + TILE; x += 7, i++) { const h = 4 + hash(b.x, b.y, i) * 9; c.fillStyle = b.level ? '#8f8b82' : '#5c4128'; c.fillRect(x, y - h, 5, h); }
  c.fillStyle = 'rgba(60,45,30,.6)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(px + 8 + i * 9, y + 3, 4, 1.6, 0.4, 0, Math.PI * 2); c.fill(); }
}
// The hero stands beside their quarter once they have come.
function drawHero(c, b) {
  const h = G.BUILDINGS[b.kind].hero, im = HIMG['fg' + h];
  if (!h || !S.heroes[h] || !im || !im.complete || !im.naturalWidth) return;
  const hh = 26, ww = hh * im.naturalWidth / im.naturalHeight;
  const x = b.x * TILE + TILE - ww * 0.4, y = b.y * TILE + TILE - hh - 1;
  shadow(c, x + ww / 2, b.y * TILE + TILE - 1, ww * 0.35, 2.5);
  c.drawImage(im, x, y, ww, hh);
}
function drawForge(c, px, py, level, m) {
  const snowy = m === 9 || m === 10, T = TILE;
  const w = [26, 30, 34][level], h = [16, 18, 20][level];
  const x = px + (T - w) / 2 - 3, y = py + T - h - 6;
  shadow(c, px + T / 2, py + T - 5, w * 0.62, 4);
  c.fillStyle = '#7c7368'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#3c362f'; c.lineWidth = 1.2; c.strokeRect(x, y, w, h);
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x, y + i * h / 3); c.lineTo(x + w, y + i * h / 3); c.stroke(); }
  // the glowing forge mouth
  const g = c.createRadialGradient(x + w / 2, y + h - 5, 1, x + w / 2, y + h - 5, 9);
  g.addColorStop(0, '#ffd27a'); g.addColorStop(0.5, '#e0702a'); g.addColorStop(1, '#4a2014');
  c.fillStyle = g; c.beginPath(); c.moveTo(x + w / 2 - 6, y + h); c.lineTo(x + w / 2 - 6, y + h - 7); c.arc(x + w / 2, y + h - 7, 6, Math.PI, 0); c.lineTo(x + w / 2 + 6, y + h); c.closePath(); c.fill();
  roof(c, x - 1, y - 10, w + 2, 10, '#4b3a2c', snowy);
  // chimney with smoke
  const cx = x + w - 8;
  c.fillStyle = '#5c5249'; c.fillRect(cx, y - 20 - level * 3, 6, 14 + level * 3);
  c.fillStyle = 'rgba(80,72,66,.45)';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(cx + 3 + i * 3, y - 24 - level * 3 - i * 6, 3 + i, 0, Math.PI * 2); c.fill(); }
  // anvil
  c.fillStyle = '#2d2a28'; c.fillRect(x - 6, py + T - 11, 7, 3); c.fillRect(x - 4, py + T - 8, 3, 4);
  if (level >= 1) { c.fillStyle = '#8a6a44'; c.fillRect(x + w + 1, py + T - 14, 4, 9); c.fillStyle = '#b9b2a6'; c.fillRect(x + w, py + T - 16, 6, 2); }
}
function drawDock(c, px, py, level, m) {
  const snowy = m === 9 || m === 10, T = TILE;
  shadow(c, px + T / 2, py + T - 5, T * 0.46, 4);
  // a store shed
  const w = [18, 22, 26][level];
  c.fillStyle = '#8f6c45'; c.fillRect(px + 3, py + T - 20, w, 14);
  c.strokeStyle = '#4a321c'; c.lineWidth = 1; c.strokeRect(px + 3, py + T - 20, w, 14);
  roof(c, px + 2, py + T - 29, w + 2, 9, '#6b4a30', snowy);
  // stacked crates and a barrel
  for (let i = 0; i <= level; i++) { c.fillStyle = '#b48a55'; c.fillRect(px + w + 5 + (i % 2) * 7, py + T - 12 - Math.floor(i / 2) * 6, 6, 6); c.strokeStyle = '#5e4326'; c.strokeRect(px + w + 5 + (i % 2) * 7, py + T - 12 - Math.floor(i / 2) * 6, 6, 6); }
  // a small ship's mast and furled sail behind
  c.strokeStyle = '#5a3d22'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px + T - 6, py + T - 8); c.lineTo(px + T - 6, py - 6 - level * 4); c.stroke();
  c.fillStyle = '#efe4cc'; c.beginPath(); c.moveTo(px + T - 6, py - 2 - level * 4); c.lineTo(px + T + 6, py + 10); c.lineTo(px + T - 6, py + 12); c.closePath(); c.fill();
  c.strokeStyle = '#8a7a5c'; c.lineWidth = 0.8; c.stroke();
  // pennant
  c.fillStyle = '#2e5a7a'; c.beginPath(); c.moveTo(px + T - 6, py - 6 - level * 4); c.lineTo(px + T + 2, py - 4 - level * 4); c.lineTo(px + T - 6, py - 2 - level * 4); c.fill();
}
function drawRoofs(c, px, py, level, m) {
  const snowy = m === 9 || m === 10, T = TILE;
  shadow(c, px + T / 2, py + T - 5, T * 0.46, 4);
  const houses = [[px + 3, 13, 22], [px + 16, 12, 28], [px + 28, 12, 20]].slice(0, level + 1 >= 3 ? 3 : 2);
  if (level >= 1) houses[1][2] += 4;
  for (const [hx, hw, hh] of houses) {
    const y = py + T - 5 - hh;
    c.fillStyle = '#a89d8c'; c.fillRect(hx, y, hw, hh);
    c.strokeStyle = '#4c443b'; c.lineWidth = 1; c.strokeRect(hx, y, hw, hh);
    c.fillStyle = '#2b2118'; c.fillRect(hx + hw / 2 - 2, y + 5, 4, 4); c.fillRect(hx + hw / 2 - 2, y + hh - 9, 4, 4);
    // steep slate roof
    c.fillStyle = snowy ? '#eef2f2' : '#3e4651'; c.beginPath(); c.moveTo(hx - 1, y); c.lineTo(hx + hw / 2, y - 11); c.lineTo(hx + hw + 1, y); c.closePath(); c.fill();
  }
  // a lantern on the tallest roof
  const [tx, tw, th] = houses[1];
  c.fillStyle = '#f0c35c'; c.beginPath(); c.arc(tx + tw / 2, py + T - 5 - th - 13, 2, 0, Math.PI * 2); c.fill();
}
function drawHall(c, px, py, level, m) {
  const snowy = m === 9 || m === 10, T = TILE;
  const w = [30, 34, 38][level], h = [15, 17, 19][level];
  const x = px + (T - w) / 2, y = py + T - h - 6;
  shadow(c, px + T / 2, py + T - 5, w * 0.62, 4);
  c.fillStyle = '#9a6e45'; c.fillRect(x, y, w, h);
  c.strokeStyle = '#4a321c'; c.lineWidth = 1.2; c.strokeRect(x, y, w, h);
  for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x + i * w / 5, y); c.lineTo(x + i * w / 5, y + h); c.stroke(); }
  // warm windows and a wide door
  c.fillStyle = '#f2c46a'; c.fillRect(x + 4, y + 4, 4, 5); c.fillRect(x + w - 8, y + 4, 4, 5);
  c.fillStyle = '#4a3020'; c.fillRect(x + w / 2 - 5, y + h - 11, 10, 11);
  roof(c, x - 2, y - 12, w + 4, 12, '#7a3b28', snowy);
  // a banner on a pole
  c.strokeStyle = '#5a3d22'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + w - 3, y - 12); c.lineTo(x + w - 3, y - 26 - level * 2); c.stroke();
  c.fillStyle = '#2f5d3a'; c.fillRect(x + w - 2, y - 26 - level * 2, 8, 6);
  // musical notes rising
  c.fillStyle = 'rgba(245,236,214,.85)';
  for (let i = 0; i <= level; i++) { c.beginPath(); c.arc(x + 6 + i * 6, y - 16 - i * 5, 1.6, 0, Math.PI * 2); c.fill(); c.fillRect(x + 7.2 + i * 6, y - 22 - i * 5, 0.9, 6); }
}
function drawSite(c, b, m) {
  const px = b.x * TILE, py = b.y * TILE;
  const t = b.workTotal ? 1 - b.work / b.workTotal : 1;
  if (b.level === 0 && art('lr-site')) {
    const sz = G.sizeOf(b.kind);
    pieceW(c, 'lr-site', px + TILE * sz / 2, py + TILE * sz + 2, TILE * sz * 1.15, m);
    c.save(); c.globalAlpha = 0.15 + 0.65 * t; drawBuilding(c, b.kind, 0, px, py, m); c.restore();
  } else if (b.level > 0 && art('lr-scaffold')) {
    drawBuilding(c, b.kind, b.level - 1, px, py, m);
    pieceW(c, 'lr-scaffold', px + TILE / 2, py + TILE + 1, TILE * 0.95, m);
  } else if (b.level === 0) {
    // a marked plot: stakes and string, the building rising faintly
    c.save(); c.globalAlpha = 0.3 + 0.5 * t; drawBuilding(c, b.kind, 0, px, py, m); c.restore();
    c.strokeStyle = '#f5ecd6'; c.setLineDash([4, 3]); c.lineWidth = 1.5; c.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6); c.setLineDash([]);
  } else {
    drawBuilding(c, b.kind, b.level - 1, px, py, m);
    // scaffold poles
    c.strokeStyle = '#d8b783'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(px + 6, py + TILE - 4); c.lineTo(px + 6, py + 8); c.moveTo(px + TILE - 6, py + TILE - 4); c.lineTo(px + TILE - 6, py + 8); c.moveTo(px + 6, py + 12); c.lineTo(px + TILE - 6, py + 12); c.stroke();
  }
  // progress bar
  c.fillStyle = 'rgba(20,12,6,.7)'; c.fillRect(px + 6, py + TILE - 6, TILE - 12, 5);
  c.fillStyle = '#f0c35c'; c.fillRect(px + 7, py + TILE - 5, (TILE - 14) * t, 3);
}
function bar(c, b) {
  const px = b.x * TILE, py = b.y * TILE;
  const t = b.workTotal ? 1 - b.work / b.workTotal : 1;
  c.fillStyle = 'rgba(20,12,6,.7)'; c.fillRect(px + 6, py + TILE - 6, TILE - 12, 5);
  c.fillStyle = '#f0c35c'; c.fillRect(px + 7, py + TILE - 5, (TILE - 14) * t, 3);
}
function pips(c, b) {
  const n = G.BUILDINGS[b.kind].levels.length;
  if (n < 2 || b.work > 0) return;
  const px = b.x * TILE, py = b.y * TILE;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i <= b.level ? '#f0c35c' : 'rgba(20,12,6,.55)';
    c.beginPath(); c.arc(px + TILE / 2 + (i - (n - 1) / 2) * 7, py + TILE - 2, 2.4, 0, Math.PI * 2); c.fill();
  }
}

// Ground colors for the perspective view.
function groundCol(kind, tx, ty, m) {
  const j = (hash(tx, ty) - 0.5) * 0.06;
  const snow = m === 9 || m === 10;
  if (kind === 'forest') return shade(snow ? '#c9cfca' : GRASS[m], -0.28 + j);
  if (kind === 'hill') return shade(GRASS[m], 0.06 + j);
  if (kind === 'rock') return shade(snow ? '#d7dbd8' : '#8d877c', j);
  if (kind === 'water') return snow ? '#a9c2c9' : shade('#3e6a80', j);
  if (kind === 'ford') return snow ? '#b4c8cc' : shade('#5d8696', j);
  if (kind === 'wild') return shade(snow ? '#c3c9c4' : GRASS[m], -0.2 + j);
  return shade(GRASS[m], j);
}
// Painted ground, laid over the perspective tiles as a pattern fixed to the land, with the season, the dark
// outside the Reach and the far haze laid over it as one wash of color.
const TEXW = TILE * 2.6;
// Each ground painting is washed once a month with its season (and darker outside the Reach), then laid as a pattern.
const GTEX = new Map();
// The canvases are made once and painted again each month, never thrown away: some browsers (Safari above
// all) give canvas memory back slowly, and a fresh set every month could run a long session out of it.
let gtexMonth = -1;
const AVG = (() => { if (typeof document === 'undefined') return null; const t = document.createElement('canvas'); t.width = t.height = 16; return t; })();
function gtex(n, m, dark, out) {
  if (m !== gtexMonth) { for (const g of GTEX.values()) g.month = -1; gtexMonth = m; }
  const key = `${n}|${dark}|${out}`;
  const had = GTEX.get(key);
  if (had && had.month === m) return had;
  const im = art(n); if (!im) return null;
  const sz = im.naturalWidth;
  const c = had ? had.canvas : document.createElement('canvas');
  if (!had) { c.width = c.height = sz; }
  const x = c.getContext('2d'); x.globalAlpha = 1; x.clearRect(0, 0, sz, sz); x.drawImage(im, 0, 0);
  const snow = m === 9 || m === 10, dead = n === 'lr-gr-wither', rock = n === 'lr-gr-rock';
  const wet = n === 'lr-gr-sea' || n === 'lr-gr-river', bare = wet || n === 'lr-gr-sand' || n === 'lr-gr-snow' || n === 'lr-gr-autumn' || n === 'lr-gr-ice';
  const wash = (col, a) => { if (a > 0) { x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, sz, sz); x.globalAlpha = 1; } };
  if (n === 'lr-gr-snow' || n === 'lr-gr-ice') { /* painted snow and ice need no wash */ }
  else if (n === 'lr-gr-autumn') wash(GRASS[m], m === 8 ? 0.16 : 0.08);
  else if (snow) wash(wet ? '#d4e2e6' : '#e7ebe9', wet ? (n === 'lr-gr-river' ? 0.5 : 0.18) : dead ? 0.55 : rock ? 0.7 : n === 'lr-gr-sand' ? 0.6 : 0.84);
  else if (!dead && !rock && !bare) wash(GRASS[m], m === 11 ? 0.5 : m >= 6 ? 0.42 : 0.22);
  else if (wet && m >= 6) wash('#3a4a50', 0.12);
  // under snow the woods and the land past the Reach stay pale, so the whole vale reads white
  if (dark === 'forest') wash('#14280f', snow ? 0.16 : 0.38); else if (dark === 'wild') wash('#0c0a06', snow ? 0.08 : 0.2);
  if (out) wash(snow ? '#55606a' : '#1a120b', snow ? 0.16 : 0.32);
  const tx = AVG.getContext('2d'); tx.clearRect(0, 0, 16, 16); tx.drawImage(c, 0, 0, 16, 16);
  const d = tx.getImageData(0, 0, 16, 16).data; const avg = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { avg[0] += d[i]; avg[1] += d[i + 1]; avg[2] += d[i + 2]; }
  const g = had || { canvas: c, size: sz };
  g.pat = ctx.createPattern(c, 'repeat'); g.solid = `rgb(${avg.map((v) => Math.round(v / 256)).join(',')})`; g.month = m;
  GTEX.set(key, g);
  return g;
}
// On the Gray Shore the open sea lies along the south; everything else that is water is river.
const isSea = (tx, ty) => S.map === 'shore' && (ty >= G.MAP_H || ty >= G.MAP_H - 6 && G.tileAt(S, tx, ty) === 'water' && (ty >= G.MAP_H - 3 || G.tileAt(S, tx, ty + 1) === 'water' && G.tileAt(S, tx, ty + 2) === 'water'));
const isSand = (tx, ty) => S.map === 'shore' && G.tileAt(S, tx, ty) === 'grass' && (isSea(tx, ty + 1) || (isSea(tx, ty + 2) && hash(tx, ty, 34) < 0.5));
function groundTex(kind, tx, ty, m, inside) {
  const dead = kind !== 'wild' && kind !== 'water' && kind !== 'ford' && G.withered(S, tx, ty);
  const snow = m === 9 || m === 10;
  const autumn = m >= 6 && m <= 8 && art('lr-gr-autumn');
  const n = dead ? 'lr-gr-wither' : kind === 'water' ? (isSea(tx, ty) ? 'lr-gr-sea' : snow && art('lr-gr-ice') ? 'lr-gr-ice' : 'lr-gr-river') : kind === 'ford' ? (snow && art('lr-gr-ice') ? 'lr-gr-ice' : 'lr-gr-river')
    : kind === 'rock' ? 'lr-gr-rock' : kind === 'hill' || kind === 'forest' ? 'lr-gr-hill'
    : kind === 'grass' && isSand(tx, ty) ? 'lr-gr-sand' : (kind === 'grass' || kind === 'wild') && snow && art('lr-gr-snow') ? 'lr-gr-snow' : (kind === 'grass' || kind === 'wild') && autumn ? 'lr-gr-autumn' : kind === 'grass' || kind === 'wild' ? 'lr-gr-grass' : null;
  if (n && !art(n)) return n === 'lr-gr-sand' || n === 'lr-gr-snow' ? gtex('lr-gr-grass', m, kind === 'wild' ? kind : '', !inside) : null;
  return n ? gtex(n, m, kind === 'forest' || kind === 'wild' ? kind : '', !inside) : null;
}
// The far haze over the land, as one wash that thickens with distance.
function fogWash(c, vw, haze) {
  const yAt = (d) => horizon() + HIGH * focal() / d;
  const y0 = yAt(FAR), y1 = yAt(500);
  if (y1 <= y0) return;
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (let i = 0; i <= 8; i++) { const d = FAR - (FAR - 500) * i / 8, y = yAt(d), f = (d - 500) / (FAR - 500); g.addColorStop(clamp((y - y0) / (y1 - y0), 0, 1), haze + Math.round(f * 0.75 * 255).toString(16).padStart(2, '0')); }
  c.fillStyle = g; c.fillRect(0, y0 - 1, vw, y1 - y0 + 1);
}
function fillTex(c, q, x0, x1, g) {
  if (topDown) { const k = q[0][2], sc = TEXW / g.size; g.pat.setTransform(new DOMMatrix([k * sc, 0, 0, k * sc, viewW() / 2 - cam.x * k, midY() - cam.y * k])); c.fillStyle = g.pat; c.fill(); return; }
  const [fl, , , nl] = q, kf = fl[2], kn = nl[2];
  const ya = camY() - focal() / kf, yb = camY() - focal() / kn; // the world rows of the far and near edges
  const dwy = yb - ya || 1, xm = (x0 + x1) / 2, ym = (ya + yb) / 2;
  const A = (kf + kn) / 2, C = (xm - cam.x) * (kn - kf) / dwy, D = (nl[1] - fl[1]) / dwy;
  const E = viewW() / 2 + (xm - cam.x) * A - A * xm - C * ym, F = (fl[1] + nl[1]) / 2 - D * ym;
  const sc = TEXW / g.size;
  g.pat.setTransform(new DOMMatrix([A * sc, 0, C * sc, D * sc, E, F]));
  c.fillStyle = g.pat; c.fill();
}
function quad(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
// The four corners of a patch of ground on screen, clipped at the near plane.
function corners(x0, y0, x1, y1) {
  if (topDown) return [proj(x0, y0), proj(x1, y0), proj(x1, y1), proj(x0, y1)];
  const lim = camY() - NEAR;
  const a = Math.min(y0, lim), b = Math.min(y1, lim);
  if (a >= b) return null;
  return [proj(x0, a), proj(x1, a), proj(x1, b), proj(x0, b)];
}
// Fields are painted once a month into a small texture: tilled furrows that run toward the hills, shoots in
// spring, rows of green turning gold, heavy wheat at harvest, pale stubble after, and snow in the deep winter.
// Each field lays the texture on its patch of ground in perspective, so the rows narrow into the distance.
const FTEX = new Map();
const FTS = 128;
function frand(seed) { let t = seed >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
// The field's average color, laid under its pattern.
function fieldSolid(c, m) {
  try { const d = c.getContext('2d').getImageData(0, 0, FTS, FTS).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 64) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 64; return `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`; } catch { return m === 9 || m === 10 ? '#cfd3cf' : '#6b4d2f'; }
}
function fieldTex(m, level) {
  // Eric's painted patches: tilled earth, young shoots, ripe wheat and stubble, washed toward the month
  const PATCH = [['lr-fd-tilled', null], ['lr-fd-young', null], ['lr-fd-young', null], ['lr-fd-young', ['#c9b04b', 0.18]], ['lr-fd-young', ['#c9b04b', 0.42]],
    ['lr-fd-ripe', null], ['lr-fd-ripe', null], ['lr-fd-stubble', null], ['lr-fd-stubble', ['#7d7350', 0.2]], [art('lr-fd-snow') ? 'lr-fd-snow' : 'lr-fd-stubble', art('lr-fd-snow') ? null : ['#eef1ee', 0.5]], [art('lr-fd-snow') ? 'lr-fd-snow' : 'lr-fd-tilled', art('lr-fd-snow') ? ['#f4f6f4', 0.12] : ['#eef1ee', 0.56]], ['lr-fd-tilled', ['#3a2a1c', 0.2]]][m];
  const pim = PATCH && art(PATCH[0]);
  const key = `${m}|${level}|${pim ? PATCH[0] : 0}`;
  let g = FTEX.get(key);
  if (g) return g;
  const c = document.createElement('canvas'); c.width = c.height = FTS;
  const x = c.getContext('2d'), r = frand(97 + m * 13 + level * 7);
  if (pim) {
    x.drawImage(pim, 0, 0, FTS, FTS);
    if (PATCH[1]) { x.globalAlpha = PATCH[1][1]; x.fillStyle = PATCH[1][0]; x.fillRect(0, 0, FTS, FTS); x.globalAlpha = 1; }
    if (m === 11) for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(238,240,236,.75)'; x.beginPath(); x.ellipse(r() * FTS, r() * FTS, 4 + r() * 8, 2 + r() * 4, 0, 0, Math.PI * 2); x.fill(); }
    if ((m === 9 || m === 10) && PATCH[0] !== 'lr-fd-snow') for (let i = 0; i < 8; i++) {
      // snow lies in the furrows and the ridges show through dark, so a winter field still reads as a field
      const fx = (i + 0.5) * FTS / 8; x.fillStyle = 'rgba(64,52,40,.42)'; x.fillRect(fx - 3, 0, 3, FTS);
      x.fillStyle = 'rgba(250,251,250,.55)'; x.fillRect(fx + 1, 0, 5, FTS);
      for (let j = 0; j < 6; j++) { x.fillStyle = 'rgba(250,251,250,.6)'; x.beginPath(); x.ellipse(r() * FTS, r() * FTS, 3 + r() * 6, 1.5 + r() * 2.5, 0, 0, Math.PI * 2); x.fill(); }
    }
    fieldEdge(x, r, m === 9 || m === 10, level);
    g = { canvas: c, size: FTS, pat: ctx.createPattern(c, 'repeat'), solid: fieldSolid(c, m) };
    FTEX.set(key, g);
    return g;
  }
  const snow = m === 9 || m === 10, stubble = m === 7 || m === 8, thaw = m === 11, bare = m === 0 || thaw;
  const soil = stubble ? '#8a6c45' : thaw ? '#5a4330' : '#6b4d2f';
  x.fillStyle = snow ? '#e8ece9' : soil; x.fillRect(0, 0, FTS, FTS);
  // soil grain
  for (let i = 0; i < 420; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.09)' : 'rgba(255,235,200,.07)'; x.fillRect(r() * FTS, r() * FTS, 1 + r() * 2, 1 + r() * 1.5); }
  const rows = 8, rw = FTS / rows;
  for (let i = 0; i < rows; i++) {
    const cx = (i + 0.5) * rw;
    // the furrow: a dark trough beside a lit ridge
    x.fillStyle = snow ? 'rgba(120,120,110,.22)' : 'rgba(30,18,8,.32)'; x.fillRect(cx - rw * 0.5, 0, rw * 0.22, FTS);
    x.fillStyle = snow ? 'rgba(255,255,255,.6)' : 'rgba(255,230,190,.10)'; x.fillRect(cx - rw * 0.12, 0, rw * 0.18, FTS);
    if (snow) continue;
    if (m === 1) for (let y = 1; y < FTS; y += 3) { if (r() < 0.75) { x.fillStyle = r() < 0.5 ? '#7fb04a' : '#5f9238'; x.fillRect(cx - 1 + r() * 1.5, y, 1.6, 2); } }
    else if (m >= 2 && m <= 6) {
      const t = m <= 4 ? (m - 2) / 2 : 1;
      const base = m <= 4 ? mix('#79ab45', '#c9b04b', t) : '#cfa845';
      const w = rw * (m === 2 ? 0.55 : m === 3 ? 0.74 : 0.84);
      x.fillStyle = shade(base, -0.12); x.fillRect(cx - w / 2, 0, w, FTS);
      for (let y = 0; y < FTS; y += 2) {
        const off = (r() - 0.5) * w * 0.8;
        x.fillStyle = r() < 0.5 ? base : shade(base, 0.12);
        x.fillRect(cx + off - 1, y, 2, 2.5);
        if (m >= 5 && r() < 0.5) { x.fillStyle = '#ecd27a'; x.fillRect(cx + off - 1, y, 2.2, 1.4); } // ripe heads
      }
    } else if (stubble) for (let y = 0; y < FTS; y += 2) { if (r() < 0.8) { x.fillStyle = r() < 0.5 ? '#d8c088' : '#b99c62'; x.fillRect(cx - 2 + r() * 4, y, 1, 2); } }
    else if (m === 0) for (let y = 0; y < FTS; y += 5) { if (r() < 0.4) { x.fillStyle = 'rgba(230,210,160,.5)'; x.fillRect(cx - 0.5 + r(), y, 1, 1); } } // seed
  }
  if (thaw) for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(238,240,236,.75)'; x.beginPath(); x.ellipse(r() * FTS, r() * FTS, 4 + r() * 8, 2 + r() * 4, 0, 0, Math.PI * 2); x.fill(); }
  fieldEdge(x, r, snow, level);
  g = { canvas: c, size: FTS, pat: ctx.createPattern(c, 'repeat'), solid: fieldSolid(c, m) };
  FTEX.set(key, g);
  return g;
}
// The edge of a field: a worn margin, a hedge for a farm, a hedge and a low stone wall for a great farm.
function fieldEdge(x, r, snow, level) {
  x.strokeStyle = snow ? 'rgba(160,160,150,.5)' : 'rgba(60,40,22,.55)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, FTS - 3, FTS - 3);
  if (level >= 1) {
    for (let i = 0; i < 90; i++) {
      const side = i % 4, t = r() * FTS, hx = side === 0 ? t : side === 1 ? FTS - 2 : side === 2 ? t : 2, hy = side === 0 ? 2 : side === 1 ? t : side === 2 ? FTS - 2 : t;
      x.fillStyle = snow ? (r() < 0.5 ? '#d9ded9' : '#9aa597') : (r() < 0.5 ? '#3f5a2a' : '#567a36'); x.beginPath(); x.arc(hx, hy, 2 + r() * 1.6, 0, Math.PI * 2); x.fill();
    }
  }
  if (level >= 2) { x.strokeStyle = snow ? '#c9ccc8' : '#8c867a'; x.lineWidth = 1.6; x.setLineDash([5, 2]); x.strokeRect(5, 5, FTS - 10, FTS - 10); x.setLineDash([]); }
}
// The grid of the top-down view: a fine line around every tile.
function gridLines(c, y0, y1, wx0, wx1) {
  c.strokeStyle = 'rgba(20,14,8,.28)'; c.lineWidth = 1; c.beginPath();
  for (let ty = Math.max(0, y0); ty <= Math.min(G.MAP_H, y1); ty++) { const a = proj(Math.max(0, wx0), ty * TILE), b = proj(Math.min(G.MAP_W * TILE, wx1), ty * TILE); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  for (let tx = Math.max(0, Math.floor(wx0 / TILE)); tx <= Math.min(G.MAP_W, Math.ceil(wx1 / TILE)); tx++) { const a = proj(tx * TILE, Math.max(0, y0) * TILE), b = proj(tx * TILE, Math.min(G.MAP_H, y1) * TILE); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  c.stroke();
}
function fieldPersp(c, b, m, alpha) {
  const px = b.x * TILE, py = b.y * TILE;
  const q = corners(px + 1, py + 1, px + TILE - 1, py + TILE - 1);
  if (!q) return;
  const g = fieldTex(m, b.level);
  c.globalAlpha = alpha;
  quad(c, q);
  if (topDown) {
    const k = q[0][2], sc = (TILE - 2) / g.size;
    g.pat.setTransform(new DOMMatrix([k * sc, 0, 0, k * sc, viewW() / 2 + (px + 1 - cam.x) * k, midY() + (py + 1 - cam.y) * k]));
    c.fillStyle = g.solid; c.fill(); c.fillStyle = g.pat; c.fill(); c.globalAlpha = 1; return;
  }
  // the same mapping as the ground textures, with the texture fitted to this one patch
  const [fl, , , nl] = q, kf = fl[2], kn = nl[2];
  const ya = camY() - focal() / kf, yb = camY() - focal() / kn;
  const dwy = yb - ya || 1, x0 = px + 1, x1 = px + TILE - 1, xm = (x0 + x1) / 2, ym = (ya + yb) / 2;
  const A = (kf + kn) / 2, C = (xm - cam.x) * (kn - kf) / dwy, D = (nl[1] - fl[1]) / dwy;
  const E = viewW() / 2 + (xm - cam.x) * A - A * xm - C * ym, F = (fl[1] + nl[1]) / 2 - D * ym;
  const sc = (TILE - 2) / g.size, ox = px + 1, oy = py + 1;
  g.pat.setTransform(new DOMMatrix([A * sc, 0, C * sc, D * sc, E + A * ox + C * oy, F + D * oy]));
  c.fillStyle = g.solid; c.fill();
  c.fillStyle = g.pat; c.fill();
  c.globalAlpha = 1;
}
// A fringe of upright stalks along the near edge of a field while the crop stands, so it has some height.
function fieldFringe(c, b, m) {
  if (m < 3 || m > 6 || b.work > 0) return;
  // Eric's painted row of wheat along the near edge; the drawn stalks looked thin, so without it there is none
  if (m >= 5) { pieceW(c, 'lr-wheatrow', (b.x + 0.5) * TILE, (b.y + 1) * TILE + 2, TILE * 1.02, m); }
  return;
  const col = m <= 4 ? mix('#6f9a3a', '#c7a845', (m - 3) / 1.5) : '#d9b453', head = m >= 5 ? '#efd57e' : null;
  const fy = (b.y + 1) * TILE - 2, h = m === 3 ? 4 : m === 4 ? 6 : 7.5;
  c.lineWidth = 1.1;
  for (let i = 0; i < 14; i++) {
    const fx = b.x * TILE + 3 + i * (TILE - 6) / 13, sway = Math.sin(i * 1.7 + b.x * 3) * 0.7;
    c.strokeStyle = i % 2 ? col : shade(col, -0.12); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + sway, fy - h); c.stroke();
    if (head) { c.fillStyle = head; c.fillRect(fx + sway - 0.8, fy - h - 2, 1.6, 2.4); }
  }
}
// Small upright things on the ground: grass tufts, stones and the swell of hills.
// ---------- bands, flocks, wanderers and eyries ----------
const lerp = (u) => { const t = S.dayFrac || 0; return [((u.ox ?? u.x) + (u.x - (u.ox ?? u.x)) * t) * TILE, ((u.oy ?? u.y) + (u.y - (u.oy ?? u.y)) * t) * TILE]; };
const BAND_COL = ['#2e5a8a', '#8a2e2e', '#2e7a4a'];
// Bands resting at the keep stand side by side rather than on top of one another.
function bandXY(b) {
  const [x, y] = lerp(b), k = G.keepOf(S), i = S.bands.indexOf(b);
  if (Math.hypot(b.x - k.x - 1, b.y - k.y - 2.2) < 0.6) return [x + (i - 1) * TILE * 0.7, y + (i % 2) * TILE * 0.18];
  return [x, y];
}
// Townsfolk going about the Reach: from home to their work in the morning, at work through the day, home at dusk.
// Only the nearest few dozen are drawn. Each can be tapped. Their colors stand for their trade.
const TRADE_COL = { farm: '#b08a3c', wood: '#5d7a35', stone: '#8a8780', mine: '#5a5550', hunt: '#4a6b3a', sea: '#3d6a8a', scout: '#3b3b48', smith: '#6b3a2a', mend: '#8a96a0', hand: '#9a6b4a', idle: '#a89a80' };
const WALK = new Map();
const WAYC = { day: -1, m: new Map() };
const wayFor = (b) => { if (WAYC.day !== S.day) { WAYC.day = S.day; WAYC.m.clear(); } let v = WAYC.m.get(b.id); if (v == null) { v = G.wayTo(S, b); WAYC.m.set(b.id, v); } return v; };
let heldWalk = null; // the person whose card is open stands still
function folkSpots() {
  const homes = S.buildings.filter((b) => b.work <= 0 && (b.kind === 'cottage' || b.kind === 'keep'));
  const at = (p) => {
    if (p.practise) { const k = G.keepOf(S); return [k.x + 1.2, k.y + 2.6]; }
    const kinds = G.TRADES[p.trade] ? G.TRADES[p.trade].at : null;
    const list = kinds ? S.buildings.filter((b) => kinds.includes(b.kind) && (b.work <= 0 || b.level > 0)) : [];
    if (!list.length) return null;
    const b = list[(p.id * 7) % list.length], n = G.sizeOf(b.kind);
    return [b.x + n * (0.2 + 0.6 * p.seed), b.y + n * (0.75 + 0.2 * ((p.id % 3) / 3)), b];
  };
  const out = [];
  if (!homes.length) return out;
  // one walk from home to work and back takes three days: about 18 seconds at 1x, so folk can be tapped
  const t0 = ((S.day + (S.dayFrac || 0)) / 3) % 1;
  for (const p of S.folk || []) {
    if (p.band) continue;
    const h = homes[(p.id * 13) % homes.length], hn = G.sizeOf(h.kind);
    const home = [h.x + hn * (0.25 + 0.5 * ((p.id * 0.37) % 1)), h.y + hn + 0.15];
    const work = at(p) || [home[0] + 0.6 * Math.cos(p.id), home[1] + 0.3 + 0.2 * Math.sin(p.id)];
    const held = popUnit && popUnit.type === 'folk' && popUnit.id === p.id && heldWalk && heldWalk.id === p.id;
    const t = held ? heldWalk.t : (t0 + p.seed * 0.37) % 1;
    if (popUnit && popUnit.type === 'folk' && popUnit.id === p.id && !held) heldWalk = { id: p.id, t };
    let x, y, dx = 0;
    // a better way to work is a shorter walk: trodden grass, dirt, stone and cobbles each get them there sooner
    const wb = work[2], go = 0.17 / G.WEAR.speed[wb ? wayFor(wb) : 0];
    if (t < 0.15) { [x, y] = home; }
    else if (t < 0.15 + go) { const k = (t - 0.15) / go; x = home[0] + (work[0] - home[0]) * k; y = home[1] + (work[1] - home[1]) * k; dx = work[0] - home[0]; }
    else if (t < 0.72) { const w = Math.sin(t * 9 + p.id) * 0.18; x = work[0] + w; y = work[1]; dx = Math.cos(t * 9 + p.id); }
    else if (t < 0.72 + go) { const k = (t - 0.72) / go; x = work[0] + (home[0] - work[0]) * k; y = work[1] + (home[1] - work[1]) * k; dx = home[0] - work[0]; }
    else { [x, y] = home; }
    out.push({ p, x: x * TILE, y: y * TILE, dx });
  }
  return out;
}
function walkerProps(list) {
  const all = folkSpots();
  all.sort((a, b) => Math.hypot(a.x - cam.x, a.y - cam.y) - Math.hypot(b.x - cam.x, b.y - cam.y));
  WALK.clear();
  for (const w of all.slice(0, 40)) {
    WALK.set(w.p.id, [w.x, w.y]);
    list.push({ x: w.x, foot: w.y, fn: (c) => drawWalker(c, w) });
  }
}
// Each look of walker is painted once into a small sprite and stamped, because forty little figures drawn
// shape by shape every frame cost more than the whole land.
const WSPR = new Map();
function walkerSprite(trade, practise) {
  const key = trade + (practise ? '+' : '');
  let cv = WSPR.get(key);
  if (cv) return cv;
  const S3 = 4, w = 10, h = 18;
  cv = document.createElement('canvas'); cv.width = w * S3; cv.height = h * S3;
  const c = cv.getContext('2d'); c.scale(S3, S3);
  const x = 4.5, y = 17.5, col = TRADE_COL[practise ? 'idle' : trade] || '#a89a80';
  c.fillStyle = '#3b2a1c'; c.fillRect(x - 1.5, y - 4, 1.2, 4); c.fillRect(x + 0.3, y - 4, 1.2, 4);
  c.fillStyle = col; c.beginPath(); c.moveTo(x - 2.6, y - 3.5); c.lineTo(x + 2.6, y - 3.5); c.lineTo(x + 2, y - 9.5); c.lineTo(x - 2, y - 9.5); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(30,20,10,.55)'; c.lineWidth = 0.5; c.stroke();
  c.fillStyle = '#e2c9a2'; c.beginPath(); c.arc(x, y - 11.3, 1.9, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#6b4a2a'; c.lineWidth = 0.8;
  if (trade === 'farm' || trade === 'wood' || trade === 'stone') { c.beginPath(); c.moveTo(x + 2.4, y - 2); c.lineTo(x + 3.4, y - 11); c.stroke(); if (trade === 'wood') { c.fillStyle = '#9aa0a6'; c.fillRect(x + 2.8, y - 11.5, 2, 1.6); } }
  if (practise) { c.fillStyle = '#f0c35c'; c.beginPath(); c.arc(x, y - 15.2, 1.1, 0, Math.PI * 2); c.fill(); }
  WSPR.set(key, cv);
  return cv;
}
function drawWalker(c, w) {
  const { p, x, y } = w;
  const sel = popUnit && popUnit.type === 'folk' && popUnit.id === p.id;
  const s = faceOf('p' + p.id, w.dx);
  const bob = Math.abs(Math.sin(performance.now() / 160 + p.id)) * (w.dx ? 0.7 : 0);
  shadow(c, x, y, 3.2, 1.1);
  if (sel) { c.strokeStyle = '#f0c35c'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y, 5, 2, 0, 0, Math.PI * 2); c.stroke(); }
  const fisher = p.trade === 'sea' && S.buildings.some((o) => o.kind === 'fishery') && (!S.buildings.some((o) => o.kind === 'dock') || p.id % 2);
  const tn = p.trade === 'scout' ? 'fg-c-scouts' : p.trade === 'mine' ? 'fg-t-stone' : fisher ? 'fg-t-fish' : 'fg-t-' + (G.TRADES[p.trade] ? p.trade : 'hand');
  c.save(); mirror(c, x, s);
  if (!piece(c, tn, x, y + 1 - bob, 15)) { const im = walkerSprite(p.trade, p.practise); c.drawImage(im, x - 4.5, y - 17.5 - bob, 10, 18); }
  if (p.practise) { c.fillStyle = '#f0c35c'; c.beginPath(); c.arc(x, y - 17 - bob, 1.3, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function unitProps(list) {
  const now = performance.now() / 1000;
  walkerProps(list);
  for (const e of S.eyries) {
    const px = e.x * TILE, py = e.y * TILE;
    list.push({ x: px + TILE / 2, foot: py + TILE - 4, fn: (c) => drawEyrie(c, px, py, e, now) });
  }
  for (const h of S.holds || []) {
    const px = h.x * TILE, py = h.y * TILE;
    list.push({ x: px + TILE / 2, foot: py + TILE - 4, fn: (c) => drawHold(c, px, py, h, now) });
  }
  for (const t of S.towers || []) { const px = t.x * TILE, py = t.y * TILE; list.push({ x: px + TILE / 2, foot: py + TILE - 4, fn: (c) => drawTower(c, px, py, t, now) }); }
  if (S.star) { const st = S.star, px = st.x * TILE, py = st.y * TILE; list.push({ x: px + TILE / 2, foot: py + TILE - 4, fn: (c) => drawStar(c, px, py, st, now) }); }
  S.bands.forEach((b, i) => {
    const [wx, wy] = bandXY(b);
    list.push({ x: wx, foot: wy, fn: (c) => drawBand(c, wx, wy, b, BAND_COL[i % 3]) });
  });
  for (const f of S.foes) {
    if (!G.seenFoe(S, f)) continue;
    const [wx, wy] = lerp(f);
    list.push({ x: wx, foot: wy, fn: (c) => (f.kind === 'augers' ? drawFlock(c, wx, wy, f, now) : f.kind === 'wolves' ? drawWolves(c, wx, wy, f, now) : drawWanderers(c, wx, wy, f, now)) });
  }
}
const nearSea = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (G.tileAt(S, x + dx, y + dy) === 'water') return true; return false; };
function drawEyrie(c, px, py, e, now) {
  const cx = px + TILE / 2, by = py + TILE - 4;
  const sea = S.map === 'shore' && !e.cleared && nearSea(e.x, e.y);
  if (pieceW(c, e.cleared ? 'lr-eyrie2' : sea ? 'lr-eyrie-sea' : 'lr-eyrie', cx, by + 6, TILE * 1.35)) {
    if (!e.cleared) for (let i = 0; i < 3; i++) {
      // each bird turns smoothly at the ends of its circle rather than flipping in one frame
      const a = now * 1.2 + i * 2.1, bx = cx + Math.cos(a) * 20, sc = Math.max(-1, Math.min(1, -Math.sin(a) * 3));
      c.save(); mirror(c, bx, Math.abs(sc) < 0.08 ? 0.08 * Math.sign(sc || 1) : sc); piece(c, 'lr-auger-fly', bx, by - 58 + Math.sin(a * 1.3) * 5, 11); c.restore();
    }
    return;
  }
  shadow(c, cx, by, 16, 4);
  c.fillStyle = '#5d5850'; c.beginPath(); c.moveTo(cx - 16, by); c.lineTo(cx - 7, by - 34); c.lineTo(cx + 2, by - 42); c.lineTo(cx + 9, by - 30); c.lineTo(cx + 16, by); c.closePath(); c.fill();
  c.fillStyle = '#7a756b'; c.beginPath(); c.moveTo(cx - 7, by - 34); c.lineTo(cx + 2, by - 42); c.lineTo(cx, by - 20); c.lineTo(cx - 10, by - 12); c.closePath(); c.fill();
  // the nest of sticks
  c.strokeStyle = e.cleared ? '#5a4a3a' : '#3b2719'; c.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(cx - 9 + i * 2, by - 40 + (i % 2) * 2); c.lineTo(cx - 1 + i * 2.5, by - 44 + (i % 2)); c.stroke(); }
  if (e.cleared) { c.fillStyle = 'rgba(245,236,214,.9)'; c.font = '700 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('broken', cx, by + 9); return; }
  for (let i = 0; i < 3; i++) { const a = now * 1.6 + i * 2.1; bird(c, cx + Math.cos(a) * 14, by - 50 + Math.sin(a * 1.3) * 4, 5, now * 8 + i); }
}
// An old hold: gray walls from before the Reach was lost, with stone golems at the gate.
// Until its painted piece comes, the keep is drawn gray and broken, with Defend the Realm's golem.
const HOLDGREY = {};
function greyed(n, broken) {
  const key = n + (broken ? 1 : 0);
  if (HOLDGREY[key]) return HOLDGREY[key];
  const im = art(n); if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d'); x.filter = `grayscale(1) brightness(${broken ? 0.62 : 0.78}) contrast(1.1)`; x.drawImage(im, 0, 0); x.filter = 'none';
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = broken ? 'rgba(40,36,32,.35)' : 'rgba(70,74,70,.18)'; x.fillRect(0, 0, c.width, c.height);
  if (broken) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(c.width * 0.35, 0); x.lineTo(c.width * 0.5, c.height * 0.38); x.lineTo(c.width * 0.62, c.height * 0.2); x.lineTo(c.width * 0.78, c.height * 0.42); x.lineTo(c.width, c.height * 0.25); x.lineTo(c.width, 0); x.closePath(); x.fill(); }
  HOLDGREY[key] = c; return c;
}
function drawHold(c, px, py, h, now) {
  const cx = px + TILE / 2, by = py + TILE - 4;
  if (pieceW(c, h.cleared ? 'lr-hold2' : 'lr-hold', cx, by + 6, TILE * 1.45)) {
    if (h.cleared) pieceW(c, 'lr-holdstone', cx + TILE * 0.62, by + 8, TILE * 0.62);
    return;
  }
  const im = greyed('lr-keep', h.cleared);
  shadow(c, cx, by, 22, 5);
  if (im) { const w = TILE * 1.4, hh = w * im.height / im.width; c.drawImage(im, cx - w / 2, by + 4 - hh, w, hh); }
  else { c.fillStyle = h.cleared ? '#4f4a44' : '#6e6a62'; c.fillRect(cx - 18, by - 30, 36, 30); }
  if (!h.cleared) for (let i = 0; i < 2; i++) {
    const g = art('fg-golem'); const sway = Math.sin(now * 0.6 + i * 2) * 0.8;
    if (g) { const gh = 24, gw = gh * g.naturalWidth / g.naturalHeight; const gx = cx + (i ? 14 : -14); shadow(c, gx, by + 3, 7, 2); c.drawImage(g, gx - gw / 2 + sway, by + 3 - gh, gw, gh); }
  }
  else { c.fillStyle = 'rgba(245,236,214,.9)'; c.font = '700 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('broken', cx, by + 12); }
}
// Rain or snow falling across the view, on the days the weather brings it.
const WPAT = {};
// Rain and snow fall on a layer of their own above the map, moved by the browser's compositor, so the
// scene itself never has to be painted again for the weather. (Painting it 15 times a second made winter slow.)
const WX = { cur: '' };
function weatherOver(vw) {
  const w = (S && G.weatherOf(S)) || '';
  const el = $('wx'); if (!el) return;
  const run = !paused && !cardOpen;
  if (w !== WX.cur) { WX.cur = w; el.className = w ? 'on ' + w : ''; }
  if (WX.w !== vw) { WX.w = vw; el.style.width = vw + 'px'; }
  if (WX.run !== run) { WX.run = run; el.classList.toggle('still', !run); }
}
// A building on fire: flames over its roof and smoke leaning on the wind. Burnt out: blackened until it mends.
function drawFire(c, b) {
  const n = G.sizeOf(b.kind), cx = (b.x + n / 2) * TILE, by = (b.y + n) * TILE, t = performance.now() / 1000;
  const s = 1 + Math.sin(t * 11 + b.id) * 0.06;
  c.save(); c.globalAlpha = 0.85; pieceW(c, 'fx-smoke', cx + 6 + Math.sin(t * 0.8) * 3, by - TILE * 0.75, TILE * 0.7); c.restore();
  pieceW(c, 'fx-flames', cx, by - TILE * 0.08, TILE * 0.72 * s, null, Math.sin(t * 3 + b.id) > 0);
}
function drawBurnt(c, b, m) {
  const n = G.sizeOf(b.kind), cx = (b.x + n / 2) * TILE, by = (b.y + n) * TILE + 3;
  if (b.kind === 'cottage' && pieceW(c, 'lr-burnt', cx, by, TILE * [1.2, 1.3, 1.4][b.level], m)) return;
  if (b.kind !== 'well' && pieceW(c, 'lr-burnt2', cx, by, TILE * [1.2, 1.3, 1.4][b.level], m)) return;
  const nm = BART[b.kind] && BART[b.kind][b.level];
  const g = nm && greyed(nm, true);
  if (g) { const w = TILE * (b.kind === 'well' ? 0.78 : [1.2, 1.3, 1.4][b.level]), h = w * g.height / g.width; c.save(); c.filter = 'brightness(0.45)'; c.drawImage(g, cx - w / 2, by - h, w, h); c.restore(); }
  else drawBuilding(c, b.kind, b.level, b.x * TILE, b.y * TILE, m);
  c.save(); c.globalAlpha = 0.45; pieceW(c, 'fx-smoke', cx + 4, by - TILE * 0.5, TILE * 0.45); c.restore();
}
// Gulls over the sea on the Gray Shore, morning mist in autumn, and arrows from a watchtower that just loosed.
const ARROWS = [];
function skyProps(list, m) {
  const t = performance.now() / 1000;
  if (S.map === 'shore' && art('fx-gulls')) for (let i = 0; i < 2; i++) {
    const span = G.MAP_W * TILE, gx = ((t * (7 + i * 3) + i * span * 0.47) % (span + 200)) - 100, gy = (G.MAP_H - 2.2 - i * 1.4) * TILE;
    list.push({ x: gx, foot: gy, fn: (c) => { c.save(); c.globalAlpha = 0.9; pieceW(c, 'fx-gulls', gx, gy - TILE * 1.6, TILE * 0.42, null, i === 1); c.restore(); } });
  }
  if (m >= 6 && m <= 8 && (S.dayFrac || 0) < 0.4 && art('fx-mist')) {
    const k = G.keepOf(S), a = 0.55 * (1 - (S.dayFrac || 0) / 0.4);
    for (let i = 0; i < 6; i++) {
      const mx = (k.x + (hash(i, S.day, 61) - 0.5) * 16) * TILE + Math.sin(t / 9 + i) * 20, my = (k.y + (hash(i, S.day, 62) - 0.5) * 12) * TILE;
      list.push({ x: mx, foot: my, fn: (c) => { c.save(); c.globalAlpha = a * 0.7; pieceW(c, 'fx-mist', mx, my + 6, TILE * 1.5); c.restore(); } });
    }
  }
  for (let i = ARROWS.length - 1; i >= 0; i--) {
    const A = ARROWS[i], k = (performance.now() - A.at) / 900;
    if (k >= 1) { ARROWS.splice(i, 1); continue; }
    const ax = A.x0 + (A.x1 - A.x0) * k, ay = A.y0 + (A.y1 - A.y0) * k;
    list.push({ x: ax, foot: ay, fn: (c) => pieceW(c, 'fx-arrows', ax, ay - TILE * (0.9 - 0.5 * k), TILE * 0.36, null, A.x1 < A.x0) });
  }
}
// An old watchtower: gray and broken until repaired, then whole in color with its beacon lit beside it.
function drawTower(c, px, py, t, now) {
  const cx = px + TILE / 2, by = py + TILE - 4;
  const alarm = t.fixed && S.foes.some((f) => f.kind === 'augers' && G.seenFoe(S, f) && Math.hypot(f.x - t.x, f.y - t.y) <= G.TOWER.see);
  const lit = alarm || month() >= 6;
  const kept = t.fixed && art(lit ? 'lr-tower3' : 'lr-tower2');
  if (kept) { shadow(c, cx, by + 2, 18, 4); pieceW(c, lit ? 'lr-tower3' : 'lr-tower2', cx, by + 6, TILE * 1.0); if (alarm) pieceW(c, 'fg-archer', cx + TILE * 0.42, by + 8, TILE * 0.32); return; }
  const im = t.fixed ? art('lr-tower') : greyed('lr-tower', true);
  if (im) { const w = TILE * 1.05, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, h = w * ih / iw; shadow(c, cx, by + 2, 18, 4); c.drawImage(im, cx - w / 2, by + 6 - h, w, h); }
  else { c.fillStyle = t.fixed ? '#8a8478' : '#5d5850'; c.fillRect(cx - 9, by - 34, 18, 34); }
  if (t.fixed) { const fl = 1 + Math.sin(now * 9 + t.id) * 0.03; pieceW(c, 'lr-beacon', cx + TILE * 0.42, by + 4, TILE * 0.3 * fl); }
}
function drawStar(c, px, py, st, now) {
  const cx = px + TILE / 2, by = py + TILE - 4;
  if (!pieceW(c, 'lr-crater', cx, by + 6, TILE * 1.3)) { c.fillStyle = 'rgba(30,20,12,.55)'; c.beginPath(); c.ellipse(cx, by - 3, 18, 7, 0, 0, Math.PI * 2); c.fill(); }
  if (!st.taken) { const a = 0.5 + 0.5 * Math.sin(now * 3); c.fillStyle = `rgba(255,236,170,${0.35 + 0.5 * a})`; c.beginPath(); c.arc(cx, by - 6, 3 + a * 2, 0, Math.PI * 2); c.fill(); }
}
function bird(c, x, y, w, t) {
  const f = Math.sin(t) * w * 0.45;
  c.strokeStyle = '#1d1712'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - w, y - f); c.quadraticCurveTo(x - w * 0.4, y - w * 0.2, x, y); c.quadraticCurveTo(x + w * 0.4, y - w * 0.2, x + w, y - f); c.stroke();
}
// Moving groups face the way they go. The painted pieces face right, so a group heading left is mirrored,
// and a change of direction turns it over a quarter of a second rather than in one frame.
const FACE = new Map();
function faceScale(f, t) { const k = Math.min(1, (t - f.t) / 260); if (k < 1) dirty = true; const e = k * k * (3 - 2 * k); return f.from + (f.dir - f.from) * e; }
function faceOf(key, dx) {
  const t = performance.now();
  let f = FACE.get(key);
  if (!f) { const d = dx < 0 ? -1 : 1; f = { dir: d, from: d, t: 0 }; FACE.set(key, f); }
  const want = Math.abs(dx) > 0.02 ? Math.sign(dx) : f.dir;
  if (want !== f.dir) { f.from = faceScale(f, t); f.dir = want; f.t = t; dirty = true; }
  const s = faceScale(f, t);
  return Math.abs(s) < 0.08 ? (s < 0 ? -0.08 : 0.08) : s;
}
const moveDx = (u, tx) => { const d = u.x - (u.ox ?? u.x); return Math.abs(d) > 0.01 ? d : tx != null ? tx - u.x : 0; };
function mirror(c, wx, s) { c.translate(wx, 0); c.scale(s, 1); c.translate(-wx, 0); }
function drawFlock(c, wx, wy, f, now) {
  c.save(); c.translate(wx, wy); c.scale(1.4, 1.4); c.translate(-wx, -wy);
  shadow(c, wx, wy, 12, 3);
  const n = Math.min(9, f.n);
  const k = G.keepOf(S), tg = S.buildings.find((o) => o.id === f.target) || k;
  const fs = faceOf('f' + f.id, moveDx(f, tg.x + 0.5));
  if (art('lr-auger-fly')) {
    c.save(); mirror(c, wx, fs);
    for (let i = 0; i < Math.min(5, n); i++) { const ox = ((i % 3) - 1) * 10 + (i > 2 ? 5 : 0), oy = -22 - Math.floor(i / 3) * 7 + Math.sin(now * 3 + i * 1.7) * 2.5; piece(c, i % 2 ? 'lr-auger-fly2' : 'lr-auger-fly', wx + ox, wy + oy - 4, 16, null, i % 2 === 1); } // the second wing pose is painted facing left
    c.restore();
  } else if (art('fg-auger')) {
    c.save(); mirror(c, wx, fs);
    for (let i = 0; i < Math.min(5, n); i++) { const ox = ((i % 3) - 1) * 8 + (i > 2 ? 4 : 0), oy = -6 - Math.floor(i / 3) * 4 - Math.abs(Math.sin(now * 5 + i)) * 4; piece(c, 'fg-auger', wx + ox, wy + oy, 20, null, false); }
    c.restore();
  } else for (let i = 0; i < n; i++) { const ox = ((i % 3) - 1) * 9 + Math.sin(now * 2 + i) * 2, oy = -26 - Math.floor(i / 3) * 6 + Math.cos(now * 1.7 + i) * 2; bird(c, wx + ox, wy + oy, 6, now * 9 + i * 1.3); }
  tag(c, wx, wy - 50, `${f.n}`, '#7a1e14');
  c.restore();
}
// Carts on the worn paths: timber from a woodcutters' camp and stone from a quarry to the keep, and grain from the
// fields to a granary at harvest. Each goes there and back, turning to face the way it goes.
const CART_FACE = { 'fg-cart-grain': 1, 'fg-cart-timber': -1, 'fg-cart-stone': -1 };
function cartProps(props, m) {
  if (m === 9 || m === 10 || S.people < 10) return;
  const k = G.keepOf(S), door = { x: k.x + 1, y: k.y + 2.1 };
  const done = (kind) => S.buildings.filter((b) => b.kind === kind && b.work <= 0 && !b.burnt);
  const runs = [];
  const wc = done('woodcut')[0]; if (wc) runs.push(['fg-cart-timber', wc.x + 0.5, wc.y + 1.1, door.x - 0.4, door.y, 0]);
  const q = done('quarry')[0]; if (q) runs.push(['fg-cart-stone', q.x + 0.5, q.y + 1.1, door.x + 0.5, door.y, 0.37]);
  const fl = done('field'), gr = done('granary');
  if ((m === 5 || m === 6) && fl.length && gr.length) { const f0 = fl[0]; const g0 = gr.slice().sort((a, b) => Math.hypot(a.x - f0.x, a.y - f0.y) - Math.hypot(b.x - f0.x, b.y - f0.y))[0]; runs.push(['fg-cart-grain', f0.x + 0.5, f0.y + 1, g0.x + 0.5, g0.y + 1.1, 0.71]); }
  const t0 = (S.day + (S.dayFrac || 0)) / 4;
  for (const [n, x0, y0, x1, y1, ph] of runs) {
    const t = (t0 + ph) % 1, there = t < 0.5, u = there ? t * 2 : 2 - t * 2;
    const wx = (x0 + (x1 - x0) * u) * TILE, wy = (y0 + (y1 - y0) * u) * TILE;
    const dir = Math.sign((x1 - x0) * (there ? 1 : -1)) || 1;
    props.push({ x: wx, foot: wy, fn: (c, mm) => pieceW(c, n, wx, wy, TILE * 0.5, mm, dir !== CART_FACE[n]) });
  }
}
// A wolf pack: the pack slinking while it walks, one wolf running ahead when it is close to its target.
function drawWolves(c, wx, wy, f, now) {
  const t = S.buildings.find((o) => o.id === f.target) || G.keepOf(S);
  const near = Math.hypot(t.x + 0.5 - f.x, t.y + 0.5 - f.y) < 3;
  c.save(); mirror(c, wx, faceOf('f' + f.id, moveDx(f, t.x + 0.5)));
  shadow(c, wx, wy, 12, 3);
  if (!pieceW(c, near ? 'fg-wolf-run' : 'fg-wolves', wx, wy + 1 + Math.sin(now * 6) * 0.6, TILE * (near ? 0.62 : 0.8))) { c.fillStyle = '#7d7a74'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(wx + (i - 1) * 8, wy - 4, 5, 3, 0, 0, Math.PI * 2); c.fill(); } }
  c.restore();
}
function drawWanderers(c, wx, wy, f, now) {
  c.save(); c.translate(wx, wy); c.scale(1.4, 1.4); c.translate(-wx, -wy);
  const n = Math.min(5, f.n);
  if (art('fg-processed')) {
    const k = G.keepOf(S); c.save(); mirror(c, wx, faceOf('f' + f.id, moveDx(f, k.x + 0.5)));
    for (let i = 0; i < Math.min(4, n); i++) { const x = wx + (i - (Math.min(4, n) - 1) / 2) * 7, y = wy - (i % 2) * 3; shadow(c, x, y, 4, 1.4); piece(c, 'fg-processed', x, y + 1, 20 + Math.sin(now * 2 + i) * 0.4, null, false); }
    c.restore();
  } else for (let i = 0; i < n; i++) {
    const x = wx + (i - (n - 1) / 2) * 6, y = wy - (i % 2) * 3;
    shadow(c, x, y, 3, 1.2);
    c.fillStyle = '#8f8c86'; c.fillRect(x - 2, y - 12 + Math.sin(now * 2 + i) * 0.5, 4, 9);
    c.beginPath(); c.arc(x, y - 14, 2.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#111'; c.fillRect(x - 1.3, y - 14.6, 0.9, 0.9); c.fillRect(x + 0.4, y - 14.6, 0.9, 0.9);
  }
  tag(c, wx, wy - 24, `${f.n}`, '#5d5a55');
  c.restore();
}
function tag(c, x, y, text, col) {
  c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center';
  const w = c.measureText(text).width + 8;
  c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y - 7, w, 11, 5); c.fill();
  c.fillStyle = '#f5ecd6'; c.fillText(text, x, y + 1.5);
}
function drawBand(c, wx, wy, b, col) {
  c.save(); c.translate(wx, wy); c.scale(1.4, 1.4); c.translate(-wx, -wy);
  const sel = popUnit && popUnit.type === 'band' && popUnit.id === b.id;
  if (sel || sendArm === b.id) { c.strokeStyle = '#f0c35c'; c.lineWidth = 2; c.beginPath(); c.ellipse(wx, wy, 14, 5, 0, 0, Math.PI * 2); c.stroke(); }
  shadow(c, wx, wy, 11, 3);
  const n = Math.min(4, Math.ceil(b.men / 2));
  const fig = art('fg-c-' + (b.calling || 'farmhands')) ? 'fg-c-' + (b.calling || 'farmhands') : 'fg-militia';
  if (art(fig)) {
    c.save(); mirror(c, wx, faceOf('b' + b.id, moveDx(b, b.tx)));
    for (let i = 0; i < Math.min(3, n); i++) { const x = wx + (i - 1) * 7 + 2, y = wy - (i % 2) * 2; piece(c, fig, x, y + 1, 22, null, false); }
    c.restore();
  } else for (let i = 0; i < n; i++) {
    const x = wx + (i - (n - 1) / 2) * 6, y = wy - (i % 2) * 2;
    c.fillStyle = col; c.fillRect(x - 2.2, y - 11, 4.4, 8);
    c.fillStyle = '#e0c9a6'; c.beginPath(); c.arc(x, y - 13, 2.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6f6a61'; c.beginPath(); c.arc(x, y - 14, 2.5, Math.PI, 0); c.fill();
    c.strokeStyle = '#8a6a44'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 3, y - 2); c.lineTo(x + 3, y - 20); c.stroke();
    c.fillStyle = '#c9ccd2'; c.beginPath(); c.moveTo(x + 3, y - 23); c.lineTo(x + 4.5, y - 19); c.lineTo(x + 1.5, y - 19); c.fill();
  }
  // a hero who rides with the band walks at its side
  const him = b.hero && HIMG['fg' + b.hero];
  if (him && him.complete && him.naturalWidth) { const hh = 27, ww = hh * him.naturalWidth / him.naturalHeight; c.save(); mirror(c, wx, faceOf('b' + b.id, moveDx(b, b.tx))); c.drawImage(him, wx + 12 - ww / 2, wy + 2 - hh, ww, hh); c.restore(); }
  // the band's banner
  if (pieceW(c, ['lr-banner-blue', 'lr-banner-red', 'lr-banner-green'][BAND_COL.indexOf(col)] || 'lr-banner-blue', wx - 10, wy + 1, 14)) {
    c.restore(); return;
  }
  c.strokeStyle = '#5a3d22'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(wx - 9, wy); c.lineTo(wx - 9, wy - 30); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(wx - 9, wy - 30); c.lineTo(wx + 3, wy - 27); c.lineTo(wx - 9, wy - 23); c.fill();
  if (b.train > 0) tag(c, wx, wy - 36, `training ${b.train}d`, '#6b5636');
  else if (b.hp < 60) tag(c, wx, wy - 36, 'hurt', '#8a3b24');
  c.restore();
}
// An eyrie whose Augers circle it, near enough to see: worth drawing smoothly.
function eyrieInView() {
  for (const e of S.eyries) { if (e.cleared) continue; const p = proj((e.x + 0.5) * TILE, (e.y + 1) * TILE); if (p && p[2] > 0.2 && p[0] > -60 && p[0] < viewW() + 60 && p[1] < H + 60) return true; }
  return false;
}
function bandGhost(c, wx, wy, b, col) {
  c.save(); c.translate(wx, wy); c.scale(1.4, 1.4); c.translate(-wx, -wy);
  c.globalAlpha = 0.55;
  c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.ellipse(wx, wy, 12, 4.5, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(245,236,214,.9)'; c.lineWidth = 1; c.beginPath(); c.ellipse(wx, wy, 13.5, 5.2, 0, 0, Math.PI * 2); c.stroke();
  pieceW(c, ['lr-banner-blue', 'lr-banner-red', 'lr-banner-green'][BAND_COL.indexOf(col)] || 'lr-banner-blue', wx - 10, wy + 1, 14);
  c.globalAlpha = 1;
  c.restore();
  // the name, a little smaller, above the standard; bands resting at the keep need none
  const k = G.keepOf(S), sel = popUnit && popUnit.type === 'band' && popUnit.id === b.id;
  if (!sel && b.train <= 0 && b.hp >= 60 && Math.hypot(b.x - k.x - 1, b.y - k.y - 2.2) < 0.6) return;
  c.save(); c.translate(wx, wy); c.scale(1.1, 1.1); c.translate(-wx, -wy);
  tag(c, wx + 2, wy - 40 - (S.bands.indexOf(b) % 3) * 13, `${b.name.replace(/^The /, '')} · ${b.men}${b.train > 0 ? ` · training ${b.train}d` : b.hp < 60 ? ' · hurt' : ''}`, b.train > 0 ? '#6b5636' : col);
  c.restore();
}
function propsFor(kind, tx, ty, list) {
  const px = tx * TILE, py = ty * TILE;
  if (kind === 'forest') {
    list.push(...trees(tx, ty));
    // now and then a deer at the forest's edge
    if (hash(tx, ty, 60) < 0.03 && !G.withered(S, tx, ty) && art('fg-deer')) { const cx = px + TILE * 0.5, cy = py + TILE * 0.92; list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'fg-deer', cx, cy, TILE * 0.42, m, hash(tx, ty, 61) < 0.5) }); }
    return;
  }
  // small touches on open grass: spring flowers, autumn leaves, puddles on a rainy day
  if (kind === 'grass' && !G.buildingAt(S, tx, ty) && !G.withered(S, tx, ty)) {
    const mm0 = month(), h = hash(tx, ty, 62), cx = px + TILE * (0.25 + hash(tx, ty, 63) * 0.5), cy = py + TILE * (0.45 + hash(tx, ty, 64) * 0.4);
    const n = mm0 <= 2 && h < 0.09 ? 'fx-flowers' : mm0 >= 6 && mm0 <= 8 && h < 0.06 ? 'fx-leaves' : G.weatherOf(S) === 'rain' && h > 0.95 ? 'fx-puddle' : null;
    if (n && art(n)) list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, n, cx, cy, TILE * (n === 'fx-puddle' ? 0.5 : 0.36), m, hash(tx, ty, 65) < 0.5) });
  }
  if (kind === 'grass' && G.tileAt(S, tx + 1, ty) === 'ford' && art('lr-signpost')) { const cx = px + TILE * 0.55, cy = py + TILE * 0.7; list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-signpost', cx, cy, TILE * 0.36, m) }); return; }
  if (kind === 'ford' && G.bridgeBuilt(S) && art('lr-bridge')) {
    if (G.tileAt(S, tx - 1, ty) === 'ford') return;
    let n = 1; while (G.tileAt(S, tx + n, ty) === 'ford') n++;
    const cx = px + TILE * n / 2, cy = py + TILE * 0.85; list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-bridge', cx, cy, TILE * (n + 0.7), m) }); return;
  }
  if (kind === 'ford' && art('lr-ford')) { const cx = px + TILE / 2, cy = py + TILE * 0.78; list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-ford', cx, cy, TILE * 0.95, m, hash(tx, ty, 42) < 0.5) }); return; }
  if (kind === 'grass' && S.map === 'shore' && isSand(tx, ty) && hash(tx, ty, 43) < 0.1 && !G.buildingAt(S, tx, ty) && art('lr-fishhut')) { const cx = px + TILE / 2, cy = py + TILE * 0.85; list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-fishhut', cx, cy, TILE * 0.8, m, hash(tx, ty, 44) < 0.5) }); return; }
  // On the Gray Shore: surf on the rocks at the water's edge, a boat out on the sea, dunes along the beach.
  if (S.map === 'shore' && ty >= G.MAP_H - 6) {
    const land = (x, y) => { const t = G.tileAt(S, x, y); return t && t !== 'water'; };
    const edge = land(tx - 1, ty) || land(tx + 1, ty) || land(tx, ty - 1);
    if (kind === 'water' && ty >= G.MAP_H - 4) {
      if (ty >= G.MAP_H + 1) { const h = hash(tx, ty, 31), cx = px + TILE * 0.5, cy = py + TILE * 0.7; if (h > 0.96 && art('lr-boat')) list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-boat', cx, cy, TILE * 0.62, m, h > 0.98) }); return; }
      const h = hash(tx, ty, 31), cx = px + TILE * (0.3 + hash(tx, ty, 32) * 0.4), cy = py + TILE * (0.55 + hash(tx, ty, 33) * 0.3);
      if (edge && h < 0.32) { list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-surf', cx, cy, TILE * 0.85, m, h < 0.16) }); return; }
      if (!edge && h > 0.93 && art('lr-boat')) { list.push({ x: cx, foot: cy, fn: (c, m) => { const bob = Math.sin(performance.now() / 900 + tx) * 1.5; pieceW(c, 'lr-boat', cx, cy + bob, TILE * 0.62, m, h > 0.965); } }); return; }
    } else if (kind === 'grass' && (G.tileAt(S, tx, ty + 1) === 'water' || G.tileAt(S, tx, ty + 2) === 'water' && hash(tx, ty, 34) < 0.4) && hash(tx, ty, 35) < 0.55 && !G.buildingAt(S, tx, ty)) {
      const cx = px + TILE * 0.5, cy = py + TILE * 0.8;
      list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-dune', cx, cy, TILE * 0.9, m, hash(tx, ty, 36) < 0.5) }); return;
    }
  }
  // On the High Ridge, some of the rock stands up as crags with a stunted pine.
  if (S.map === 'ridge' && kind === 'rock' && hash(tx, ty, 37) < 0.34 && art('lr-crag')) {
    const cx = px + TILE * (0.35 + hash(tx, ty, 38) * 0.3), cy = py + TILE * (0.7 + hash(tx, ty, 39) * 0.2);
    list.push({ x: cx, foot: cy, fn: (c, m) => pieceW(c, 'lr-crag', cx, cy, TILE * (0.75 + hash(tx, ty, 40) * 0.25), m, hash(tx, ty, 41) < 0.5) }); return;
  }
  if (kind === 'rock' && art('fx-pebbles')) {
    if (hash(tx, ty, 13) < 0.3) return;
    const rx = px + TILE * (0.25 + hash(tx, ty, 11) * 0.5), ry = py + TILE * (0.45 + hash(tx, ty, 14) * 0.45), hh = TILE * (0.34 + hash(tx, ty, 15) * 0.24);
    const big = hash(tx, ty, 16) < 0.45 && art('lr-rocks');
    list.push({ x: rx, foot: ry, fn: (c, m) => (big ? pieceW(c, 'lr-rocks', rx, ry, hh * 2.1, m, hash(tx, ty, 12) < 0.5) : piece(c, 'fx-pebbles', rx, ry, hh, m, hash(tx, ty, 12) < 0.5)) });
  } else if (kind === 'rock') {
    for (let i = 0; i < 3; i++) {
      const rx = px + 8 + hash(tx, ty, i + 11) * (TILE - 16), ry = py + 8 + hash(tx, ty, i + 13) * (TILE - 16), r = 5 + hash(tx, ty, i) * 7;
      list.push({ x: rx, foot: ry, fn: (c, m) => {
        c.fillStyle = '#6f6a61'; c.beginPath(); c.ellipse(rx + 1, ry - r * 0.4, r, r * 0.75, 0, Math.PI, 0); c.fill();
        c.fillStyle = m === 9 || m === 10 ? '#e8ecea' : '#aaa497'; c.beginPath(); c.ellipse(rx, ry - r * 0.5, r * 0.8, r * 0.6, 0, Math.PI, 0); c.fill();
      } });
    }
  } else if (kind === 'hill') {
    const hx = px + TILE / 2 + (hash(tx, ty, 71) - 0.5) * 8, hy = py + TILE * 0.72;
    const v = Math.floor(hash(tx, ty, 72) * 3) + 1, flip = hash(tx, ty, 73) < 0.5;
    list.push({ x: hx, foot: hy, fn: (c, m) => {
      // Eric's painted hills, once painted; until then a mound with a shoulder, lit from the upper left
      if (pieceW(c, 'lr-hill' + v, hx, hy + 4, TILE * (1.35 + hash(tx, ty, 74) * 0.25), m, flip)) return;
      const ht = groundTex('hill', tx, ty, m, G.inReach(S, tx, ty));
      const w = TILE * (0.62 + hash(tx, ty, 75) * 0.12), h = 17 + hash(tx, ty, 76) * 12, sh = hash(tx, ty, 77) - 0.5;
      const mound = () => { c.beginPath(); c.moveTo(hx - w, hy);
        c.bezierCurveTo(hx - w * 0.82, hy - h * 0.55, hx - w * 0.55 + sh * 6, hy - h * 1.02, hx - w * 0.18 + sh * 8, hy - h);
        c.bezierCurveTo(hx + w * 0.1, hy - h * 0.98, hx + w * 0.22, hy - h * 0.7, hx + w * 0.42, hy - h * 0.66);
        c.bezierCurveTo(hx + w * 0.7, hy - h * 0.6, hx + w * 0.9, hy - h * 0.3, hx + w, hy); c.closePath(); };
      // a soft shadow where it meets the ground
      c.save(); c.fillStyle = 'rgba(30,22,12,.22)'; c.beginPath(); c.ellipse(hx + 4, hy + 1, w * 1.02, 5, 0, 0, Math.PI * 2); c.fill(); c.restore();
      mound();
      if (ht) { ht.pat.setTransform(new DOMMatrix([TEXW / ht.size, 0, 0, TEXW / ht.size, 0, 0])); c.fillStyle = ht.pat; }
      else c.fillStyle = shade(m === 9 || m === 10 ? '#dfe3de' : GRASS[m], 0.05);
      c.fill();
      const sg = c.createLinearGradient(hx - w * 0.6, hy - h, hx + w * 0.7, hy);
      sg.addColorStop(0, 'rgba(255,244,210,.28)'); sg.addColorStop(0.45, 'rgba(255,244,210,0)'); sg.addColorStop(1, 'rgba(20,14,6,.34)');
      c.fillStyle = sg; mound(); c.fill();
      // the base fades into the grass, so it doesn't sit on the land like a cutout
      const fg = c.createLinearGradient(0, hy - 6, 0, hy);
      fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, (m === 9 || m === 10) ? 'rgba(232,236,234,.55)' : 'rgba(90,110,60,.28)');
      c.fillStyle = fg; mound(); c.fill();
      if (hash(tx, ty, 78) < 0.6) pieceW(c, 'fx-pebbles', hx + w * 0.35, hy - 1, TILE * 0.22, m);
      if (m !== 9 && m !== 10 && hash(tx, ty, 79) < 0.5) pieceW(c, 'fx-tuft', hx - w * 0.55, hy, TILE * 0.2, m);
    } });
  } else if (kind === 'grass') {
    const gx = px + 10 + hash(tx, ty, 2) * (TILE - 20), gy = py + 10 + hash(tx, ty, 3) * (TILE - 20);
    // a painted tuft now and then (the old pen strokes looked like scratches)
    if (hash(tx, ty, 80) < 0.42) { const tv = Math.floor(hash(tx, ty, 81) * 2) + 1, tw = TILE * (0.18 + hash(tx, ty, 82) * 0.1);
      list.push({ x: gx, foot: gy, tuft: true, fn: (c, m) => { if (m === 9 || m === 10) return; if (!pieceW(c, 'lr-tuft' + tv, gx, gy, tw, m, hash(tx, ty, 83) < 0.5)) pieceW(c, 'fx-tuft', gx, gy, tw, m); } }); }
  }
}
// Road tiles (Eric's painted sets from the art kit, one tile to a grid square). The art's own directions:
// a straight runs left to right, a bend joins right and bottom, a T joins left, right and bottom, an end comes
// in from the right. Each tile is turned to fit its neighbors, and drawn on the ground in the same perspective as the fields.
const RD_DIRT = (m) => (m === 9 || m === 10 ? 'rd-dc' : m >= 6 ? 'rd-ir' : m >= 3 ? 'rd-gd' : 'rd-gr');
const roadSet = (lv, m) => (lv === 2 ? RD_DIRT(m) : `${lv === 3 ? 'rd-sn' : 'rd-cb'}-${m === 9 || m === 10 ? 'snow' : 'fair'}`);
// N 1, E 2, S 4, W 8; a quarter turn clockwise takes N to E, E to S, S to W, W to N
const rot1 = (b) => ((b << 1) | (b >> 3)) & 15;
const RD_BASE = { end: 2, st: 10, cn: 6, tj: 14, x4: 15 };
function roadPiece(mask) {
  const n = [1, 2, 4, 8].filter((d) => mask & d).length;
  const kind = n === 4 ? 'x4' : n === 3 ? 'tj' : n === 2 ? (mask === 5 || mask === 10 ? 'st' : 'cn') : 'end';
  let b = RD_BASE[kind]; if (!n) return [kind, 0];
  for (let r = 0; r < 4; r++) { if (b === mask) return [kind, r]; b = rot1(b); }
  return [kind, 0];
}
const RD_PAT = new Map();
function roadPat(name, r) {
  const key = name + '|' + r; let p = RD_PAT.get(key);
  if (p) return p;
  const im = art(name); if (!im) return null;
  const n = im.naturalWidth, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const x = cv.getContext('2d'); x.translate(n / 2, n / 2); x.rotate(r * Math.PI / 2); x.drawImage(im, -n / 2, -n / 2, n, n);
  p = { pat: ctx.createPattern(cv, 'no-repeat'), size: n }; RD_PAT.set(key, p);
  return p;
}
function roadTile(c, px, py, lv, m, lvAt) {
  // join to worn neighbors that are paths too; a way that ends by a building runs on to its door
  let mask = 0;
  if (lvAt(px, py - 1) >= 2) mask |= 1; if (lvAt(px + 1, py) >= 2) mask |= 2; if (lvAt(px, py + 1) >= 2) mask |= 4; if (lvAt(px - 1, py) >= 2) mask |= 8;
  if ([1, 2, 4, 8].filter((d) => mask & d).length < 2) for (const [d, dx, dy] of [[4, 0, 1], [1, 0, -1], [8, -1, 0], [2, 1, 0]]) {
    if (mask & d) continue; const b = G.buildingAt(S, px + dx, py + dy); if (b && b.kind !== 'field' && b.kind !== 'wall' && b.kind !== 'stakes') { mask |= d; break; }
  }
  const [kind, r] = roadPiece(mask);
  const h = hash(px, py, 61), v = kind === 'st' ? 1 + Math.floor(h * 3) : kind === 'cn' ? 1 + Math.floor(h * 2) : '';
  const g = roadPat(`${roadSet(lv, m)}-${kind}${v}`, r); if (!g) return false;
  const x0 = px * TILE, y0 = py * TILE, q = corners(x0, y0, x0 + TILE, y0 + TILE); if (!q) return true;
  const sc = TILE / g.size;
  if (topDown) { const k = q[0][2]; g.pat.setTransform(new DOMMatrix([k * sc, 0, 0, k * sc, viewW() / 2 + (x0 - cam.x) * k, midY() + (y0 - cam.y) * k])); }
  else {
    const [fl, , , nl] = q, kf = fl[2], kn = nl[2];
    const ya = camY() - focal() / kf, yb = camY() - focal() / kn;
    const dwy = yb - ya || 1, xm = x0 + TILE / 2, ym = (ya + yb) / 2;
    const A = (kf + kn) / 2, C = (xm - cam.x) * (kn - kf) / dwy, D = (nl[1] - fl[1]) / dwy;
    const E = viewW() / 2 + (xm - cam.x) * A - A * xm - C * ym, F = (fl[1] + nl[1]) / 2 - D * ym;
    g.pat.setTransform(new DOMMatrix([A * sc, 0, C * sc, D * sc, E + A * x0 + C * y0, F + D * y0]));
  }
  c.globalAlpha = 1; quad(c, q); c.fillStyle = g.pat; c.fill();
  return true;
}

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#1d140d'; ctx.fillRect(0, 0, W, H);
  if (!S) return;
  const m = month();
  const vw = viewW();
  const hz = horizon();
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, vw, H); ctx.clip();
  const farY = hz + HIGH * focal() / FAR;
  const painted = !!art('lr-sky-' + G.SEASONS[m]);
  const haze = SKY[m][1];
  if (!topDown) {
    sky(ctx, painted ? farY : hz, m);
    // distant land below the horizon, fading into haze
    const far = ctx.createLinearGradient(0, hz, 0, H);
    far.addColorStop(0, mix(haze, GRASS[m], 0.35)); far.addColorStop(0.25, shade(GRASS[m], -0.15)); far.addColorStop(1, shade(GRASS[m], -0.3));
    ctx.fillStyle = far; ctx.fillRect(0, painted ? farY : hz, vw, H - (painted ? farY : hz));
  } else { ctx.fillStyle = shade(GRASS[m], -0.55); ctx.fillRect(0, 0, vw, H); }
  // which ground to draw: rows from far to near, columns as wide as the view at that distance
  const cy = camY();
  const tk = topK();
  const yFar = topDown ? Math.floor((cam.y - midY() / tk) / TILE) - 1 : Math.floor((cy - FAR) / TILE);
  const yNear = topDown ? Math.ceil((cam.y + (H - midY()) / tk) / TILE) + 1 : Math.floor((cy - NEAR) / TILE);
  const props = [];
  const k = G.keepOf(S);
  for (let ty = yFar; ty <= yNear; ty++) {
    const f = Math.max(NEAR, cy - (ty + 1) * TILE);
    const half = topDown ? vw / 2 / tk + TILE : (vw / 2) * f / focal() + TILE * 2;
    const tx0 = Math.floor((cam.x - half) / TILE), tx1 = Math.ceil((cam.x + half) / TILE);
    const fog = topDown ? 0 : clamp((cy - ty * TILE - 500) / (FAR - 500), 0, 1);
    for (let tx = tx0; tx <= tx1; tx++) {
      const kind = G.tileAt(S, tx, ty) || (S.map === 'shore' && ty >= G.MAP_H ? 'water' : 'wild');
      const q = corners(tx * TILE, ty * TILE, (tx + 1) * TILE + 0.6, (ty + 1) * TILE + 0.6);
      if (!q) continue;
      const inside = kind !== 'wild' && ty < G.MAP_H && G.inReach(S, tx, ty);
      const gt = groundTex(kind, tx, ty, m, inside);
      if (gt) {
        quad(ctx, q);
        if (topDown || q[0][2] > 0.14) fillTex(ctx, q, tx * TILE, (tx + 1) * TILE, gt); else { ctx.fillStyle = gt.solid; ctx.fill(); }
        if (kind !== 'wild' && fog < 0.9) propsFor(kind, tx, ty, props);
        else if (kind === 'wild' && hash(tx, ty, 4) < 0.35 && fog < 0.8) props.push(...trees(tx, ty).slice(0, 2));
        continue;
      }
      let col = groundCol(kind, tx, ty, m);
      if (kind !== 'wild' && G.withered(S, tx, ty)) col = mix(col.startsWith('#') ? col : rgbHex(col), '#76736c', 0.7);
      if (!inside) col = mix(col.startsWith('#') ? col : rgbHex(col), '#1a120b', 0.32);
      quad(ctx, q); ctx.fillStyle = col; ctx.fill();
      if (kind === 'water' && q[0][2] > 0.35) {
        ctx.strokeStyle = 'rgba(200,225,235,.35)'; ctx.lineWidth = 1;
        const p = proj(tx * TILE + 10 + hash(tx, ty) * 20, ty * TILE + 22);
        if (p) { ctx.beginPath(); ctx.moveTo(p[0] - 8 * p[2], p[1]); ctx.lineTo(p[0] + 8 * p[2], p[1]); ctx.stroke(); }
      }
      if (kind !== 'wild' && fog < 0.9) propsFor(kind, tx, ty, props);
      else if (kind === 'wild' && hash(tx, ty, 4) < 0.35 && fog < 0.8) props.push(...trees(tx, ty).slice(0, 2));
    }
  }
  // fields lie on the ground
  for (const b of S.buildings) if (b.kind === 'field') fieldPersp(ctx, b, m, b.work > 0 ? 0.35 + 0.5 * (1 - b.work / b.workTotal) : 1);
  // worn ways: trodden grass at first, then Eric's painted road tiles: a dirt path (in the season's own dirt),
  // a stone road, and at last cobbles, each joined to its neighbors as a straight, bend, T, crossing or end.
  { const pt = gtex('lr-gr-path', m, '', false), sn = m === 9 || m === 10;
    const lvAt = (x, y) => G.wayLevel(G.wearAt(S, x + ',' + y));
    for (const key in S.wear || {}) { const [px, py] = key.split(',').map(Number); if (py < yFar || py > yNear || G.tileAt(S, px, py) === 'ford') continue;
      const lv = lvAt(px, py); if (!lv) continue;
      if (lv >= 2 && roadTile(ctx, px, py, lv, m, lvAt)) continue;
      if (!pt) continue;
      const ins = lv === 1 ? 12 : 8;
      const has = (dx, dy) => lvAt(px + dx, py + dy) > 0;
      const x0 = px * TILE + (has(-1, 0) ? 0 : ins), x1 = (px + 1) * TILE - (has(1, 0) ? 0 : ins), y0 = py * TILE + (has(0, -1) ? 0 : ins), y1 = (py + 1) * TILE - (has(0, 1) ? 0 : ins);
      const q2 = corners(x0, y0, x1, y1); if (!q2) continue;
      ctx.globalAlpha = (sn ? 0.4 : 1) * (lv === 1 ? 0.42 : 0.8);
      quad(ctx, q2); fillTex(ctx, q2, x0, x1, pt);
    }
    ctx.globalAlpha = 1; }
  for (const b of S.buildings) if (b.flood > 0) { const fq = corners(b.x * TILE - 4, b.y * TILE - 4, (b.x + 1) * TILE + 4, (b.y + 1) * TILE + 4); const ft = gtex('lr-gr-flood', m, '', false); if (fq && ft) { ctx.globalAlpha = 0.82; quad(ctx, fq); fillTex(ctx, fq, b.x * TILE - 4, (b.x + 1) * TILE + 4, ft); ctx.globalAlpha = 1; } }
  if (!topDown) fogWash(ctx, vw, haze);
  else gridLines(ctx, yFar, yNear, cam.x - vw / 2 / tk - TILE, cam.x + vw / 2 / tk + TILE);
  // the border of the Reach, as a dashed ring on the ground
  ctx.strokeStyle = 'rgba(245,236,214,.85)'; ctx.lineWidth = 2; ctx.setLineDash([9, 7]);
  ctx.beginPath();
  const R = (G.reachRadius(S) + 0.5) * TILE, kx = (k.x + 1) * TILE, ky = (k.y + 1) * TILE;
  let pen = false;
  for (let i = 0; i <= 96; i++) {
    const a2 = (i / 96) * Math.PI * 2, p = proj(kx + Math.cos(a2) * R, ky + Math.sin(a2) * R);
    if (!p) { pen = false; continue; }
    if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; }
  }
  ctx.stroke(); ctx.setLineDash([]);
  // selection
  if (sel) {
    const b = G.buildingAt(S, sel.x, sel.y);
    const x = b ? b.x : sel.x, y = b ? b.y : sel.y, n = b ? G.sizeOf(b.kind) : 1;
    const q = corners(x * TILE + 1, y * TILE + 1, (x + n) * TILE - 1, (y + n) * TILE - 1);
    if (q) { quad(ctx, q); ctx.strokeStyle = '#f0c35c'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(240,195,92,.8)'; ctx.shadowBlur = 8; ctx.stroke(); ctx.shadowBlur = 0; }
  }
  // upright things, far to near: trees, stones, hills, buildings
  for (const b of S.buildings) {
    if (b.kind === 'field') {
      if (b.level > 0 && b.work <= 0 && BART.field[b.level]) props.push({ x: (b.x + 0.28) * TILE, foot: (b.y + 0.5) * TILE, fn: (c, mm) => pieceW(c, BART.field[b.level], (b.x + 0.28) * TILE, (b.y + 0.5) * TILE, TILE * 0.62, mm) });
      if (m >= 3 && m <= 6 && b.work <= 0) props.push({ x: (b.x + 0.5) * TILE, foot: (b.y + 1) * TILE - 2, fn: (c) => fieldFringe(c, b, m) });
      if (m >= 2 && m <= 6 && b.work <= 0 && hash(b.x, b.y, 58) < 0.22) { const hx = (b.x + 0.12) * TILE, hy = (b.y + 0.98) * TILE; props.push({ x: hx, foot: hy, fn: (c, mm) => pieceW(c, 'lr-hives', hx, hy, TILE * 0.34, mm) }); }
      if ((m === 6 || m === 7) && b.work <= 0) props.push({ x: (b.x + 0.7) * TILE, foot: (b.y + 0.8) * TILE, fn: () => pieceW(ctx, 'lr-stooks', (b.x + 0.7) * TILE, (b.y + 0.8) * TILE, TILE * 0.45) });
      if (m >= 1 && m <= 7 && b.work <= 0 && hash(b.x, b.y, 50) < 0.35) { const sx = (b.x + 0.8) * TILE, sy = (b.y + 0.4) * TILE; props.push({ x: sx, foot: sy, fn: (c, mm) => pieceW(c, 'lr-scarecrow', sx, sy, TILE * 0.3, mm, hash(b.x, b.y, 51) < 0.5) }); }
      if (m >= 1 && m <= 8 && b.work <= 0) { const h = hash(b.x, b.y, 52), an = h < 0.25 ? 'fg-sheep' : h < 0.42 ? 'fg-cows' : null; if (an) { const ax = (b.x + 0.22) * TILE, ay = (b.y + 0.96) * TILE; props.push({ x: ax, foot: ay, fn: (c, mm) => pieceW(c, an, ax, ay, TILE * (an === 'fg-cows' ? 0.46 : 0.4), mm, hash(b.x, b.y, 53) < 0.5) }); } }
      props.push({ x: (b.x + 0.5) * TILE, foot: (b.y + 1) * TILE, fn: (c) => (b.work > 0 ? bar(c, b) : pips(c, b)) }); continue;
    }
    const n = G.sizeOf(b.kind);
    if (b.kind === 'cottage' && b.work <= 0 && !b.burnt && !b.fire) {
      const h = hash(b.x, b.y, 54), cold = m >= 7, fx = (b.x + n * 0.92) * TILE, fy = (b.y + n + 0.04) * TILE;
      const tch = h < 0.3 ? 'fg-chickens' : h < 0.45 ? 'fg-dog' : h < 0.75 ? (cold ? 'lr-woodpile' : 'lr-washing') : null;
      if (tch) props.push({ x: fx, foot: fy, fn: (c, mm) => pieceW(c, tch, fx, fy, TILE * (tch === 'lr-washing' ? 0.55 : tch === 'lr-woodpile' ? 0.42 : 0.32), mm, hash(b.x, b.y, 55) < 0.5) });
    }
    if (b.fire > 0) for (const side of [-1, 1]) { const bx = (b.x + n / 2 + side * 0.62) * TILE, by = (b.y + n + 0.12) * TILE; props.push({ x: bx, foot: by, fn: (c, mm) => pieceW(c, 'fg-bucket', bx, by - Math.abs(Math.sin(performance.now() / 260 + side)) * 2, TILE * 0.3, mm, side > 0) }); }
    if (b.kind === 'pasture' && b.work <= 0) {
      const lx = (b.x + n + 0.02) * TILE, ly = (b.y + n + 0.02) * TILE;
      if (m <= 2) props.push({ x: lx, foot: ly, fn: (c, mm) => pieceW(c, 'fg-lambs', lx, ly + Math.abs(Math.sin(performance.now() / 300)) * -1.5, TILE * 0.34, mm, hash(b.x, b.y, 56) < 0.5) });
      else if (m >= 7) props.push({ x: lx, foot: ly, fn: (c, mm) => pieceW(c, 'lr-haystack', lx, ly, TILE * 0.42, mm) });
      if (m >= 1 && m <= 8) { const sx = (b.x - 0.08) * TILE, sy = (b.y + n - 0.1) * TILE; props.push({ x: sx, foot: sy, fn: (c, mm) => piece(c, 'fg-t-shepherd', sx, sy, 21, mm, hash(b.x, b.y, 57) < 0.5) }); }
    }
    if (b.kind === 'market' && b.work <= 0 && S.buildings.some((o) => o.kind === 'pasture' && o.work <= 0)) { const wx = (b.x + n + 0.05) * TILE, wy = (b.y + n - 0.05) * TILE; props.push({ x: wx, foot: wy, fn: (c, mm) => pieceW(c, 'lr-woolbales', wx, wy, TILE * 0.42, mm) }); }
    if (b.kind === 'granary' && b.work <= 0 && m >= 5 && m <= 7) { const hx = (b.x + n + 0.1) * TILE, hy = (b.y + n - 0.05) * TILE; props.push({ x: hx, foot: hy, fn: (c, mm) => pieceW(c, 'lr-haycart', hx, hy, TILE * 0.55, mm) }); }
    props.push({ x: (b.x + n / 2) * TILE, foot: (b.y + n) * TILE, fn: (c, mm) => {
      if (b.work > 0) drawSite(c, b, mm);
      else if (b.burnt) drawBurnt(c, b, mm);
      else if (b.kind === 'wall' && b.breached) drawBreach(c, b, mm);
      else drawBuilding(c, b.kind, b.level, b.x * TILE, b.y * TILE, mm);
      if (b.fire > 0) drawFire(c, b);
      if ((b.work <= 0 || b.level > 0) && !b.burnt) drawHero(c, b); if (b.kind !== 'wall' && b.kind !== 'stakes') pips(c, b); } });
  }
  if (S.feastWeeks > 0) { const fx = (k.x + 1.9) * TILE, fy = (k.y + 2.35) * TILE; props.push({ x: fx, foot: fy, fn: (c, mm) => pieceW(c, 'lr-feast', fx, fy, TILE * 0.95, mm) }); }
  if (S.pedlarYear === S.year && G.monthOf(S) === 1) { const fx = (k.x + 3.2) * TILE, fy = (k.y + 1.6) * TILE; props.push({ x: fx, foot: fy, fn: (c, mm) => pieceW(c, 'lr-pedlar', fx, fy, TILE * 1.1, mm) }); }
  if (S.bands.some((b) => b.train <= 0 && !b.goal && b.tx == null && Math.hypot(b.x - k.x - 1, b.y - k.y - 2.2) < 1.5)) { const fx = (k.x - 0.25) * TILE, fy = (k.y + 2.55) * TILE; props.push({ x: fx, foot: fy, fn: (c, mm) => pieceW(c, 'lr-campfire', fx, fy, TILE * 0.42, mm) }); }
  // a road earns the odd milestone on its verge
  for (const key in S.wear || {}) { if (G.wayLevel(S.wear[key]) < 3) continue; const [px, py] = key.split(',').map(Number); if (hash(px, py, 57) > 0.16) continue;
    const side = G.wayLevel(G.wearAt(S, (px + 1) + ',' + py)) ? -1 : 1, nx = px + (side > 0 ? 1 : -1);
    if (G.tileAt(S, nx, py) !== 'grass' || G.buildingAt(S, nx, py)) continue;
    const sx = (px + (side > 0 ? 0.96 : 0.04)) * TILE, sy = (py + 0.7) * TILE;
    props.push({ x: sx, foot: sy, fn: (c, mm) => pieceW(c, 'lr-milestone', sx, sy, TILE * 0.3, mm) }); }
  if ((m === 9 || m === 10) && S.people >= 8) { const sx = (k.x + 2.7) * TILE, sy = (k.y + 2.9) * TILE; if (!G.buildingAt(S, k.x + 2, k.y + 2)) props.push({ x: sx, foot: sy, fn: (c, mm) => pieceW(c, 'lr-snowman', sx, sy, TILE * 0.3, mm) }); }
  if (S.lord && S.lord.made) {
    const b0 = G.lordCharging(S) && S.bands[0];
    const [lx, ly] = b0 ? bandXY(b0).map((v, i) => v + (i ? 4 : 16)) : [(k.x + 1.75) * TILE, (k.y + 2.35) * TILE];
    props.push({ x: lx, foot: ly, fn: (c, mm) => { shadow(c, lx, ly, 5, 1.6); piece(c, G.lordArt(S.lord, 'fg'), lx, ly + 1, 25, mm); } });
  }
  cartProps(props, m);
  skyProps(props, m);
  if (S.fairWeeks > 0) { const fx = (k.x - 0.6) * TILE, fy = (k.y + 2.6) * TILE; props.push({ x: fx, foot: fy, fn: (c, mm) => pieceW(c, 'lr-fair', fx, fy, TILE * 1.25, mm) }); }
  unitProps(props);
  props.sort((p, q) => p.foot - q.foot);
  for (const it of props) {
    if (it.tuft && (topDown || camY() - it.foot > 800 || camY() - it.foot < 150)) continue;
    if (upright(ctx, it.x, it.foot)) it.fn(ctx, m);
  }
  // bands stay visible behind buildings: their ring and standard are drawn again, faintly, over everything
  S.bands.forEach((b, i) => { const [wx, wy] = bandXY(b); if (upright(ctx, wx, wy)) bandGhost(ctx, wx, wy, b, BAND_COL[i % 3]); });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  weatherOver(vw);
  // haze along the horizon
  const hy = topDown ? -100 : painted ? farY : hz;
  const hg = ctx.createLinearGradient(0, hy - 6, 0, hy + 60);
  hg.addColorStop(0, haze + '00'); hg.addColorStop(0.15, haze + (painted ? '66' : 'aa')); hg.addColorStop(1, haze + '00');
  ctx.fillStyle = hg; ctx.fillRect(0, hy - 6, vw, 66);
  ctx.restore();
  // a soft vignette over the view
  const g = ctx.createRadialGradient(vw / 2, H / 2, Math.min(vw, H) * 0.4, vw / 2, H / 2, Math.max(vw, H) * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,3,.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, vw, H);
  if (paused && !cardOpen) {
    ctx.fillStyle = 'rgba(20,12,6,.35)'; ctx.fillRect(0, 0, vw, H);
    ctx.font = '400 34px Fell, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f5ecd6';
    ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 8; ctx.fillText('Paused', vw / 2, midY()); ctx.shadowBlur = 0;
  }
  drawMini();
}
function rgbHex(rgb) { const m = rgb.match(/\d+/g).map(Number); return '#' + m.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join(''); }

// Hero portraits and figures, from the Wellon art kit (the same art as Defend the Realm).
const HIMG = {};
// A hero with no painted portrait or figure yet shows a plain seal in its place.
const NO_ART = new Set();
for (const h of G.HERO_ORDER) if (!NO_ART.has(h)) for (const k of ['pt', 'fg']) { const im = new Image(); im.src = `art/${k}-${h}.webp`; im.onload = () => { dirty = true; }; HIMG[k + h] = im; }
// Painted pieces from the Wellon art kit, where the kit already has them. Each has a snowy copy made once, for winter.
const ART = {};
for (const n of [...['rd-gr', 'rd-gd', 'rd-ir', 'rd-dc', 'rd-sn-fair', 'rd-sn-snow', 'rd-cb-fair', 'rd-cb-snow'].flatMap((p) => ['st1', 'st2', 'st3', 'cn1', 'cn2', 'tj', 'x4', 'end'].map((e) => `${p}-${e}`)), 'lr-wall1', 'lr-wall2', 'lr-wall3', 'lr-wall-broken', 'lr-stakes', 'lr-archers1', 'lr-archers2', 'lr-archers3', 'lr-hill1', 'lr-hill2', 'lr-hill3', 'lr-tuft1', 'lr-tuft2', 'lr-wheatrow', 'ic-season', 'ic-saves', 'ic-sheaf', 'ic-logs', 'ic-stoneblock', 'ic-villagers', 'ic-heart', 'ic-charter-seal', 'ic-feast-table', 'ic-muster-banner', 'ic-field', ...['drill', 'butts', 'course', 'staffs'].flatMap((k) => [1, 2, 3].map((i) => `lr-${k}${i}`)), 'ic-battle', 'fx-clash', 'lr-milestone', 'lr-standard', 'hs-pine', 'hs-pine2', 'fx-pebbles', 'fx-tuft', 'fg-militia', 'fg-processed', 'fg-auger', 'hs-cottage1', 'hs-cottage2',
  'lr-gr-grass', 'lr-gr-hill', 'lr-gr-rock', 'lr-gr-wither', 'lr-sky-spring', 'lr-sky-summer', 'lr-sky-autumn', 'lr-sky-winter',
  'lr-longhouse', 'lr-granary', 'lr-granary2', 'lr-granary3', 'lr-woodcut', 'lr-woodcut2', 'lr-woodcut3', 'lr-quarry', 'lr-quarry2', 'lr-quarry3',
  'lr-counting', 'lr-counting2', 'lr-counting3', 'lr-market', 'lr-market2', 'lr-market3', 'lr-keep', 'lr-farm', 'lr-farm2', 'lr-forge', 'lr-forge2', 'lr-forge3',
  'lr-dock', 'lr-dock2', 'lr-dock3', 'lr-roofs', 'lr-roofs2', 'lr-roofs3', 'lr-hall', 'lr-hall2', 'lr-hall3', 'lr-site', 'lr-eyrie', 'lr-eyrie2',
  'lr-auger-fly', 'lr-auger-fly2', 'lr-scaffold', 'lr-deadpine', 'lr-deadtree', 'lr-snowpine', 'lr-rocks', 'lr-banner-blue', 'lr-banner-red', 'lr-banner-green',
  'lr-feast', 'lr-stooks', 'fg-golem', 'lr-lodge', 'lr-lodge2', 'lr-lodge3', 'lr-keepers', 'lr-keepers2', 'lr-keepers3',
  'lr-hold', 'lr-hold2', 'lr-holdstone', 'lr-fd-tilled', 'lr-fd-young', 'lr-fd-ripe', 'lr-fd-stubble', 'lr-crater',
  ...['farmhands', 'woodcutters', 'quarrymen', 'hunters', 'dockhands', 'scouts', 'smiths', 'wardens'].map((k) => 'fg-c-' + k),
  ...['farm', 'wood', 'stone', 'hunt', 'sea', 'smith', 'mend', 'hand'].map((k) => 'fg-t-' + k),
  'lr-mine', 'lr-mine2', 'lr-mine3', 'lr-fair', 'ic-ore', 'ic-stariron', 'ic-deed', 'ic-papers', 'ic-master', 'ic-starblade',
  ...['horn', 'plough', 'level', 'charter', 'lamp', 'bell'].map((k) => 'ic-relic-' + k),
  'lr-pedlar', 'pt-pedlar', 'lr-map-vale', 'lr-map-ridge', 'lr-map-shore', 'ic-seed', 'ic-tonic', 'lr-eyrie-sea', 'lr-boat', 'lr-surf', 'lr-dune', 'lr-crag', 'ic-map', 'lr-tower', 'lr-purse', 'lr-beacon',
  ...['roof', 'boundary', 'wedding', 'stranger', 'tithe', 'hunt', 'smith', 'dance', 'quarry'].map((k) => 'lr-pet-' + k), 'pt-farmer', 'pt-farmwife', 'pt-laborer', 'pt-hunter', 'pt-smith', 'pt-quarryman', 'ic-petition', 'lr-tower2', 'lr-tower3', 'lr-fd-snow', 'lr-gr-sea', 'lr-gr-river', 'lr-gr-sand', 'lr-ford', 'fg-archer', 'fx-gulls', 'lr-fishhut', 'lr-campfire', 'fx-mist', 'lr-gr-snow', 'fx-arrows', 'lr-haycart', 'lr-scarecrow', ...['steward', 'marshal', 'mason', 'woodward'].flatMap((c) => ['lord', 'lady'].flatMap((t) => [`pt-${t}-${c}`, `fg-${t}-${c}`])), 'lr-fold', 'lr-pasture', 'lr-dairy', 'fg-lambs', 'fg-t-shepherd', 'lr-haystack', 'lr-woolbales', 'ic-wool', 'ic-milk', 'lr-burnt2', 'fg-cart-grain', 'fg-cart-timber', 'fg-cart-stone', 'fg-wolves', 'fg-wolf-run', 'lr-hives', 'lr-oak-spring', 'lr-oak-summer', 'lr-oak-autumn', 'lr-oak-winter', 'fg-deer', 'fg-sheep', 'fg-cows', 'fg-chickens', 'fg-dog', 'fg-bucket', 'fx-flowers', 'fx-leaves', 'fx-puddle', 'lr-snowman', 'lr-woodpile', 'lr-washing',
  'lr-smokehouse', 'lr-wharf', 'fg-t-fish', 'ic-fish', 'lr-well', 'fx-flames', 'fx-smoke', 'lr-burnt', 'lr-gr-flood', 'lr-gr-autumn', 'lr-gr-ice', 'fx-rain', 'fx-snowfall', 'lr-gr-path', 'lr-bridge', 'lr-signpost']) { const im = new Image(); im.src = `art/${n}.webp`; im.onload = artLoaded; ART[n] = im; }
// once every painted piece is in, the side panel's icons are drawn again with them
let artLeft = 0, rosterTimer = 0;
function artLoaded() { dirty = true; if (--artLeft <= 0 && typeof buildRoster === 'function') { clearTimeout(rosterTimer); rosterTimer = setTimeout(() => { ICONS.clear(); buildRoster(); if (S) panel(); }, 50); } }
const art = (n) => { const im = ART[n]; return im && im.complete && im.naturalWidth ? im : null; };
const SNOWY = {};
function snowy(n) {
  if (SNOWY[n]) return SNOWY[n];
  const im = art(n); if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(0, 0, 0, c.height * 0.75);
  g.addColorStop(0, 'rgba(250,252,252,.8)'); g.addColorStop(0.55, 'rgba(240,246,248,.45)'); g.addColorStop(1, 'rgba(240,246,248,0)');
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  SNOWY[n] = c; return c;
}
const isSnow = (m) => m === 9 || m === 10;
// Draws a piece standing with its foot at (fx, fy), h tall in world units.
function piece(c, n, fx, fy, h, m, flip) {
  const im = (m != null && isSnow(m) && snowy(n)) || art(n);
  if (!im) return false;
  const w = h * (im.naturalWidth || im.width) / (im.naturalHeight || im.height);
  if (flip) { c.save(); c.translate(fx, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, fy - h, w, h); c.restore(); }
  else c.drawImage(im, fx - w / 2, fy - h, w, h);
  return true;
}
// Draws a piece w wide (world units), its foot at (fx, fy).
function pieceW(c, n, fx, fy, w, m, flip) {
  const im = art(n); if (!im) return false;
  return piece(c, n, fx, fy, w * im.naturalHeight / im.naturalWidth, m, flip);
}
// Eric's painted buildings, by kind and level.
const BART = {
  wall: ['lr-wall1', 'lr-wall2', 'lr-wall3'], stakes: ['lr-stakes'], archers: ['lr-archers1', 'lr-archers2', 'lr-archers3'],
  drill: ['lr-drill1', 'lr-drill2', 'lr-drill3'], butts: ['lr-butts1', 'lr-butts2', 'lr-butts3'], course: ['lr-course1', 'lr-course2', 'lr-course3'], staffs: ['lr-staffs1', 'lr-staffs2', 'lr-staffs3'],
  keep: ['lr-keep'], cottage: ['hs-cottage1', 'hs-cottage2', 'lr-longhouse'], field: [null, 'lr-farm', 'lr-farm2'],
  granary: ['lr-granary', 'lr-granary2', 'lr-granary3'], woodcut: ['lr-woodcut', 'lr-woodcut2', 'lr-woodcut3'], quarry: ['lr-quarry', 'lr-quarry2', 'lr-quarry3'],
  counting: ['lr-counting', 'lr-counting2', 'lr-counting3'], market: ['lr-market', 'lr-market2', 'lr-market3'], forge: ['lr-forge', 'lr-forge2', 'lr-forge3'],
  dock: ['lr-dock', 'lr-dock2', 'lr-dock3'], roofs: ['lr-roofs', 'lr-roofs2', 'lr-roofs3'], hall: ['lr-hall', 'lr-hall2', 'lr-hall3'],
  lodge: ['lr-lodge', 'lr-lodge2', 'lr-lodge3'], keepers: ['lr-keepers', 'lr-keepers2', 'lr-keepers3'],
  mine: ['lr-mine', 'lr-mine2', 'lr-mine3'],
  fishery: ['lr-fishhut', 'lr-smokehouse', 'lr-wharf'],
  pasture: ['lr-fold', 'lr-pasture', 'lr-dairy'],
  well: ['lr-well'],
};
// stand-ins until the painted mine comes: the quarry's pieces, grayed
const MINE_STANDIN = ['lr-quarry', 'lr-quarry2', 'lr-quarry3'];
const STAND_IN = {};
function paintedBuilding(c, kind, level, px, py, m) {
  let n = BART[kind] && BART[kind][level];
  if (kind === 'mine' && !art(n)) { const g = greyed(MINE_STANDIN[level], false); if (g) { const w = TILE * [1.2, 1.3, 1.4][level], h = w * g.height / g.width; c.drawImage(g, px + TILE / 2 - w / 2, py + TILE + 3 - h, w, h); return true; } n = null; }
  if (!n || kind === 'field') return false;
  const sz = G.sizeOf(kind);
  const w = kind === 'keep' ? TILE * 2.15 : kind === 'well' ? TILE * 0.78 : kind === 'wall' ? TILE * 1.34 : kind === 'stakes' ? TILE * 1.2 : kind === 'archers' ? TILE * [1.1, 1.2, 1.25][level] : TILE * [1.2, 1.3, 1.4][level];
  const ok = pieceW(c, n, px + TILE * sz / 2, py + TILE * sz + 3, w, m);
  if (ok && STAND_IN[kind]) piece(c, STAND_IN[kind], px + TILE * 0.82, py + TILE * 0.98, TILE * 0.62, m);
  return ok;
}
const heroImg = (h) => {
  if (NO_ART.has(h)) { const d = el('span', 'hpt none', G.HEROES[h].name.split(' ').pop()[0]); d.setAttribute('aria-label', G.HEROES[h].name); return d; }
  const im = document.createElement('img'); im.src = `art/pt-${h}.webp`; im.alt = G.HEROES[h].name; im.className = 'hpt'; return im;
};

// A building drawn small, for the build menu.
// Each icon is drawn once into one shared canvas and kept as a picture, because the menus are drawn
// again several times a second while the game runs, and a new canvas each time used up memory.
const ICONS = new Map();
let iconCv = null;
function iconFor(kind, level = 0) {
  const m = month(), winter = m === 9 || m === 10;
  const n = BART[kind] && BART[kind][level];
  const key = `${kind}|${level}|${winter ? 1 : 0}|${n && art(n) ? 1 : 0}|${art('lr-farm') ? 1 : 0}`;
  let url = kind === 'field' && level === 0 && art('ic-field') ? 'art/ic-field.webp' : ICONS.get(key);
  if (!url) { url = drawIcon(kind, level, m); ICONS.set(key, url); }
  const im = document.createElement('img'); im.src = url; im.alt = ''; im.width = 46; im.height = 40; im.className = 'ic';
  return im;
}
function drawIcon(kind, level, m) {
  const s = Math.min(3, window.devicePixelRatio || 1);
  if (!iconCv) iconCv = document.createElement('canvas');
  const c = iconCv;
  c.width = 46 * s; c.height = 40 * s;
  const x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
  x.scale(s, s);
  const z = 40 / (TILE * (G.sizeOf(kind)));
  x.translate(3, 0); x.scale(z, z);
  if (kind === 'woodcut' && !art('lr-woodcut')) drawTile(x, 0, 0, 'grass', m);
  drawBuilding(x, kind, level, 0, 0, m);
  if (kind === 'field' && level > 0) pieceW(x, BART.field[level], TILE * 0.5, TILE * 0.95, TILE * 0.9, m);
  return c.toDataURL('image/png');
}

// ---------- the top bar ----------
const last = {};
function setChip(id, val, extra, cls) {
  const c = $(id);
  const b = c.querySelector('b'), sm = c.querySelector('small');
  const v = fmt(val);
  if (last[id] !== undefined && last[id] !== v) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  last[id] = v;
  b.textContent = v;
  if (sm) sm.textContent = extra || '';
  c.className = 'chip' + (cls ? ' ' + cls : '');
}
function hud() {
  lordUi(); needUi();
  if (!S) return;
  panel();
  $('month').textContent = G.MONTHS[month()];
  $('dayline').textContent = `day ${G.dayOfMonth(S)} · year ${S.year}`;
  const cap = G.store(S), beds = G.beds(S);
  const f = G.foodLasts(S);
  const cc = G.chest(S);
  setChip('c-crowns', S.crowns, '', S.crowns >= cc ? 'warn' : '');
  setChip('c-stone', S.stone, S.ore || S.buildings.some((b) => b.kind === 'mine') ? fmt(S.ore || 0) : '');
  setChip('c-grain', S.grain, '/' + fmt(cap), S.grain <= 0 ? 'bad' : !f.enough && G.weeksOfFood(S) < 6 ? 'warn' : S.grain >= cap ? 'warn' : '');
  setChip('c-timber', S.timber);
  setChip('c-people', S.people, '/' + beds, S.people >= beds ? 'warn' : '');
  setChip('c-mood', S.mood, '%', S.mood < 30 ? 'bad' : S.mood < 45 ? 'warn' : '');
  const fc = $('forecast');
  if (f.enough) { fc.textContent = winter() ? 'Grain feeds everyone to next Longlight. Folk eat more in winter.' : 'Grain feeds everyone to next Longlight.'; fc.className = ''; }
  else {
    const d = f.dayOut % G.DAYS_PER_YEAR;
    const mo = G.MONTHS[Math.floor(d / G.DAYS_PER_MONTH)];
    fc.textContent = f.weeks <= 1 ? 'The stores are nearly empty.' : `At this rate the grain runs out in ${mo}, in ${f.weeks} weeks.`;
    fc.className = f.weeks < 8 ? 'bad' : '';
  }
}

// ---------- happenings ----------
function toast(text, kind, hero) {
  const box = $('toasts');
  const t = el('div', 'toast ' + (kind || ''));
  if (hero) { t.append(heroImg(hero)); t.append(el('span', null, text)); } else t.textContent = text;
  box.append(t);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 700); }, 4200);
}
function readLog() {
  if (!S) return;
  const L = S.log;
  // the log is trimmed to its last 40, so track by a running count
  const total = (S.logCount || 0);
  let best = null, spoken = null;
  for (let i = Math.max(0, L.length - (total - seenLog)); i < L.length; i++) if (i >= 0) {
    if (battlePending() && ['victory', 'defeat', 'eyrie', 'coin'].includes(L[i].sfx) && /drove|brought|led|beaten|broke|eyrie|golems|wolves|Pike and Galley/.test(L[i].text)) { heldToasts.push(L[i]); continue; }
    toast(L[i].text, L[i].kind, L[i].hero);
    if (L[i].sfx && (!best || SFX_RANK.indexOf(L[i].sfx) < SFX_RANK.indexOf(best))) best = L[i].sfx;
    if (L[i].voice) spoken = L[i].voice;
  }
  seenLog = total;
  // one sound for the batch, the weightiest; a hero's line is heard when no card holds the screen
  if (best) Snd.play(best);
  if (spoken && !cardOpen && !Snd.speaking()) Snd.voice(spoken);
}
// When several things happen at once, the first of these that happened is heard.
const SFX_RANK = ['lost', 'won', 'title', 'eyrie', 'raid', 'alarm', 'defeat', 'victory', 'herocame', 'harvest', 'feast', 'wither', 'winter', 'season', 'horn', 'muster', 'settlers', 'built', 'coin', 'creak', 'sad'];
// Count log entries as they are added (the sim pushes to S.log).
function watchLog() {
  const push = S.log.push.bind(S.log);
  S.logCount = S.logCount || S.log.length;
  seenLog = S.logCount;
  S.log.push = (...a) => { S.logCount = (S.logCount || 0) + a.length; return push(...a); };
}

// ---------- the menu beside a tile ----------
const pop = $('pop');
let popFor = null; // {x, y}
function closePop() { pop.hidden = true; popFor = null; popUnit = null; popPin = null; camGoal = null; sel = null; demolishArm = 0; dirty = true; document.body.classList.remove('popped'); }
function header(title, lv) {
  const h = el('div', 'ph');
  const x = el('button', 'x'); x.setAttribute('aria-label', 'Close'); x.addEventListener('click', closePop);
  h.append(x, el('h3', null, title));
  if (lv) h.append(el('span', 'lv', lv));
  return h;
}
// Costs and gains as a row of signed amounts with their icons: red for what goes, green for what comes.
const DELTA_ICO = { timber: 'timber', stone: 'stone', grain: 'grain', mood: 'mood', people: 'people' };
function deltaLine(list) {
  const d = el('span', 'cost delta');
  if (!list.length) { d.append(el('span', 'even', 'Nothing gained or lost')); return d; }
  for (const [k, n] of list) {
    const sp = el('span', n < 0 ? 'minus' : n > 0 ? 'plus' : 'word');
    if (k === 'crowns') { const im = document.createElement('img'); im.src = 'art/ic-crown.webp'; im.alt = ''; sp.append(im, ` ${n > 0 ? '+' : '\u2212'}${Math.abs(n)}`); }
    else if (k === 'ore') sp.append(oreIcon(), ` ${n > 0 ? '+' : '\u2212'}${Math.abs(n)}`);
    else if (DELTA_ICO[k]) sp.append(el('i', 'ico ' + DELTA_ICO[k]), ` ${n > 0 ? '+' : '\u2212'}${Math.abs(n)}`);
    else sp.append(k);
    sp.title = G.effectsText([[k, n]]);
    d.append(sp);
  }
  return d;
}
function costLine(cost, short) {
  const d = el('span', 'cost');
  const c = el('span', short && S.crowns < cost.crowns ? 'short' : null);
  const im = document.createElement('img'); im.src = 'art/ic-crown.webp'; im.alt = 'crowns';
  c.append(im, ' ' + cost.crowns);
  d.append(c);
  if (cost.timber) { const t = el('span', short && S.timber < cost.timber ? 'short' : null); t.append(el('i', 'ico timber'), ' ' + cost.timber); d.append(t); }
  if (cost.stone) { const t = el('span', short && S.stone < cost.stone ? 'short' : null); t.append(el('i', 'ico stone'), ' ' + cost.stone); d.append(t); }
  if (cost.ore) { const t = el('span', short && (S.ore || 0) < cost.ore ? 'short' : null); t.append(oreIcon(), ' ' + cost.ore); d.append(t); }
  return d;
}
function oreIcon() {
  if (art('ic-ore')) { const im = document.createElement('img'); im.src = `art/${'ic-ore'}.webp`; im.alt = 'ore'; return im; }
  return el('i', 'ico ore');
}
function stat(label, value) { const s = el('div', 'stat'); s.append(el('span', null, label), el('b', null, value)); return s; }

// One-line labels shrink a little to fit their box rather than wrap or cut, whatever the phone's fonts.
const FIT = '#card.tourney .tbout b, .seg button, .opt .on, .stat b, .trow .tt b, .pair .big, .acts > button, #card .road b, .ph h3, .tchip span, .bb.sm';
function fitText(root) {
  for (const e of root.querySelectorAll(FIT)) {
    e.style.fontSize = '';
    const cs = getComputedStyle(e); if (cs.display === 'none') continue;
    let f = parseFloat(cs.fontSize); const min = f * 0.72;
    while (f > min && e.scrollWidth > e.clientWidth) { f -= 0.5; e.style.fontSize = f + 'px'; }
  }
  // a cost line inside a button gets smaller until it sits inside the button
  for (const e of root.querySelectorAll('button .cost')) {
    e.style.fontSize = ''; const bt = e.closest('button'); if (!bt) continue;
    let f = parseFloat(getComputedStyle(e).fontSize); const min = f * 0.7, room = () => bt.clientWidth - 12;
    while (f > min && e.getBoundingClientRect().width > room()) { f -= 0.5; e.style.fontSize = f + 'px'; e.style.gap = Math.max(4, f * 0.55) + 'px'; }
  }
  // text that wraps inside a box of fixed height gets smaller until all of it shows
  for (const e of root.querySelectorAll(FITH)) {
    e.style.fontSize = '';
    const cs = getComputedStyle(e); if (cs.display === 'none') continue;
    let f = parseFloat(cs.fontSize); const min = f * 0.7;
    while (f > min && (e.scrollHeight > e.clientHeight + 0.5 || e.scrollWidth > e.clientWidth + 0.5)) { f -= 0.5; e.style.fontSize = f + 'px'; }
  }
}
const FITH = '.hstrip .ht span, .hstrip .ht q, .stat span, #pop .why, #pop .blurb, .kinline';
function showPop(cls, nodes) {
  if (pop.className !== cls) popPin = null;
  pop.className = cls;
  pop.replaceChildren(...nodes);
  pop.hidden = false;
  fitText(pop);
  document.body.classList.add('popped');
  placePop();
}
// Where the thing a dialog belongs to sits on screen: { l, r, t, b, wx, wy } (wx, wy its foot on the ground).
function targetBox() {
  const u = popUnit && unitOf(popUnit);
  if (u) {
    const fixed = popUnit.type === 'eyrie' || popUnit.type === 'hold' || popUnit.type === 'star' || popUnit.type === 'tower';
    const wp = popUnit.type === 'folk' ? WALK.get(u.id) : null;
    if (popUnit.type === 'folk' && !wp) return null;
    const [wx, wy] = wp || (fixed ? [(u.x + 0.5) * TILE, (u.y + 1) * TILE - 4] : popUnit.type === 'band' ? bandXY(u) : lerp(u));
    const p = proj(wx, wy); if (!p) return null;
    const h = (fixed ? 56 : 44) * p[2];
    return { l: p[0] - 24 * p[2], r: p[0] + 24 * p[2], t: p[1] - h, b: p[1] + 4 * p[2], wx, wy };
  }
  if (!popFor) return null;
  const b = G.buildingAt(S, popFor.x, popFor.y);
  const n = b ? G.sizeOf(b.kind) : 1, tx = b ? b.x : popFor.x, ty = b ? b.y : popFor.y;
  const q = corners(tx * TILE, ty * TILE, (tx + n) * TILE, (ty + n) * TILE);
  if (!q) return null;
  const l = Math.min(q[0][0], q[3][0]), r = Math.max(q[1][0], q[2][0]), bt = q[3][1];
  const t = b && b.kind !== 'field' ? bt - n * TILE * 1.05 * q[3][2] : q[0][1];
  return { l, r, t, b: bt, wx: (tx + n / 2) * TILE, wy: (ty + n) * TILE };
}
const overlaps = (a, b, m = 6) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;
let popPin = null; // a dialog with no room beside its plot stays put, and the land moves out from under it
let camGoal = null;
function placePop() {
  if (pop.hidden || (!popFor && !popUnit) || !S) return;
  const pw = pop.offsetWidth || 272, ph = pop.offsetHeight || 300;
  const top = topBand() + 4, bottom = short() || side ? H - 6 : H - botBand();
  const VW = viewW();
  const set = (x, y) => { pop.style.left = Math.round(x) + 'px'; pop.style.top = Math.round(y) + 'px'; };
  if (popPin) { set(popPin.x, popPin.y); return; }
  if (camGoal && camGoal.then) { set(clamp(VW / 2 - pw / 2, 6, VW - pw - 6), top); return; }
  const tb = targetBox();
  const landTop0 = Math.max(top, horizon() + 30), landBot0 = (short() || side ? H : H - botBand()) - 8;
  if (!tb || tb.b > landBot0 || tb.t < landTop0 - 20 || tb.r < 6 || tb.l > VW - 6) {
    // first bring it into view, then find the dialog a place (when the land stops moving)
    if (!(drag && drag.moved) && !camGoal) {
      const fp = popUnit && unitOf(popUnit);
      const wx = tb ? tb.wx : fp ? fp.x * TILE : (popFor.x + 0.5) * TILE, wy = tb ? tb.wy : fp ? fp.y * TILE : (popFor.y + 1) * TILE;
      const [gx, gy] = toWorld(VW / 2, (landTop0 + landBot0) / 2 + 40);
      camGoal = { x: cam.x + (wx - gx), y: cam.y + (wy - gy), then: true };
    }
    if (camGoal && camGoal.then) { set(clamp(VW / 2 - pw / 2, 6, VW - pw - 6), top); return; }
    if (!tb) { pop.style.left = '-9999px'; return; }
  }
  // beside the plot, if it fits on the land
  const yb = clamp((tb.t + tb.b) / 2 - ph / 2, top, Math.max(top, bottom - ph));
  for (const x of [tb.r + 12, tb.l - 12 - pw]) {
    if (x < 6 || x + pw > VW - 6) continue;
    if (!overlaps({ l: x, r: x + pw, t: yb, b: yb + ph }, tb)) { set(x, yb); return; }
  }
  // otherwise pin it where it leaves the most open land, and move the land so the plot shows there
  const W2 = side ? W : VW; // on wide screens the dialog may cover the side panel instead of the land
  const cands = [
    { x: W2 - pw - 6, y: clamp(top, top, bottom - ph) }, // right edge
    { x: 6, y: clamp(top, top, bottom - ph) }, // left edge
    { x: clamp(VW / 2 - pw / 2, 6, VW - pw - 6), y: top }, // top
    { x: clamp(VW / 2 - pw / 2, 6, VW - pw - 6), y: Math.max(top, bottom - ph) }, // bottom
  ];
  const landTop = Math.max(top, horizon() + 30), landBot = (short() || side ? H : H - botBand()) - 8;
  let best = null;
  for (const c of cands) {
    const rects = [
      { l: 6, r: Math.min(VW, c.x) - 8, t: landTop, b: landBot }, // left of it
      { l: Math.max(0, c.x + pw) + 8, r: VW - 6, t: landTop, b: landBot }, // right of it
      { l: 6, r: VW - 6, t: landTop, b: c.y - 8 }, // above it
      { l: 6, r: VW - 6, t: c.y + ph + 8, b: landBot }, // below it
    ];
    for (const r of rects) {
      const w = r.r - r.l, h = r.b - r.t;
      if (w < (tb.r - tb.l) + 10 || h < (tb.b - tb.t) + 10) continue;
      const score = Math.min(w, 400) * Math.min(h, 400);
      if (!best || score > best.score) best = { c, r, score };
    }
  }
  if (!best) { set(cands[2].x, cands[2].y); return; }
  popPin = { x: best.c.x, y: best.c.y, tries: 0 };
  set(popPin.x, popPin.y);
  aimAt(tb, best.r);
}
// Move the land so the plot's box sits inside the open rectangle r.
function aimAt(tb, r) {
  if (popPin) popPin.r = r;
  if (tb.l >= r.l && tb.r <= r.r && tb.t >= r.t && tb.b <= r.b) return;
  if (drag && drag.moved) return;
  // the plot's foot goes a little below the middle of the open land, so the building above it shows too
  const dx = (r.l + r.r) / 2, dy = r.b - 6;
  const [gx, gy] = toWorld(dx, dy);
  camGoal = { x: cam.x + (tb.wx - gx), y: cam.y + (tb.wy - gy) };
}

function openPop(x, y) {
  const ob = S && G.buildingAt(S, x, y); if (ob) Snd.select(ob.kind, ob.level || 0); else Snd.play('tap');
  popFor = { x, y }; sel = { x, y }; popUnit = null; popPin = null; dirty = true;
  renderPop();
}
const unitOf = (u) => (u.type === 'star' ? (S.star && S.star.id === u.id ? S.star : null) : u.type === 'folk' ? (S.folk || []).find((p) => p.id === u.id) : u.type === 'band' ? S.bands.find((b) => b.id === u.id) : u.type === 'foe' ? S.foes.find((f) => f.id === u.id) : u.type === 'tower' ? (S.towers || []).find((t) => t.id === u.id) : u.type === 'hold' ? (S.holds || []).find((h) => h.id === u.id) : S.eyries.find((e) => e.id === u.id));
function openUnit(type, id) { popUnit = { type, id }; popFor = null; sel = null; popPin = null; dirty = true; renderPop(); }
function renderPop() {
  if (popUnit && S) {
    const u = unitOf(popUnit);
    if (!u) { closePop(); return; }
    return popUnit.type === 'star' ? starPop(u) : popUnit.type === 'folk' ? folkPop(u) : popUnit.type === 'band' ? bandPop(u) : popUnit.type === 'foe' ? foePop(u) : popUnit.type === 'hold' ? holdPop(u) : popUnit.type === 'tower' ? towerPop(u) : eyriePop(u);
  }
  if (!popFor || !S) return;
  const { x, y } = popFor;
  const b = G.buildingAt(S, x, y);
  if (b && b.kind === 'keep') return keepPop(b);
  if (b) return buildingPop(b);
  const t = G.tileAt(S, x, y);
  const canSome = G.BUILD_ORDER.some((k) => G.BUILDINGS[k].on.includes(t));
  if (canSome && G.inReach(S, x, y)) return buildPop(x, y);
  return landPop(x, y, t);
}

function whatItDoes(kind, L) {
  return kind === 'field' ? `${L.grain} grain a week at harvest` : kind === 'cottage' ? `${L.beds} beds` : kind === 'granary' ? `Holds ${L.store} grain`
    : kind === 'woodcut' ? `${L.timber} timber a week` : kind === 'quarry' ? `${L.stone} stone a week` : kind === 'counting' ? `Holds ${fmt(L.chest)} crowns more`
    : kind === 'market' ? `Tithe up by ${Math.round(L.trade * 100)} in 100` : kind === 'mine' ? `${L.ore} ore a week` : kind === 'fishery' ? `${L.fish} fish a week` : kind === 'pasture' ? `${L.milk} milk, ${L.wool} wool a week`
    : kind === 'forge' ? `Tools: ${Math.round(L.tools * 100)} in 100 more from fields, woodcutters and quarries` : kind === 'dock' ? `${L.sea} crowns a week from trade`
    : kind === 'roofs' ? `The Reach reaches ${L.watch} further` : kind === 'hall' ? `Folk gladder by ${L.song}; settlers come faster`
    : kind === 'lodge' ? `Timber up by ${Math.round(L.woods * 100)} in 100, ${L.hunt} grain of game a week, bands stronger in forest`
    : kind === 'keepers' ? `Bands heal faster, gray wanderers brought back, the Wither held off`
    : G.BUILDINGS[kind] && G.BUILDINGS[kind].train ? `${trainWho(kind)} fight ${Math.round(L.drill * 100)} in 100 harder and train ${Math.round(L.drill * 16)} ${Math.round(L.drill * 16) === 1 ? 'day' : 'days'} faster` : '';
}
function shortWhat(kind, L) {
  return kind === 'field' ? `Harvest: ${L.grain} a week` : kind === 'cottage' ? `${L.beds} beds` : kind === 'granary' ? `Holds ${L.store}`
    : kind === 'woodcut' ? `${L.timber} timber a week` : kind === 'quarry' ? `${L.stone} stone a week` : kind === 'mine' ? `${L.ore} ore a week` : kind === 'fishery' ? `${L.fish} fish a week` : kind === 'pasture' ? `${L.milk} milk, ${L.wool} wool a week` : kind === 'counting' ? `Holds ${L.chest} more`
    : kind === 'market' ? 'More tithe' : kind === 'wall' ? 'Stops foes on foot' : kind === 'stakes' ? 'Slows foes on foot' : kind === 'archers' ? 'Shoots any foe' : G.BUILDINGS[kind].train ? TRAIN_SHORT[kind] : G.BUILDINGS[kind].quarter ? `${G.HEROES[G.BUILDINGS[kind].hero].name} settles here` : '';
}
let buildTab = 'b';
let buildArm = null; // after a wall or stakes, more taps keep building them
function buildPop(x, y) {
  const tabs = el('div', 'seg tabs');
  const settled = G.quartersSettled(S);
  for (const [k, name] of [['b', 'Town'], ['q', `Quarters ${settled}/${G.QUARTER_MAX}`], ['t', 'Training'], ['d', 'Defense']]) {
    const t = el('button', buildTab === k ? 'on' : null, name);
    t.addEventListener('click', () => { buildTab = k; renderPop(); });
    tabs.append(t);
  }
  const quarters = buildTab === 'q', training = buildTab === 't', defense = buildTab === 'd';
  const grid = el('div', quarters || training || defense ? 'opts q' : 'opts');
  for (const kind of quarters ? G.QUARTER_ORDER : training ? G.TRAIN_ORDER : defense ? G.DEFENSE_ORDER : G.BUILD_ORDER) {
    const def = G.BUILDINGS[kind], L = def.levels[0];
    const why = G.whyNot(S, kind, x, y);
    const afford = G.canAfford(S, L.cost);
    const o = el('button', 'opt');
    o.append(quarters ? heroImg(def.hero) : iconFor(kind), el('span', 'on', quarters ? def.name : TILE_NAME[kind] || def.name), costLine(L.cost, true));
    o.title = def.name;
    let note = why;
    if (!note && !afford) {
      const nc = L.cost.crowns - S.crowns, nt = L.cost.timber - S.timber;
      note = nc > 0 ? `Needs ${Math.ceil(nc)} more crowns.` : nt > 0 ? `Needs ${Math.ceil(nt)} more timber.` : `Needs ${Math.ceil((L.cost.stone || 0) - S.stone)} more stone.`;
    }
    if (!note) note = shortWhat(kind, L);
    const kin = !why && G.KIN[kind] ? G.kinAt(S, kind, x, y) : null;
    if (kin && kin.v > 0) { o.append(el('span', 'kinb', `+${Math.round(kin.v * 100)}`)); o.title = `${def.name}: +${Math.round(kin.v * 100)} in 100 ${G.KIN_WHAT[kind]} from its neighbors here`; }
    const w = el('span', 'why', note);
    if (!why && afford) w.style.color = '#4a3a26';
    o.append(w);
    o.disabled = !!why || !afford;
    o.addEventListener('click', () => {
      const nb = G.build(S, kind, x, y);
      if (!nb) return;
      Snd.play('build');
      const kv = G.KIN[kind] ? G.kinAt(S, kind, x, y, nb).v : 0;
      toast(def.quarter ? `Work begins on the ${def.name.toLowerCase()}. ${G.HEROES[def.hero].name} comes when it is done.` : `Work begins on a ${def.name.toLowerCase()}.${kv > 0 ? ` Its neighbors add ${Math.round(kv * 100)} in 100 ${G.KIN_WHAT[kind]}.` : ''}`, 'info');
      save(); dirty = true; hud(); renderPop(); guideTick();
      if (kind === 'wall' || kind === 'stakes') { buildArm = kind; closePop(); status(`Tap more ground to keep building ${kind === 'wall' ? 'the palisade' : 'stakes'}. Tap anything else to stop.`); }
    });
    grid.append(o);
  }
  const body = el('div', 'body');
  body.append(tabs, grid);
  showPop('build', [header('Build here', G.TERRAIN[G.tileAt(S, x, y)].name), body]);
}

// What a building's neighbors add, or which neighbor would help (drafts).
const kinName = (k, n) => { const nm = (TILE_NAME[k] || G.BUILDINGS[k].name).toLowerCase(); return n > 1 ? `${n} ${nm.endsWith('s') ? nm : nm.replace(/y$/, 'ie') + 's'}` : `the ${nm.replace(/s$/, '')}`; };
function kinLine(b) {
  const rules = G.KIN[b.kind]; if (!rules) return null;
  const k = G.kinAt(S, b.kind, b.x, b.y, b), what = G.KIN_WHAT[b.kind];
  const d = el('div', 'kinline');
  if (k.v > 0) d.append(el('b', null, `+${Math.round(k.v * 100)} in 100 ${what}`), el('span', null, ` from ${k.parts.map((p) => kinName(p.kind, p.n)).join(' and ')} beside it`));
  else { const [nk, per] = rules[0]; d.classList.add('hint'); d.append(el('span', null, `A ${(TILE_NAME[nk] || G.BUILDINGS[nk].name).toLowerCase().replace(/s$/, '')} beside it adds `), el('b', null, `${Math.round(per * 100)} in 100 ${what}`)); }
  return d;
}
function buildingPop(b) {
  const def = G.BUILDINGS[b.kind], L = def.levels[b.level], next = def.levels[b.level + 1];
  const busy = b.work > 0;
  const live = busy && b.level > 0 ? def.levels[b.level - 1] : busy ? null : L;
  const st = G.staffing(S);
  const stats = el('div', 'stats');
  const crew = live && live.jobs ? `${Math.round(live.jobs * st)} of ${live.jobs}` : null;
  if (def.defense) {
    if (b.kind === 'wall') { const full = G.wallHold(b), hold = b.breached ? 0 : b.hold == null ? full : Math.round(b.hold); stats.append(stat('Holds', b.breached ? 'Broken through' : `${hold} of ${full}`), stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `Holds ${next.hold}` : `Holds ${L.hold}`)); }
    else if (b.kind === 'archers') { const l = live || L; stats.append(stat('Shots a day', String(l.shots)), stat('Range', `${l.range} tiles`)); stats.append(stat(next ? `As ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `${next.shots} shots, ${next.range} tiles` : `${L.shots} shots`), stat('Upkeep', `${(live || L).upkeep} a week`)); }
    else stats.append(stat('Foes on foot', 'Half pace'), stat('Augers', 'Fly over'));
  } else if (b.kind === 'field') {
    stats.append(stat('Workers', crew || 'None yet'), stat('At harvest', live ? `${Math.round(live.grain * st)} a week` : 'Not planted'));
    const m = month();
    const now = G.HARVEST_MONTHS.includes(m) ? 'Harvest' : G.EARLY_MONTHS.includes(m) ? 'Early crops' : m < 2 ? 'Planting' : m >= 9 ? 'Under snow' : 'Stubble';
    stats.append(stat('Now', now), stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `${next.grain} a week` : `${L.grain} a week`));
  } else if (b.kind === 'cottage') {
    stats.append(stat('Beds', live ? String(live.beds) : 'None yet'), stat('Folk in the Reach', `${S.people} of ${G.beds(S)}`));
    stats.append(stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `${next.beds} beds` : `${L.beds} beds`), stat('Settlers', S.people >= G.beds(S) ? 'Need beds' : 'Welcome'));
  } else if (b.kind === 'granary') {
    stats.append(stat('Holds', live ? `${live.store} grain` : 'Nothing yet'), stat('Workers', crew || 'None yet'));
    stats.append(stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `${next.store} grain` : `${L.store} grain`), stat('Stores', `${fmt(S.grain)} of ${fmt(G.store(S))}`));
  } else if (b.kind === 'woodcut') {
    stats.append(stat('Workers', crew || 'None yet'), stat('Timber', live ? `${Math.round(live.timber * st * (winter() ? 0.5 : 1))} a week` : 'None yet'));
    stats.append(stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `${next.timber} a week` : `${L.timber} a week`), stat('In winter', 'Half as much'));
  }
  else if (b.kind === 'quarry') {
    stats.append(stat('Workers', crew || 'None yet'), stat('Stone', live ? `${Math.round(live.stone * st * (winter() ? 0.5 : 1) * G.fitness(b))} a week` : 'None yet'));
    stats.append(stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `${next.stone} a week` : `${L.stone} a week`), stat('Upkeep', live && live.upkeep ? `${live.upkeep} crown a week` : 'None'));
  } else if (b.kind === 'counting') {
    stats.append(stat('Holds', live ? `${fmt(live.chest)} crowns` : 'Nothing yet'), stat('Chest', `${fmt(S.crowns)} of ${fmt(G.chest(S))}`));
    stats.append(stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `${fmt(next.chest)} crowns` : `${fmt(L.chest)} crowns`), stat('Upkeep', live && live.upkeep ? `${live.upkeep} a week` : 'None'));
  } else if (b.kind === 'market') {
    stats.append(stat('Tithe', live ? `Up ${Math.round(live.trade * 100 * G.fitness(b))} in 100` : 'Not open yet'), stat('Folk', live ? `Gladder by ${live.mood}` : 'Not open yet'));
    stats.append(stat(next ? `As a ${next.name.toLowerCase()}` : 'Fully upgraded', next ? `Up ${Math.round(next.trade * 100)} in 100` : `Up ${Math.round(L.trade * 100)} in 100`), stat('Upkeep', live && live.upkeep ? `${live.upkeep} a week` : 'None'));
  }
  else if (def.quarter) {
    const nowTxt = (l) => b.kind === 'forge' ? `+${Math.round(l.tools * 100)} in 100` : b.kind === 'dock' ? `${l.sea} a week` : b.kind === 'roofs' ? `+${l.watch} tiles`
      : b.kind === 'lodge' ? `+${Math.round(l.woods * 100)} in 100` : b.kind === 'keepers' ? `+${l.heal} a day` : `Gladder by ${l.song}`;
    const what = b.kind === 'forge' ? 'Tools' : b.kind === 'dock' ? 'Trade' : b.kind === 'roofs' ? 'Reach' : b.kind === 'lodge' ? 'Timber' : b.kind === 'keepers' ? 'Bands heal' : 'Song';
    stats.append(stat(what, live ? nowTxt(live) : 'Not yet'), stat(next ? `As ${next.name.toLowerCase()}` : 'Fully upgraded', next ? nowTxt(next) : nowTxt(L)));
    stats.append(stat('Workers', crew || 'None yet'), stat('Upkeep', live && live.upkeep ? `${live.upkeep} a week` : 'None'));
  }
  const body = el('div', 'body');
  if (def.quarter) {
    const h = def.hero, H = G.HEROES[h];
    const strip = el('div', 'hstrip');
    const tx = el('div', 'ht');
    tx.append(el('b', null, H.name), el('span', null, S.heroes[h] ? H.role : b.work > 0 ? 'Comes once it is built' : 'On the road to the Reach'));
    const q = el('q', null, S.heroes[h] ? (b.level > 0 && !busy ? H.up[b.level - 1] : H.arrive) : def.blurb);
    tx.append(q);
    strip.append(heroImg(h), tx);
    body.append(strip);
  }
  body.append(stats);
  { const kl = kinLine(b); if (kl) body.append(kl); }
  if (b.fire > 0) body.append(el('p', 'blurb warnb', `On fire! Without a bucket line it burns out in ${b.fire} day${b.fire > 1 ? 's' : ''}.`));
  else if (b.burnt) body.append(el('p', 'blurb warnb', `Burnt out (${Math.round(b.cond)} in 100). It works again as it mends.`));
  else if (b.flood > 0) body.append(el('p', 'blurb', `Under floodwater for ${b.flood} more day${b.flood > 1 ? 's' : ''}. The silt will feed it this year.`));
  else if (def.quarter) { /* the hero's strip says what it is */ }
  else if (!busy && b.cond < 100 && live && live.upkeep) {
    body.append(el('p', 'blurb warnb', b.cond <= 0 ? 'In disrepair: it does nothing until upkeep is paid again.' : b.cond < 50 ? `Worn (${Math.round(b.cond)} in 100): it works at half until upkeep is paid.` : `Wearing (${Math.round(b.cond)} in 100). Paid upkeep mends it.`));
  } else if (busy) {
    const p = el('div', 'prog'); const i = el('i'); i.style.width = Math.round((1 - b.work / b.workTotal) * 100) + '%'; p.append(i);
    body.append(p, el('p', 'blurb', b.level ? `Work on the ${L.name.toLowerCase()} is under way. It still does its old job meanwhile.` : `Being built. ${def.blurb}`));
  } else body.append(el('p', 'blurb', L.upkeep ? `${def.blurb} Upkeep: ${L.upkeep} crown${L.upkeep > 1 ? 's' : ''} a week.` : def.blurb));
  const acts = el('div', 'acts');
  const up = el('button', 'gb');
  if (!next) { up.append('Fully upgraded'); up.disabled = true; }
  else {
    up.append(`Upgrade to ${next.name.toLowerCase()}`);
    const sm = el('small'); sm.append(costLine(next.cost, true)); up.append(sm);
    up.disabled = busy || !G.canAfford(S, next.cost);
    if (busy) { up.replaceChildren('Work under way'); }
  }
  if (b.fire > 0) {
    up.replaceChildren(`Send a bucket line`); const sm = el('small'); sm.append(costLine({ crowns: G.FIRE.fight, timber: 0 }, true)); up.append(sm);
    up.disabled = S.crowns < G.FIRE.fight;
    up.addEventListener('click', () => { if (G.fightFire(S, b)) { Snd.play('splash'); save(); dirty = true; hud(); renderPop(); } });
  } else if (b.kind === 'wall' && (b.breached || (b.hold != null && b.hold < G.wallHold(b)))) {
    up.replaceChildren(b.breached ? 'Mend the breach' : 'Mend the wall'); const sm = el('small'); sm.append(costLine(G.MEND_WALL, true)); up.append(sm);
    up.disabled = busy || !G.canAfford(S, G.MEND_WALL);
    up.addEventListener('click', () => { if (G.mendWall(S, b)) { Snd.play('build'); save(); dirty = true; hud(); renderPop(); } });
  } else up.addEventListener('click', () => { if (G.upgrade(S, b)) { Snd.play('upgrade'); setTimeout(guideTick, 50); toast(`Work begins on the ${next.name.toLowerCase()}.`, 'info'); save(); dirty = true; hud(); renderPop(); } });
  const de = el('button', 'bb', demolishArm === b.id && performance.now() < demolishAt ? 'Tap again' : 'Demolish');
  de.addEventListener('click', () => {
    if (demolishArm === b.id && performance.now() < demolishAt) {
      const r = G.refundOf(b);
      G.demolish(S, b); Snd.play('pulldown'); toast(`Demolished. ${r.crowns} crowns${r.timber ? ` and ${r.timber} timber` : ''} back.`, 'info');
      demolishArm = 0; save(); hud(); renderPop(); dirty = true;
    } else { demolishArm = b.id; demolishAt = performance.now() + 2500; renderPop(); setTimeout(() => { if (popFor) renderPop(); }, 2600); }
  });
  acts.append(up, de);
  body.append(acts);
  const lv = `Level ${b.level + 1} of ${def.levels.length}`;
  if (def.quarter && !busy && b.cond < 50) { const w = el('p', 'blurb warnb', b.cond <= 0 ? 'In disrepair: it does nothing until upkeep is paid.' : 'Worn: it works at half until upkeep is paid.'); body.insertBefore(w, acts); }
  showPop(def.quarter ? 'bld qtr' : 'bld', [header(L.name, busy && b.level === 0 ? 'Being built' : busy ? 'Upgrading' : lv), body]);
}

function keepPop() {
  const stats = el('div', 'stats');
  const lasts = G.foodLasts(S);
  stats.append(stat('Folk', `${S.people} of ${G.beds(S)} beds`), stat('Content', `${Math.round(S.mood)}%`));
  stats.append(stat('Idle hands', String(G.idle(S))), stat('Grain lasts', lasts.enough ? 'To Longlight' : `${lasts.weeks} weeks`));
  const body = el('div', 'body');
  body.append(stats, el('div', 'segl', 'Tithe each Restday'));
  const seg = el('div', 'seg');
  for (const k of Object.keys(G.TAX)) {
    const b = el('button', S.tax === k ? 'on' : null, G.TAX[k].name);
    b.addEventListener('click', () => { S.tax = k; save(); renderPop(); hud(); });
    seg.append(b);
  }
  const perWeek = Math.round(S.people * G.TAX[S.tax].perHead * (0.6 + S.mood / 250) * (1 + G.trade(S).trade));
  body.append(seg, el('p', 'blurb kb', `${G.TAX[S.tax].blurb} About ${perWeek} crowns a week; upkeep ${G.upkeepDue(S)}.`));
  const acts = el('div', 'acts');
  const fc = G.feastCost(S), why = G.feastWhyNot(S);
  const fb = el('button', 'gb');
  fb.append(S.feastWeeks > 0 ? 'Feasting' : 'Hold a feast');
  const sm = el('small'); sm.append(why && S.feastWeeks <= 0 ? why : costLine({ crowns: fc.crowns, timber: 0 }, true), why ? '' : ` \u00b7 ${fc.grain} grain`); fb.append(sm);
  fb.disabled = !!why;
  fb.addEventListener('click', () => { if (G.feast(S)) { readLog(); save(); hud(); renderPop(); dirty = true; } });
  const mwhy = G.musterWhyNot(S);
  const mb = el('button', 'gb', 'Muster');
  const ms = el('small'); ms.append(mwhy ? mwhy.replace(' in the Reach', '').replace(/\.$/, '') : `Choose who \u00b7 ${G.BAND.men} folk`); mb.append(ms);
  mb.disabled = !!mwhy;
  mb.addEventListener('click', () => showMuster());
  acts.append(fb, mb);
  body.append(acts);
  showPop('keep', [header('The keep', G.TITLES[S.title].name), body]);
}

const bandOrders = (b) => {
  if (b.train > 0) return `Training, ${b.train} days`;
  if (b.goal && b.goal.kind === 'eyrie') return 'To the eyrie';
  if (b.goal && b.goal.kind === 'hold') return 'To the old hold';
  if (b.goal && b.goal.kind === 'foe') { const f = S.foes.find((o) => o.id === b.goal.id); return f && f.kind === 'augers' ? 'Meeting the flock' : f && f.kind === 'wolves' ? 'After the wolves' : 'After the wanderers'; }
  if (b.tx != null) { const k = G.keepOf(S); return Math.hypot(b.tx - k.x - 1, b.ty - k.y - 2.2) < 0.5 ? 'Going home' : 'Marching'; }
  return 'Standing guard';
};
function bandPop(b) {
  const C = G.callingOf(b), R = G.rankOf(b);
  const stats = el('div', 'stats');
  stats.append(stat('Men', `${b.men} of ${G.BAND.men}`), stat('Strength', String(Math.round(G.bandPower(S, b)))));
  stats.append(stat('Health', `${Math.round(b.hp)} in 100`), stat('Orders', bandOrders(b)));
  const body = el('div', 'body');
  body.append(stats);
  body.append(el('p', 'blurb', sendArm === b.id ? 'Tap the land, a flock, wanderers, an eyrie or an old hold to send the band there.' : b.train > 0 ? `${C.name}, learning the spear at the keep. It can be sent once it is trained.` : `${C.blurb} Armed with ${G.gearOf(b, 'arms').name.toLowerCase()}.`));
  const acts = el('div', 'acts four');
  const gr = el('button', 'bb', 'Gear');
  gr.addEventListener('click', () => showGear(b.id));
  const go = el('button', 'gb', sendArm === b.id ? 'Choose a place' : 'Send');
  go.disabled = b.train > 0;
  go.addEventListener('click', () => { sendArm = sendArm === b.id ? 0 : b.id; renderPop(); status(sendArm ? `Tap where ${b.name} should go.` : ''); dirty = true; });
  const home = el('button', 'bb', 'Home');
  home.disabled = b.train > 0;
  home.addEventListener('click', () => { const k = G.keepOf(S); G.sendBand(S, b, k.x + 1, k.y + 2.2); Snd.play('march'); sendArm = 0; save(); renderPop(); });
  const de = el('button', 'bb', demolishArm === b.id ? 'Tap again' : 'Disband');
  de.addEventListener('click', () => {
    if (demolishArm === b.id && performance.now() < demolishAt) { G.disband(S, b); demolishArm = 0; sendArm = 0; readLog(); save(); hud(); closePop(); }
    else { demolishArm = b.id; demolishAt = performance.now() + 2500; renderPop(); setTimeout(() => { if (popUnit) renderPop(); }, 2600); }
  });
  acts.append(go, gr, home, de);
  body.append(acts);
  showPop('bld band', [header(b.name, `${C.name} \u00b7 ${R.name}`), body]);
}
// Every band, with where it is or what it is doing, against one target: send them one by one or all at once.
const BAND_DOT = (b) => BAND_COL[S.bands.indexOf(b) % 3];
function bandRows(T) {
  const wrap = el('div', 'brows');
  const going = (b) => b.goal && b.goal.kind === T.goal.kind && b.goal.id === T.goal.id;
  let together = 0, readyN = 0;
  for (const b of S.bands) {
    const r = el('div', 'brow');
    const dot = el('i', 'bdot'); dot.style.background = BAND_DOT(b);
    const nm = el('div', 'bn'); nm.append(el('b', null, b.name.replace(/^The /, '')), el('small', null, `${G.callingOf(b).name} \u00b7 ${b.men} men \u00b7 ${G.stanceOf(b).name.toLowerCase()}${b.hero ? ` \u00b7 ${G.HEROES[b.hero].name}` : ''}`));
    r.title = `${b.name}: ${G.gearOf(b, 'arms').name}, ${G.gearOf(b, 'armour').name.toLowerCase()}, ${G.gearOf(b, 'kit').name.toLowerCase()}; ${G.rankOf(b).name.toLowerCase()}, health ${Math.round(b.hp)}`;
    const pw = Math.round(G.bandPower(S, b, T.vs));
    const days = Math.max(1, Math.ceil(Math.hypot(T.x - b.x, T.y - b.y) / (G.BAND.speed * G.bandSpeed(b))));
    const st = b.train > 0 ? `Training ${b.train}d` : going(b) ? `On the way, ${days}d` : `${bandOrders(b)}, ${days}d`;
    const info = el('div', 'bi'); info.append(el('b', null, String(pw)), el('small', null, st));
    const go = el('button', 'bb sm', going(b) ? 'Going' : 'Send');
    go.disabled = b.train > 0 || going(b) || T.done;
    go.addEventListener('click', () => { if (sendTo(b, T)) { Snd.play('march'); save(); renderPop(); dirty = true; } });
    if (b.train <= 0) { together += pw; readyN++; }
    r.append(dot, nm, info, go); wrap.append(r);
  }
  if (!S.bands.length) wrap.append(el('p', 'blurb', `No bands yet. Muster one at the keep. ${G.musterWhyNot(S) || ''}`));
  return { wrap, together, readyN, going };
}
function sendTo(b, T) {
  const ok = G.sendBand(S, b, T.x, T.y, T.goal);
  if (ok) { guideState().sent = 1; toast(`${b.name} marches ${T.toward}.`, 'info'); }
  return ok;
}
function attackBody(T, stats) {
  const body = el('div', 'body');
  const R = bandRows(T);
  const cmp = el('p', 'cmp');
  if (T.noFight) cmp.textContent = T.done ? T.doneText : T.note;
  else if (!T.done && R.readyN) { const ok = R.together >= T.power; cmp.className = 'cmp ' + (ok ? 'ok' : 'no'); cmp.textContent = `Ready bands together: ${Math.round(R.together)} against ${Math.round(T.power)}${ok ? '' : '. Not enough yet.'}`; }
  else cmp.textContent = T.done ? T.doneText : T.note;
  body.append(stats, R.wrap, cmp);
  const acts = el('div', 'acts');
  const left = S.bands.filter((b) => b.train <= 0 && !R.going(b));
  const all = el('button', 'gb', T.done ? 'Broken' : left.length > 1 ? `Send all ${left.length}` : left.length ? `Send ${left[0].name}` : 'No band ready');
  all.disabled = T.done || !left.length;
  all.addEventListener('click', () => { let n = 0; for (const b of left) if (sendTo(b, T)) n++; if (n) { Snd.play('march'); save(); closePop(); } });
  acts.append(all); body.append(acts);
  return body;
}
function freeBand(x, y) {
  return S.bands.filter((b) => b.train <= 0).sort((a, b) => (a.goal ? 1 : 0) - (b.goal ? 1 : 0) || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
}
function foePop(f) {
  const F = G.FOES[f.kind];
  const k = G.keepOf(S);
  const tgt = f.target != null ? S.buildings.find((o) => o.id === f.target) || k : k;
  const days = Math.ceil(Math.hypot(tgt.x + 0.5 - f.x, tgt.y + 0.5 - f.y) / F.speed);
  const stats = el('div', 'stats');
  stats.append(stat('Number', String(f.n)), stat('Strength', String(Math.round(G.foePower(f)))));
  stats.append(stat('Heading for', tgt.kind === 'keep' ? 'The keep' : G.BUILDINGS[tgt.kind].levels[tgt.level].name), stat('Arrives', days <= 1 ? 'Tomorrow' : `In ${days} days`));
  void stats;
  const st2 = el('div', 'stats two');
  st2.append(stat(`${f.n} ${f.kind === 'augers' ? 'Augers' : f.kind === 'wolves' ? 'wolves' : 'wanderers'}`, `Strength ${Math.round(G.foePower(f))}`), stat(tgt.kind === 'keep' ? 'To the keep' : `To the ${G.BUILDINGS[tgt.kind].levels[tgt.level].name.toLowerCase()}`, days <= 1 ? 'Tomorrow' : `In ${days} days`));
  const T = { goal: { kind: 'foe', id: f.id }, vs: f.kind, x: f.x, y: f.y, power: G.foePower(f), toward: 'out', note: f.kind === 'processed' ? (G.bonus(S, 'song') > 0 || G.bonus(S, 'turn') > 0 ? 'Meet them and they can be brought back.' : 'A minstrels\u2019 hall or Keepers could bring them back.') : f.kind === 'wolves' ? 'Meet the pack before it reaches the flocks. Hunters are best.' : 'Meet the flock before it strikes.' };
  showPop('bld atk', [header(F.name, f.kind === 'augers' ? 'Raiders' : f.kind === 'wolves' ? 'Winter hunger' : 'The Processed'), attackBody(T, st2)]);
}
function eyriePop(e) {
  const st2 = el('div', 'stats two');
  st2.append(stat('Strength', e.cleared ? 'Broken' : String(G.eyriePower(S))), stat('Grows', e.cleared ? 'No more raids' : `By ${G.EYRIE.perYear} each year`));
  const T = { goal: { kind: 'eyrie', id: e.id }, vs: 'eyrie', x: e.x + 0.5, y: e.y + 1.1, power: G.eyriePower(S), toward: 'on the eyrie', done: e.cleared, doneText: 'The flock is scattered. No more raids from here.', note: 'Augers raid from here. Send bands together to break it.' };
  showPop('bld atk', [header('Auger eyrie', e.cleared ? 'Broken' : 'Raiders\u2019 nest'), attackBody(T, st2)]);
}
function starPop(st) {
  const st2 = el('div', 'stats two');
  st2.append(stat('Fallen', st.taken ? 'Taken home' : 'Still glinting'), stat('Star-iron', S.starUsed ? 'Forged' : S.starIron ? 'At the keep' : st.taken ? 'At the keep' : 'In the crater'));
  const T = { goal: { kind: 'star', id: st.id }, vs: null, x: st.x + 0.5, y: st.y + 1, power: 0, toward: 'to the crater', done: st.taken, doneText: 'The crater is empty now. A smithy row can forge the star-iron into blades for one band.', note: 'No foe here, only a long walk. Send any band to bring the star-iron home.', noFight: true };
  showPop('bld atk', [header('The fallen star', st.taken ? 'Empty crater' : 'Star-iron'), attackBody(T, st2)]);
}
function towerPop(t) {
  const st2 = el('div', 'stats two');
  st2.append(stat('Sees flocks', `${G.TOWER.see} tiles off`), stat(t.fixed ? 'Augers shot' : 'Its state', t.fixed ? String(t.shot || 0) : 'In ruins'));
  const body = el('div', 'body');
  const why = G.towerWhyNot(S, t);
  const p = el('p', 'cmp', t.fixed ? 'The watch shoots Augers that pass close, but never the gray wanderers. Folk sleep easier for it.'
    : why && why.startsWith('Outside') ? 'Grow the Reach out to it, then repair it to keep a watch here.' : 'Repair it to keep a watch. It sees flocks coming, shoots Augers that pass close, and gladdens folk.');
  body.append(st2, p);
  const acts = el('div', 'acts');
  if (!t.fixed) {
    const go = el('button', 'gb', why === 'Not enough in the stores.' ? 'Too dear' : why ? 'Out of reach' : 'Repair it');
    go.disabled = !!why;
    go.addEventListener('click', () => { if (G.repairTower(S, t)) { Snd.play('beacon'); save(); hud(); openUnit('tower', t.id); } });
    const cl = costLine(G.TOWER.cost, true); cl.classList.add('tcost');
    acts.append(cl, go);
  } else acts.append(el('button', 'gb', 'The watch is kept'));
  if (t.fixed) acts.lastChild.disabled = true;
  body.append(acts);
  showPop('bld tower', [header('Old watchtower', t.fixed ? 'The watch is kept' : 'In ruins'), body]);
}
function holdPop(h) {
  const st2 = el('div', 'stats two');
  st2.append(stat('Strength', h.cleared ? 'Broken' : String(G.holdPower(S))), stat('Its vault', h.cleared ? (G.RELICS[h.relic] ? G.RELICS[h.relic].name : 'Empty') : 'A relic and stone'));
  const T = { goal: { kind: 'hold', id: h.id }, vs: 'hold', x: h.x + 0.5, y: h.y + 1.1, power: G.holdPower(S), toward: 'on the old hold', done: h.cleared, doneText: 'The golems are rubble. Its stone went into the Reach.', note: 'Golems never leave it. Bands without iron arms fight them at half.' };
  showPop('bld atk', [header('Old hold', h.cleared ? 'Broken' : 'Stone golems'), attackBody(T, st2)]);
}
function landPop(x, y, t) {
  const body = el('div', 'body');
  const inside = G.inReach(S, x, y);
  body.append(el('p', 'blurb', inside ? G.TERRAIN[t].blurb : `${G.TERRAIN[t].blurb} This is outside the Reach, which grows as more folk settle.`));
  showPop('land', [header(G.TERRAIN[t].name), body]);
}

// ---------- input: drag to look around, pinch or wheel to zoom, tap to choose ----------
const pts = new Map();
let drag = null, pinch = null;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 1) { drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false }; camGoal = null; }
  else if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z };
    if (drag) drag.moved = true;
  }
});
cv.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size >= 2) {
    const [a, b] = [...pts.values()];
    cam.z = clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, pinch.d), 0.6, 1.8);
    clampCam(); dirty = true; placePop();
  } else if (drag) {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
    if (drag.moved) {
      // the ground under the finger follows it, measured at the spot the camera looks at
      if (topDown) { const k = topK(); cam.x = drag.cx - dx / k; cam.y = drag.cy - dy / k; }
      else { const k = focal() / BACK; cam.x = drag.cx - dx / k; cam.y = drag.cy - dy / (k * HIGH / BACK) * 0.55; }
      clampCam(); dirty = true; placePop();
    }
  }
});
const up = (e) => {
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId);
  if (drag && !drag.moved && pts.size === 0) tap(e.clientX, e.clientY);
  if (pts.size < 2) pinch = null;
  if (pts.size === 0) drag = null;
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); drag = null; pinch = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.z = clamp(cam.z * (e.deltaY < 0 ? 1.1 : 0.9), 0.6, 1.8); clampCam(); dirty = true; placePop(); }, { passive: false });

// What is under a point on the screen: an upright building first (front to back), else the ground tile.
function pickUnit(sx, sy) {
  let best = null, bd = 1e9;
  const test = (type, id, wx, wy, r) => {
    const p = proj(wx, wy); if (!p) return;
    const d = Math.hypot(sx - p[0], (sy - (p[1] - r * 0.6 * p[2]))) / p[2];
    if (d < r && d < bd) { bd = d; best = { type, id }; }
  };
  for (const b of S.bands) { const [wx, wy] = bandXY(b); test('band', b.id, wx, wy, 22); }
  for (const f of S.foes) if (G.seenFoe(S, f)) { const [wx, wy] = lerp(f); test('foe', f.id, wx, wy, 26); }
  for (const e of S.eyries) test('eyrie', e.id, (e.x + 0.5) * TILE, (e.y + 1) * TILE - 4, 30);
  for (const h of S.holds || []) test('hold', h.id, (h.x + 0.5) * TILE, (h.y + 1) * TILE - 4, 30);
  for (const t of S.towers || []) test('tower', t.id, (t.x + 0.5) * TILE, (t.y + 1) * TILE - 4, 28);
  for (const [id, [wx, wy]] of WALK) test('folk', id, wx, wy, 14);
  if (S.star) test('star', S.star.id, (S.star.x + 0.5) * TILE, (S.star.y + 1) * TILE - 4, 26);
  return best;
}
function pick(sx, sy) {
  if (!S || sx > viewW()) return null;
  const list = S.buildings.filter((b) => b.kind !== 'field').sort((p, q) => (q.y + G.sizeOf(q.kind)) - (p.y + G.sizeOf(p.kind)));
  for (const b of list) {
    const n = G.sizeOf(b.kind);
    const p = proj((b.x + n / 2) * TILE, (b.y + n) * TILE);
    if (!p) continue;
    const w = n * TILE * p[2];
    if (sx >= p[0] - w / 2 && sx <= p[0] + w / 2 && sy <= p[1] && sy >= p[1] - w * 0.95) return { x: b.x, y: b.y, b };
  }
  if (sy <= horizon() + 2) return null;
  const [wx, wy] = toWorld(sx, sy);
  const x = Math.floor(wx / TILE), y = Math.floor(wy / TILE);
  if (!G.tileAt(S, x, y)) return null;
  return { x, y, b: G.buildingAt(S, x, y) };
}
function tap(sx, sy) {
  if (!S || cardOpen) return;
  let u = sx <= viewW() ? pickUnit(sx, sy) : null;
  if (sendArm) {
    const b = S.bands.find((o) => o.id === sendArm);
    sendArm = 0; status('');
    if (b) {
      let ok = false;
      if (u && u.type === 'foe') { const f = S.foes.find((o) => o.id === u.id); ok = G.sendBand(S, b, f.x, f.y, { kind: 'foe', id: f.id }); }
      else if (u && u.type === 'eyrie') { const e = S.eyries.find((o) => o.id === u.id); ok = !e.cleared && G.sendBand(S, b, e.x + 0.5, e.y + 1.1, { kind: 'eyrie', id: e.id }); }
      else if (u && u.type === 'star') { ok = !S.star.taken && G.sendBand(S, b, S.star.x + 0.5, S.star.y + 1, { kind: 'star', id: S.star.id }); }
      else if (u && u.type === 'hold') { const h = S.holds.find((o) => o.id === u.id); ok = !h.cleared && G.sendBand(S, b, h.x + 0.5, h.y + 1.1, { kind: 'hold', id: h.id }); }
      else if (sy > horizon() + 2) { const [wx, wy] = toWorld(sx, sy); const x = wx / TILE, y = wy / TILE; if (G.tileAt(S, Math.floor(x), Math.floor(y))) ok = G.sendBand(S, b, x, y); }
      if (ok) guideState().sent = 1;
      if (ok) { toast(`${b.name} marches out.`, 'info'); save(); }
      closePop(); dirty = true; return;
    }
  }
  // a building wins the tap over one of the folk standing behind it
  const h = pick(sx, sy);
  if (buildArm) {
    const k = buildArm;
    if (!u && h && !h.b) {
      const why = G.whyNot(S, k, h.x, h.y), cost = G.BUILDINGS[k].levels[0].cost;
      if (!why && G.canAfford(S, cost) && G.build(S, k, h.x, h.y)) { Snd.play('build'); save(); dirty = true; hud(); status(`Tap more ground to keep building. ${fmt(S.timber)} timber left.`); return; }
      status(why || 'Not enough in the stores.'); buildArm = null; return;
    }
    buildArm = null; status('');
  }
  if (u && u.type === 'folk' && h && h.b && h.b.kind !== 'field') { const w = WALK.get(u.id); if (!w || w[1] < (h.b.y + G.sizeOf(h.b.kind)) * TILE - 2) u = null; }
  if (u) { if (popUnit && popUnit.type === u.type && popUnit.id === u.id) closePop(); else { if (u.type === 'tower' || u.type === 'hold' || u.type === 'folk') Snd.select(u.type); openUnit(u.type, u.id); status(''); } return; }
  if (!h) { closePop(); return; }
  const { x, y, b } = h;
  const cur = popFor && G.buildingAt(S, popFor.x, popFor.y);
  if (popFor && ((b && b === cur) || (!b && popFor.x === x && popFor.y === y))) { closePop(); return; }
  openPop(x, y);
  status(describe(h));
}

// ---------- the line that says what is under the finger ----------
function describe(h) {
  if (!h) return '';
  if (h.b) {
    const d = G.BUILDINGS[h.b.kind], L = d.levels[h.b.level];
    if (h.b.work > 0) return `${L.name}: work under way.`;
    if (h.b.kind === 'keep') return `The keep: ${S.people} folk, ${G.beds(S)} beds. Tap to set the tithe.`;
    const what = whatItDoes(h.b.kind, L).toLowerCase() + (d.quarter && S.heroes[d.hero] ? `. ${G.HEROES[d.hero].name} lives here` : '');
    return `${L.name}${d.levels.length > 1 ? `, level ${h.b.level + 1}` : ''}: ${what}.`;
  }
  const t = G.tileAt(S, h.x, h.y);
  if (!G.inReach(S, h.x, h.y)) return `${G.TERRAIN[t].name}, outside the Reach.`;
  return `${G.TERRAIN[t].name}. ${G.TERRAIN[t].blurb}`;
}
let statusText = '';
function status(text) {
  if (text === statusText) return;
  statusText = text;
  $('status').textContent = text;
  $('status').hidden = !text;
}
cv.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons || !S || cardOpen) return;
  status(describe(pick(e.clientX, e.clientY)));
});

// ---------- the side panel: the year's hourglass, the map overview, the stores and the buildings ----------
const mini = $('mini');
const mctx = mini.getContext('2d');
const MINI_COL = { grass: '#6f8f3e', forest: '#2f4a2c', hill: '#8a8f55', water: '#3e6a80', rock: '#8d877c', ford: '#7a96a0' };
function sizeMini() {
  const w = Math.round(mini.clientWidth || 0);
  if (!w) return;
  const h = Math.round(w * G.MAP_H / G.MAP_W);
  mini.style.height = h + 'px';
  mini.width = Math.round(w * dpr); mini.height = Math.round(h * dpr);
}
function drawMini() {
  if (!side || !S || !mini.width) return;
  const w = mini.width, h = mini.height, sx = w / G.MAP_W, sy = h / G.MAP_H;
  const m = month(), snow = m === 9 || m === 10;
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let y = 0; y < G.MAP_H; y++) for (let x = 0; x < G.MAP_W; x++) {
    const t = G.tileAt(S, x, y);
    mctx.fillStyle = snow && (t === 'grass' || t === 'hill') ? '#dfe3de' : t === 'grass' ? GRASS[m] : MINI_COL[t];
    mctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(sx), Math.ceil(sy));
    if (!G.inReach(S, x, y)) { mctx.fillStyle = 'rgba(14,9,5,.45)'; mctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(sx), Math.ceil(sy)); }
  }
  for (let y = 0; y < G.MAP_H; y++) { const d = S.wither[y] || 0; if (d > 0) { mctx.fillStyle = 'rgba(120,116,108,.75)'; mctx.fillRect(Math.floor((G.MAP_W - d) * sx), Math.floor(y * sy), Math.ceil(d * sx), Math.ceil(sy)); } }
  for (const h of S.holds || []) { mctx.fillStyle = h.cleared ? '#6b6258' : '#8c8a84'; mctx.fillRect((h.x + 0.1) * sx, (h.y + 0.1) * sy, sx * 0.8, sy * 0.8); }
  for (const e of S.eyries) { mctx.fillStyle = e.cleared ? '#6b6258' : '#1d1712'; mctx.beginPath(); mctx.arc((e.x + 0.5) * sx, (e.y + 0.5) * sy, sx * 0.6, 0, Math.PI * 2); mctx.fill(); }
  for (const f of S.foes) if (G.seenFoe(S, f)) { mctx.fillStyle = f.kind === 'augers' ? '#d23a2a' : f.kind === 'wolves' ? '#8a5a3a' : '#bdbab4'; mctx.beginPath(); mctx.arc(f.x * sx, f.y * sy, sx * 0.45, 0, Math.PI * 2); mctx.fill(); }
  S.bands.forEach((b, i) => { mctx.fillStyle = BAND_COL[i % 3]; mctx.strokeStyle = '#f5ecd6'; mctx.lineWidth = dpr; mctx.beginPath(); mctx.arc(b.x * sx, b.y * sy, sx * 0.5, 0, Math.PI * 2); mctx.fill(); mctx.stroke(); });
  for (const b of S.buildings) {
    const n = G.sizeOf(b.kind);
    mctx.fillStyle = b.kind === 'keep' ? '#9e2b22' : b.kind === 'field' ? '#d4b24c' : G.BUILDINGS[b.kind].quarter ? '#f0a03c' : '#f5ecd6';
    mctx.fillRect(b.x * sx + 1, b.y * sy + 1, n * sx - 2, n * sy - 2);
  }
  // the part of the land in view
  const yb = H - botBand(), ytop = topDown ? topBand() : Math.min(yb - 4, horizon() + HIGH * focal() / 900);
  const pts = [toWorld(0, yb), toWorld(viewW(), yb), toWorld(viewW(), ytop), toWorld(0, ytop)];
  mctx.strokeStyle = '#f0c35c'; mctx.lineWidth = 2 * dpr;
  mctx.beginPath(); pts.forEach(([x, y], i) => (i ? mctx.lineTo(x / TILE * sx, y / TILE * sy) : mctx.moveTo(x / TILE * sx, y / TILE * sy))); mctx.closePath(); mctx.stroke();
}
const toMini = (e) => { const r = mini.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * G.MAP_W * TILE, (e.clientY - r.top) / r.height * G.MAP_H * TILE]; };
let miniDrag = false;
mini.addEventListener('pointerdown', (e) => { miniDrag = true; mini.setPointerCapture(e.pointerId); [cam.x, cam.y] = toMini(e); clampCam(); dirty = true; placePop(); });
mini.addEventListener('pointermove', (e) => { if (!miniDrag) return; [cam.x, cam.y] = toMini(e); clampCam(); dirty = true; placePop(); });
mini.addEventListener('pointerup', () => { miniDrag = false; });

// The hourglass: the sand runs down through the year, in the color of the season.
const SAND = { spring: '#c9d48a', summer: '#e6c25a', autumn: '#c98a44', winter: '#e8eef0' };
function drawGlass(cn) {
  if (!cn || !S) return;
  const s2 = Math.min(3, window.devicePixelRatio || 1);
  const w = cn.clientWidth || 30, h = cn.clientHeight || 46;
  if (cn.width !== Math.round(w * s2)) { cn.width = Math.round(w * s2); cn.height = Math.round(h * s2); }
  const c = cn.getContext('2d');
  c.setTransform(s2, 0, 0, s2, 0, 0); c.clearRect(0, 0, w, h);
  const left = 1 - S.day / G.DAYS_PER_YEAR;
  const cx = w / 2, top = 5, bot = h - 5, mid = h / 2, half = w / 2 - 5;
  const sand = SAND[G.seasonOf(S)];
  // glass
  c.fillStyle = 'rgba(220,235,240,.18)';
  c.beginPath(); c.moveTo(cx - half, top); c.lineTo(cx + half, top); c.lineTo(cx + 2, mid); c.lineTo(cx + half, bot); c.lineTo(cx - half, bot); c.lineTo(cx - 2, mid); c.closePath(); c.fill();
  // sand above, shrinking toward the neck
  c.fillStyle = sand;
  const ht = (mid - top) * left;
  if (ht > 0.5) { const yt = mid - ht, wt = half * (ht / (mid - top)) + 2; c.beginPath(); c.moveTo(cx - wt, yt); c.lineTo(cx + wt, yt); c.lineTo(cx + 2, mid); c.lineTo(cx - 2, mid); c.closePath(); c.fill(); }
  // sand below, growing
  const hb = (bot - mid) * (1 - left);
  if (hb > 0.5) { const yb = bot - hb, wb = half * (1 - hb / (bot - mid)) + 2; c.beginPath(); c.moveTo(cx - half, bot); c.lineTo(cx + half, bot); c.lineTo(cx + wb, yb); c.lineTo(cx - wb, yb); c.closePath(); c.fill(); }
  if (left > 0.01 && !paused) { c.fillRect(cx - 0.6, mid, 1.2, bot - mid - hb); }
  // frame
  c.strokeStyle = '#c9a25a'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(cx - half, top); c.lineTo(cx + half, top); c.lineTo(cx + 2, mid); c.lineTo(cx + half, bot); c.lineTo(cx - half, bot); c.lineTo(cx - 2, mid); c.closePath(); c.stroke();
  c.fillStyle = '#6a4a2a'; c.fillRect(cx - half - 3, 1, half * 2 + 6, 4); c.fillRect(cx - half - 3, h - 5, half * 2 + 6, 4);
}

const ROSTER = [['field', 'Fields'], ['cottage', 'Cottages'], ['granary', 'Granaries'], ['woodcut', 'Woodcutters'], ['quarry', 'Quarries'], ['counting', 'Counting'], ['market', 'Market'],
  ['forge', 'Erwin'], ['dock', 'Pike'], ['roofs', 'The Fox'], ['hall', 'Simonus'], ['lodge', 'Gideon'], ['keepers', 'Gerren'], ['drill', 'Drill yard'], ['butts', 'Butts'], ['course', 'Course'], ['staffs', 'Staff yard']];
// Quarters show in the side panel once they are settled, since only four of the six can be.
const rosterKinds = () => ROSTER.filter(([k]) => !(G.BUILDINGS[k].quarter || G.BUILDINGS[k].train) || (S && S.buildings.some((b) => b.kind === k)));
let rosterKey = '';
const rosterAt = {};
function panel() {
  if (!S) return;
  drawGlass($('glass'));
  drawGlass($('glass2'));
  if (!side) return;
  $('p-month').textContent = G.MONTHS[month()];
  $('p-day').textContent = `Day ${G.dayOfMonth(S)} · year ${S.year} · ${G.TITLES[S.title].name}`;
  const cap = G.store(S);
  const rows = [['c', fmt(S.crowns), '/' + fmt(G.chest(S))], ['g', fmt(S.grain), '/' + fmt(cap)], ['t', fmt(S.timber), ''], ['s', fmt(S.stone), S.ore ? ` ore ${fmt(S.ore)}` : ''], ['p', String(S.people), '/' + G.beds(S)], ['m', String(Math.round(S.mood)), '%']];
  for (const [k, v, x] of rows) { $('pv-' + k).textContent = v; $('px-' + k).textContent = x; }
  $('p-fore').textContent = $('forecast').textContent;
  $('p-fore').className = $('forecast').className;
  const rk = rosterKinds().map(([k]) => k).join();
  if (rk !== rosterKey) buildRoster();
  for (const [kind] of rosterKinds()) {
    const n = S.buildings.filter((b) => b.kind === kind).length;
    $('pr-' + kind).textContent = n;
    $('rb-' + kind).disabled = !n;
  }
}
function buildRoster() {
  const box = $('p-roster');
  box.replaceChildren();
  rosterKey = rosterKinds().map(([k]) => k).join();
  for (const [kind, name] of rosterKinds()) {
    const b = el('button', 'rost');
    b.id = 'rb-' + kind;
    const ic = G.BUILDINGS[kind].quarter ? heroImg(G.BUILDINGS[kind].hero) : iconFor(kind); ic.className = G.BUILDINGS[kind].quarter ? (ic.classList.contains('none') ? 'ri hp hpt none' : 'ri hp') : 'ri';
    const cnt = el('b'); cnt.id = 'pr-' + kind;
    b.append(ic, el('span', null, name), cnt);
    b.addEventListener('click', () => {
      // each tap goes to the next building of this kind
      const list = S.buildings.filter((x) => x.kind === kind);
      if (!list.length) return;
      rosterAt[kind] = ((rosterAt[kind] ?? -1) + 1) % list.length;
      const t = list[rosterAt[kind]];
      cam.x = (t.x + 0.5) * TILE; cam.y = (t.y + 0.5) * TILE; clampCam();
      openPop(t.x, t.y); status(describe({ x: t.x, y: t.y, b: t })); dirty = true;
    });
    box.append(b);
  }
}
// Move the speed and menu controls into the panel on wide screens, and back under the land on phones.
function dockControls() {
  const ctl = $('ctl');
  if (side) $('p-ctl').append(ctl); else document.body.append(ctl);
  dirty = true;
}

// ---------- controls ----------
function setSpeed(i) { speedIx = clamp(i, 0, G.SPEEDS.length - 1); $('speed').textContent = G.SPEEDS[speedIx] + 'x'; }
$('slower').addEventListener('click', () => setSpeed(speedIx - 1));
$('faster').addEventListener('click', () => setSpeed(speedIx + 1));
$('speed').addEventListener('click', () => setSpeed(0));
function setPaused(p) {
  paused = p;
  $('pause').classList.toggle('on', p);
  $('pause').firstElementChild.className = 'ico ' + (p ? 'play' : 'pause');
  $('pause').setAttribute('aria-label', p ? 'Carry on' : 'Pause');
  Snd.setHeld(p);
  dirty = true;
}
$('pause').addEventListener('click', () => setPaused(!paused));
function viewUi() { const v = $('view'); v.classList.toggle('on', topDown); v.setAttribute('aria-label', topDown ? 'Switch to the drone view' : 'Switch to the top-down grid'); v.title = topDown ? 'Drone view' : 'Top-down grid'; v.style.top = `${topBand() + 8}px`; const lb = $('lordbtn'); if (lb) lb.style.top = `${topBand() + 58}px`; const nb = $('needbtn'); if (nb) nb.style.top = `${topBand() + 108}px`; }
function setView(top) {
  topDown = top; try { localStorage.setItem('lr-view', top ? 'top' : 'drone'); } catch { /* private */ }
  for (const g of GTEX.values()) g.month = -1; // patterns are rebuilt for the new view
  clampCam(); popPin = null; dirty = true; viewUi(); placePop(); Snd.play('tap');
}
$('view').addEventListener('click', () => setView(!topDown));
$('lordbtn').addEventListener('click', () => { Snd.play('tap'); closePop(); showLord(); });
$('needbtn').addEventListener('click', () => { Snd.play('tap'); closePop(); showNeeds(); });
function musicUi() { $('music').classList.toggle('off', !Snd.musicOn()); }
$('music').addEventListener('click', () => { Snd.toggleMusic(); musicUi(); });
$('menu').addEventListener('click', () => showMenu());
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.key === ' ') { e.preventDefault(); if (!cardOpen) setPaused(!paused); }
  else if (e.key === 'f' || e.key === '+') setSpeed(speedIx + 1);
  else if (e.key === 'd' || e.key === '-') setSpeed(speedIx - 1);
  else if (e.key === 'Escape') { if (!pop.hidden) closePop(); }
  else if (e.key.startsWith('Arrow') && S && !cardOpen) {
    e.preventDefault();
    const st = TILE * 0.75;
    if (e.key === 'ArrowLeft') cam.x -= st; else if (e.key === 'ArrowRight') cam.x += st; else if (e.key === 'ArrowUp') cam.y -= st; else cam.y += st;
    clampCam(); dirty = true; placePop();
  }
});
musicUi(); viewUi();

// ---------- cards: title, menu, year's end ----------
const veil = $('veil'), card = $('card');
function showCard(nodes, closable, cls) {
  if (cardOpen && !sceneLock) { sceneMusic = null; Snd.stopVoice(); Snd.setDuck(null); }
  sceneLock = false;
  cardOpen = true; closePop();
  card.className = cls || '';
  card.replaceChildren(...nodes);
  if (closable) { const x = el('button', 'x'); x.setAttribute('aria-label', 'Close'); x.addEventListener('click', hideCard); card.prepend(x); }
  veil.hidden = false; dirty = true; document.body.classList.add('carded');
  fitText(card);
}
function hideCard() { veil.hidden = true; cardOpen = false; dirty = true; document.body.classList.remove('carded'); sceneMusic = null; Snd.stopVoice(); Snd.setDuck(null); pickMusic(); if (S) { guideShown = null; guideTick(true); } }
// A card that has its own music (a hero's theme, Ouldeon's, the year's ledger) and maybe a voiced line.
let sceneMusic = null, sceneLock = false;
function scene(track, line) { sceneLock = true; sceneMusic = track; Snd.setDuck('scene'); pickMusic(); if (line) setTimeout(() => { if (cardOpen) Snd.voice(line); }, 450); }
// The music for the moment: battle music while raiders are in sight or a band marches on an eyrie, and it
// always wins; otherwise the open card's own music, otherwise Still Burning Strong.
let raidSeason = -1;
function pickMusic() {
  if (!S) { Snd.music('calm'); return; }
  const assault = S.bands.some((b) => b.goal && (b.goal.kind === 'eyrie' || b.goal.kind === 'hold'));
  const raid = S.foes.some((f) => G.seenFoe(S, f));
  const want = assault ? 'assault' : raid ? 'raid' : sceneMusic || 'calm';
  if (want === Snd.musicNow()) return;
  // the raid music starts from its top on a season's first raid, and otherwise carries on
  const season = S.year * 4 + Math.floor(month() / 3);
  const fromStart = want === 'raid' && raidSeason !== season;
  if (want === 'raid') raidSeason = season;
  Snd.music(want, { fromStart });
}
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.addEventListener('click', fn); return b; };
const rule = () => el('div', 'rule');

function showTitle() {
  document.body.classList.add('titled');
  let saved = loadSave();
  if (!saved) { for (let n = 1; n <= SLOTS; n++) { const t = loadSave(n); if (t) { setSlot(n); saved = t; break; } } }
  const nodes = [el('div', 'kick', 'A Wellon kingdom builder'), el('h1', null, 'The Lost Reach'), rule(),
    el('p', null, 'A falling star split the Cresswall Bridge, and Wellon lost three provinces. Now the way east is open again, and one of them is yours to settle.')];
  const b = el('div', 'cbtns');
  if (saved) {
    b.append(btn('big', 'Carry on', () => { Snd.start(); begin(saved); }));
    b.append(btn('big bone', 'Saved Reaches', () => { Snd.start(); showSlots(showTitle); }));
    nodes.push(el('p', 'tiny', `${slotLine(saved)}.`));
  } else b.append(btn('big', 'Begin', () => { Snd.start(); showMaps(showTitle); }));
  b.append(btn('big bone', 'Load from a file', pickFile));
  b.append(libraryBtn());
  nodes.push(b, el('p', 'tiny', `Version ${G.VERSION}`));
  showCard(nodes);
}
const nextSeasonName = () => { const q = Math.floor(G.monthOf(S) / 3); return q === 3 ? 'the year\u2019s end' : G.SEASONS[(q + 1) * 3]; };
// Skip to the next season: every day still happens, then a summary of what the season brought.
function doSkip() {
  const before = S.battleId || 0;
  hideCard(); Snd.play('season');
  const r = G.skipSeason(S); if (!r) return;
  S.battleSeen = Math.max(S.battleSeen || 0, S.battleId || 0); seenLog = S.logCount || seenLog; heldToasts.length = 0; void before;
  save(); hud(); dirty = true;
  const d = (k) => r.z[k] - r.a[k];
  const sign = (n) => (n > 0 ? `+${fmt(n)}` : n < 0 ? `\u2212${fmt(-n)}` : '0');
  const L = el('div', 'ledger season');
  const row = (label, a, z) => { L.append(el('span', null, label), el('b', z < a ? 'down' : z > a ? 'up' : null, `${fmt(z)} (${sign(z - a)})`)); };
  row('Folk', r.a.people, r.z.people); row('Grain', r.a.grain, r.z.grain); row('Crowns', r.a.crowns, r.z.crowns); row('Timber', r.a.timber, r.z.timber); row('Stone', r.a.stone, r.z.stone);
  L.append(el('span', null, 'Finished'), el('b', null, `${Math.max(0, d('built'))} buildings`));
  L.append(el('span', null, 'Battles'), el('b', null, r.fights.won + r.fights.lost ? `${r.fights.won} won, ${r.fights.lost} lost` : 'None'));
  if (d('stolen')) L.append(el('span', null, 'Grain stolen'), el('b', 'down', fmt(d('stolen'))));
  if (d('fell')) L.append(el('span', null, 'Fell'), el('b', 'down', String(d('fell'))));
  const notes = el('div', 'snotes'); for (const n of r.notes.slice(-3)) notes.append(el('p', 'tiny ' + n.kind, n.text));
  const b = el('div', 'cbtns'); b.append(btn('big', 'Carry on', () => { hideCard(); afterCard(); if (S.phase === 'yearEnd') showYearEnd(); }));
  const head = S.phase === 'yearEnd' ? 'The year is done' : r.stopped ? 'Someone is at the keep' : `${G.SEASONS[G.monthOf(S)][0].toUpperCase() + G.SEASONS[G.monthOf(S)].slice(1)} comes to the Reach`;
  const kick = r.stopped ? `${r.days} ${r.days === 1 ? 'day' : 'days'} passed, then the skip stopped` : `${r.days} days passed`;
  showCard([...(art('ic-season') ? [artImg('ic-season', 'sicon')] : []), el('div', 'kick', kick), el('h2', null, head), rule(), L, notes, b], false, 'wide seasoncard');
}
// The three saved Reaches: carry on with one, clear one, or start a new Reach in an empty one.
const slotLine = (t) => `${G.mapOf(t).name}, ${t.lord && t.lord.made ? G.lordName(t) + ', ' : ''}year ${t.year}, ${G.dateText(t)}, ${t.people} folk`;
let clearArm = 0;
function showSlots(back) {
  if (S) save();
  const list = el('div', 'roads slots');
  for (let n = 1; n <= SLOTS; n++) {
    const t = loadSave(n);
    const r = el('div', 'slot' + (n === SLOT && S ? ' cur' : ''));
    const info = el('div', 'sinfo'); info.append(el('b', null, t ? G.mapOf(t).name : `Reach ${n}`), el('small', null, t ? slotLine(t).replace(/^[^,]*, /, '') : broken[n] ? 'This save couldn\u2019t be read. A copy is kept on this device.' : 'Empty'));
    if (t && t.savedAt) info.append(el('small', 'when', `Saved ${new Date(t.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${new Date(t.savedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`));
    const acts = el('div', 'sacts');
    if (t) {
      acts.append(btn('bb sm', n === SLOT && S ? 'Playing' : 'Play', () => { if (n === SLOT && S) { hideCard(); return; } if (S) save(); setSlot(n); S = null; begin(loadSave(n)); }));
      const c = btn('bb sm', clearArm === n ? 'Tap again' : 'Clear', () => {
        if (clearArm === n) { clearArm = 0; clearSlot(n); if (n === SLOT && S) { S = null; document.body.classList.add('titled'); showTitle(); return; } showSlots(back); }
        else { clearArm = n; showSlots(back); setTimeout(() => { if (clearArm === n) { clearArm = 0; } }, 3000); }
      });
      if (n === SLOT && S) c.disabled = false;
      acts.append(c);
    } else acts.append(btn('bb sm', 'New Reach', () => { if (S) save(); setSlot(n); showMaps(() => showSlots(back)); }));
    r.append(info, acts); list.append(r);
  }
  const b = el('div', 'cbtns'); b.append(btn('big bone', 'Back', () => back()));
  showCard([...(art('ic-saves') ? [artImg('ic-saves', 'sicon')] : []), el('h2', null, 'Saved Reaches'), el('div', 'kick', 'Three Reaches can be kept on this device'), rule(), list, b], false, 'wide slotcard');
}
// Back to Ouldeon's library, where every Wellon game is a book. The Reach is saved first.
function libraryBtn() {
  const a = el('a', 'big bone book');
  a.href = LIBRARY_URL;
  const im = document.createElement('img'); im.src = 'art/ui-md-ledger.webp'; im.alt = '';
  a.append(im, 'Ouldeon\u2019s library');
  a.addEventListener('click', () => { if (S) save(); });
  return a;
}
// Three switches for music, sound effects and voices, each showing whether it is on.
function soundRow() {
  const r = el('div', 'snd');
  const sw = (label, on, flip) => { const o = el('button', 'sw' + (on() ? ' on' : ''), label); o.setAttribute('aria-pressed', on() ? 'true' : 'false');
    o.addEventListener('click', () => { flip(); o.classList.toggle('on', on()); o.setAttribute('aria-pressed', on() ? 'true' : 'false'); musicUi(); }); return o; };
  r.append(sw('Music', Snd.musicOn, Snd.toggleMusic), sw('Effects', Snd.fxOn, Snd.toggleFx));
  if (S) r.append(sw('Guide', guideOn, toggleGuide));
  r.append(btn('sw vol', 'Sound', () => showSound(S ? showMenu : showTitle)));
  return r;
}
// How loud the music, the effects and the world are, and whether the voices speak.
// Play options, kept on this device: whether battles play out, and slowing to 1x when a foe comes in sight.
const OPT = (() => { try { return { battles: true, slow: true, ...JSON.parse(localStorage.getItem('lr-opts') || '{}') }; } catch { return { battles: true, slow: true }; } })();
function saveOpt() { try { localStorage.setItem('lr-opts', JSON.stringify(OPT)); } catch { /* private */ } }
function showSound(back) {
  const list = el('div', 'vols');
  const row = (label, key, hint) => {
    const r = el('label', 'vrow'); const v = el('b', 'vv', `${Math.round(Snd.volume(key) * 100)}`);
    const sl = document.createElement('input'); sl.type = 'range'; sl.min = '0'; sl.max = '100'; sl.step = '5'; sl.value = String(Math.round(Snd.volume(key) * 100));
    sl.setAttribute('aria-label', label);
    sl.addEventListener('input', () => { Snd.setVolume(key, sl.value / 100); v.textContent = sl.value; });
    sl.addEventListener('change', () => { if (key !== 'music') Snd.play(key === 'fx' ? 'coin' : 'tap'); });
    const t = el('span', 'vl'); t.append(el('span', null, label), el('small', null, hint));
    r.append(t, sl, v); return r;
  };
  list.append(row('Music', 'music', 'Kept under effects'), row('Effects', 'fx', 'Building and bands'), row('The world', 'world', 'Wind, birds, sea'));
  const vo = el('button', 'sw' + (Snd.voicesOn() ? ' on' : ''), 'Voices'); vo.addEventListener('click', () => { Snd.toggleVoices(); vo.classList.toggle('on', Snd.voicesOn()); });
  const wb = el('button', 'sw' + (OPT.battles ? ' on' : ''), 'Watch battles'); wb.addEventListener('click', () => { OPT.battles = !OPT.battles; saveOpt(); wb.classList.toggle('on', OPT.battles); });
  const sf = el('button', 'sw' + (OPT.slow ? ' on' : ''), 'Slow for foes'); sf.addEventListener('click', () => { OPT.slow = !OPT.slow; saveOpt(); sf.classList.toggle('on', OPT.slow); });
  const vr = el('div', 'snd play'); vr.append(vo, wb, sf);
  const b = el('div', 'cbtns'); b.append(btn('big', 'Done', () => back()));
  showCard([el('h2', null, 'Sound'), rule(), list, vr, el('p', 'tiny', 'Music pauses only when you pause the game. With Slow for foes, the game drops to 1x when a foe comes in sight.'), b], !!S);
}
function showMenu() {
  if (!S) return;
  const b = el('div', 'cbtns');
  b.append(btn('big', 'Back to the Reach', hideCard));
  const pair = (...xs) => { const r = el('div', 'pair'); r.append(...xs); return r; };
  b.append(pair(btn('big bone half', 'Your charter', showCharter), btn('big bone half', 'Deeds', showDeeds)));
  b.append(pair(btn('big bone half', 'Building tree', () => showTree('b')), btn('big bone half', 'The folk', showFolk)));
  b.append(soundRow());
  b.append(libraryBtn());
  b.append(pair(btn('big bone half', 'Help', showHelp), btn('big bone half', 'Save to a file', exportSave)));
  b.append(pair(btn('big bone half', 'Load a file', pickFile), btn('big bone half', 'Saved Reaches', () => showSlots(showMenu))));
  const sw = G.skipWhyNot(S);
  if (S.year >= G.SKIP_FROM_YEAR) { const sk = btn('big bone', sw || `Skip to ${nextSeasonName()}`, () => doSkip()); sk.disabled = !!sw; b.append(sk); }
  showCard([el('h2', null, 'The Lost Reach'), el('div', 'kick', `${G.mapOf(S).name} · Year ${S.year} · ${G.dateText(S)}`), rule(), b, el('p', 'tiny', `Version ${G.VERSION}`)], true);
}
function showHelp() {
  const L = el('div', 'helpl');
  const item = (h, t) => { const d = el('div'); d.append(el('b', null, h), el('span', null, t)); L.append(d); };
  item('Build', 'Tap open grass inside the dashed line. Woodcutters need forest beside them, quarries rock. A green number marks a good neighbor.');
  item('Grain', 'Early crops come in late spring, the full harvest each Restday of Reaping and Ashfall. What the granaries cannot hold rots.');
  item('Settlers', 'They come when there are beds, grain to last to next Longlight, and goodwill. Nobody travels in deep winter.');
  item('Quarters', `With 20 folk, choose Quarters in the build menu. Six heroes want to settle, but the Reach has room for ${G.QUARTER_MAX}.`);
  item('Bands', 'Muster at the keep, then tap a foe to send them. A hero can ride with a band, and training grounds on the Training tab make bands stronger.');
  item('Folk', 'Tap anyone walking to give them work or practice; Everyone lists who is skilled at what. Busy ways wear into faster roads.');
  item('Your lord', 'The round button at the top left. Your lord grows with the Reach and has deeds to do.');
  item('Looking', 'Drag to look around; pinch or use the wheel to zoom. The grid button switches to a flat view.');
  showCard([el('h2', null, 'How the Reach works'), rule(), L, el('div', 'cbtns', null)], true, 'wide');
  card.querySelector('.cbtns').append(btn('big', 'Back to the Reach', hideCard));
}
function showYearEnd() {
  scene('yearend');
  const Y = G.yearSummary(S);
  const L = el('div', 'ledger');
  const row = (a, b) => L.append(el('span', null, a), el('b', null, b));
  row('Folk', `${Y.start.people} → ${Y.end.people}`);
  row('Settlers arrived', fmt(Y.totals.arrived));
  row('Folk who left', fmt(Y.totals.left));
  row('Grain gathered', fmt(Y.totals.harvest));
  row('Grain rotted', fmt(Y.totals.spoiled));
  row('Timber felled', fmt(Y.totals.timber));
  row('Stone cut', fmt(Y.totals.stone));
  row('Crowns from the tithe', fmt(Y.totals.taxes));
  if (Y.totals.sea) row('Crowns from trade at the dock', fmt(Y.totals.sea));
  const irow = (ic, a, b) => { const sp = el('span', 'irow'); sp.append(artImg(ic, 'lic2'), a); L.append(sp, el('b', null, b)); };
  if (Y.totals.milk) irow('ic-milk', 'Milk and mutton', fmt(Y.totals.milk));
  if (Y.totals.wool) irow('ic-wool', 'Crowns from wool', fmt(Y.totals.wool));
  if (Y.totals.wolves) row('Wolf raids on the flocks', fmt(Y.totals.wolves));
  row('Crowns spent on building', fmt(Y.totals.spent));
  row('Upkeep paid', fmt(Y.totals.upkeep));
  if (Y.totals.overflow) row('Tithe turned away, chest full', fmt(Y.totals.overflow));
  if (Y.totals.flocks) { row('Auger flocks turned back', `${Y.totals.turned} of ${Y.totals.flocks}`); row('Grain the Augers took', fmt(Y.totals.stolen)); }
  if (Y.totals.brought) row('Wanderers brought back', fmt(Y.totals.brought));
  if (Y.totals.fell) row('Folk who fell', fmt(Y.totals.fell));
  if (Y.totals.eyries) row('Eyries broken', fmt(Y.totals.eyries));
  if (Y.totals.holds) row('Old holds broken', fmt(Y.totals.holds));
  if (Y.totals.hunt) row('Game from the hunters', fmt(Y.totals.hunt));
  row('Grain left for spring', fmt(Y.end.grain));
  const b = el('div', 'cbtns');
  b.append(btn('big', `Begin year ${S.year + 1}`, () => { G.nextYear(S); save(); hideCard(); hud(); }));
  const nt = G.TITLES[S.title + 1];
  const titleLine = nt ? `${G.TITLES[S.title].name}. For ${nt.name}: ${G.nextTitleNeeds(S).filter((n) => !n.done).map((n) => n.text.toLowerCase()).join(', ') || 'only a Restday more'}.` : `${G.TITLES[S.title].name}, the highest title.`;
  showCard([el('div', 'kick', `The end of year ${S.year}`), el('h2', null, 'Thawrise ends'), rule(), el('p', null, Y.verdict), L, el('p', 'tiny', titleLine), el('p', 'tiny', Y.advice), b]);
}
function showHero(a) {
  const H = G.HEROES[a.hero], def = G.BUILDINGS[H.quarter];
  const fig = el('div', 'hcard');
  const im = heroImg(a.hero); im.className = im.classList.contains('none') ? 'hbig none' : 'hbig';
  fig.append(im);
  const b = el('div', 'cbtns');
  b.append(btn('big', a.hero === 'fox' ? 'Welcome' : `Welcome, ${H.name}`, () => { S.arrivals.shift(); save(); hideCard(); }));
  scene(Snd.TRACKS['hero-' + a.hero] ? 'hero-' + a.hero : 'calm', `${a.hero}-arrive`);
  showCard([el('div', 'kick', 'A hero comes to the Reach'), el('h2', null, H.name), fig, el('p', 'hq', `\u201c${H.arrive}\u201d`), rule(), el('p', 'tiny', `${def.levels[0].name}: ${whatItDoes(H.quarter, def.levels[0])}.`), b]);
}
// The three roads, chosen once at the start. Names and goals are drafts.
function showRoads() {
  const b = el('div', 'roads');
  for (const k of Object.keys(G.ROADS)) {
    const R = G.ROADS[k];
    const o = el('button', 'road');
    o.append(artImg('road-' + k, 'med'), el('b', null, R.name), el('span', null, R.goal), el('small', null, R.blurb));
    o.addEventListener('click', () => { G.chooseRoad(S, k); save(); hideCard(); readLog(); guideTick(true); });
    b.append(o);
  }
  scene(null, 'ouldeon-roads');
  showCard([el('div', 'kick', 'Before the first planting'), el('h2', null, 'Choose your road'), rule(),
    el('p', null, 'The crown\u2019s charter can be earned three ways. You keep the road you choose for this Reach.'), b], false, 'wide');
}
const SEALS = ['seal-charterholder', 'seal-reeve', 'seal-marcher', 'seal-lord', 'seal-protector'];
const artImg = (n, cls) => { const im = document.createElement('img'); im.src = `art/${n}.webp`; im.alt = ''; im.className = cls; return im; };
const sealH2 = (t, text) => { const h = el('h2', 'sealed'); h.append(artImg(SEALS[t], 'seal'), el('span', null, text)); return h; };
function ouldeon() { const fig = el('div', 'hcard'); const im = document.createElement('img'); im.src = 'art/pt-ouldeon.webp'; im.alt = 'Ouldeon'; im.className = 'hbig'; fig.append(im); return fig; }
const PET_FACE = { roof: 'pt-farmwife', boundary: 'pt-farmer', wedding: 'pt-farmwife', stranger: 'pt-laborer', tithe: 'pt-farmer', hunt: 'pt-hunter', smith: 'pt-smith', dance: 'pt-laborer', quarry: 'pt-quarryman' };
// ---------- battles ----------
// Milestone 19 (drafts): each fight plays out as a short battle, round by round. Both sides' numbers fall
// as the blows land, and it ends with a fanfare or a lament. The outcome was settled when the sides met;
// the battle shows how it went. Lines are drafts.
const FOE_FIG = { augers: 'fg-auger', wolves: 'fg-wolf-run', processed: 'fg-processed', golems: 'fg-golem' };
const FOE_NAME = { augers: ['Auger', 'Augers'], wolves: ['wolf', 'wolves'], processed: ['wanderer', 'wanderers'], golems: ['golem', 'golems'] };
const BLOW = { farmhands: 'push in with pitchforks', woodcutters: 'wade in with their axes', quarrymen: 'swing their picks', hunters: 'loose a volley', dockhands: 'throw their nets', scouts: 'dart in from the flanks', smiths: 'bring their hammers down', wardens: 'hold the line with their staves' };
const FOE_BLOW = { augers: 'The Augers dive with their talons.', wolves: 'The wolves snap at the line.', processed: 'The wanderers stagger forward, blank-eyed.', golems: 'The golems grind forward, stone on stone.' };
const HERO_LINE = { erwin: 'Erwin\u2019s hammer rings out at the front.', gideon: 'Gideon calls the line in among the trees.', fox: 'The Fox is suddenly behind them.', simonus: 'Simonus sings, and the line steadies.', gerren: 'Keeper Gerren pulls the hurt back from the line.', pike: 'Pike shouts something rude. Galley shouts something worse.' };
const WIN_LINE = { augers: 'The flock breaks and scatters!', wolves: 'The pack turns tail into the woods!', processed: 'The wanderers stop, and lower their hands.', golems: 'The last golem cracks and falls still!', eyrie: 'The eyrie falls!' };
const heldToasts = [];
const battlePending = () => { if (!S) return false; if (!OPT.battles) { const last = (S.battles || []).filter((b) => b.kind !== 'tourney').pop(); if (last && last.id > (S.battleSeen || 0) && !(S.battles || []).some((b) => b.kind === 'tourney' && b.id > (S.battleSeen || 0))) { S.battleSeen = last.id; flushToasts(); } } return (S.battles || []).some((b) => b.id > (S.battleSeen || 0)); };
function nextBattle() { return S && (S.battles || []).find((b) => b.id > (S.battleSeen || 0)) || null; }
let battleRun = null;
function showBattle(B) {
  const R = G.rng(B.seed || 1);
  const ours0 = B.sides.reduce((a, o) => a + o.men, 0), ours1 = B.sides.reduce((a, o) => a + o.men1, 0);
  const hp0 = B.sides.reduce((a, o) => a + o.hp, 0) / B.sides.length, hp1 = B.sides.reduce((a, o) => a + o.hp1, 0) / B.sides.length;
  const fk = B.foe, fn = FOE_NAME[fk] || ['foe', 'foes'];
  const T = B.kind === 'tourney', last = T && (!B.won || B.round === G.TOURNEY.rounds.length);
  const where = B.kind === 'eyrie' ? 'at the Auger eyrie' : B.kind === 'hold' ? 'at the old hold' : T ? 'at the Highsun tourney' : '';
  const names = B.sides.map((o) => o.name);
  // the arena: our folk on the left, theirs on the right, each figure a few of them
  const side = (cls, fig, n, label) => {
    const w = el('div', 'bside ' + cls);
    const figs = el('div', 'bfigs'); const per = Math.max(1, Math.ceil(n / 12)), k = Math.ceil(n / per);
    for (let i = 0; i < k; i++) { const im = artImg(typeof fig === 'function' ? fig(i) : fig, 'bfig'); im.style.setProperty('--i', i); figs.append(im); }
    const num = el('div', 'bnum', String(n)); const bar = el('div', 'bbar'); const fill = el('i'); bar.append(fill);
    w.append(figs, num, el('div', 'blab', label), bar);
    return { w, figs, num, fill, per };
  };
  const ourFig = (i) => { let c = 0; for (const o of B.sides) { const k = Math.ceil(o.men / Math.max(1, Math.ceil(ours0 / 12))); if (i < c + k) return 'fg-c-' + (o.calling || 'farmhands'); c += k; } return 'fg-c-farmhands'; };
  const us = side('us', ourFig, ours0, names.length > 1 ? 'Your bands' : names[0].replace(/^The /, ''));
  const them = side('them', T ? 'fg-militia' : FOE_FIG[fk] || 'fg-auger', B.n0, T ? (B.rival || 'The Rivals').split(' ')[1] : B.kind === 'eyrie' ? 'The eyrie' : B.kind === 'hold' ? 'Stone golems' : fn[1][0].toUpperCase() + fn[1].slice(1));
  const mid = el('div', 'bmid'); mid.append(el('div', 'bvs', 'vs'));
  const spark = artImg('fx-clash', 'bclash');
  const heroes = B.sides.filter((o) => o.hero);
  if (heroes.length) { const hp = el('div', 'bheroes'); for (const o of heroes) hp.append(artImg('pt-' + o.hero, 'bhero')); mid.append(hp); }
  const arena = el('div', 'arena'); arena.append(us.w, mid, them.w, spark);
  const banner = el('div', 'bbanner'); arena.append(banner);
  const line = el('p', 'bline', 'The two sides close.');
  const fell = el('p', 'tiny bfell', '\u00a0');
  const bb = el('div', 'cbtns');
  const skip = btn('big', 'Skip to the end', () => finish());
  bb.append(skip);
  const bk = el('div', 'kick petkick'); bk.append(artImg('ic-battle', 'kicon'), el('span', null, `${names.join(' and ')} ${where ? where : 'in battle'}`));
  showCard([bk, el('h2', null, T ? `Bout ${B.round} of ${G.TOURNEY.rounds.length}` : B.kind === 'eyrie' ? 'Storming the eyrie' : B.kind === 'hold' ? 'Breaking the old hold' : `Against ${B.n0} ${B.n0 === 1 ? fn[0] : fn[1]}`), rule(), arena, line, fell, bb], false, 'wide battle');
  // the rounds: both sides lose a share each round, more near the end for whoever is losing
  const rounds = 7, ws = (n) => { const a = []; for (let i = 0; i < rounds; i++) a.push(0.4 + R() * (i > rounds - 3 ? 1.6 : 1)); const t = a.reduce((x, y) => x + y, 0); let c = 0; return a.map((v) => (c += v / t)); };
  const wf = ws(), wu = ws();
  const lines = [];
  for (let i = 0; i < rounds - 1; i++) {
    const o = B.sides[i % B.sides.length];
    if (i === 1 && heroes.length) lines.push(HERO_LINE[heroes[0].hero] || '');
    else if (i % 2 === 0) lines.push(`${o.name.replace(/^The /, 'The ')} ${BLOW[o.calling] || BLOW.farmhands}.`);
    else lines.push(T ? ['The crowd roars as blunted spears meet.', `${(B.rival || 'The rivals').replace(/^the /i, 'The ')} press hard.`, 'Shields lock along the line.'][i % 3] : FOE_BLOW[fk] || 'They push back hard.');
  }
  lines.push(T ? (B.won ? (last ? 'The crowd is on its feet. Champions!' : 'The rivals yield the field.') : 'Your band yields the field, to cheers all the same.') : B.won ? (B.kind === 'eyrie' ? WIN_LINE.eyrie : WIN_LINE[fk] || 'They break and run!') : 'The line breaks. The band falls back to the keep.');
  let r = 0, done = false;
  const show = (k) => {
    const f = Math.round(B.n0 + (B.n1 - B.n0) * wf[k]), u = Math.round(ours0 + (ours1 - ours0) * wu[k]), h = hp0 + (hp1 - hp0) * wu[k];
    const drop = (S2, n) => { const want = Math.ceil(n / S2.per); [...S2.figs.children].forEach((im, i) => im.classList.toggle('down', i >= want)); };
    if (+them.num.textContent !== f) { them.num.textContent = String(f); them.num.classList.remove('hit'); void them.num.offsetWidth; them.num.classList.add('hit'); }
    if (+us.num.textContent !== u) { us.num.textContent = String(u); us.num.classList.remove('hit'); void us.num.offsetWidth; us.num.classList.add('hit'); }
    drop(them, f); drop(us, u);
    them.fill.style.width = `${Math.max(0, f / Math.max(1, B.n0) * 100)}%`;
    us.fill.style.width = `${Math.max(0, h)}%`;
    line.textContent = lines[k];
    arena.classList.remove('clash'); void arena.offsetWidth; arena.classList.add('clash');
  };
  const finish = () => {
    if (done) return; done = true; clearInterval(battleRun); battleRun = null;
    show(rounds - 1);
    banner.replaceChildren(); if (B.won && (!T || last)) banner.append(artImg('lr-standard', 'bstd')); banner.append(el('span', null, T ? (B.won ? (last ? 'Champions' : 'Bout won') : 'Beaten') : B.won ? 'Victory' : 'Driven back')); banner.className = 'bbanner on ' + (B.won ? 'won' : 'lost');
    const lost = ours0 - ours1;
    fell.textContent = T ? (B.won ? `${G.TOURNEY.prize[B.round - 1]} crowns for the bout.` : 'Bruises, and nobody badly hurt.') : lost ? `${lost} of your folk fell.` : B.won ? 'None of your folk fell.' : 'Your folk are hurt, but none fell.';
    Snd.play(B.won ? (T && !last ? 'victory' : 'fanfare') : T ? 'sad' : 'lament');
    skip.remove(); bb.append(btn('big', T && B.won && !last ? 'Next bout' : B.won ? 'Carry on' : 'Back to the Reach', () => { S.battleSeen = B.id; hideCard(); flushToasts(); save(); afterCard(); }));
    fitText(card);
  };
  us.fill.style.width = `${hp0}%`; them.fill.style.width = '100%';
  Snd.play('march');
  battleRun = setInterval(() => { if (done) return; if (r >= rounds - 1) { finish(); return; } show(r); Snd.play('clash'); r++; }, 850);
}
function flushToasts() { while (heldToasts.length) { const t = heldToasts.shift(); toast(t.text, t.kind, t.hero); } }
// After a card closes: the next battle, hero or scene waiting, if any.
function afterCard() {
  if (!S || S.phase !== 'play') return;
  const nb = nextBattle(); if (nb) { showBattle(nb); return; }
  if (S.arrivals && S.arrivals.length) showHero(S.arrivals[0]);
  else if (S.scenes && S.scenes.length) showScene(S.scenes[0]);
}
// The Highsun tourney: choose a band to enter, or watch from the side.
// The tourney (Eric 28 Dec): look each band over before choosing. Tap a band to see what it brings and how
// it measures up to each rival; Enter sends the band you picked.
let tourneyPick = null, tourneyPage = 0;
function showTourney(sc) {
  const rivals = G.tourneyRivals(S), P = G.TOURNEY;
  const ready = S.bands.filter((b) => b.train <= 0);
  if (!ready.some((b) => b.id === tourneyPick)) tourneyPick = ready.length ? ready.slice().sort((x, y) => G.bandPower(S, y) - G.bandPower(S, x))[0].id : null;
  const close = () => { S.scenes = S.scenes.filter((x) => x !== sc); hideCard(); readLog(); save(); hud(); afterCard(); };
  // the three rivals, each harder than the last
  const bouts = el('div', 'tbouts');
  const narrow = innerWidth < 560;
  rivals.forEach((nm, i) => { const d = el('div', 'tbout');
    if (narrow) d.append(el('small', null, `Bout ${i + 1}`), el('b', null, nm.replace(/^The /, '')), el('span', null, `${Math.round(G.tourneyPower(S, i))}, ${P.prize[i]} crowns`));
    else d.append(el('small', null, `Bout ${i + 1}, ${P.prize[i]} crowns`), el('b', null, nm), el('span', null, `Strength ${Math.round(G.tourneyPower(S, i))}`));
    bouts.append(d); });
  // the bands to choose from, a few to a page
  const per = innerHeight < 620 || innerWidth < 560 ? 3 : 4, pages = Math.max(1, Math.ceil(S.bands.length / per));
  tourneyPage = Math.min(tourneyPage, pages - 1);
  const list = el('div', 'tlist');
  for (const b of S.bands.slice(tourneyPage * per, tourneyPage * per + per)) {
    const ok = b.train <= 0, o = ok ? G.tourneyOdds(S, b) : null;
    const r = el('button', 'tband' + (b.id === tourneyPick ? ' on' : ''));
    r.append(el('b', null, b.name), el('small', null, ok ? `${G.callingOf(b).name}, ${b.men} strong, strength ${Math.round(o.power)}` : 'Still training'));
    if (ok) { const od = el('span', 'todds'); o.each.forEach((p, i) => od.append(el('i', 'p' + Math.round(p * 4), `${i + 1}`))); r.append(od); r.title = o.each.map((p, i) => `Bout ${i + 1}: ${G.oddsWord(p)}`).join(', '); }
    r.disabled = !ok;
    r.addEventListener('click', () => { tourneyPick = b.id; Snd.play('tap'); showTourney(sc); });
    list.append(r);
  }
  const nav = el('div', 'tnav');
  if (pages > 1) { const pv = btn('bb sm', 'Back', () => { tourneyPage--; showTourney(sc); }); pv.disabled = tourneyPage === 0; const nx = btn('bb sm', 'More bands', () => { tourneyPage++; showTourney(sc); }); nx.disabled = tourneyPage >= pages - 1; nav.append(pv, el('small', null, `${tourneyPage + 1} of ${pages}`), nx); }
  // the picked band, close up
  const b = S.bands.find((x) => x.id === tourneyPick), det = el('div', 'tdet');
  if (b) {
    const o = G.tourneyOdds(S, b), H = b.hero && G.HEROES[b.hero];
    const L = el('div', 'tled');
    const row = (k, v) => { const d = el('div'); d.append(el('span', null, k), el('b', null, v)); L.append(d); };
    row('Arms', G.gearOf(b, 'arms').name); row('Armor', G.gearOf(b, 'armour').name); row('Boots and packs', G.gearOf(b, 'kit').name);
    if (narrow) row(`${G.rankOf(b).name}, ${G.stanceOf(b).name.toLowerCase()}`, `${H ? `with ${H.name}, ` : ''}health ${Math.round(b.hp)}`);
    else { row('Rank and stance', `${G.rankOf(b).name}, ${G.stanceOf(b).name.toLowerCase()}`); row('Hero', H ? H.name : 'None'); row('Health', `${Math.round(b.hp)} in 100`); }
    det.append(el('h3', null, b.name), L,
      el('p', 'tsum', o.each.map((p, i) => `${i ? 'bout' : 'Bout'} ${i + 1} ${G.oddsWord(p)}`).join(', ') + `. Winning all three: ${o.all >= 0.05 ? `${Math.round(o.all * 100)} times in 100` : G.oddsWord(o.all)}. About ${o.crowns} crowns on average.`));
  } else det.append(el('p', 'tsum', 'No band is ready. Muster one at the keep for next Highsun.'));
  const acts = el('div', 'acts');
  const go = btn('big', 'Enter this band', () => { if (!b) return; G.enterTourney(S, b); Snd.play('horn'); close(); });
  go.disabled = !b;
  acts.append(go, btn('big bone', 'Watch from the side', () => { G.skipTourney(S); close(); }));
  const cols = el('div', 'tcols'); const left = el('div', 'tleft'); left.append(list, nav); cols.append(left, det);
  showCard([el('div', 'kick', 'Highsun, the tourney field'), el('h2', null, 'The Highsun tourney'),
    ...(narrow ? [] : [el('p', 'tiny tintro', `Three bouts with blunted spears, each harder than the last; nobody is killed. Champions bring home glad hearts (+${P.mood} content).`)]), bouts, cols, acts], false, 'wide tourney');
}
// What needs the player: the few things worth a look now, each with a way to get there.
function needsNow() {
  const out = [];
  const k = G.keepOf(S);
  for (const f of S.foes) { if (!G.seenFoe(S, f) || S.bands.some((b) => b.goal && b.goal.id === f.id)) continue; out.push({ text: `${f.n} ${(FOE_NAME[f.kind] || ['foe', 'foes'])[1]} in sight, and no band is going.`, go: () => { const [wx, wy] = [f.x * TILE, f.y * TILE]; [cam.x, cam.y] = [wx, wy]; clampCam(); draw(); openUnit('foe', f.id); } }); break; }
  for (const b of S.buildings) if (b.fire > 0) { out.push({ text: `The ${G.BUILDINGS[b.kind].levels[b.level].name.toLowerCase()} is on fire.`, go: () => openPop(b.x, b.y) }); break; }
  if (!G.foodLasts(S).enough) out.push({ text: 'The grain won\u2019t last to Longlight.', go: () => showSpot('field') });
  const idle = (S.folk || []).filter((p) => !p.band && p.trade === 'idle').length;
  if (idle >= 3) out.push({ text: `${idle} folk have no work.`, go: () => { FOLKVIEW.show = 'idle'; FOLKVIEW.page = 0; showRoster(); }, keep: true });
  const worn = S.buildings.find((b) => b.kind !== 'keep' && b.kind !== 'field' && b.work <= 0 && b.cond < 40);
  if (worn) out.push({ text: `The ${G.BUILDINGS[worn.kind].levels[worn.level].name.toLowerCase()} is wearing out.`, go: () => openPop(worn.x, worn.y) });
  if (S.crowns > G.chest(S) * 0.9) out.push({ text: 'The chest is nearly full.', go: () => showSpot('counting') });
  if (S.lord && G.lordDeeds(S).some((d) => !d.locked && !G.lordDeedWhyNot(S, d.id))) out.push({ text: `${G.lordName(S)} has a deed ready.`, go: () => showLord(), keep: true });
  const lone = S.bands.find((b) => !b.hero && G.HERO_ORDER.some((h) => !G.heroRideWhyNot(S, b, h)));
  if (lone) out.push({ text: `A hero could ride with ${lone.name}.`, go: () => showGear(lone.id), keep: true });
  if (S.people >= 20 && G.quartersSettled(S) < G.QUARTER_MAX && G.QUARTER_ORDER.some((q) => !S.buildings.some((b) => b.kind === q) && !G.quarterNeeds(S, q))) out.push({ text: 'A hero could settle a quarter.', go: () => showSpot(G.QUARTER_ORDER.find((q) => !S.buildings.some((b) => b.kind === q) && !G.quarterNeeds(S, q)), true) });
  if (S.bands.length && !S.buildings.some((b) => G.BUILDINGS[b.kind].train) && G.TRAIN_ORDER.some((t) => G.whyNot(S, t, k.x + 3, k.y + 3) !== `Needs ${G.BUILDINGS[t].needs.people} folk.`)) out.push({ text: 'A training ground would make your bands stronger.', go: () => showSpot('drill') });
  return out.slice(0, innerHeight < 620 ? 3 : 6);
}
function needUi() { const nb = $('needbtn'); if (!nb || !S) return; const n = needsNow().length; nb.querySelector('b').textContent = n; nb.classList.toggle('none', !n); nb.setAttribute('aria-label', n ? `${n} things need you` : 'Nothing needs you'); }
function showNeeds() {
  const items = needsNow();
  const list = el('div', 'tree needs');
  for (const it of items) { const r = el('div', 'trow'); const t = el('div', 'tt'); t.append(el('span', 'ntext', it.text)); const go = btn('bb sm', 'Show me', () => { if (!it.keep) hideCard(); it.go(); }); r.append(t, go); list.append(r); }
  if (!items.length) list.append(el('p', 'blurb', 'Nothing needs you just now. The Reach is getting on with it.'));
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('h2', null, 'What needs you'), el('div', 'kick', G.dateText(S)), rule(), list, b], true, 'wide treecard');
}
function showScene(sc) {
  const b = el('div', 'cbtns');
  const next = () => { S.scenes.shift(); save(); hideCard(); hud(); };
  if (sc.kind === 'tourney') { showTourney(sc); return; }
  if (sc.kind === 'petition') {
    const P = G.PETITIONS[sc.id];
    if (!P) { next(); return; }
    for (const an of G.petitionAnswers(S, sc.id)) {
      const why = G.petitionWhyNot(S, sc.id, an.i);
      const o = el('button', 'road petans' + (an.cls ? ' mine' : ''));
      o.append(el('b', null, an.label));
      const sub = el('small'); if (an.cls) sub.append(`${G.LORD_CLASSES[an.cls].name} only \u00b7 `);
      sub.append(deltaLine(G.answerEffects(an).filter(([k]) => k !== 'lordxp')));
      if (sub.childNodes.length) o.append(sub);
      o.disabled = !!why;
      o.addEventListener('click', () => { if (G.petitionAnswer(S, sc.id, an.i)) { Snd.play('tap'); readLog(); next(); } });
      b.append(o);
    }
    // The petition's own painted scene, with the face of the one who brings it at its foot.
    const who = el('div', 'pedhead petscene');
    const pic = el('div', 'petpic');
    if (art('lr-pet-' + sc.id)) pic.append(artImg('lr-pet-' + sc.id, 'petround'), artImg(PET_FACE[sc.id] || 'pt-laborer', 'petface'));
    else pic.append(artImg('fg-t-' + (P.trade || 'hand'), 'pedpt petfig'));
    who.append(pic, el('p', 'hq', P.text));
    const kick = el('div', 'kick petkick'); kick.append(artImg('ic-petition', 'kicon'), el('span', null, `${sc.who} comes to the keep`));
    showCard([kick, el('h2', null, P.title), who, rule(), el('div', 'roads petlist', null), b], false, 'wide petition');
    const list = card.querySelector('.petlist'); for (const o of [...b.querySelectorAll('.petans')]) list.append(o);
    return;
  }
  if (sc.kind === 'title') {
    const T = G.TITLES[sc.title];
    b.append(btn('big', 'Thank you, Ouldeon', next));
    scene('ouldeon', `ouldeon-title-${sc.title}`);
    showCard([el('div', 'kick', 'Ouldeon brings the crown\u2019s charter'), sealH2(sc.title, T.name), ouldeon(), el('p', 'hq', `\u201c${T.line}\u201d`), rule(),
      el('p', 'tiny', `${T.reward} crowns come with the title.${G.TITLES[sc.title + 1] ? ` Next: ${G.TITLES[sc.title + 1].name}.` : ''}`), b]);
  } else if (sc.kind === 'relic') {
    const R = G.RELICS[sc.relic];
    b.append(btn('big', 'Carry it home', next));
    showCard([el('div', 'kick', 'In the vault of the old hold'), el('h2', null, R.name), relicImg(sc.relic), el('p', 'hq', R.text), rule(), el('p', 'tiny', 'Relics stay with the Reach. Menu > Deeds and relics lists them.'), b]);
  } else if (sc.kind === 'star') {
    b.append(btn('big', 'Show me the crater', () => { next(); if (S.star) { cam.x = (S.star.x + 0.5) * TILE; cam.y = (S.star.y + 0.5) * TILE; clampCam(); openUnit('star', S.star.id); } }));
    showCard([el('div', 'kick', 'A falling star'), el('h2', null, 'A star fell in the night'), artImg('lr-crater', 'hbig wide'), el('p', 'hq', 'It struck open ground within sight of the keep. Something glints in the crater, too hot to touch at first.'), rule(), el('p', 'tiny', 'Send a band to bring back the star-iron. A smithy row can forge it into blades for one band.'), b]);
  } else if (sc.kind === 'pedlar') {
    const list = el('div', 'tree pedlar');
    for (const k of sc.offers) {
      const P = G.PEDLAR[k], why = G.pedlarWhyNot(S, k), r = el('div', 'trow');
      const ic = el('i', 'cic relic'); ic.style.backgroundImage = `url(art/${PEDLAR_IC[k]}.webp)`; r.append(ic);
      const t = el('div', 'tt'); t.append(el('b', null, P.name), el('small', null, P.text));
      const gv = el('div', 'tn');
      if (P.give) gv.append(el('span', S.grain < P.need ? 'no' : null, `${P.give.grain} grain`)); else gv.append(costLine(G.pedlarCost(k), true));
      const go = el('button', 'bb sm', why ? (why === 'Not enough in the stores.' ? 'Too dear' : 'Not now') : P.give ? 'Sell' : 'Buy');
      go.disabled = !!why; if (why) go.title = why;
      go.addEventListener('click', () => { if (G.pedlarBuy(S, k)) { Snd.play('coin'); next(); } });
      r.append(t, gv, go); list.append(r);
    }
    b.append(btn('big bone', 'Send the cart on', next));
    const who = el('div', 'pedhead'); who.append(artImg('pt-pedlar', 'pedpt'), el('p', 'hq', '\u201cRoads are long and carts are heavy. One bargain, then I\u2019m away east.\u201d'));
    showCard([el('div', 'kick', `Year ${sc.year}, Greenrise`), el('h2', null, 'A peddler\u2019s cart'), who, list, rule(), b], false, 'wide');
  } else if (sc.kind === 'fair') {
    b.append(btn('big', 'Back to work', next));
    const L = el('div', 'ledger fairl');
    const prize = (k, v) => { const d = el('div'); d.append(el('span', null, k), el('b', null, v)); L.append(d); };
    for (const w of sc.winners.slice(0, 6)) prize(`Best ${G.TRADES[w.trade].name.toLowerCase()}`, w.name);
    if (!sc.winners.length) prize('Games on the green', 'Everyone');
    Snd.play('feast');
    showCard([el('div', 'kick', `Year ${sc.year}, Graymarch`), el('h2', null, 'The harvest fair'), artImg('lr-fair', 'hbig wide'), L, rule(), el('p', 'tiny', 'Each winner learned from showing their trade, and everyone else from watching. Folk are gladder for a month (+8 content).'), b]);
  } else {
    b.append(btn('big', 'Carry on', next));
    scene('triumph', `ouldeon-won-${sc.road}`);
    showCard([el('div', 'kick', 'Ouldeon'), (() => { const h = el('h2', 'sealed'); h.append(artImg('road-' + sc.road, 'seal'), el('span', null, `${G.ROADS[sc.road].name} is won`)); return h; })(), ouldeon(), el('p', 'hq', `\u201c${G.ROAD_WON[sc.road]}\u201d`), rule(),
      el('p', 'tiny', 'The Reach is yours to keep building for as long as you like.'), b]);
  }
}
const PEDLAR_IC = { grain: 'lr-purse', ore: 'ic-ore', timber: 'ic-logs', stone: 'ic-stoneblock', seed: 'ic-seed', tonic: 'ic-tonic' };
const RELIC_ICON = { horn: 'ic-relic-horn', plough: 'ic-relic-plough', level: 'ic-relic-level', charter: 'ic-relic-charter', lamp: 'ic-relic-lamp', bell: 'ic-relic-bell' };
function relicImg(r) {
  const n = RELIC_ICON[r];
  if (n && art(n)) return artImg(n, 'hbig');
  const d = el('span', 'hbig none relic', '\u2726'); return d;
}
// Deeds the heroes ask, the relics from the old holds, and the star-iron.
function showDeeds() {
  const list = el('div', 'tree');
  let any = false;
  for (const h of G.HERO_ORDER) {
    const t = G.taskProgress(S, h);
    if (!S.heroes[h] || !t) continue;
    any = true;
    const r = el('div', 'trow');
    const im = heroImg(h); im.className = im.classList.contains('none') ? 'tic hp hpt none' : 'tic hp';
    const tt = el('div', 'tt'); tt.append(el('b', null, G.HEROES[h].name), el('small', null, t.text));
    if (!t.done && t.year === S.year) { const d = artImg('ic-deed', 'deedic'); tt.firstChild.prepend(d); }
    const n = el('div', 'tn'); n.append(el('span', t.done ? 'ok' : 'no', t.done ? '\u2713 Done' : t.year === S.year ? `${t.n} of ${t.goal}` : 'Next year'));
    r.append(im, tt, n); list.append(r);
  }
  if (!any) list.append(el('p', 'tiny', 'Heroes who settle a quarter ask one deed each year, with a reward.'));
  for (const k of S.relics || []) {
    const R = G.RELICS[k]; const r = el('div', 'trow');
    const ic = el('i', 'cic relic'); if (art(RELIC_ICON[k])) ic.style.backgroundImage = `url(art/${RELIC_ICON[k]}.webp)`;
    const tt = el('div', 'tt'); tt.append(el('b', null, R.name), el('small', null, R.text));
    r.append(ic, tt, el('div', 'tn')); list.append(r);
  }
  const left = (S.holds || []).filter((h) => !h.cleared).length;
  const star = S.starUsed ? 'Star-iron blades: forged.' : S.starIron ? '' : S.star && !S.star.taken ? 'A fallen star waits in its crater.' : '';
  if (S.papers > 0) { const r = el('div', 'trow'); const ic = el('i', 'cic relic'); ic.style.backgroundImage = 'url(art/ic-papers.webp)'; const tt = el('div', 'tt'); tt.append(el('b', null, 'Pike\u2019s papers'), el('small', null, 'They turn the next Auger flock away.')); r.append(ic, tt, el('div', 'tn')); list.append(r); }
  if (S.starIron > 0 && !S.starUsed) { const r = el('div', 'trow'); const ic = el('i', 'cic relic'); ic.style.backgroundImage = 'url(art/ic-stariron.webp)'; const tt = el('div', 'tt'); tt.append(el('b', null, 'Star-iron'), el('small', null, 'A smithy row can forge it into blades.')); r.append(ic, tt, el('div', 'tn')); list.append(r); }
  list.append(el('p', 'tiny', `${left ? `${left} old hold${left > 1 ? 's' : ''} still guard a relic.` : 'Every old hold is broken.'} ${star}`));
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('h2', null, 'Deeds and relics'), el('div', 'kick', `Year ${S.year}`), rule(), list, b], true, 'wide treecard');
}
// The charter: your title, the next one's needs and your road.
function showCharter() {
  const L = el('div', 'ledger charter');
  const row = (a, v, ok) => { L.append(el('span', null, a), el('b', ok === undefined ? null : ok ? 'ok' : 'no', v)); };
  row('Your title', G.TITLES[S.title].name);
  row('Your road', S.road ? G.ROADS[S.road].short : 'Not chosen');
  const need = G.nextTitleNeeds(S);
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  const nodes = [sealH2(S.title, 'Your charter'), rule(), L];
  if (need) {
    nodes.push(el('div', 'kick', `For ${G.TITLES[S.title + 1].name}`));
    const N = el('div', 'ledger charter');
    for (const n of need) { N.append(el('span', null, n.text), el('b', n.done ? 'ok' : 'no', n.done ? 'Done' : 'Not yet')); }
    nodes.push(N);
  }
  if (S.road) {
    const R = G.ROADS[S.road];
    nodes.push(el('p', 'tiny', `${R.name}: ${R.goal}${S.road !== 'steward' ? ` Eyries left: ${G.eyriesLeft(S)}.` : ''}${S.won ? ' Won.' : ''}`));
  }
  nodes.push(b);
  showCard(nodes, true);
}
// Choose which kind of Reach to settle. Each choice shows a small map of the very ground it would be.
let mapSeeds = null;
function miniMap(seed, map) {
  const S2 = G.newGame({ seed, map }), cv = document.createElement('canvas'), z = 4;
  cv.width = G.MAP_W * z; cv.height = G.MAP_H * z; cv.className = 'mini';
  const c = cv.getContext('2d');
  for (let y = 0; y < G.MAP_H; y++) for (let x = 0; x < G.MAP_W; x++) { c.fillStyle = MINI_COL[S2.tiles[y * G.MAP_W + x]] || '#555'; c.fillRect(x * z, y * z, z, z); }
  const dot = (x, y, col, r) => { c.fillStyle = '#1a120c'; c.beginPath(); c.arc(x * z + z / 2, y * z + z / 2, r + 1.2, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x * z + z / 2, y * z + z / 2, r, 0, 7); c.fill(); };
  const k = S2.buildings[0]; dot(k.x + 0.5, k.y + 0.5, '#f0c35c', 4);
  for (const e of S2.eyries) dot(e.x, e.y, '#c0503a', 3);
  for (const h of S2.holds) dot(h.x, h.y, '#d8d2c4', 3);
  for (const t of S2.towers || []) dot(t.x, t.y, '#b0763a', 2.6);
  return cv;
}
function showMaps(back) {
  if (!mapSeeds) mapSeeds = G.MAP_ORDER.map(() => 1 + Math.floor(Math.random() * 1e6));
  const list = el('div', 'roads maps');
  G.MAP_ORDER.forEach((m, i) => {
    const M = G.MAPS[m], o = el('button', 'road map');
    const legend = `${M.holds} old holds, ${M.eyries} eyries`;
    const pic = el('div', 'mpic'); pic.append(artImg('lr-map-' + m, 'vign'), miniMap(mapSeeds[i], m));
    o.append(pic, el('b', null, M.name), el('span', null, legend), el('small', null, M.blurb));
    o.addEventListener('click', () => { const sd = mapSeeds[i]; mapSeeds = null; begin(G.newGame({ seed: sd, map: m })); });
    list.append(o);
  });
  const b = el('div', 'cbtns');
  const row = el('div', 'pair'); row.append(btn('big bone half', 'Back', () => back()), btn('big bone half', 'Other maps', () => { mapSeeds = null; showMaps(back); })); b.append(row);
  showCard([el('div', 'kick', 'A new Reach'), el('h2', null, 'Where will you settle?'), rule(), list,
    el('p', 'tiny maplegend', 'On each map, gold is your keep, red the Auger eyries, white the old holds and brown the old watchtowers.'), b], false, 'wide');
}

// ---------- the lord of the keep ----------
// Made at the start of a Reach: a name, Lord or Lady, and a calling. Afterwards the round button under the
// view button opens the lord's sheet: level, experience, the calling's gift and its three deeds.
let lordDraft = null;
function showLordMaker() {
  const L = S.lord || G.newLord();
  if (!lordDraft) lordDraft = { name: L.name, title: L.title, cls: L.cls };
  const D = lordDraft;
  const nm = document.createElement('input'); nm.type = 'text'; nm.maxLength = 18; nm.value = D.name; nm.className = 'lname'; nm.setAttribute('aria-label', 'Your name'); nm.autocomplete = 'off'; nm.spellcheck = false;
  nm.addEventListener('input', () => { D.name = nm.value; });
  const dice = el('button', 'sw dice', 'Another name'); dice.addEventListener('click', () => { const pick = G.LORD_NAMES.filter((n) => n !== D.name); D.name = pick[Math.floor(Math.random() * pick.length)]; nm.value = D.name; Snd.play('tap'); });
  const nameRow = el('div', 'lrow'); nameRow.append(nm, dice);
  const tRow = el('div', 'tabs ltitle');
  for (const t of ['Lord', 'Lady']) { const b = el('button', 'tab' + (D.title === t ? ' on' : ''), t); b.addEventListener('click', () => { D.title = t; Snd.play('tap'); showLordMaker(); }); tRow.append(b); }
  const list = el('div', 'roads lords');
  for (const k of G.LORD_ORDER) {
    const C = G.LORD_CLASSES[k], o = el('button', 'road lordc' + (D.cls === k ? ' on' : ''));
    o.append(artImg(G.lordArt({ title: D.title, cls: k }), 'med lpt'), el('b', null, C.name), el('small', null, C.blurb));
    o.addEventListener('click', () => { D.cls = k; Snd.play('tap'); showLordMaker(); });
    list.append(o);
  }
  const b = el('div', 'cbtns');
  b.append(btn('big', 'Take the keep', () => {
    const name = (D.name || '').trim() || G.LORD_NAMES[0];
    const keep = S.lord && S.lord.made === false && S.lord.xp > 0 ? S.lord : null;
    S.lord = Object.assign(G.newLord(name, D.cls, D.title), keep ? { xp: keep.xp, lv: keep.lv, ready: keep.ready } : {}, { made: true });
    lordDraft = null; Snd.play('herocame'); save(); hideCard(); lordUi(); begin(S);
  }));
  showCard([el('div', 'kick', 'The keep needs a lord'), el('h2', null, 'Who holds the keep?'), rule(), nameRow, tRow, list,
    el('p', 'tiny', 'Your lord grows with the Reach and gains a level as it is built, defended and held. Each calling helps in its own way.'), b], false, 'wide lordmake');
}
function lordUi() {
  const lb = $('lordbtn'); if (!lb || !S || !S.lord) return;
  const C = G.lordClass(S);
  const want = `art/${G.lordArt(S.lord)}.webp`; const im = lb.querySelector('img'); if (im.getAttribute('src') !== want) im.src = want; void C;
  lb.querySelector('b').textContent = S.lord.lv;
  lb.classList.toggle('ready', G.lordDeeds(S).some((d) => !d.locked && !G.lordDeedWhyNot(S, d.id)));
  lb.setAttribute('aria-label', `${G.lordName(S)}, level ${S.lord.lv}`);
}
function showLord() {
  if (!S || !S.lord) return;
  const L = S.lord, C = G.lordClass(S);
  const head = el('div', 'lhead');
  const next = G.LORD_XP[L.lv];
  const bar = el('div', 'xpbar'); const fill = el('i'); fill.style.width = next ? `${Math.round(100 * (L.xp - G.LORD_XP[L.lv - 1]) / (next - G.LORD_XP[L.lv - 1]))}%` : '100%'; bar.append(fill);
  const info = el('div', 'linfo'); info.append(el('b', null, `${C.name}, level ${L.lv}`), bar, el('small', null, next ? `${Math.max(0, next - Math.round(L.xp))} to level ${L.lv + 1}` : 'The highest level'));
  head.append(artImg(G.lordArt(L), 'lic lpt'), info);
  const gift = el('p', 'lgift'); gift.append(el('b', null, 'Always: '), C.giftText(G.lordGiftPct(S)) + '.');
  const list = el('div', 'tree ldeeds');
  for (const d of G.lordDeeds(S)) {
    const why = G.lordDeedWhyNot(S, d.id);
    const r = el('div', 'trow ldeed' + (d.locked ? ' locked' : ''));
    const t = el('div', 'tt'); t.append(el('b', null, d.name), el('small', null, d.text));
    const go = el('button', 'bb sm' + (why ? ' need' : ''), why ? (d.locked ? `Level ${d.lv}` : d.waits ? `In ${d.waits} days` : 'Not needed') : 'Do it');
    go.disabled = !!why; if (why) go.title = why;
    go.addEventListener('click', () => { if (G.lordDeed(S, d.id)) { readLog(); save(); hud(); lordUi(); hideCard(); dirty = true; } });
    r.append(t, go); list.append(r);
  }
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('div', 'kick', G.lordName(S)), el('h2', null, 'The lord of the keep'), rule(), head, gift, list,
    el('p', 'tiny', 'Experience comes as buildings go up, raiders are driven off, eyries and old holds are broken and years are held.'), b], true, 'wide lordsheet');
}
function showLost() {
  const b = el('div', 'cbtns');
  b.append(btn('big', 'Start a new Reach', () => showMaps(showLost)));
  showCard([el('h2', null, 'The Reach stands empty'), rule(), el('p', null, 'The last of your folk have gone west again. Keep the granaries full before winter, and the stores ahead of the settlers.'), b]);
}

// ---------- save files, to move a Reach to another device ----------
// Inside a sandboxed frame (the private playable copy on claude.ai) downloads and the share sheet
// are refused, so the save is shown as text to copy, and a pasted save can be loaded.
const framed = (() => { try { return window.top !== window.self; } catch { return true; } })();
function copyCard(text) {
  const ta = el('textarea', 'savetext'); ta.value = text; ta.readOnly = true;
  const note = el('p', 'tiny', 'Copy this and keep it in a note or a message to yourself. On the other device, open the menu, choose Load from a file and paste it in.');
  const b = el('div', 'cbtns');
  b.append(btn('big', 'Copy the save', () => {
    const done = () => { note.textContent = 'Copied. Paste it on the other device.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => { ta.select(); note.textContent = 'Select the text and copy it.'; });
    else { ta.select(); note.textContent = 'Select the text and copy it.'; }
  }), btn('big bone', 'Back', showMenu));
  showCard([el('h2', null, 'Your saved Reach'), rule(), ta, note, b], true);
}
function pasteCard() {
  const ta = el('textarea', 'savetext'); ta.placeholder = 'Paste a saved Reach here';
  const b = el('div', 'cbtns');
  b.append(btn('big', 'Load it', () => loadText(ta.value)), btn('big bone', 'Choose a file', () => { picker.value = ''; picker.click(); }), btn('big bone', 'Back', () => (S ? showMenu() : showTitle())));
  showCard([el('h2', null, 'Load a saved Reach'), rule(), ta, b], true);
}
async function exportSave() {
  if (!S) return;
  save();
  const text = G.exportFile(S), name = G.fileName(S);
  if (framed) { copyCard(text); return; }
  const blob = new Blob([text], { type: 'application/json' });
  // Phones get the share sheet (Save to Files, AirDrop, mail); computers get a download.
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ files: [file], title: 'The Lost Reach save' });
      toast(`Saved to a file: ${name}`, 'good');
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(`Saved to a file: ${name}`, 'good');
}
const picker = document.createElement('input');
picker.type = 'file'; picker.accept = '.json,application/json'; picker.hidden = true;
document.body.append(picker);
function pickFile() { if (framed) { pasteCard(); return; } picker.value = ''; picker.click(); }
picker.addEventListener('change', async () => {
  const f = picker.files && picker.files[0];
  if (!f) return;
  let text = '';
  try { text = await f.text(); } catch { text = ''; }
  loadText(text);
});
function loadText(text) {
  const r = G.importFile(text.trim());
  const back = () => (S ? showMenu() : showTitle());
  if (!r.ok) {
    const b = el('div', 'cbtns'); b.append(btn('big', 'Back', back));
    showCard([el('h2', null, 'That file could not be loaded'), rule(), el('p', null, r.why), b]);
    return;
  }
  const cur = S || loadSave();
  const theirs = `year ${r.state.year}, ${G.dateText(r.state)}, ${r.state.people} folk.`;
  const use = () => { Snd.start(); S = null; begin(r.state); toast('Your Reach is loaded from the file.', 'good'); };
  if (!cur) { use(); return; }
  const b = el('div', 'cbtns');
  b.append(btn('big', 'Replace it', use), btn('big bone', 'Keep this one', back));
  showCard([el('h2', null, 'Replace this Reach?'), rule(),
    el('p', null, `The Reach on this device: year ${cur.year}, ${G.dateText(cur)}, ${cur.people} folk.`),
    el('p', null, `The one in the file: ${theirs}`),
    el('p', 'tiny', 'The Reach on this device is replaced and cannot be brought back, unless you saved it to a file first.'), b]);
}

// ---------- first-time tips ----------
const COACH = {
  start: 'Tap open grass inside the dashed line to build. A field and a woodcutters\u2019 camp beside the forest make a good start.',
  built: 'Fields give a little grain in early summer and the full harvest in Reaping and Ashfall. Winter eats the stores, so build a granary before then.',
};
let coachStep = null;
function coach(step) {
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem('lr-coach') || '{}'); } catch { /* fresh */ }
  if (seen[step]) return;
  coachStep = step;
  const c = $('coach');
  const ok = el('button', null, 'Got it');
  ok.addEventListener('click', () => {
    seen[step] = 1; try { localStorage.setItem('lr-coach', JSON.stringify(seen)); } catch { /* private */ }
    c.hidden = true; coachStep = null;
  });
  c.replaceChildren(el('span', null, COACH[step]), ok);
  c.hidden = false;
}
function coachNext(ev) {
  if (ev === 'built' && coachStep === 'start') { $('coach').querySelector('button').click(); coach('built'); }
  else if (ev === 'built' && !coachStep) coach('built');
}


// ---------- the guide ----------
// Ouldeon's guide walks a new lord through the Reach one step at a time: the town first, then, once
// folk are many enough or raiders appear, the bands and the fights. Each step ticks itself off when
// the thing is done; "Show me" opens the right menu on the right spot. The steps' words are drafts.
const has = (k) => S.buildings.some((b) => b.kind === k);
const seenFoes = () => S.foes.filter((f) => G.seenFoe(S, f));
const battleTime = () => S.people >= 18 || S.year > 1 || seenFoes().length > 0;
const GUIDE = [
  { id: 'field', text: 'Build a field. Tap open grass inside the dashed line, then choose Field.', done: () => has('field'), show: () => showSpot('field') },
  { id: 'woodcut', text: 'Build a woodcutters\u2019 camp beside the forest. Timber pays for nearly everything.', done: () => has('woodcut'), show: () => showSpot('woodcut') },
  { id: 'cottage', text: 'Build a cottage. Settlers only come when there are beds for them.', done: () => has('cottage'), show: () => showSpot('cottage') },
  { id: 'granary', text: 'Build a granary. The harvest rots without one, and winter eats the stores.', done: () => has('granary'), show: () => showSpot('granary') },
  { id: 'time', text: 'Let the year run. Tap + for a faster speed. Crops grow through summer, and the big harvest comes in Reaping and Ashfall.', done: () => S.day >= 28 || S.year > 1, show: () => glow('faster') },
  { id: 'quarry', text: 'Build a quarry beside rock. Upgrades need stone.', done: () => has('quarry'), show: () => showSpot('quarry') },
  { id: 'upgrade', text: 'Upgrade a building: tap it and choose Upgrade. A house holds more folk than a cottage.', done: () => S.buildings.some((b) => b.kind !== 'keep' && b.level > 0), show: () => showUpgrade() },
  { id: 'market', text: 'Build a market. It brings in more tithe and keeps folk content.', done: () => has('market'), show: () => showSpot('market') },
  { id: 'folk', text: 'Tap one of the folk walking about. You can see what they do and set their trade, or have them practice to get better.', done: () => !!guideState().folk, show: () => { const p = (S.folk || []).find((o) => !o.band); if (p) openUnit('folk', p.id); } },
  { id: 'tree', text: 'Grow to 20 folk. The building tree shows what each hero\u2019s quarter needs.', done: () => S.people >= 20, show: () => showTree('q') },
  { id: 'quarter', text: 'Build a quarter: tap open grass, then the Quarters tab. A hero comes to live there.', done: () => G.QUARTER_ORDER.some(has), show: () => showSpot(G.QUARTER_ORDER.find((k) => !G.quarterNeeds(S, k)) || 'forge', true) },
  { id: 'muster', battle: true, text: 'Be ready for raiders: tap the keep, choose Muster, then pick who to muster. Each trade brings its own skills.', done: () => S.bands.length > 0 || S.life.turned > 0, show: () => { const k = G.keepOf(S); openPop(k.x, k.y); } },
  { id: 'send', battle: true, text: 'When the band is trained, tap it, choose Send, then tap where it should go. Bands guard what they stand beside.', done: () => !!guideState().sent, show: () => { const b = S.bands.find((x) => x.train <= 0) || S.bands[0]; if (b) openUnit('band', b.id); } },
  { id: 'fight', battle: true, text: 'Augers raid your granaries. When a flock is in sight, tap it to see every band, then send one or all to drive it off.', done: () => S.life.turned > 0, show: () => { const f = seenFoes()[0]; if (f) openUnit('foe', f.id); else status('No raiders in sight yet. The Fox on the rooftops sees them coming from further off.'); } },
  { id: 'eyrie', battle: true, text: 'Eyries breed the raiders. When your bands are strong, send them together at an eyrie to break it.', done: () => S.life.eyries > 0, show: () => { const e = S.eyries.find((x) => !x.cleared); if (e) openUnit('eyrie', e.id); } },
];
function guideState() { if (!S.guide) S.guide = { done: {}, off: false, sent: 0 }; return S.guide; }
// The step to show now: raiders in sight with no band jump the queue; battle steps wait until it's time.
function guideNow() {
  const g = guideState();
  for (const st of GUIDE) if (!g.done[st.id] && st.done()) g.done[st.id] = 1;
  if (g.off) return null;
  if (seenFoes().length && !g.done.muster) return GUIDE.find((st) => st.id === 'muster');
  return GUIDE.find((st) => !g.done[st.id] && (!st.battle || battleTime())) || null;
}

// ---------- tips ----------
// Short tips for things a new lord may not know yet. Each shows once per Reach, when its moment comes:
// urgent ones (hunger, fire) come ahead of the guide's next step, the rest wait until no step shows.
// The tips' words are drafts.
const notKeep = (b) => b.kind !== 'keep';
const TIPS = [
  { id: 'fire', urgent: true, when: () => S.buildings.some((b) => b.fire > 0), text: () => 'A building is on fire. Tap it and send a bucket line before it burns down. A well nearby puts fires out by itself.', show: () => { const b = S.buildings.find((o) => o.fire > 0); if (b) openPop(b.x, b.y); } },
  { id: 'hungry', urgent: true, when: () => S.people >= 8 && G.weeksOfFood(S) < 5 && !G.HARVEST_MONTHS.includes(G.monthOf(S)), text: () => { const w = Math.max(1, G.weeksOfFood(S)); return `Grain runs out in about ${w === 1 ? 'a week' : w + ' weeks'}. More fields, a fisher\u2019s hut by water or grain from the peddler keep folk fed.`; }, show: () => showSpot('field') },
  { id: 'beds', when: () => S.people >= G.beds(S) && S.people >= 10, text: () => 'Every bed is taken, so no more settlers come. Build another cottage, or upgrade one to a house.', show: () => showSpot('cottage') },
  { id: 'full', when: () => S.grain >= G.store(S) * 0.9 && G.store(S) > 0, text: () => 'Your granaries are nearly full, and grain past the top is lost. Build another granary or upgrade one.', show: () => showSpot('granary') },
  { id: 'idle', when: () => G.idle(S) >= 4, text: () => `${G.idle(S)} folk have no work. A new workplace puts them to use, or tap one of them and have them practice a trade.`, show: () => showSpot(has('woodcut') ? 'quarry' : 'woodcut') },
  { id: 'mood', when: () => S.mood < 40, text: () => 'Folk are unhappy, and unhappy folk leave. A market, a feast from the keep or a repaired watchtower cheers them.', show: () => { const k = G.keepOf(S); openPop(k.x, k.y); } },
  { id: 'worn', when: () => S.buildings.some((b) => notKeep(b) && b.work <= 0 && b.cond < 50 && !b.burnt), text: () => 'A building is worn and works at half pace. Keep crowns in the chest so upkeep is paid, and it mends itself.', show: () => { const b = S.buildings.find((o) => notKeep(o) && o.work <= 0 && o.cond < 50); if (b) openPop(b.x, b.y); } },
  { id: 'tower', when: () => (S.towers || []).some((t) => !t.fixed && !G.towerWhyNot(S, t)), text: () => 'An old watchtower stands inside the Reach. Tap it to repair it: it sees raiders coming and shoots Augers that pass close.', show: () => { const t = S.towers.find((o) => !o.fixed && !G.towerWhyNot(S, o)); if (t) openUnit('tower', t.id); } },
  { id: 'well', when: () => S.year >= 2 && G.monthOf(S) <= 2 && !has('well'), text: () => 'Fires start in the dry months from Longlight to Goldturn. A well puts out fires near it, so build one among your cottages.', show: () => showSpot('well') },
  { id: 'lord', when: () => S.lord && S.lord.made && S.day >= 8 && G.lordDeeds(S).some((d) => !d.locked && !G.lordDeedWhyNot(S, d.id)), text: () => `${G.lordName(S)} can act. Tap the round button at the top left to see the lord\u2019s deeds.`, show: () => showLord() },
  { id: 'speed', when: () => S.day >= 6 && S.year === 1 && speedIx === 0 && S.buildings.length >= 4, text: () => 'Waiting for crops? Tap + to make time run faster, and \u2212 to slow it again.', show: () => glow('faster') },
];
function tipNow(urgentOnly) {
  const g = guideState(); if (!g.tips) g.tips = {};
  return TIPS.find((t) => !g.tips[t.id] && (!urgentOnly || t.urgent) && t.when()) || null;
}
function showTip(t) {
  const g = guideState(); const c = $('coach');
  if (guideShown === 'tip:' + t.id && !c.hidden) return;
  guideShown = 'tip:' + t.id;
  const done = () => { g.tips[t.id] = 1; save(); c.hidden = true; guideShown = null; guideTick(true); };
  const x = el('button', 'x'); x.setAttribute('aria-label', 'Close the tip'); x.addEventListener('click', done);
  const show = el('button', 'show', 'Show me');
  show.addEventListener('click', () => { Snd.play('tap'); g.tips[t.id] = 1; save(); c.hidden = true; guideShown = null; t.show(); });
  const txt = el('div', 'gtxt'); txt.append(el('small', null, 'A tip from Ouldeon'), el('span', null, t.text()));
  c.replaceChildren(x, txt, show); c.hidden = false;
}
let guideShown = null;
function guideTick(quiet) {
  if (!S) return;
  const g = guideState();
  const before = Object.keys(g.done).length;
  const st = guideNow();
  const after = Object.keys(g.done).length;
  if (!quiet && after > before && guideShown) Snd.play('built');
  const c = $('coach');
  if (!g.off) { const tp = tipNow(!!st); if (tp) { showTip(tp); return; } }
  if (guideShown && guideShown.startsWith('tip:')) return;
  if (!st) {
    c.hidden = true; guideShown = null;
    if (!g.off && !g.finished && after === GUIDE.length) { g.finished = 1; toast('That\u2019s the whole guide. The Reach is yours to grow.', 'good'); }
    return;
  }
  if (guideShown === st.id && !c.hidden) return;
  guideShown = st.id;
  const n = GUIDE.indexOf(st) + 1;
  const x = el('button', 'x'); x.setAttribute('aria-label', 'Hide the guide');
  x.addEventListener('click', () => { g.off = true; c.hidden = true; guideShown = null; save(); status('The guide is hidden. You can turn it on again in the menu.'); });
  const show = el('button', 'show', 'Show me');
  show.addEventListener('click', () => { Snd.play('tap'); st.show(); });
  const txt = el('div', 'gtxt');
  txt.append(el('small', null, `${st.battle ? 'Bands and battles' : 'Settling the Reach'} \u00b7 step ${n} of ${GUIDE.length}`), el('span', null, st.text));
  c.replaceChildren(x, txt, show);
  c.hidden = false;
}
function guideOn() { return !guideState().off; }
function toggleGuide() { const g = guideState(); g.off = !g.off; guideShown = null; save(); guideTick(true); return !g.off; }
// "Show me": the nearest good spot for a building, with the build menu open on it.
// Shorter names for the build tiles, so each fits on one line; the full name shows on the building itself.
const TILE_NAME = { woodcut: 'Woodcutters', counting: 'Counting', fishery: 'Fishers', butts: 'Archery butts', course: 'Running course', archers: 'Archers' };
const TRAIN_SHORT = { drill: 'Foot bands drill', butts: 'Hunters shoot', course: 'Swift bands run', staffs: 'Wardens drill' };
const trainWho = (kind) => { const d = G.DISCIPLINES[G.BUILDINGS[kind].train]; const n = d.callings.map((k) => G.CALLINGS[k].name.replace('Keepers\u2019 ', '')); return n.length > 2 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n.join(' and '); };
const SHORT_NAME = { woodcut: 'woodcutters', quarry: 'a quarry', lodge: 'the lodge', dock: 'the dock', roofs: 'the rooftops', forge: 'the forge', keepers: 'the Keepers', hall: 'the hall', market: 'a market', granary: 'a granary', mine: 'a mine' };
function showSpot(kind, quarters) {
  const k = G.keepOf(S); let best = null;
  for (let y = 0; y < G.MAP_H; y++) for (let x = 0; x < G.MAP_W; x++) {
    if (G.whyNot(S, kind, x, y)) continue;
    const d = Math.hypot(x - k.x - 0.5, y - k.y - 0.5);
    if (!best || d < best.d) best = { x, y, d };
  }
  if (!best) { status(G.quarterNeeds(S, kind) || 'There is no room for that inside the Reach yet.'); return; }
  buildTab = quarters || G.BUILDINGS[kind].quarter ? 'q' : G.BUILDINGS[kind].train ? 't' : G.BUILDINGS[kind].defense ? 'd' : 'b';
  openPop(best.x, best.y);
}
function showUpgrade() {
  const b = S.buildings.find((o) => o.kind !== 'keep' && o.work <= 0 && G.BUILDINGS[o.kind].levels[o.level + 1]);
  if (b) openPop(b.x, b.y); else status('Build something first, then tap it to upgrade.');
}
function glow(id) { const b = $(id); if (!b) return; b.classList.add('glow'); setTimeout(() => b.classList.remove('glow'), 3200); }

// ---------- the building tree ----------
// What each building needs, and what its three levels are called: town buildings on one page, the
// heroes' quarters (and bands) on the other, so neither page scrolls.
// One of the folk: what they do, how good they are, and the player's orders for them.
function folkPop(p) {
  if (S.guide) S.guide.folk = 1;
  const T = G.TRADES[p.trade], lv = T ? G.skillOf(p, p.trade) : 0;
  const band = p.band && S.bands.find((b) => b.id === p.band);
  const best = G.TRADE_ORDER.slice().sort((a, b) => (p.xp[b] || 0) - (p.xp[a] || 0))[0];
  const bl = G.skillOf(p, best);
  const next = T && G.SKILL_XP[lv + 1];
  const st = el('div', 'stats two');
  st.append(stat(band ? band.name : p.practise ? 'Practicing' : T ? T.work : 'No work for now', T ? `${G.SKILL_NAMES[lv]}${next ? `, ${Math.ceil(next - (p.xp[p.trade] || 0))} to go` : ''}` : 'Resting'),
    stat('Best at', `${G.TRADES[best].name}, ${G.SKILL_NAMES[bl].toLowerCase()}`));
  const body = el('div', 'body');
  body.append(st);
  const jobs = G.tradeJobs(S);
  const grid = el('div', 'tgrid');
  for (const t of G.TRADE_ORDER) {
    if (!jobs[t] && p.trade !== t) continue;
    const b = el('button', 'tchip' + (p.trade === t ? ' on' : ''));
    b.append(el('span', null, G.TRADES[t].name), el('small', null, G.SKILL_NAMES[G.skillOf(p, t)]));
    b.disabled = !!band;
    b.addEventListener('click', () => { if (G.setTrade(S, p, t)) { G.setPractise(S, p, false); p.pin = true; Snd.play('tap'); save(); renderPop(); hud(); } });
    grid.append(b);
  }
  if (!grid.children.length) grid.append(el('p', 'blurb', 'Build fields, woodcutters and quarries to give folk work.'));
  else if (T && G.teaches(S, p.trade) && lv < G.MASTER_TEACHES) st.children[1].querySelector('span').textContent = 'A master teaches here';
  body.append(grid);
  const acts = el('div', 'acts');
  const pr = el('button', 'gb', p.practise ? 'Back to work' : 'Practice');
  pr.disabled = !!band || (!T && !p.practise);
  pr.addEventListener('click', () => { G.setPractise(S, p, !p.practise); Snd.play('tap'); save(); renderPop(); hud(); });
  const fr = el('button', 'bb', 'They choose');
  fr.disabled = !!band || !p.pin;
  fr.addEventListener('click', () => { G.freeTrade(S, p); save(); renderPop(); hud(); });
  acts.append(pr, fr); body.append(acts);
  showPop('bld folk', [header(p.name, band ? 'In a band' : p.pin ? 'Set by you' : ''), body]);
}
// The folk as a whole: how many work each trade, how skilled they are, and who is practicing.
const TRADE_PLURAL = { farm: 'Farmers', wood: 'Woodcutters', stone: 'Quarrymen', mine: 'Miners', hunt: 'Hunters', sea: 'Dockhands', scout: 'Scouts', smith: 'Smiths', mend: 'Menders', hand: 'Hands' };
function showFolk() {
  G.syncFolk(S);
  const list = el('div', 'tree');
  const jobs = G.tradeJobs(S);
  for (const t of G.TRADE_ORDER) {
    const all = S.folk.filter((p) => !p.band && p.trade === t), work = all.filter((p) => !p.practise), prac = all.filter((p) => p.practise);
    if (!jobs[t] && !all.length) continue;
    const r = el('div', 'trow');
    const ic = el('i', 'cic tr'); ic.style.backgroundColor = TRADE_COL[t]; ic.style.backgroundImage = `url(art/${t === 'scout' ? 'fg-c-scouts' : t === 'mine' ? 'fg-t-stone' : 'fg-t-' + t}.webp)`;
    const sk = G.tradeSkill(S, t);
    const tt = el('div', 'tt'); const more = Math.round((G.tradeBoost(S, t) - 1) * 100);
    tt.append(el('b', null, TRADE_PLURAL[t]), el('small', null, `${G.TRADES[t].work}${more >= 1 ? `, ${G.SKILL_NAMES[Math.round(sk)].toLowerCase()} on the whole, bringing in ${more} in 100 more` : ''}`));
    const n = el('div', 'tn'); n.append(el('span', work.length >= jobs[t] ? 'ok' : 'no', `${work.length} of ${jobs[t]} places`)); if (G.teaches(S, t)) { const sp = el('span', 'ok', 'A master teaches'); sp.prepend(artImg('ic-master', 'mic')); n.append(sp); } else if (prac.length) n.append(el('span', 'no', `${prac.length} practicing`));
    r.append(ic, tt, n); list.append(r);
  }
  const idle = S.folk.filter((p) => !p.band && p.trade === 'idle').length, inBands = S.folk.filter((p) => p.band).length;
  list.append(el('p', 'tiny', `${idle} without work, ${inBands} in bands. Tap anyone walking in the Reach to set their trade or have them practice. Practicing folk learn faster but don't work.`));
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('h2', null, 'The folk of the Reach'), folkTabs('t'), rule(), list, b], true, 'wide treecard');
}
function folkTabs(on) {
  const t = el('div', 'seg ttabs');
  for (const [k, name] of [['t', 'Trades'], ['r', `Everyone (${S.people})`]]) { const b = el('button', on === k ? 'on' : null, name); b.addEventListener('click', () => (k === 't' ? showFolk() : showRoster())); t.append(b); }
  return t;
}
// Milestone 19: everyone in the Reach on one list, to find who is good at what. Filter by what they are
// doing or by a skill, sort, and tap anyone to see them in the Reach and give them orders.
const FOLKVIEW = { show: 'all', skill: '', sort: 'skill', page: 0 };
const rosterPage = () => (innerHeight < 620 ? 5 : innerHeight < 760 && innerWidth < 560 ? 6 : 7);
function showRoster() {
  G.syncFolk(S);
  const bandOf = (p) => p.band && S.bands.find((o) => o.id === p.band);
  const best = (p) => G.TRADE_ORDER.slice().sort((a, b) => (p.xp[b] || 0) - (p.xp[a] || 0))[0];
  let list = S.folk.slice();
  const F = FOLKVIEW;
  if (F.show === 'idle') list = list.filter((p) => !p.band && p.trade === 'idle');
  else if (F.show === 'practice') list = list.filter((p) => !p.band && p.practise);
  else if (F.show === 'bands') list = list.filter((p) => p.band);
  else if (F.show === 'work') list = list.filter((p) => !p.band && !p.practise && p.trade !== 'idle');
  const key = (p) => (F.skill ? p.xp[F.skill] || 0 : p.xp[best(p)] || 0);
  if (F.skill) list = list.filter((p) => (p.xp[F.skill] || 0) > 0);
  list.sort(F.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : F.sort === 'trade' ? (a, b) => (a.band ? 'zz' : a.trade).localeCompare(b.band ? 'zz' : b.trade) || key(b) - key(a) : (a, b) => key(b) - key(a) || a.name.localeCompare(b.name));
  const ROSTER_PAGE = rosterPage();
  const pages = Math.max(1, Math.ceil(list.length / ROSTER_PAGE));
  F.page = Math.min(F.page, pages - 1);
  // the filters: what they're doing, a skill to look for, and the order
  const bar = el('div', 'rbar');
  const sel = (opts, val, on) => { const x = document.createElement('select'); x.className = 'rsel'; for (const [v, t] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = t; if (v === val) o.selected = true; x.append(o); } x.addEventListener('change', () => { on(x.value); F.page = 0; showRoster(); }); return x; };
  bar.append(sel([['all', 'Everyone'], ['work', 'At work'], ['idle', 'Without work'], ['practice', 'Practicing'], ['bands', 'In bands']], F.show, (v) => (F.show = v)),
    sel([['', 'Any skill'], ...G.TRADE_ORDER.map((t) => [t, `Skilled at ${G.TRADES[t].work.toLowerCase()}`])], F.skill, (v) => (F.skill = v)),
    sel([['skill', 'Most skilled'], ['name', 'By name'], ['trade', 'By work']], F.sort, (v) => (F.sort = v)));
  const rows = el('div', 'tree roster'); rows.style.setProperty('--rows', ROSTER_PAGE);
  for (const p of list.slice(F.page * ROSTER_PAGE, (F.page + 1) * ROSTER_PAGE)) {
    const bd = bandOf(p), T = G.TRADES[p.trade];
    const sk = F.skill || best(p), lv = G.skillOf(p, sk);
    const r = el('button', 'trow rrow');
    const ic = el('i', 'cic tr'); const tt = bd ? 'band' : p.trade; ic.style.backgroundColor = TRADE_COL[p.trade] || TRADE_COL.idle;
    ic.style.backgroundImage = `url(art/${bd ? 'fg-c-' + bd.calling : tt === 'scout' ? 'fg-c-scouts' : tt === 'mine' ? 'fg-t-stone' : tt === 'idle' ? 'fg-t-hand' : 'fg-t-' + tt}.webp)`;
    const t = el('div', 'tt'); t.append(el('b', null, p.name), el('small', null, bd ? `In ${bd.name}` : p.practise ? `Practicing as a ${T ? T.name.toLowerCase() : 'hand'}` : T ? `${T.work}${p.pin ? ', set by you' : ''}` : 'Without work'));
    const n = el('div', 'tn'); n.append(el('span', lv >= 3 ? 'ok' : null, `${G.SKILL_NAMES[lv]}`), el('small', null, G.TRADES[sk].name));
    r.append(ic, t, n);
    r.addEventListener('click', () => findPerson(p));
    rows.append(r);
  }
  if (!list.length) rows.append(el('p', 'tiny', 'Nobody fits that. Try another skill or show everyone.'));
  const pager = el('div', 'rpager');
  const prev = btn('bb sm', '\u2039', () => { F.page--; showRoster(); }), nxt = btn('bb sm', '\u203a', () => { F.page++; showRoster(); });
  prev.disabled = F.page <= 0; nxt.disabled = F.page >= pages - 1; prev.setAttribute('aria-label', 'Previous page'); nxt.setAttribute('aria-label', 'Next page');
  pager.append(prev, el('span', null, `${list.length} ${list.length === 1 ? 'person' : 'people'} \u00b7 page ${F.page + 1} of ${pages}`), nxt);
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('h2', null, 'The folk of the Reach'), folkTabs('r'), bar, rows, pager, b], true, 'wide treecard rostercard');
}
// Show one person in the Reach with their card open; a band's folk open their band.
function findPerson(p) {
  hideCard();
  if (p.band) { const bd = S.bands.find((o) => o.id === p.band); if (bd) { const [wx, wy] = bandXY(bd); [cam.x, cam.y] = [wx, wy]; clampCam(); draw(); openUnit('band', bd.id); } return; }
  const spot = folkSpots().find((w) => w.p.id === p.id);
  if (!spot) { status(`${p.name} is indoors just now.`); return; }
  [cam.x, cam.y] = [spot.x, spot.y]; clampCam(); draw(); openUnit('folk', p.id);
}
// Mustering: the folk of one kind of work make up the band, and bring that work's skills.
function showMuster() {
  closePop();
  const list = el('div', 'tree');
  for (const k of G.CALLING_ORDER) {
    const C = G.CALLINGS[k], why = G.musterWhyNot(S, k);
    const r = el('div', 'trow call');
    const ic = el('i', 'cic ' + k); ic.style.backgroundImage = `url(art/fg-c-${k}.webp)`;
    const t = el('div', 'tt'); t.append(el('b', null, C.name), el('small', null, C.blurb));
    const need = why && why.startsWith('Needs a ') ? why.slice(8).replace(/\.$/, '').toLowerCase() : null;
    const nk = need && Object.keys(G.BUILDINGS).find((q) => G.BUILDINGS[q].name.toLowerCase() === need);
    const go = el('button', 'bb sm' + (why ? ' need' : ''), why ? (need ? `Needs ${SHORT_NAME[nk] || need}` : 'Not now') : `${C.cost}`);
    if (!why) { go.prepend(Object.assign(document.createElement('img'), { src: 'art/ic-crown.webp', alt: '', className: 'cr' })); }
    go.disabled = !!why;
    go.addEventListener('click', () => { const b = G.muster(S, k); if (b) { Snd.play('muster'); readLog(); save(); hud(); hideCard(); guideTick(); dirty = true; } });
    r.append(ic, t, go); list.append(r);
  }
  const why = G.musterWhyNot(S);
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('h2', null, 'Muster a band'), el('div', 'kick', why || `${G.BAND.men} folk leave their work to train for ${G.BAND.days} days.`), rule(), list, b], true, 'wide treecard');
}
// A band's gear: arms, armor, and boots and packs, each a step at a time.
function showGear(id) {
  const b = S.bands.find((o) => o.id === id); if (!b) return;
  closePop();
  const list = el('div', 'tree gear');
  for (const slot of G.GEAR_ORDER) {
    const lv = (b.gear && b.gear[slot]) || 0, tiers = G.GEAR[slot].tiers, now = tiers[lv], next = tiers[lv + 1];
    const eff = (t) => (t.pow ? `Strength \u00d7${t.pow}` : t.hurt ? (t.hurt === 1 ? 'No protection' : `Hurt ${Math.round((1 - t.hurt) * 100)} in 100 less`) : t.speed === 1 ? 'Normal pace' : `Pace \u00d7${t.speed}`);
    const r = el('div', 'trow gearrow');
    const pips = el('div', 'gpips'); tiers.forEach((_, i) => pips.append(el('i', (i <= lv ? 'on' : '') + (tiers[i].star ? ' star' : ''))));
    const t = el('div', 'tt'); t.append(el('b', null, `${G.GEAR[slot].name}: ${now.name}`), el('small', null, `${eff(now)}. ${now.text}`));
    if (now.star || (next && next.star && S.starIron > 0)) t.firstChild.prepend(artImg('ic-starblade', 'deedic'));
    if (next) { const nx = el('small', 'nx', `Next, ${next.name.toLowerCase()}: ${eff(next)}. ${next.text} `); nx.append(costLine(next.cost, true)); t.append(nx); }
    const why = G.gearWhyNot(S, b, slot);
    const go = el('button', 'bb sm', !next ? 'The best' : !why ? 'Upgrade' : why === 'Not enough in the stores.' ? 'Too dear' : why.replace('Needs a ', '').replace('.', ''));
    go.disabled = !!why;
    go.addEventListener('click', () => { if (G.upgradeGear(S, b, slot)) { Snd.play('upgrade'); readLog(); save(); hud(); showGear(id); } });
    r.append(pips, t, go); list.append(r);
  }
  // a hero of the Reach can ride with the band: one hero to a band
  const hr = el('div', 'trow herorow');
  const ht = el('div', 'tt'); const H = b.hero && G.HERO_BATTLE[b.hero];
  ht.append(el('b', null, b.hero ? `${G.HEROES[b.hero].name} rides with them` : 'No hero rides with them'), el('small', null, H ? H.text : 'A hero who has settled in the Reach can lead the band.'));
  const chips = el('div', 'hchips');
  const here = G.HERO_ORDER.filter((h) => S.heroes && S.heroes[h]);
  for (const h of here) {
    const why = G.heroRideWhyNot(S, b, h);
    const ch = el('button', 'hchip' + (b.hero === h ? ' on' : ''));
    ch.append(artImg('pt-' + h, 'hcp'));
    ch.title = G.HEROES[h].name + (why && b.hero !== h ? `: ${why}` : '');
    ch.setAttribute('aria-label', ch.title);
    ch.disabled = !!why && b.hero !== h;
    ch.addEventListener('click', () => { G.setBandHero(S, b, b.hero === h ? null : h); Snd.play(b.hero ? 'horn' : 'tap'); readLog(); save(); showGear(id); });
    chips.append(ch);
  }
  if (!here.length) chips.append(el('span', 'tiny', 'None yet'));
  hr.append(ht, chips); list.append(hr);
  // how the band fights
  const sr = el('div', 'trow herorow stancerow'); const st = G.stanceOf(b);
  const stt = el('div', 'tt'); stt.append(el('b', null, `Fights: ${st.name.toLowerCase()}`), el('small', null, st.text));
  const seg = el('div', 'seg stseg');
  for (const k of G.STANCE_ORDER) { const x = el('button', (b.stance || 'steady') === k ? 'on' : null, G.STANCES[k].name); x.addEventListener('click', () => { G.setStance(S, b, k); Snd.play('tap'); save(); showGear(id); }); seg.append(x); }
  sr.append(stt, seg); list.append(sr);
  const C = G.callingOf(b), R = G.rankOf(b), nextR = G.RANKS[G.RANKS.indexOf(R) + 1];
  const vs = Object.entries(C.vs).map(([k, v]) => `\u00d7${v} against ${{ augers: 'Augers', processed: 'gray wanderers', eyrie: 'eyries', hold: 'old holds' }[k]}`);
  const facts = el('p', 'tiny', `${C.name}${vs.length ? ', ' + vs.join(', ') : ''}${C.forest ? ', stronger in forest' : ''}${C.speed ? `, pace \u00d7${C.speed}` : ''}. ${R.name}: ${b.wins || 0} wins${nextR ? `, ${nextR.name.toLowerCase()} at ${nextR.wins}` : ''}. Strength now ${Math.round(G.bandPower(S, b))}.`);
  const bb = el('div', 'cbtns'); bb.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('h2', null, b.name), el('div', 'kick', 'Gear for the band'), rule(), list, facts, bb], true, 'wide treecard');
}
function showTree(tab = 'b') {
  const tabs = el('div', 'seg ttabs');
  for (const [k, name] of [['b', 'Town'], ['q', 'Quarters']]) { const t = el('button', tab === k ? 'on' : null, name); t.addEventListener('click', () => showTree(k)); tabs.append(t); }
  const list = el('div', 'tree');
  const tick = (ok, text) => el('span', ok ? 'ok' : 'no', `${ok ? '\u2713' : '\u25cb'} ${text}`);
  const row = (icon, name, levels, needs) => {
    const r = el('div', 'trow'); const t = el('div', 'tt'); t.append(el('b', null, name), el('small', null, levels));
    const n = el('div', 'tn'); n.append(...needs); r.append(icon, t, n); list.append(r);
  };
  const lv = (k) => G.BUILDINGS[k].levels.map((l) => l.name).join(' \u203a ');
  if (tab === 'b') {
    const NEED = { field: 'Open grass', cottage: 'Grass or hill', granary: 'Grass or hill', woodcut: 'Beside forest', quarry: 'Beside rock', mine: 'On a hill', fishery: 'Beside water', pasture: 'Open grass', well: 'Grass or hill', counting: 'Grass or hill', market: 'One per Reach' };
    for (const k of ['field', 'cottage', 'woodcut', 'granary', 'quarry', 'mine', 'counting', 'market']) { const ic = iconFor(k); ic.className = 'tic'; row(ic, G.BUILDINGS[k].name, lv(k), [tick(has(k), NEED[k])]); }
    list.append(el('p', 'tiny', 'Second and third levels need stone, so build a quarry first. Iron gear needs ore from a mine.'));
  } else {
    for (const k of G.QUARTER_ORDER) {
      const n = G.QUARTER_NEEDS[k], def = G.BUILDINGS[k];
      let needs = [tick(S.people >= n.people, `${n.people} folk`)];
      for (const h of n.has) needs.push(tick(has(h), G.BUILDINGS[h].name));
      if (def.near === 'water') needs.push(el('span', 'no', '\u25cb Beside water'));
      if (def.near === 'forest') needs.push(el('span', 'no', '\u25cb Beside forest'));
      if (has(k)) needs = [tick(true, `${G.HEROES[def.hero].name} lives here`)];
      const im = heroImg(def.hero); im.className = im.classList.contains('none') ? 'tic hp hpt none' : 'tic hp';
      row(im, def.name, lv(k), needs);
    }
    const mw = G.musterWhyNot(S);
    list.append(el('p', 'tiny', `The Reach has room for ${G.QUARTER_MAX} of these ${G.QUARTER_ORDER.length}, so choose: ${G.quartersSettled(S)} settled. Bands: muster at the keep at 20 folk.${S.bands.length ? '' : mw ? ` Right now: ${mw}` : ' You can muster one now.'}`));
  }
  const b = el('div', 'cbtns'); b.append(btn('big', 'Back to the Reach', hideCard));
  showCard([el('h2', null, 'The building tree'), rule(), tabs, list, b], true, 'wide treecard');
}

// ---------- saving ----------
// Three save slots. Slot 1 keeps the old key, so a Reach saved before slots carries on there.
const SLOTS = 3;
const slotKey = (n) => (n === 1 ? G.SAVE_KEY : `${G.SAVE_KEY}-${n}`);
let SLOT = (() => { try { const n = Number(localStorage.getItem('lr-slot')); return n >= 1 && n <= SLOTS ? n : 1; } catch { return 1; } })();
function setSlot(n) { SLOT = n; try { localStorage.setItem('lr-slot', String(n)); } catch { /* private */ } }
// Every save is kept twice: in localStorage and in IndexedDB. Safari gives each site one small localStorage
// (about 5 MB, shared by every Wellon game on gunderse.github.io), and once it is full a save fails without a word,
// so the next Carry on would load an old Reach. IndexedDB has far more room. Loading takes the newest copy that reads,
// a spare from ten or more minutes earlier is kept, and a save that can't be read is copied aside, never overwritten.
const IDB = { db: null, map: {} };
const storeReady = (async () => {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch { /* older browser */ }
  const open = new Promise((res) => {
    try { const r = indexedDB.open('lost-reach', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch { res(null); }
  });
  const db = await Promise.race([open, new Promise((r) => setTimeout(() => r(null), 2000))]);
  if (!db) return;
  IDB.db = db;
  await new Promise((res) => {
    try { const rq = db.transaction('saves', 'readonly').objectStore('saves').openCursor(); rq.onsuccess = () => { const c = rq.result; if (c) { IDB.map[c.key] = c.value; c.continue(); } else res(); }; rq.onerror = () => res(); } catch { res(); }
  });
})();
function idbPut(key, text) {
  IDB.map[key] = text;
  if (!IDB.db) return Promise.resolve(false);
  return new Promise((res) => { try { const tx = IDB.db.transaction('saves', 'readwrite'); tx.objectStore('saves').put(text, key); tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => res(false); } catch { res(false); } });
}
function idbDel(key) { delete IDB.map[key]; if (!IDB.db) return; try { IDB.db.transaction('saves', 'readwrite').objectStore('saves').delete(key); } catch { /* gone */ } }
const savedAtOf = (text) => { const m = /"savedAt":(\d+)/.exec(text || ''); return m ? Number(m[1]) : 0; };
let saveWarned = false;
function warnSave() {
  if (saveWarned) return; saveWarned = true;
  toast('This browser has no room left to save your Reach. Use Save to a file in the menu to keep it safe.', 'bad');
}
function save() {
  if (!S) return;
  let text;
  try { S.savedAt = Date.now(); const { logCount, ...rest } = S; void logCount; text = JSON.stringify(rest); } catch { return; }
  const key = slotKey(SLOT), prev = IDB.map[key];
  if (prev && S.savedAt - savedAtOf(IDB.map[key + '-spare']) > 600000 && G.restore(prev)) idbPut(key + '-spare', prev);
  let ok = false;
  try { localStorage.setItem(key, text); ok = true; } catch { /* full or private */ }
  return idbPut(key, text).then((ok2) => { if (ok2 || ok) saveWarned = false; else warnSave(); });
}
const broken = {};
function loadSave(n = SLOT) {
  const key = slotKey(n);
  let ls = null; try { ls = localStorage.getItem(key); } catch { /* private */ }
  const texts = [ls, IDB.map[key], IDB.map[key + '-spare']].filter(Boolean);
  let best = null, bestAt = -1;
  for (const t of texts) { const r = G.restore(t); if (r && (r.savedAt || 0) > bestAt) { best = r; bestAt = r.savedAt || 0; } }
  broken[n] = !best && texts.length > 0;
  if (broken[n] && !IDB.map[key + '-broken']) idbPut(key + '-broken', texts[0]);
  return best;
}
function clearSlot(n) {
  const key = slotKey(n);
  try { localStorage.removeItem(key); } catch { /* private */ }
  idbDel(key); idbDel(key + '-spare');
}
// Save whenever the game is put away, so nothing since the last week is lost.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden && S) save(); Snd.setHidden(document.hidden); });
// browsers start sound only after a tap: the first tap anywhere wakes it
document.addEventListener('pointerdown', function wake() { Snd.start(); document.removeEventListener('pointerdown', wake); }, { once: true });

// ---------- the loop ----------
function begin(game) {
  S = game;
  shotsSeen = (S.totals && S.totals.shot) || 0;
  document.body.classList.remove('titled');
  watchLog();
  setSpeed(0); setPaused(false);
  hideCard(); fitToReach(); hud(); save();
  if (!S.lord || !S.lord.made) showLordMaker(); else if (!S.road) showRoads(); else if (S.arrivals && S.arrivals.length) showHero(S.arrivals[0]); else if (S.scenes && S.scenes.length) showScene(S.scenes[0]); else if (S.phase === 'yearEnd') showYearEnd(); else if (S.phase === 'lost') showLost(); else guideTick(true);
}
let lastT = performance.now(), lastDraw = 0, lastPop = 0, shownDay = -1, shownYear = -1;
// The world under the music: wind by season, birds on spring and summer days, the sea on the shore.
let lastWorld = 0, shotsSeen = 0;
function worldSound() {
  if (!S || document.body.classList.contains('titled')) { Snd.setWorld({ wind: 0.35, surf: 0, birds: 0.5 }); return; }
  const m = month(), season = Math.floor(m / 3), M = G.mapOf(S);
  const wind = [0.22, 0.18, 0.45, 0.75][season] + (S.map === 'ridge' ? 0.2 : 0);
  const grey = G.witherDepth(S) / G.MAP_W;
  const birds = ([0.9, 1, 0.35, 0][season]) * Math.max(0, 1 - grey * 2.5);
  const wx = G.weatherOf(S);
  // a farmyard murmur once there are sheepfolds and fields, quiet in winter
  const pens = S.buildings.filter((b) => b.kind === 'pasture' && !b.burnt).length, fields = S.buildings.filter((b) => b.kind === 'field' && !b.burnt).length;
  const farm = Math.min(1, pens * 0.3 + fields * 0.05) * [0.8, 1, 0.7, 0.15][season] * Math.max(0, 1 - grey * 2.5);
  Snd.setWorld({ wind: Math.min(1, wind + (wx ? 0.15 : 0)), surf: M.coast ? 0.75 : 0.12, birds: wx === 'rain' ? 0 : birds, rain: wx === 'rain' ? 1 : 0, farm });
}
function frame(now) {
  const dt = Math.min(0.25, (now - lastT) / 1000); lastT = now;
  if (S && !paused && !cardOpen && S.phase === 'play') {
    const before = S.day;
    const n = G.tick(S, dt, G.SPEEDS[speedIx]);
    if (n) {
      dirty = true; hud(); readLog(); pickMusic(); guideTick();
      if (OPT.slow && speedIx > 0 && S.foes.some((f) => G.seenFoe(S, f) && !f.slowed)) { for (const f of S.foes) if (G.seenFoe(S, f)) f.slowed = 1; setSpeed(0); status('A foe is in sight, so the game is back at 1x.'); }
      if (Math.floor(S.day / 7) !== Math.floor(before / 7)) save();
      if ((popFor || popUnit) && now - lastPop > 400) { lastPop = now; if (!sendArm) renderPop(); }
      if (battlePending() && S.phase === 'play') { save(); showBattle(nextBattle()); }
      else if (S.arrivals && S.arrivals.length && S.phase === 'play') { save(); showHero(S.arrivals[0]); }
      else if (S.scenes && S.scenes.length && S.phase === 'play') { save(); showScene(S.scenes[0]); }
      else if (S.phase === 'yearEnd') { save(); showYearEnd(); }
      else if (S.phase === 'lost') { save(); showLost(); }
    }
  }
  if (camGoal) {
    const t = Math.min(1, dt * 9);
    const bx = cam.x, by = cam.y;
    cam.x += (camGoal.x - cam.x) * t; cam.y += (camGoal.y - cam.y) * t; clampCam(); dirty = true;
    // done when there, or when the edge of the map stops the land moving
    const done = Math.abs(camGoal.x - cam.x) + Math.abs(camGoal.y - cam.y) < 0.5 || Math.abs(cam.x - bx) + Math.abs(cam.y - by) < 0.02;
    const again = camGoal.then;
    if (done) camGoal = null;
    if (!popPin) placePop();
    if (done && again) placePop();
    // a pinned dialog: the plot grows as it comes nearer, so check once or twice more that it fits
    else if (done && popPin && popPin.r && popPin.tries < 3) { popPin.tries++; const tb = targetBox(); if (tb) aimAt(tb, popPin.r); }
  }
  if (S && (S.day !== shownDay || S.year !== shownYear)) { shownDay = S.day; shownYear = S.year; hud(); dirty = true; }
  // moving bands and flocks are drawn about 20 times a second, which is smooth enough and spares the battery
  if (S && !paused && !cardOpen && now - lastDraw > 33 && (S.bands.some((b) => b.tx != null) || S.foes.some((f) => G.seenFoe(S, f)) || eyrieInView())) { dirty = true; if (popUnit) placePop(); }
  else if (S && !paused && !cardOpen && now - lastDraw > 50 && WALK.size) { dirty = true; if (popUnit && popUnit.type === 'folk') placePop(); }
  if (now - lastWorld > 3000) { lastWorld = now; worldSound(); }
  if (S && shotsSeen !== (S.totals.shot || 0)) {
    if ((S.totals.shot || 0) > shotsSeen) {
      Snd.play('bow');
      for (const t of S.towers || []) {
        if (!t.fixed) continue;
        const f = S.foes.filter((o) => o.kind === 'augers').sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
        if (f && Math.hypot(f.x - t.x, f.y - t.y) <= G.TOWER.range + 1) ARROWS.push({ at: now, x0: (t.x + 0.5) * TILE, y0: (t.y + 0.6) * TILE, x1: f.x * TILE, y1: f.y * TILE });
      }
      for (const t of S.buildings) {
        if (t.kind !== 'archers' || t.work > 0) continue;
        const f = S.foes.slice().sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
        if (f && Math.hypot(f.x - t.x, f.y - t.y) <= 4.5) ARROWS.push({ at: now, x0: (t.x + 0.5) * TILE, y0: (t.y + 0.5) * TILE, x1: f.x * TILE, y1: f.y * TILE });
      }
    }
    shotsSeen = S.totals.shot || 0;
  }
  if (ARROWS.length) dirty = true;
  if (S && !paused && !cardOpen && now - lastDraw > 66 && S.buildings.some((b) => b.fire > 0)) dirty = true;
  if (dirty || now - lastDraw > 1000) { draw(); if (now - lastDraw > 900) drawGlass(side ? $('glass') : $('glass2')); lastDraw = now; dirty = false; }
  requestAnimationFrame(frame);
}
buildRoster();
window.addEventListener('resize', resize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();
storeReady.then(showTitle, showTitle);
requestAnimationFrame(frame);
// Updates: when a new version is downloading, a small notice shows its progress; once it is ready the
// player can restart into it. The Reach is saved first, so nothing is lost.
const upd = { el: null, asked: false };
function updNotice(m) {
  if (!upd.el) {
    upd.el = el('div', 'upd'); upd.el.setAttribute('role', 'status');
    upd.el.append(el('span', 'ut'), el('i', 'ub'), el('button', 'bb sm', 'Restart now'));
    upd.el.querySelector('i').append(el('b'));
    upd.el.querySelector('button').addEventListener('click', () => {
      upd.asked = true; upd.el.querySelector('.ut').textContent = 'Restarting\u2026';
      Promise.resolve(S ? save() : null).then(() => navigator.serviceWorker.getRegistration()).then((r) => { if (r && r.waiting) r.waiting.postMessage('lr-apply'); else location.reload(); });
    });
    document.body.append(upd.el);
  }
  const pct = Math.round(100 * m.done / Math.max(1, m.total));
  upd.el.classList.toggle('ready', !!m.ready);
  const v = m.version && m.version !== 'new' ? `version ${m.version}` : 'the new version';
  upd.el.querySelector('.ut').textContent = m.ready ? `${v[0].toUpperCase()}${v.slice(1)} is ready. Your Reach is saved first.` : `Downloading ${v}: ${pct}%`;
  upd.el.querySelector('i b').style.width = pct + '%';
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'lr-update') { updNotice(e.data); if (e.source && e.source.postMessage) e.source.postMessage('lr-ack'); } });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (upd.asked) location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    r.update().catch(() => {});
    // a version that finished downloading in an earlier visit waits here
    if (r.waiting && navigator.serviceWorker.controller) updNotice({ done: 1, total: 1, version: 'new', ready: true });
    setInterval(() => r.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
}
// For checks: a way in from tests and the browser console.
window.__lr = { get S() { return S; }, G, Snd, showNeeds, showTourney, showSlots, doSkip, showScene, showMuster, showGear, showFolk, showRoster, showBattle, findPerson, showDeeds, folkSpots, get WALK() { return WALK; }, pickMusic, showTree, guideTick, guideNow, draw, get camGoal() { return camGoal; }, targetBox, hud, openPop, openUnit, begin, setSpeed, setPaused, showYearEnd, showHero, showMenu, showHelp, showRoads, showMaps, showSound, showScene, showCharter, showLord, showLordMaker, closePop, fitToReach, cam, hideCard };
