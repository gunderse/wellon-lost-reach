// Sound for The Lost Reach: Eric's music, Eric's recorded sound effects (sfx/, with sounds made in the browser
// with Web Audio as the fallback),
// and voiced lines from voice/ where they have been made (a line with no file plays nothing).
// Eric's rules, from Defend the Realm: the music sits well under the sound effects and drops further
// while someone speaks; "Still Burning Strong" plays whenever nothing is fighting; the music pauses only
// when the player presses pause (a card holding the game doesn't stop it); a hero's theme never plays
// over battle music. Which track plays where beyond that is Claude's draft.
// Where the browser has no Web Audio or Audio (and in the Node tests), every call quietly does nothing.

let ctx = null, master = null;
let musicOnF = true, fxOnF = true, voiceOnF = true;
let held = false; // the player pressed pause
let hidden = false; // the tab is out of sight
const FX_GAIN = 0.5;
const MUSIC_GAIN = 0.32;
const DUCK_SCENE = 0.45, DUCK_VOICE = 0.18;
const VOICE_GAIN = 1;

try {
  musicOnF = localStorage.getItem('lr-music') !== 'off';
  fxOnF = localStorage.getItem('lr-fx') !== 'off';
  voiceOnF = localStorage.getItem('lr-voice') !== 'off';
} catch { /* private mode */ }
// How loud each part is, 0 to 1, on top of the fixed balance that keeps music under the effects.
const vol = { music: 1, fx: 1, world: 0.8 };
try { const v = JSON.parse(localStorage.getItem('lr-vol') || '{}'); for (const k of Object.keys(vol)) if (Number.isFinite(v[k])) vol[k] = Math.max(0, Math.min(1, v[k])); } catch { /* private mode */ }
const WORLD_GAIN = 0.5;

// ---------- music ----------
export const TRACKS = {
  calm: 'music/hearth.mp3', // Still Burning Strong
  raid: 'music/survival.mp3', // Survival Not Victory: raiders or grey wanderers in sight
  assault: 'music/anchorhead.mp3', // The Battle of Anchorhead: a band marches on an eyrie
  ouldeon: 'music/ouldeon.mp3', // Ouldeon Theme: he brings a title
  triumph: 'music/triumph.mp3', // Soaring Horns of Destiny: a road is won
  yearend: 'music/lush.mp3', // A Lush Place: the year's ledger
  'hero-erwin': 'music/hero-erwin.mp3', 'hero-pike': 'music/hero-pike.mp3', // Erwin's Ember; Pike's Half-Inch
  'hero-fox': 'music/hero-fox.mp3', 'hero-simonus': 'music/hero-simonus.mp3', // The Fox; Timeless Resonance
  'hero-gideon': 'music/hero-gideon.mp3', // Gideon's Childhood
};
const BATTLE = new Set(['raid', 'assault']);
const els = {}; // one player per file, so a track picks up where it left off
let track = null; // { name, el }
let duck = 1, duckKind = null, voiceBack = null;
const level = () => (musicOnF ? MUSIC_GAIN * vol.music * duck : 0);
const fades = new WeakMap();
function fade(el, from, to, ms, done) {
  const t0 = Date.now(), id = {};
  fades.set(el, id);
  const tick = () => {
    if (fades.get(el) !== id) return;
    const k = Math.min(1, (Date.now() - t0) / ms);
    try { el.volume = Math.max(0, Math.min(1, from + (to - from) * k)); } catch { /* gone */ }
    if (k < 1) setTimeout(tick, 50); else if (done) done();
  };
  tick();
}
const stopped = () => held || hidden;
function playEl(el) { try { const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch { /* not allowed yet */ } }

// Which music should play: 'calm', 'raid', 'assault', a hero's theme, and so on.
export function music(name, opts = {}) {
  if (!TRACKS[name] || typeof Audio === 'undefined') return;
  if (track && track.name === name) return;
  const old = track;
  if (old) fade(old.el, old.el.volume, 0, 900, () => { if (!track || track.el !== old.el) { try { old.el.pause(); } catch { /* gone */ } } });
  try {
    const src = TRACKS[name];
    const el = els[src] || (els[src] = new Audio(src));
    el.loop = true; el.preload = 'auto'; el.volume = 0;
    if (opts.fromStart) { try { el.currentTime = 0; } catch { /* not loaded yet */ } }
    track = { name, el };
    if (!stopped()) playEl(el);
    fade(el, 0, level(), BATTLE.has(name) ? 600 : 1400);
  } catch { track = null; }
}
export const musicNow = () => (track ? track.name : null);
export const isBattle = (name) => BATTLE.has(name);
// Lower the music while words are on screen ('scene') or heard ('voice'); null brings it back.
export function setDuck(kind) {
  duckKind = kind || null;
  const k = kind === 'voice' ? DUCK_VOICE : kind === 'scene' ? DUCK_SCENE : 1;
  if (k === duck) return;
  duck = k;
  if (track) fade(track.el, track.el.volume, level(), kind ? 350 : 900);
  worldLevel(kind ? 0.4 : 1);
}

// ---------- start, pause, the tab out of sight ----------
function ensure() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = fxOnF ? FX_GAIN * vol.fx : 0;
    master.connect(ctx.destination);
    setTimeout(loadSfx, 0);
    // a little room under everything, so the sounds don't feel boxed in
    const send = ctx.createGain(), dl = ctx.createDelay(0.5), fb = ctx.createGain(), damp = ctx.createBiquadFilter();
    send.gain.value = 0.16; dl.delayTime.value = 0.12; fb.gain.value = 0.26; damp.type = 'lowpass'; damp.frequency.value = 1800;
    master.connect(send); send.connect(dl); dl.connect(damp); damp.connect(fb); fb.connect(dl); damp.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}
// Call from a tap: browsers start sound only after one.
export function start() {
  const c = ensure();
  if (c && c.state === 'suspended' && !stopped()) c.resume().catch(() => {});
  if (!track) music('calm');
  else if (!stopped() && track.el.paused) { playEl(track.el); fade(track.el, 0, level(), 1200); }
}
function sync() {
  // silence first, then stop the clock: some phones are slow to suspend, and nothing should leak through a pause
  if (ctx && master) { try { const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(stopped() || !fxOnF ? 0 : FX_GAIN * vol.fx, t); if (world) { world.out.gain.cancelScheduledValues(t); world.out.gain.setValueAtTime(stopped() || !fxOnF ? 0 : WORLD_GAIN * vol.world * worldDuck, t); } } catch { /* closed */ } }
  if (ctx) { try { if (stopped()) ctx.suspend(); else ctx.resume(); } catch { /* not allowed */ } }
  for (const el of [track && track.el, voiceEl]) {
    if (!el) continue;
    if (stopped()) { try { el.pause(); } catch { /* gone */ } } else playEl(el);
  }
}
export function setHeld(v) { held = !!v; sync(); }
export function setHidden(v) { if (hidden === !!v) return; hidden = !!v; sync(); }

// ---------- the three switches ----------
const keep = (k, v) => { try { localStorage.setItem(k, v ? 'on' : 'off'); } catch { /* private mode */ } };
export const musicOn = () => musicOnF;
export const fxOn = () => fxOnF;
export const voicesOn = () => voiceOnF;
export function toggleMusic() {
  musicOnF = !musicOnF; keep('lr-music', musicOnF);
  if (!track) music('calm');
  if (track) { if (!stopped()) playEl(track.el); fade(track.el, track.el.volume, level(), 500); }
  return musicOnF;
}
export function toggleFx() { fxOnF = !fxOnF; keep('lr-fx', fxOnF); if (master) master.gain.value = fxOnF ? FX_GAIN * vol.fx : 0; worldLevel(); if (fxOnF) play('tap'); return fxOnF; }
export function toggleVoices() { voiceOnF = !voiceOnF; keep('lr-voice', voiceOnF); if (!voiceOnF) stopVoice(); return voiceOnF; }

// ---------- voices ----------
let voiceEl = null;
const missing = new Set(); // lines with no file yet: asked for once, then left alone
export function voice(key, onEnd) {
  stopVoice();
  if (!key || !voiceOnF || stopped() || missing.has(key) || typeof Audio === 'undefined') { if (onEnd) onEnd(false); return; }
  try {
    const el = new Audio(`voice/${key}.mp3`);
    voiceEl = el;
    el.volume = VOICE_GAIN;
    const back = duckKind === 'voice' ? voiceBack : duckKind;
    voiceBack = back;
    const end = (ok) => { if (voiceEl !== el) return; voiceEl = null; setDuck(back); if (onEnd) onEnd(ok); };
    el.addEventListener('ended', () => end(true));
    el.addEventListener('error', () => { missing.add(key); end(false); });
    setDuck('voice');
    playEl(el);
  } catch { voiceEl = null; if (onEnd) onEnd(false); }
}
export function stopVoice() {
  if (!voiceEl) return;
  const el = voiceEl; voiceEl = null;
  try { el.pause(); } catch { /* gone */ }
  if (duckKind === 'voice') setDuck(voiceBack);
}
export const speaking = () => !!voiceEl;

// ---------- sound effects ----------
// ---------- volume ----------
export const volume = (k) => vol[k];
export function setVolume(k, v) {
  if (!(k in vol)) return;
  vol[k] = Math.max(0, Math.min(1, v));
  try { localStorage.setItem('lr-vol', JSON.stringify(vol)); } catch { /* private mode */ }
  if (k === 'music' && track) fade(track.el, track.el.volume, level(), 150);
  if (k === 'fx' && master) master.gain.value = fxOnF ? FX_GAIN * vol.fx : 0;
  if (k === 'world') worldLevel();
}

// ---------- the world: wind, birds and the sea, quietly under everything ----------
// The game tells it what the land is like; it keeps a wind bed, a surf swell on the shore, and birdsong
// in spring and summer days. Effects off or the world slider at nothing silences it.
let world = null, worldWant = { wind: 0.3, surf: 0, birds: 0, rain: 0, farm: 0, night: false }, worldDuck = 1, birdTimer = null;
function loopNoise(sec) {
  const n = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < n; i++) { b = 0.985 * b + 0.15 * (Math.random() * 2 - 1); d[i] = b; } // brown-ish, soft
  for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] *= k; d[n - 1 - i] *= k; } // no click at the seam
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; return src;
}
function buildWorld() {
  if (world || !ensure()) return;
  try {
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    const wind = loopNoise(6.3), wf = ctx.createBiquadFilter(), wg = ctx.createGain();
    wf.type = 'bandpass'; wf.frequency.value = 480; wf.Q.value = 0.6; wg.gain.value = 0;
    wind.connect(wf); wf.connect(wg); wg.connect(out); wind.start();
    // the wind's gusts: a slow wobble on its filter
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 180; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const surf = loopNoise(7.7), sf = ctx.createBiquadFilter(), sg = ctx.createGain(), swell = ctx.createGain();
    sf.type = 'lowpass'; sf.frequency.value = 700; sg.gain.value = 0; swell.gain.value = 0.6;
    surf.connect(sf); sf.connect(swell); swell.connect(sg); sg.connect(out); surf.start();
    const sl = ctx.createOscillator(), slg = ctx.createGain(); sl.frequency.value = 0.12; slg.gain.value = 0.4; sl.connect(slg); slg.connect(swell.gain); sl.start();
    const rain = loopNoise(5.1), rf = ctx.createBiquadFilter(), rg = ctx.createGain();
    rf.type = 'highpass'; rf.frequency.value = 1800; rg.gain.value = 0; rain.connect(rf); rf.connect(rg); rg.connect(out); rain.start();
    world = { out, wg, sg, rg, rec: {}, synth: {} };
    // Each made-up bed goes through a gain of its own, so a recorded one can take its place (worldRecorded).
    worldRecorded();
  } catch { world = null; }
}
function worldLevel(d) {
  if (d != null) worldDuck = d;
  if (!world) return;
  const t = ctx.currentTime, on = fxOnF ? WORLD_GAIN * vol.world * worldDuck : 0;
  world.out.gain.setTargetAtTime(on, t, 0.6);
  world.wg.gain.setTargetAtTime(0.5 * worldWant.wind, t, 1.5);
  world.sg.gain.setTargetAtTime(0.7 * worldWant.surf, t, 1.5);
  world.rg.gain.setTargetAtTime(0.9 * (worldWant.rain || 0), t, 1.5);
  const R = world.rec, day = !worldWant.night;
  if (R.wind) { world.wg.gain.setTargetAtTime(0, t, 0.8); R.wind.gain.setTargetAtTime(0.9 * worldWant.wind, t, 1.5); }
  if (R.surf) { world.sg.gain.setTargetAtTime(0, t, 0.8); R.surf.gain.setTargetAtTime(1.1 * worldWant.surf, t, 1.5); }
  if (R.rain) { world.rg.gain.setTargetAtTime(0, t, 0.8); R.rain.gain.setTargetAtTime(1.1 * (worldWant.rain || 0), t, 1.5); }
  if (R.birds) R.birds.gain.setTargetAtTime(day ? 0.9 * (worldWant.birds || 0) : 0, t, 2);
  if (R.farm) R.farm.gain.setTargetAtTime(day ? 0.55 * (worldWant.farm || 0) * (1 - 0.7 * (worldWant.rain || 0)) : 0, t, 2.5);
  if (R.night) R.night.gain.setTargetAtTime(worldWant.night && !(worldWant.rain > 0.3) ? 0.6 : 0, t, 2);
}
function chirp() {
  if (!world || !fxOnF || stopped() || !worldWant.birds || vol.world <= 0 || world.rec.birds) return;
  const t0 = ctx.currentTime, base = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), at = t0 + i * (0.09 + Math.random() * 0.05);
    o.type = 'sine'; o.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.2), at); o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.3), at + 0.06);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.05 * worldWant.birds, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
    o.connect(g); g.connect(world.out); o.start(at); o.stop(at + 0.1);
  }
}
// wind 0..1, surf 0..1, birds 0..1. Called every few seconds by the game.
export function setWorld(w) {
  worldWant = { ...worldWant, ...w };
  if (!ctx || ctx.state !== 'running') return;
  buildWorld(); worldLevel();
  if (!birdTimer) { const next = () => { birdTimer = setTimeout(() => { chirp(); next(); }, 1800 + Math.random() * 5200); }; next(); }
  if (!callTimer) { const next = () => { callTimer = setTimeout(() => { call(); next(); }, 14000 + Math.random() * 26000); }; next(); }
}
let callTimer = null;
function call() {
  if (!world || !fxOnF || stopped() || vol.world <= 0 || worldWant.night || (worldWant.rain || 0) > 0.3) return;
  const pool = [...(worldWant.farm > 0.15 ? CALLS.farm : []), ...(worldWant.surf > 0.5 ? CALLS.shore : [])];
  if (!pool.length) return;
  const m = pool[Math.floor(Math.random() * pool.length)], b = bufs.get(m[0]); if (!b) return;
  const src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  src.buffer = b; src.playbackRate.value = 0.94 + Math.random() * 0.12; g.gain.value = m[1] * Math.min(1, 0.5 + worldWant.farm);
  if (pan) { pan.pan.value = Math.random() * 1.4 - 0.7; src.connect(g); g.connect(pan); pan.connect(world.out); } else { src.connect(g); g.connect(world.out); }
  src.start();
}

function tone({ type = 'triangle', f = 440, to = null, at = 0, len = 0.15, vol = 0.3, cut = 3000, q = 0.7 }) {
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + len);
  lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = q;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  o.connect(lp); lp.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + len + 0.02);
}
function noise({ at = 0, len = 0.12, vol = 0.2, cut = 900, hi = 0 }) {
  const t0 = ctx.currentTime + at;
  const n = Math.max(1, Math.floor(ctx.sampleRate * len));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; lp.type = hi ? 'bandpass' : 'lowpass'; lp.frequency.value = hi || cut; g.gain.value = vol;
  src.connect(lp); lp.connect(g); g.connect(master);
  src.start(t0);
}
function bell(f, at = 0, vol = 0.1, len = 0.9) {
  [[1, 1], [2.76, 0.45], [5.4, 0.2]].forEach(([m, v]) => tone({ type: 'sine', f: f * m, len: len / m ** 0.3, vol: vol * v, at, cut: 6000 }));
}
function horn(f, at, len, vol = 0.1) { tone({ type: 'sawtooth', f, len, vol, at, cut: 900 }); tone({ type: 'sawtooth', f: f * 1.005, len, vol: vol * 0.6, at, cut: 700 }); }
const chord = (fs, step, len, vol) => fs.forEach((f, i) => tone({ type: 'triangle', f, len, vol, at: i * step }));
const SOUNDS = {
  tap: { gap: 0.03, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.05 }) },
  build: { gap: 0.1, play: () => { noise({ len: 0.1, vol: 0.25, cut: 600 }); tone({ type: 'triangle', f: 220, to: 160, len: 0.14, vol: 0.2, cut: 900 }); noise({ at: 0.16, len: 0.08, vol: 0.18, cut: 700 }); } },
  upgrade: { gap: 0.1, play: () => chord([523, 659, 784], 0.07, 0.22, 0.13) },
  built: { gap: 0.3, play: () => { bell(1040, 0, 0.07, 0.6); bell(1560, 0.1, 0.05, 0.5); } },
  pulldown: { gap: 0.1, play: () => { noise({ len: 0.3, vol: 0.25, cut: 500 }); tone({ type: 'triangle', f: 200, to: 80, len: 0.3, vol: 0.15, cut: 700 }); } },
  coin: { gap: 0.15, play: () => { tone({ type: 'sine', f: 1568, len: 0.1, vol: 0.08 }); tone({ type: 'sine', f: 2093, len: 0.16, vol: 0.07, at: 0.06 }); } },
  harvest: { gap: 1, play: () => { noise({ len: 0.5, vol: 0.12, hi: 3200 }); chord([392, 494, 587], 0.1, 0.4, 0.1); } },
  settlers: { gap: 1, play: () => { bell(784, 0, 0.07, 0.8); bell(988, 0.14, 0.06, 0.8); } },
  feast: { gap: 2, play: () => { chord([523, 659, 784, 1047, 784], 0.1, 0.3, 0.1); noise({ at: 0.05, len: 0.4, vol: 0.06, hi: 2500 }); } },
  season: { gap: 2, play: () => { bell(660, 0, 0.08, 1.4); bell(880, 0.2, 0.06, 1.2); } },
  winter: { gap: 2, play: () => { noise({ len: 1.4, vol: 0.12, hi: 700 }); bell(523, 0.3, 0.05, 1.6); } },
  muster: { gap: 0.5, play: () => [0, 0.18, 0.36].forEach((at) => { noise({ at, len: 0.09, vol: 0.22, cut: 300 }); tone({ type: 'sine', f: 90, to: 60, len: 0.12, vol: 0.25, at, cut: 300 }); }) },
  horn: { gap: 1, play: () => { horn(196, 0, 0.35); horn(294, 0.3, 0.55); } },
  march: { gap: 0.4, play: () => [0, 0.16].forEach((at) => noise({ at, len: 0.07, vol: 0.18, cut: 400 })) },
  alarm: { gap: 2, play: () => { horn(220, 0, 0.5, 0.12); horn(220, 0.6, 0.5, 0.12); horn(165, 1.2, 0.8, 0.12); } },
  raid: { gap: 1, play: () => { noise({ len: 0.4, vol: 0.2, hi: 1800 }); tone({ type: 'sawtooth', f: 330, to: 180, len: 0.35, vol: 0.08, cut: 1600, at: 0.05 }); noise({ at: 0.3, len: 0.25, vol: 0.18, cut: 500 }); } },
  victory: { gap: 1, play: () => chord([392, 494, 587, 784], 0.09, 0.35, 0.12) },
  defeat: { gap: 1, play: () => chord([294, 262, 220], 0.22, 0.5, 0.13) },
  // battles: steel on steel each round, a rising fanfare for a win and a slow lament for a loss
  clash: { gap: 0.2, play: () => { noise({ len: 0.08, vol: 0.16, hi: 3400 }); tone({ type: 'triangle', f: 1480, to: 1320, len: 0.12, vol: 0.05, cut: 5000 }); noise({ at: 0.05, len: 0.12, vol: 0.12, cut: 500 }); } },
  fanfare: { gap: 2, play: () => { horn(262, 0, 0.22, 0.1); horn(330, 0.2, 0.22, 0.1); horn(392, 0.4, 0.22, 0.1); horn(523, 0.62, 0.9, 0.12); chord([523, 659, 784, 1047], 0.04, 0.9, 0.06); bell(1568, 0.7, 0.06, 1.4); } },
  lament: { gap: 2, play: () => { horn(220, 0, 0.6, 0.08); horn(196, 0.55, 0.6, 0.08); horn(147, 1.1, 1.2, 0.09); } },
  eyrie: { gap: 2, play: () => { noise({ len: 0.6, vol: 0.25, cut: 600 }); chord([392, 523, 659, 784, 1047], 0.08, 0.4, 0.11); } },
  title: { gap: 2, play: () => { horn(262, 0, 0.3, 0.09); horn(392, 0.25, 0.3, 0.09); horn(523, 0.5, 0.7, 0.1); bell(1047, 0.55, 0.07, 1.4); } },
  won: { gap: 2, play: () => { chord([392, 494, 587, 784, 587, 784], 0.13, 0.5, 0.12); bell(1568, 0.8, 0.06, 1.6); } },
  levelup: { gap: 1.5, play: () => { chord([523, 659, 784, 1047], 0.1, 0.45, 0.1); bell(1568, 0.42, 0.05, 1.2); } },
  herocame: { gap: 2, play: () => { bell(880, 0, 0.08); bell(1320, 0.12, 0.06); bell(1760, 0.24, 0.04); } },
  sad: { gap: 1.5, play: () => tone({ type: 'triangle', f: 330, to: 220, len: 0.5, vol: 0.08, cut: 1000 }) },
  creak: { gap: 1.5, play: () => { tone({ type: 'sawtooth', f: 140, to: 120, len: 0.4, vol: 0.05, cut: 500 }); noise({ at: 0.3, len: 0.15, vol: 0.12, cut: 400 }); } },
  wither: { gap: 2, play: () => { tone({ type: 'sine', f: 110, to: 82, len: 1.2, vol: 0.18, cut: 400 }); noise({ len: 1, vol: 0.06, hi: 500 }); } },
  lost: { gap: 2, play: () => chord([294, 262, 220, 196], 0.28, 0.6, 0.14) },
  bow: { gap: 0.25, play: () => { tone({ type: 'triangle', f: 180, to: 120, len: 0.09, vol: 0.12, cut: 1200 }); noise({ at: 0.02, len: 0.16, vol: 0.08, hi: 2600 }); noise({ at: 0.2, len: 0.05, vol: 0.12, cut: 500 }); } },
  cart: { gap: 2, play: () => { [0, 0.22, 0.44].forEach((at) => tone({ type: 'sawtooth', f: 150, to: 125, len: 0.18, vol: 0.035, cut: 500, at })); bell(1175, 0.5, 0.06, 0.9); bell(1397, 0.7, 0.05, 0.9); } },
  beacon: { gap: 1, play: () => { noise({ len: 0.9, vol: 0.16, cut: 900 }); noise({ at: 0.1, len: 0.5, vol: 0.08, hi: 2200 }); bell(784, 0.35, 0.05, 1.2); } },
  page: { gap: 0.12, play: () => noise({ len: 0.09, vol: 0.07, hi: 3800 }) },
  fire: { gap: 2, play: () => { horn(233, 0, 0.35, 0.1); horn(233, 0.45, 0.35, 0.1); for (let i = 0; i < 10; i++) noise({ at: 0.2 + i * 0.07 + Math.random() * 0.05, len: 0.03, vol: 0.12, hi: 2200 + Math.random() * 1500 }); noise({ at: 0.1, len: 1.1, vol: 0.08, cut: 700 }); } },
  splash: { gap: 0.8, play: () => { noise({ len: 0.35, vol: 0.18, hi: 1400 }); noise({ at: 0.25, len: 0.3, vol: 0.12, hi: 900 }); tone({ type: 'sine', f: 520, to: 260, len: 0.25, vol: 0.05, at: 0.05 }); } },
  flood: { gap: 2, play: () => { noise({ len: 1.6, vol: 0.18, cut: 380 }); noise({ at: 0.3, len: 1.2, vol: 0.08, hi: 1000 }); tone({ type: 'sine', f: 70, to: 55, len: 1.4, vol: 0.12, cut: 200 }); } },
};

// ---------- Eric's sound effects (27 Dec, the art kit's export/sfx) ----------
// Each made-in-the-browser sound above has a recorded one here: [file, volume, longest to play in seconds].
// They load once sound starts; until one is ready, the old sound plays in its place.
export const SAMPLES = {
  tap: ['ui/tap', 0.7],
  build: ['build/hammer', 1],
  upgrade: ['build/upgrade', 1],
  built: ['build/built', 1],
  pulldown: ['build/demolish', 1],
  coin: ['coins/coin', 1],
  harvest: ['build/harvest', 1],
  settlers: ['build/arrive', 1],
  feast: ['build/feast', 1],
  season: ['stings/season', 1],
  winter: ['stings/winter', 1],
  muster: ['combat/drums', 1],
  horn: ['combat/war-horn', 0.9],
  march: ['combat/march', 0.7, 1.3],
  alarm: ['stings/alarm', 1],
  raid: ['foes/raid-horn', 1],
  victory: ['stings/victory', 1],
  defeat: ['stings/defeat', 1],
  clash: ['combat/clash', 0.9],
  fanfare: ['stings/quest-done', 1],
  lament: ['stings/defeat', 1],
  eyrie: ['stings/area-clear', 1],
  title: ['stings/title', 1],
  won: ['stings/quest-done', 1],
  levelup: ['stings/level-up', 1],
  herocame: ['stings/joins', 1],
  creak: ['keys/door-creak', 0.8],
  wither: ['gems/wither', 1],
  lost: ['stings/defeat', 1],
  bow: ['combat/bow-shot', 1],
  cart: ['build/cart', 0.8, 2.0],
  beacon: ['build/beacon', 1],
  page: ['ui/page-turn', 0.8],
  fire: ['build/fire-bell', 1],
  splash: ['build/splash', 1],
  flood: ['build/flood', 1],
};
// Each kind of building has its own short sound when tapped (Eric's batch 9, made for this, 27 Dec), and so do the old
// watchtowers and holds and one of the folk. [file, volume, longest]; a list gives one per level.
const SELECT = {
  keep: ['lr/select-keep', 0.8],
  field: ['lr/select-field', 1],
  cottage: ['lr/select-cottage', 0.8],
  granary: ['lr/select-granary', 0.8],
  woodcut: ['lr/select-woodcut', 0.8],
  quarry: ['lr/select-quarry', 0.9],
  counting: ['lr/select-counting', 0.95],
  market: ['lr/select-market', 0.8],
  mine: ['lr/select-mine', 0.9],
  fishery: ['lr/select-fishery', 0.8],
  pasture: ['lr/select-pasture', 1],
  drill: ['lr/select-drill', 0.9],
  butts: ['lr/select-butts', 0.8],
  course: ['lr/select-course', 0.8],
  staffs: ['lr/select-staffs', 0.9],
  wall: [['lr/select-wall', 0.8], ['lr/select-wall-stone', 0.8]], // the palisade is timber; the stone wall and battlement are stone
  stakes: ['lr/select-stakes', 0.8],
  archers: ['lr/select-archers', 0.8],
  well: ['lr/select-well', 0.8],
  forge: ['lr/select-forge', 0.9],
  dock: ['lr/select-dock', 0.8],
  roofs: ['lr/select-roofs', 0.8],
  hall: ['lr/select-hall', 0.8],
  lodge: ['lr/select-lodge', 0.8],
  keepers: ['lr/select-keepers', 0.8],
  tower: ['lr/select-tower', 0.8],
  hold: ['lr/select-hold', 0.8],
  folk: ['lr/select-folk', 0.8],
};
// Now and then, a farm animal across the Reach once there are pens, and a gull on the shore.
const CALLS = { farm: [['animals/sheep', 0.35], ['animals/lamb-distant', 0.4], ['animals/cow', 0.3], ['animals/sheep-flock', 0.3]], shore: [['birds/gull', 0.3]] };
const WORLD_LOOPS = { wind: 'world/wind', surf: 'world/sea', rain: 'world/rain', birds: 'world/meadow', night: 'world/forest-night', farm: 'ambience/farmyard' };
const selFiles = Object.values(SELECT).flatMap((v) => (Array.isArray(v[0]) ? v.map((x) => x[0]) : [v[0]]));
const callFiles = Object.values(CALLS).flat().map((x) => x[0]);
export const SFX_FILES = [...new Set([...Object.values(SAMPLES).map((x) => x[0]), ...Object.values(WORLD_LOOPS), ...selFiles, ...callFiles])].map((n) => `sfx/${n}.mp3`);
const bufs = new Map(); let sfxLoading = false;
function loadSfx() {
  if (sfxLoading || !ctx || typeof fetch !== 'function') return; sfxLoading = true;
  const names = [...Object.values(WORLD_LOOPS), ...new Set([...Object.values(SAMPLES).map((x) => x[0]), ...selFiles, ...callFiles])];
  let i = 0;
  const next = () => { const n = names[i++]; if (!n) return; fetch(`sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => ab && new Promise((ok) => ctx.decodeAudioData(ab, ok, () => ok(null)))).then((b) => { if (b) { bufs.set(n, b); if (Object.values(WORLD_LOOPS).includes(n)) worldRecorded(); } }).catch(() => {}).then(next); };
  for (let k = 0; k < 4; k++) next();
}
function playSample(name) { return playFile(SAMPLES[name]); }
function playFile(m) {
  const b = m && bufs.get(m[0]);
  if (!b) return false;
  const t = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = b; g.gain.value = m[1];
  src.connect(g); g.connect(master); src.start(t);
  if (m[2] && b.duration > m[2]) { g.gain.setValueAtTime(m[1], t + m[2] - 0.25); g.gain.linearRampToValueAtTime(0.0001, t + m[2]); src.stop(t + m[2] + 0.05); }
  return true;
}
// The world's recorded beds take the place of the made-up ones as they arrive: wind, surf, rain, birdsong by day
// and crickets with an owl at night.
function worldRecorded() {
  if (!world) return;
  for (const [k, n] of Object.entries(WORLD_LOOPS)) {
    const b = bufs.get(n); if (!b || world.rec[k]) continue;
    const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(world.out); src.start(ctx.currentTime, Math.random() * b.duration);
    world.rec[k] = g;
    if (world.synth[k]) world.synth[k].gain.setTargetAtTime(0, ctx.currentTime, 0.8);
  }
  worldLevel();
}
const lastAt = {};
export function play(name) {
  if (!fxOnF || stopped()) return;
  const s = SOUNDS[name];
  if (!s || !ensure() || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (lastAt[name] && now - lastAt[name] < s.gap) return;
  lastAt[name] = now;
  try { if (!playSample(name)) s.play(); } catch { /* a browser without some node type: stay quiet */ }
}
export const SOUND_NAMES = Object.keys(SOUNDS);
// A building, old watchtower or old hold tapped: its own sound, or the plain tap until that has loaded.
let lastSel = 0;
export function select(kind, level = 0) {
  if (!fxOnF || stopped()) return;
  let m = SELECT[kind]; if (m && Array.isArray(m[0])) m = m[Math.min(level, m.length - 1)];
  if (!m || !ensure() || ctx.state !== 'running') { play('tap'); return; }
  const now = ctx.currentTime; if (now - lastSel < 0.25) return; lastSel = now;
  try { if (!playFile(m)) play('tap'); } catch { /* stay quiet */ }
}
export const SELECT_KINDS = Object.keys(SELECT);
// For the checks: whether the sound is running, and whether the music is playing.
export const state = () => ({ ctx: ctx ? ctx.state : 'none', music: !!(track && !track.el.paused), held, hidden });
