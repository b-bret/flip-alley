(async () => {
const bar = f => { document.getElementById('loadbar').style.width = Math.round(f * 100) + '%'; };
try { await Promise.race([Promise.all([document.fonts.load('40px "Bowlby One"'), document.fonts.load('40px "Sedgwick Ave Display"')]), new Promise(r => setTimeout(r, 2500))]); } catch {}
await World.load(bar); await new Promise(r => setTimeout(r, 30));
const { FlipSensor, synth, nameTrick } = Motion, { Skate, Goals, UNLOCKS, NAMES, WORD } = Rules, $ = id => document.getElementById(id), T = THREE;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('flipalley.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('flipalley.' + k, JSON.stringify(v)); } catch {} } };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GRAV = 14, POP = 5.4, view = new World.Scene($('c'));
let goofy = store.get('goofy', false), muted = store.get('muted', false), popLevel = store.get('pop', 1), best = store.get('best', 0);
let music = store.get('music', true), rec = store.get('throws', { air: 0, speed: 0, by: {} }), kind = 'run', SK = null, stance0 = goofy; const today = () => Rules.day();
const goals = new Goals(store.get('goals', null), v => store.set('goals', v)), gear = { deck: 'sunset', wheel: 'cream', grip: 'slash', place: 'alley', ...store.get('gear', {}) }; for (const k in gear) if (!NAMES[k]?.[gear[k]] || !goals.has(k, gear[k])) gear[k] = { deck: 'sunset', wheel: 'cream', grip: 'slash', place: 'alley' }[k];
let mode = 'menu', motionOn = false, coachStep = 0, coachT = 0, G, clock = 0;

// ---------- sound: all synthesised, because you can't watch the screen mid-flip ----------
const snd = (() => {
  let c, roll, grind, whoosh, out, hiss, stone, clack = 0;
  const noise = () => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  const loop = (type, f, q) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = snd.n; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(out); s.start(); return { F, g }; };
  const hit = (f, q, v, d, type = 'bandpass') => { if (!c) return; const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = snd.n; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(F).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d); };
  const swell = (f, q, v, up, d) => { if (!c) return; const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = snd.n; F.type = 'lowpass'; F.Q.value = q; F.frequency.setValueAtTime(f * 1.5, t); F.frequency.exponentialRampToValueAtTime(f * .45, t + up + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(.0008, t + up + d); s.connect(F).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + up + d); };
  const tone = (f, d, v = .2, at = 0, type = 'triangle', to = f) => { if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); };
  return {
    start() { try { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.connect(c.destination); this.n = noise(); roll = loop('lowpass', 320, .6); grind = loop('bandpass', 2600, 3); whoosh = loop('bandpass', 700, 1.4); hiss = loop('bandpass', 1500, .4); stone = loop('bandpass', 130, 1.1); Music.start(c, out, this.n); } c.resume(); this.vol(); } catch {} },
    hush(h) { try { c && (h ? c.suspend() : c.resume()); } catch {} },
    fire() { hit(500, .5, .8, .7, 'lowpass'); tone(220, .5, .16, 0, 'sawtooth', 880); [659, 880, 1319].forEach((f, i) => tone(f, .14, .14, .16 + i * .07)); }, star() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, .18, .16, i * .07)); }, near() { swell(1700, 1.2, .5, .05, .16); }, boom() { hit(120, .7, 1.7, .45, 'lowpass'); tone(82, .4, .5, 0, 'sine', 38); }, beat(k) { tone(k ? 98 : 82, .12, .5, 0, 'sine', 50); },
    vol() { if (out) out.gain.value = muted ? 0 : .9; },
    mix(r, g, w) { if (!c) return; const t = c.currentTime; roll.g.gain.setTargetAtTime(r * .3, t, .04); roll.F.frequency.setTargetAtTime(220 + r * 330, t, .1); grind.g.gain.setTargetAtTime(g * .3, t, .02); whoosh.g.gain.setTargetAtTime(w * .5, t, .03); whoosh.F.frequency.setTargetAtTime(400 + w * 1500, t, .03); },
    // tarmac hums, cobbles rattle, water hisses
    under(g, v, dt) { if (!c) return; const t = c.currentTime, k = g ? Math.min(1, v / 9) : 0; hiss.g.gain.setTargetAtTime(k * (g ? g.wet : 0) * .1, t, .12); stone.g.gain.setTargetAtTime(k * (g ? g.cob : 0) * 1.1, t, .04); if (g && g.cob > .5 && (clack -= v * dt) < 0) { clack = rnd(.35, .8); hit(rnd(500, 1100), 2, .22, .035); } },
    splash(k) { swell(900, .4, .44 * k, .05, .42); swell(2300, .5, .15 * k, .09, .5); swell(260, .6, .42 * k, .02, .2); }, smash() { hit(520, .7, 1.1, .16, 'lowpass'); hit(1500, 1, .5, .12); },
    pop() { hit(1500, 1, 1, .09); tone(210, .08, .5, 0, 'square', 90); }, land() { hit(260, .8, 1.3, .18, 'lowpass'); hit(1900, 1.4, .4, .05); }, clank() { tone(1250, .25, .15, 0, 'square', 1190); hit(3400, 5, .8, .12); },
    caught() { tone(700, .09, .3); tone(1050, .16, .3, .08); }, bank() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, .18, i * .06)); }, tick() { Music.duck(); tone(440, .06, .3, 0, 'square'); }, now() { Music.duck(); tone(880, .14, .35, 0, 'square'); },
    bail() { hit(180, .7, 1.6, .4, 'lowpass'); tone(170, .5, .4, 0, 'sawtooth', 45); hit(900, 1, .7, .25); }
  };
})();
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

// ---------- sensor ----------
const sensor = new FlipSensor({ pop: onPop, trick: onTrick, turned: v => $('stage').classList.toggle('turned', v) });
const setPop = () => { sensor.popForce = [4.5, 7, 11][popLevel]; $('popf').textContent = 'Pop: ' + ['easy', 'normal', 'hard'][popLevel]; };
let fakeQueue = [], fakeT = 0, steer = 0, keys = {};
function onMotion(e) {
  const a = e.accelerationIncludingGravity, r = e.rotationRate; if (!a || a.x == null || !r || r.alpha == null) return;
  motionOn = true; if (playing === 'motion') sensor.feed(e.timeStamp || performance.now(), [a.x, a.y, a.z], [r.alpha, r.beta, r.gamma]);
}
let playing = null; // 'motion' | 'swipe'
let perms = null; const permsReady = (async () => { try { perms = window.claude?.use ? await window.claude.use('permissions') : null; } catch {} })();
async function startMotion() {
  // iOS only shows its own prompt straight from the tap, so ask that first.
  const ask = window.DeviceMotionEvent && DeviceMotionEvent.requestPermission; let ok = null;
  if (ask) { try { ok = await DeviceMotionEvent.requestPermission(); } catch { ok = 'blocked'; } if (ok === 'denied') return 'denied'; }
  const listen = async () => { removeEventListener('devicemotion', onMotion); addEventListener('devicemotion', onMotion); motionOn = false; for (let i = 0; i < 12 && !motionOn; i++) await new Promise(r => setTimeout(r, 100)); return motionOn; };
  if (ok !== 'blocked' && window.DeviceMotionEvent && await listen()) return 'ok';
  await Promise.race([permsReady, new Promise(r => setTimeout(r, 1500))]);
  if (perms) { try { if (await perms.state('motion') === 'unavailable') return 'none'; await perms.request(['motion']); } catch { return 'none'; } // allowing reloads the page
    if (ask) return 'again'; if (await listen()) return 'ok'; }
  return 'none';
}
const say = t => { for (const e of document.querySelectorAll('.msg')) { e.textContent = t; e.hidden = !t; } };
const touchy = matchMedia('(pointer:coarse)').matches;

// ---------- the alley ----------
const segAt = s => { for (const a of G.segs) if (s >= a.s0 && s < a.s1) return a; return G.segs[G.segs.length - 1]; };
const topOf = (o, s) => o.y0 + (o.y1 - o.y0) * clamp((s - o.s0) / (o.s1 - o.s0), 0, 1);
const floorAt = s => { const a = segAt(s); return a.kind === 'gap' ? Math.min(a.y0, a.y1) - 4 : topOf(a, s); };
const flat = l => seg('flat', l, G.lvl);
function seg(kind, l, y1) { const a = { kind, s0: G.end, s1: G.end + l, y0: G.lvl, y1, mega: kind === 'gap' && y1 < G.lvl - 1 }; G.segs.push(a); view.segment(a); G.end = a.s1; G.lvl = y1; return a; }
function put(type, s0, l, x, w, h, o = {}) { const it = { type, s0, s1: s0 + l, x, w, base: G.lvl, y0: G.lvl + h, y1: G.lvl + (o.h1 ?? h), grind: false, ...o }; G.items.push(it); view.item(it); return it; }
function cue(s0, x) { G.cues.push({ s: s0, n: 0 }); view.popZone(s0, x, G.lvl); }
// Only the course itself draws from gen(), so the daily alley comes out the same for everyone.
let gen = Math.random; const grnd = (a, b) => a + gen() * (b - a), gpick = a => a[gen() * a.length | 0], speedAt = s => Math.min(12, 7.4 + s * .004), GS = () => speedAt(Math.max(0, G.end));
const LANES = [-1.9, 0, 1.9];
const BUILD = {
  rail(s) { const x = gpick(LANES), l = grnd(9, 15); cue(s, x); put('rail', s, l, x, .12, .58, { grind: true }); if (gen() < .5) put('can', s + l * .5, .7, x ? 0 : gpick([-1.9, 1.9]), .7, .95); return l; },
  ledge(s) { const x = gpick([-1.7, 1.7]), l = grnd(8, 13); cue(s, x); put('ledge', s, l, x, 1.1, .5, { grind: true }); return l; },
  bench(s) { const x = gpick(LANES); cue(s, x); put('bench', s, 6, x, .7, .6, { grind: true }); return 6; },
  cans(s) { const open = gen() * 3 | 0; LANES.forEach((x, i) => i !== open && put(gpick(['can', 'can', 'spool', 'tyres']), s + grnd(0, .8), .75, x, .75, .8)); return 2; },
  hop(s) { cue(s, 0); LANES.forEach(x => { for (const d of [-.5, .5]) put('cone', s, .4, x + d, .4, .55); }); return 1; },
  barrier(s) { const x = gpick([-1.5, 0, 1.5]), l = gpick([9, 12]); cue(s, x); put('barrier', s, l, x, .22, .66, { grind: true }); if (gen() < .6) put('crate', s + 4, .9, x > 0 ? -1.7 : 1.7, .8, .8, { soft: true }); return l; },
  pipe(s) { const x = gpick([-1.6, 0, 1.6]), l = grnd(8, 12); cue(s, x); put('pipe', s, l, x, .3, .56, { grind: true }); return l; },
  twin(s) { const h = gpick([-1, 1]); cue(s, 0); for (const d of [-1, 1]) put('rail', s + (d === h ? 0 : 5), 9, d * .75, .12, d === h ? .5 : .66, { grind: true }); return 14; },
  uprail(s) { const x = gpick(LANES); cue(s, x); put('rail', s, 9, x, .12, .42, { grind: true, h1: 1.3 }); return 11; },
  pad(s) { const x = gpick([-1, 0, 1]), l = grnd(6, 9); cue(s, x); put('pad', s, l, x, 2.4, .3, { roof: true }); if (gen() < .5) put('crate', s + l * .6, .9, x > 0 ? -2.6 : 2.7, .8, .8, { soft: true }); return l; },
  horse(s) { const x = gpick([-1.2, 1.2]); cue(s, x); put('horse', s, .4, x, 2.1, .62); put(gpick(['tyres', 'spool']), s, .8, -x * 1.8, .8, .8); return 1; },
  smash(s) { const x = gpick(LANES); LANES.forEach(a => a === x ? put('crate', s, .9, a, .9, .8, { soft: true }) : put(gpick(['can', 'tyres', 'spool']), s + grnd(0, .5), .8, a, .8, .8)); return 2; },
  slalom(s) { const d = gpick([-1, 1]), e = GS() * 1.1; [0, 1, 2].forEach(i => { put(gpick(['cone', 'tyres', 'spool', 'can']), s + i * e, .75, d * (i % 2 ? 1 : -1) * 1.5, .75, .8); put('cone', s + i * e, .4, d * (i % 2 ? 1 : -1) * .75, .4, .55); }); return e * 2 + 1; },
  car(s) { const x = gpick([-1.6, 0, 1.6]); put('kicker', s, 2.6, x, 1.9, .02, { h1: .9 }); const a = s + 4.6; put('car', a, .9, x, 1.7, .88, { roof: true }); put('none', a + .9, 1.7, x, 1.5, 1.32, { roof: true }); put('none', a + 2.6, 1.6, x, 1.7, .86, { roof: true }); return 10; },
  dock(s) { const x = gpick([-1.2, 1.2]), l = 3 + GS(); put('kicker', s, 2.6, x, 1.9, .02, { h1: .9 }); put('dock', s + 4.4, l, x, 2.3, .95, { roof: true }); return l + 6; },
  skyrail(s) { const x = gpick([-1.5, 1.5]); put('kicker', s, 2.6, x, 1.9, .02, { h1: .9 }); put('rail', s + 5.4, 12, x, .12, 1.15, { grind: true }); return 19; },
  kicker(s) { const x = gpick([-1.7, 0, 1.7]); put('kicker', s, 2.6, x, 1.9, .02, { h1: .9 }); put('dumpster', s + 5, 2.6, x, 1.9, 1.25, { roof: true }); return 8; },
  combo(s) { const x = gpick([-1.2, 1.2]), t = s + 8 + GS() * 1.15; cue(s, x); put('rail', s, 8, x, .12, .58, { grind: true }); put('ledge', t, 8, -x, 1.1, .5, { grind: true }); cue(t, -x); return t - s + 8; }
};
// Dealt like cards, so you see everything before anything repeats.
let deck = [];
function deal(n) { if (!deck.length) { deck = ['rail', 'ledge', 'bench', 'cans', 'stairs', 'stairs', 'gap', 'kicker', 'hop', 'barrier', 'pipe', 'twin', 'uprail', 'pad', 'horse', 'smash', 'slalom', 'car', 'dock', 'skyrail', 'combo']; for (let i = deck.length; i-- > 1;) { const j = gen() * (i + 1) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; } } const t = deck.pop(); return view.at === 'roof' || view.at === 'subway' ? (t === 'car' ? 'kicker' : t) : t; }
function extend(to) {
  while (G.end < to) {
    const n = G.count++, k = Math.min(1, n / 22), lead = GS() * (2.7 - k * .75);
    const type = n < 5 ? ['rail', 'smash', 'pad', 'car', 'barrier'][n] : n % 15 === 8 ? 'mega' : deal(n);
    if (type === 'mega') { const v = GS(), y = G.lvl; flat(lead + 6); const e = G.end; put('kicker', e - 3.6, 3.6, 0, 4.4, .02, { h1: .9, mega: true }); seg('gap', v * .86, y - 3); G.cues.push({ s: e + 1.6 + v * .12, n: 0 }); flat(16); }
    else if (type === 'stairs' || type === 'gap') {
      flat(lead); const s = G.end; cue(s, 0);
      if (type === 'gap') seg('gap', 3.2 + k * .8, G.lvl); else {
        const l = 4.8, d = 1.5, x = gpick(LANES); const r = { type: 'rail', s0: s - .3, s1: s + l + .8, x, w: .12, base: G.lvl, y0: G.lvl + .6, y1: G.lvl - d + .45, grind: true }; G.items.push(r); view.item(r); seg('stairs', l, G.lvl - d); }
      flat(6);
    } else { const s = G.end + lead, l = BUILD[type](s); if (n > 5 && gen() < .35) put('crate', s - lead * .55, .9, gpick([-2.7, 2.7]), .8, .8, { soft: true }); if (n && gen() < .3) wetSpot(G.end + 4, s + l); flat(lead + l + 2); }
  }
  view.walls(G.p.s, s => G.segs.length ? segAt(Math.min(s, G.end - .1)).y0 : 0);
}
function wetSpot(a, b) { for (let i = 0; i < 12; i++) { const s = grnd(a, b); if (World.surface(-1.7, -s).wet > .5 || World.surface(1.7, -s).wet > .5) return view.hydrant(s, G.lvl); } }
const freshP = () => ({ s: 0, x: 0, y: 0, vy: 0, vx: 0, air: false, on: null, bal: 0, safe: 0, big: false, info: { tricks: [], over: new Set }, quat: new T.Quaternion, trickQ: null });
function reset(m) {
  const daily = kind === 'daily' && m === 'play' ? today() : null, where = m === 'garage' ? shownPlace : kind === 'daily' && m !== 'menu' ? today().place : gear.place; gen = daily ? Rules.rng(daily.seed) : Math.random; if (daily) deck = [];
  view.place(where); view.gear(m === 'garage' ? { ...gear, ...look } : gear); Music.set({ place: where });
  view.clear(); view.raise(m === 'menu' ? (store.get('practised') ? .3 : .36) : m === 'garage' ? .2 : 0); $('pause').hidden = m !== 'play'; G = { segs: [], items: [], cues: [], end: -12, lvl: 0, count: 0, speed: 7.4, ts: 1, p: freshP(), score: 0, lives: 3, combo: [], recent: [], bestCombo: 0, tricks: 0, bank: 0, down: 0, wet: 0, called: null, replay: null, spun: false, calledIn: 2, waiting: false, daily, crng: daily ? Rules.rng(daily.seed ^ 77) : Math.random, heat: 0, fire: false, fk: 0, burn: 0, last: false, names: new Set, nearT: 0, fast: null, dist: 0 }; if (m === 'play') { goals.start(); toasts.length = 0; }
  flat(12 + (m === 'play' ? 18 : 60)); view.camY = 0; if (m === 'play') { extend(110); if (daily) deck.daily = true; } else view.walls(0, () => 0); hud();
}

// ---------- tricks ----------
function onPop() {
  if (mode === 'coach' && coachStep < 2 || mode === 'skate' && SK.state !== 'go') return; if (!live()) return; if (G.down > 0 || G.replay) return;
  const p = G.p; G.waiting = true; G.spun = false;
  if (!p.air) { if (p.on && p.on.grind) endGrind(); const up = p.on && p.on.mega; p.air = true; p.on = null; p.vy = up ? 6.7 : POP; p.big = !!up; lift(); G.bank = 0; snd.pop(); buzz(15); }
}
function onTrick(t) {
  if (!G.waiting) return; G.waiting = false; if (!live()) return; if (G.down > 0) return;
  $('flash').animate([{ opacity: 1 }, { opacity: 0 }], 350); G.p.trickQ = null;
  if (t.flips || t.halves || t.loops || t.primo) startReplay(t);
  if (t.primo && (mode === 'last' || mode === 'skate')) return standTrick(t, null);
  if (t.primo) { if (mode === 'coach') { coachMsg('Half a flip', 'Send it all the way round, back to facing you.'); snd.bail(); coachT = clock; return; } if (G.replay) { G.replay.bail = 'Only half a flip'; return; } return bail('Only half a flip'); }
  const k = nameTrick(t, goofy), plain = k.name === 'Ollie'; if (!plain) { snd.caught(); buzz([10, 40, 25]); }
  if (!plain) readout(t, k.name); if (mode === 'coach') return coachTrick(t, k); if (mode === 'last' || mode === 'skate') return standTrick(t, k);
  let pts = k.points, rep = G.recent.filter(n => n === k.name).length; pts *= [1, .7, .5, .35][Math.min(3, rep)]; if (t.thrown && !plain && playing === 'motion') pts *= 1.5;
  if (!plain) { heat(rep || G.recent.slice(-4).includes(k.name) ? .08 : .24); const fresh = !G.names.has(k.name); G.names.add(k.name); G.p.info.tricks.push(k.name); know(k.name); evt('trick', { name: k.name, fresh }); }
  if (!plain) { G.recent.push(k.name); if (G.recent.length > 6) G.recent.shift(); G.tricks++; }
  let label = k.name; if (G.called === k.name) { pts = pts * 2 + 200; label = 'Called it! ' + k.name; G.called = null; G.calledIn = 4; heat(.2); evt('called'); } else if (!G.called && --G.calledIn <= 0) G.called = ['Kickflip', 'Heelflip', 'Shuvit', '360 shuvit', 'Tre flip', 'Impossible', 'Varial kickflip'][G.crng() * (G.count > 14 ? 7 : 4) | 0];
  addTrick(k.name, pts); if (!plain) shout(label); hud();
}
// You couldn't see the flip while the phone was in the air, so once it's back in your hands the board does it again,
// at exactly the speed your phone spun, a beat later.
const BEAT = .035;
function startReplay(t) {
  if (!G.p.air) return;
  G.replay = { t: 0, path: t.spin, len: BEAT + t.spin[t.spin.length - 1][0] + .02, roll: t.primo ? .5 * t.dir : t.flips, yaw: t.halves / 2, pitch: t.loops, end: t.loops ? 0 : landAngle() };
}
// How far round the board is pointing: your phone's real angle, or with swipes, whichever side you're holding.
const landAngle = () => { const d = playing === 'motion' ? sensor.twist : Math.abs(steer) > .3 ? -clamp(steer, -1, 1) * 80 : 0; return Math.abs(d) < 10 ? 0 : d * Math.PI / 180; };
function addTrick(name, pts) { G.bank = 0; G.combo.push({ name, pts: Math.round(pts) }); hud(); }
function shout(t) { const e = $('trick'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
const comboSum = () => { const c = G.combo, m = c.filter(t => t.name !== 'Ollie').length; return [c.reduce((a, t) => a + t.pts, 0), Math.max(1, m) * (G.fire ? 2 : 1)]; };
function bank() { const [a, m] = comboSum(), v = a * m; if (v) { G.score += v; G.bestCombo = Math.max(G.bestCombo, v); if (v > 150) snd.bank(); evt('bank', { v }); evt('score', { v: G.score }); } G.combo = []; hud(); }
function startGrind(o) {
  const p = G.p, n = playing === 'motion' ? sensor.nose : 0, a = landAngle(), d = Math.abs(a) * 180 / Math.PI; p.on = o; p.wob = false; p.big = false; p.air = false; p.vy = 0; p.bal = 0; p.gs = p.s; p.gt = 0; snd.clank(); buzz(30); view.shake = .06;
  p.gx = o.w > .5 ? o.x + (p.x < o.x ? -1 : 1) * (o.w / 2 - .06) : o.x;
  // the board stays locked at whatever angle it came down
  const g = d > 55 ? 'Boardslide' : d > 25 ? (a > 0 ? 'Crooked grind' : 'Feeble grind') : n < -22 ? 'Nosegrind' : n > 22 ? '5-0' : '50-50';
  p.slide = a; p.belly = d > 55 ? .1 : 0; p.lean0 = d > 25 && playing === 'motion' ? sensor.lean : 0; p.gp = { Nosegrind: -.22, 'Crooked grind': -.14, '5-0': .22, 'Feeble grind': .12 }[g] || 0;
  p.gname = g; addTrick(g, g === '50-50' ? 80 : 130); heat(.1); if (!(p.info.tricks.length)) shout(g); evt('air', { ...p.info, grind: g, on: o.type });
}
function endGrind() { const p = G.p, t = G.combo[G.combo.length - 1], d = p.s - p.gs; p.belly = 0; const gt = G.combo.findLast?.(c => c.name === p.gname) || t; if (gt) gt.pts += Math.round(d * 14); if (p.on) evt('grind', { dist: d, name: p.gname, type: p.on.type }); p.slide = 0; hud(); }
function bail(why) {
  if (G.down > 0) return; const p = G.p; G.down = 1.5; G.lives--; G.combo = []; G.waiting = false; G.replay = null; G.heat = 0; G.fire = false; p.big = false; p.belly = 0; p.on = null; p.slide = 0; p.tum = new T.Vector3(rnd(-9, 9), rnd(-6, 6), rnd(-9, 9)); p.vy = 3; snd.bail(); buzz([80, 40, 120]); view.shake = .3; shout(why); hud();
}
function recover() {
  if (G.lives <= 0 && (G.last || mode !== 'play')) return gameOver();
  const p = G.p; let s = p.s; // roll back in just past whatever got you
  for (let i = 0; i < 60; i++) { const a = segAt(s), hit = a.kind !== 'flat' || G.items.some(o => s > o.s0 - 2 && s < o.s1 + 1 && Math.abs(o.x - p.x) < o.w / 2 + .5); if (!hit) break; s += .7; }
  p.s = s; p.y = floorAt(s); p.vy = 0; p.air = false; p.safe = 2; p.trickQ = null; p.quat.identity(); G.ts = 1; if (G.lives <= 0) lastChance();
}
const live = () => mode === 'play' || mode === 'coach' || mode === 'last' || mode === 'skate';
const lift = () => { G.p.info = { tricks: [], over: new Set }; };
// ---------- fire, goals, throw stats ----------
function heat(v) { if (mode !== 'play') return; G.heat = Math.min(1, G.heat + v); if (G.heat >= 1 && !G.fire) { G.fire = true; G.burn = 0; snd.fire(); buzz([30, 30, 60]); toast('On fire. Everything counts double.'); evt('fire'); } hud(); }
function evt(e, d) { if (mode !== 'play') return; for (const t of goals.see(e, d)) { toast('★ ' + t); snd.star(); } }
const toasts = []; let toastT = 0, hudT = 0;
const toast = t => toasts.push(t);
function toastTick(real) { toastT -= real; const e = $('toast'); if (toastT <= 0) { if (toasts.length) { e.textContent = toasts.shift(); e.classList.add('on'); toastT = 2.4; } else if (toastT > -1) e.classList.remove('on'); } }
const know = n => { const k = store.get('known', {}); if (!k[n]) { k[n] = 1; store.set('known', k); } };
// How the throw itself went: time in the air and how fast it spun, from your phone's sensors.
function readout(t, name) {
  const e = $('throw'); e.textContent = ''; if (playing !== 'motion') return; const span = t.spin[t.spin.length - 1][0]; if (span < .08) return;
  const v = Math.round(Math.max(t.deg.roll, t.deg.turn, t.deg.pitch) * .93 / span / 10) * 10, air = t.thrown ? Math.max(t.free, span) : 0, old = rec.by[name]; let tail = '';
  if (old && v > old) tail = `, your fastest ${name[0].toLowerCase() + name.slice(1)} yet`; else if (air && rec.air && air > rec.air + .01) tail = ', your longest air yet'; if (!old || v > old) rec.by[name] = v; rec.speed = Math.max(rec.speed, v); rec.air = Math.max(rec.air, air); store.set('throws', rec);
  if (mode === 'play' && (!G.fast || v > G.fast.v)) G.fast = { v, name }; e.textContent = (air ? `${air.toFixed(2)} s of air, ` : `${span.toFixed(2)} s spin, `) + `${v.toLocaleString()}° per second${tail}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
}
function goalList(ul) { ul.replaceChildren(...goals.list().map(g => { const li = document.createElement('li'); li.className = g.done ? 'done' : ''; li.textContent = g.text; if (!g.done && g.of > 1 && g.n) { const s = document.createElement('span'); s.textContent = ` ${g.n.toLocaleString()} of ${g.of.toLocaleString()}`; li.append(s); } return li; })); }

// ---------- one last chance ----------
function lastChance() {
  G.last = true; mode = 'last'; const p = G.p; p.safe = 0; const known = Object.keys(store.get('known', {})).filter(n => playing === 'motion' || ['Kickflip', 'Heelflip', '360 shuvit', 'Tre flip', 'Laser flip'].includes(n)), want = known.length ? pick(known) : 'Kickflip';
  G.need = want; G.left = 8; G.beat = 0; G.won = 0; $('called').style.visibility = 'hidden'; $('coach').hidden = false; $('skip').hidden = true; $('timer').hidden = false; $('pause').hidden = true; coachMsg('Last chance', `Land ${Rules.art(want)} ${want.toLowerCase()} to keep going.`); snd.now();
}
function lastTick(real) {
  if (G.won) { if (!G.p.air && !G.replay && (G.won -= real) <= 0) { G.won = 0; endLast(); mode = 'play'; G.lives = 1; G.p.safe = 2.5; hud(); evt('last'); } return; }
  if (sensor.active || G.replay) return; G.left -= real; $('timer').firstElementChild.style.width = Math.max(0, G.left / 8 * 100) + '%'; if ((G.beat -= real) <= 0) { G.beat = G.left < 3 ? .4 : .8; snd.beat(G.left < 3); } if (G.left <= 0 && !G.p.air) { endLast(); gameOver(); }
}
function endLast() { $('coach').hidden = true; $('timer').hidden = true; $('pause').hidden = false; $('called').style.visibility = ''; }
function standTrick(t, k) {
  if (mode === 'skate') return skateTrick(t, k); if (G.won) return; if (!k) { coachMsg('Half a flip', `All the way round. Land ${Rules.art(G.need)} ${G.need.toLowerCase()}.`); return; }
  if (k.name === G.need) { G.won = .7; coachMsg('Saved!', 'Get moving.'); shout(k.name); snd.star(); } else { if (k.name !== 'Ollie') shout(k.name); coachMsg('Last chance', `That was ${Rules.art(k.name)} ${k.name.toLowerCase()}. Land ${Rules.art(G.need)} ${G.need.toLowerCase()}.`); }
}

// ---------- S.K.A.T.E. ----------
let party = store.get('party', [{ name: '', goofy: false }, { name: '', goofy: false }]);
function partyList() {
  $('people').replaceChildren(...party.map((p, i) => { const d = document.createElement('div'), n = document.createElement('input'), s = document.createElement('button'); d.className = 'person'; n.value = p.name; n.placeholder = 'Player ' + (i + 1); n.maxLength = 12; n.setAttribute('aria-label', 'Name of player ' + (i + 1)); n.autocomplete = 'off'; n.oninput = () => { p.name = n.value; store.set('party', party); }; s.textContent = p.goofy ? 'Goofy' : 'Regular'; s.onclick = () => { p.goofy = !p.goofy; s.textContent = p.goofy ? 'Goofy' : 'Regular'; store.set('party', party); }; d.append(n, s); return d; }));
  $('more').hidden = party.length >= 4; $('fewer').hidden = party.length <= 2;
}
function skateStart() {
  document.activeElement?.blur?.(); kind = 'run'; hideAll(); mode = 'skate'; reset('coach'); SK = { game: new Skate(party.map((p, i) => ({ name: p.name.trim() || 'Player ' + (i + 1), goofy: p.goofy }))), state: 'card', t: 0, got: undefined }; $('trick').textContent = $('throw').textContent = ''; $('score').style.visibility = $('lives').style.visibility = 'hidden'; card(null);
}
function letters() { const g = SK.game; $('letters').replaceChildren(...g.players.map(p => { const d = document.createElement('div'), n = document.createElement('span'), w = document.createElement('b'); d.className = 'player' + (p.l >= WORD.length ? ' out' : p === g.who && !g.winner ? ' now' : ''); n.textContent = p.name; w.setAttribute('aria-label', p.l ? WORD.slice(0, p.l).split('').join(' ') : 'no letters'); [...WORD].forEach((c, i) => { const s = document.createElement('i'); s.textContent = c; if (i < p.l) s.className = 'hit'; w.append(s); }); d.append(n, w); return d; })); }
function card(r) {
  const g = SK.game, w = g.who; SK.state = 'card'; $('coach').hidden = true; $('hud').hidden = true; $('turn').hidden = false; letters(); goofy = w.goofy;
  $('news').textContent = r ? r.text : ''; $('news').hidden = !r;
  if (g.winner) { $('tt').textContent = `${g.winner.name} wins`; $('tp').textContent = 'Everyone else spelled SKATE.'; $('got').textContent = 'Rematch'; snd.star(); return; }
  $('tt').textContent = `${w.name}, you’re up`; $('tp').textContent = g.phase === 'match' ? `Match this: ${g.trick}.` : g.used.length ? 'Set any trick that hasn’t been used yet.' : 'Set any trick. Everyone else has to match it.'; $('got').textContent = 'I’ve got the phone';
}
function skateGo() { if (SK.game.winner) return skateStart(); $('turn').hidden = true; $('hud').hidden = false; $('coach').hidden = false; $('skip').hidden = $('timer').hidden = true; SK.state = 'hold'; SK.t = 0; coachMsg('Hold it still', 'Screen up, top of the phone pointing away from you.'); if (playing === 'swipe') { sensor.accSign = 1; sensor.map = 'xyz'; sensor.up = [0, 0, 1]; sensor.calm = null; sensor.calibrate(); } }
const skatePrompt = () => SK.game.phase === 'match' ? coachMsg(SK.game.trick, `Match it, ${SK.game.who.name}.`) : coachMsg('Throw something', `Your pick, ${SK.game.who.name}. Any flip or spin.`);
function skateTick(real) {
  if (SK.state === 'hold') { const a = sensor.rawAcc ? Math.hypot(...sensor.rawAcc) : 9.81; SK.t = Math.abs(a - 9.81) > 1.5 || playing === 'motion' && !sensor.steady ? 0 : SK.t + real; if (SK.t > (playing === 'swipe' ? .3 : 1.1)) { if (playing === 'motion') sensor.calibrate(); SK.state = 'go'; SK.got = undefined; snd.now(); skatePrompt(); } }
  else if (SK.state === 'landing' && !G.p.air && !G.replay && (SK.t -= real) <= 0) { const r = SK.game.result(SK.got); if (r.kind === 'again') { SK.state = 'go'; coachMsg('Go again', r.text); snd.tick(); } else { ({ match: snd.star, set: snd.bank, letter: snd.bail, out: snd.bail, miss: snd.bail })[r.kind].call(snd); card(r); } }
}
function skateTrick(t, k) { if (SK.state !== 'go') return; if (k && k.name === 'Ollie') return coachMsg('Just an ollie', 'That one doesn’t count. Flip or spin it.'); SK.got = k ? k.name : null; SK.state = 'landing'; SK.t = 1; shout(k ? k.name : 'Half a flip'); }

// ---------- daily alley ----------
const dayRec = () => { const d = store.get('daily', null), n = today().n; return d && d.n === n ? d : { n, best: 0, m: 0, tries: 0 }; };
let link = null, stop = null; // shared scores, when the page can reach them
const reach = () => link ??= (async () => { try { if (!window.claude?.use) return null; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return null; return { db, user, id: await user.id() }; } catch { return null; } })();
function openDaily() {
  const d = today(), r = dayRec(); $('menu').hidden = true; $('daily').hidden = false; say(''); $('dtitle').textContent = d.label; $('dplace').textContent = `${NAMES.place[d.place]}. Everyone gets the same obstacles until midnight.`; $('dbest').textContent = r.tries ? `Your best today: ${r.best.toLocaleString()} in ${r.tries} ${r.tries === 1 ? 'try' : 'tries'}.` : 'You haven’t skated it yet.'; board($('dboard'));
}
async function board(ul) { // everyone's posted scores for today
  stop?.(); stop = null; const mine = board.n = (board.n || 0) + 1, msg = t => { const li = document.createElement('li'); li.className = 'quiet'; li.textContent = t; ul.replaceChildren(li); }; msg('Looking for friends’ scores…'); const late = setTimeout(() => mine === board.n && msg('Friends’ scores aren’t reachable here. Copy your result after a run instead.'), 10000);
  const L = await reach(); if (mine !== board.n) return clearTimeout(late); if (!L) { clearTimeout(late); return msg('Friends’ scores aren’t reachable here. Copy your result after a run instead.'); }
  try { stop = L.db.collection('daily').where('day', '==', today().n).limit(100).onSnapshot(async s => { clearTimeout(late); const rows = s.docs.map(d => ({ id: d.id, v: Number(d.data()?.score) || 0 })).filter(r => r.v > 0).sort((a, b) => b.v - a.v).slice(0, 8); if (!rows.length) return mine === board.n && msg('No scores posted yet today.'); const ps = await L.user.profiles(rows.map(r => r.id)).catch(() => ({})); if (mine !== board.n) return;
    ul.replaceChildren(...rows.map((r, i) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = `${i + 1}. ${r.id === L.id ? 'You' : ps?.[r.id]?.name || 'Someone'}`; b.textContent = r.v.toLocaleString(); li.append(a, b); return li; })); }, () => { clearTimeout(late); if (mine === board.n) msg('Friends’ scores aren’t reachable right now.'); }); } catch { clearTimeout(late); msg('Friends’ scores aren’t reachable right now.'); }
}
const resultText = () => { const d = today(), r = dayRec(); return `Flip Alley daily, ${d.label} (${NAMES.place[d.place]})\n${r.best.toLocaleString()} points, ${r.m.toLocaleString()} m` + (r.trick ? `\nBest trick: ${r.trick}` : '') + `\nBeat that: ${location.origin + location.pathname}`; };
async function copyResult() { const t = resultText(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const a = $('copytext'); a.hidden = false; a.value = t; a.focus(); a.select(); try { ok = document.execCommand('copy'); } catch {} if (ok) a.hidden = true; } $('copy').textContent = ok ? 'Copied' : 'Copy the text above'; }
async function postScore() { const L = await reach(); if (!L || !L.id) return; const b = $('post'); b.disabled = true; b.textContent = 'Posting…'; try { const r = dayRec(); await L.db.doc('daily/' + L.id).set({ day: r.n, score: r.best, m: r.m }); b.textContent = 'Posted'; } catch { b.textContent = 'Couldn’t post'; $('postnote').textContent = 'Your access to this game doesn’t include posting. Copy your result instead, or ask whoever shared it to make you a Contributor.'; } }

// ---------- garage ----------
let look = {}, shownPlace = gear.place, tab = 'deck', spinT = 0;
function openGarage() { hideAll(); mode = 'garage'; look = {}; shownPlace = gear.place; reset('garage'); $('garage').hidden = false; shelf(); }
function shelf() {
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab); const cur = tab === 'place' ? shownPlace : look[tab] || gear[tab], need = goals.need(tab, cur), up = goals.upcoming();
  $('stars').textContent = `★ ${goals.stars}` + (up ? `. ${up.left} more for ${up.name}.` : '. Everything’s unlocked.');
  $('shelf').replaceChildren(...Object.entries(NAMES[tab]).map(([id, name]) => { const b = document.createElement('button'), n = goals.need(tab, id); b.setAttribute('aria-pressed', id === cur); b.className = n ? 'locked' : ''; b.textContent = name; if (n) { const s = document.createElement('small'); s.textContent = `${n} ★ to go`; b.append(s); } b.onclick = () => { if (tab === 'place') { if (shownPlace !== id) { shownPlace = id; reset('garage'); } } else { look[tab] = id; view.gear(look); } if (!n) { gear[tab] = id; store.set('gear', gear); } shelf(); }; return b; }));
  $('shelf').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('lock').textContent = need ? `Just looking. ${need} more ${need === 1 ? 'star' : 'stars'} to unlock.` : tab === 'place' ? 'You’ll skate here next.' : 'On your board.';
}
const gq = new T.Quaternion, ge = new T.Euler;
function garagePose(real) { spinT += real; const p = G.p; p.y = .62; p.x = 0; if (tab === 'place') { p.s += 2.2 * real; if (p.s > 30) reset('garage'); } gq.setFromEuler(ge.set(tab === 'deck' ? 1.35 : tab === 'grip' ? .75 : .5, Math.sin(spinT * .7) * .35 + (tab === 'wheel' ? 1.1 : 0), tab === 'deck' ? Math.PI + Math.sin(spinT * .5) * .22 : tab === 'wheel' ? 2.4 : Math.sin(spinT * .5) * .22, 'YXZ')); G.p.quat.slerp(gq, 1 - Math.exp(-real * 7)); }
function menuInfo() { $('intro').hidden = !!store.get('practised');  goalList($('goals')); $('starline').textContent = `Goals  ★ ${goals.stars}`; }

function gameOver() {
  mode = 'over'; if (G.combo.length) bank(); const d = G.daily, top = G.score > best && !d; if (G.score > best) { best = G.score; store.set('best', best); }
  let title = top ? 'New best!' : 'Slammed', dr; if (d) { dr = dayRec(); dr.tries++; if (G.score > dr.best) { if (dr.tries > 1) title = 'New best today!'; dr.best = G.score; dr.m = Math.round(G.p.s); dr.trick = [...G.names].at(-1); } store.set('daily', dr); }
  $('hud').hidden = true; $('over').hidden = false; $('oh').textContent = title; $('final').textContent = G.score.toLocaleString();
  $('stats').textContent = `${Math.round(G.p.s).toLocaleString()} m rolled, ${G.tricks} ${G.tricks === 1 ? 'trick' : 'tricks'}, best combo ${G.bestCombo.toLocaleString()}. ` + (d ? `Your best today: ${dr.best.toLocaleString()}.` : `Your best run: ${best.toLocaleString()}.`);
  $('fast').textContent = G.fast ? `Fastest throw: ${G.fast.name}, ${G.fast.v.toLocaleString()}° per second. Your record is ${rec.speed.toLocaleString()}°${rec.air ? `, longest air ${rec.air.toFixed(2)} s` : ''}.` : ''; $('fast').hidden = !G.fast; goalList($('ogoals')); const f = goals.fresh(); $('won').hidden = !f.length; $('won').textContent = f.length ? `Unlocked: ${f.join(', ')}. It’s in the garage.` : '';
  $('copyrow').hidden = !d; $('copytext').hidden = true; $('copy').textContent = 'Copy result'; const pb = $('post'); pb.hidden = true; pb.disabled = false; pb.textContent = 'Post score'; $('postnote').hidden = true; if (d && dr.best) reach().then(L => { if (mode === 'over' && L && L.id) pb.hidden = $('postnote').hidden = false; }); snd.mix(0, 0, 0); snd.under(null, 0, 0);
}

// ---------- each frame ----------
function sim(real) {
  const p = G.p; if (G.replay && (G.replay.t += real) >= G.replay.len) { const why = G.replay.bail; G.replay = null; if (why) return bail(why); }
  if (sensor.active && G.waiting && Math.max(sensor.g.roll.range, sensor.g.turn.range, sensor.g.pitch.range) > 100) G.spun = true;
  const spinning = sensor.active && G.waiting || !!G.replay;
  if (G.down > 0) { G.down -= real; p.vy -= GRAV * real; p.y = Math.max(floorAt(p.s) + .05, p.y + p.vy * real); p.s += G.speed * .25 * real * Math.max(0, G.down);
    const e = p.tum, a = e.length() * real * Math.max(0, G.down); p.quat.premultiply(new T.Quaternion().setFromAxisAngle(e.clone().normalize(), a)); if (G.down <= 0) { G.down = 0; recover(); } return; }
  // The world hangs while your phone is in the air, then eases back once you've caught it.
  const want = spinning && p.air ? (p.vy > 2 && !G.replay ? .8 : G.replay ? .22 : .16) : p.air && p.big ? (Math.abs(p.vy + .6) < 3.4 ? .42 : .85) : 1; G.ts += (want - G.ts) * (1 - Math.exp(-real * (want < G.ts ? 14 : 11)));
  const dt = real * G.ts, go = mode === 'play'; p.safe = Math.max(0, p.safe - dt);
  if (go) G.speed = Math.min(12, 7.4 + p.s * .004) * (1 + .1 * G.fk); G.fk += ((G.fire ? 1 : 0) - G.fk) * (1 - Math.exp(-dt * 2)); if (go) { if (G.fire) { G.burn += dt; G.heat -= .085 * dt; evt('burn', { t: G.burn }); if (G.heat <= 0) { G.heat = 0; G.fire = false; G.burn = 0; } } else G.heat = Math.max(0, G.heat - .012 * dt); if (p.s > G.dist + 5) { G.dist = p.s; evt('dist', { s: p.s }); } G.nearT -= dt; }
  if (go) p.s += G.speed * (1 - .09 * G.wet) * dt; // water drags a little
  if (go && playing === 'motion' && !p.air && !(p.on && p.on.grind)) { sensor.recenter(real); p.pin = Math.abs(p.x) > World.W - .4 && p.x * p.lean > .15 ? (p.pin || 0) + real : 0; if (p.pin > .5) sensor.pinned(real); }
  const tilt = clamp(sensor.lean - (p.lean0 || 0), -1.3, 1.3), lean = playing === 'motion' ? Math.sign(tilt) * Math.max(0, Math.abs(tilt) - .1) * 1.08 : steer; // about 3 degrees of slack either side
  // Turned sideways, "level" reads differently, so balance is judged from how you're holding it now.
  const side = p.on && p.on.grind && Math.abs(p.slide) > .43; p.lean0 = (p.lean0 || 0) + ((side && playing === 'motion' ? sensor.lean : 0) - (p.lean0 || 0)) * (1 - Math.exp(-real * (side ? .7 : 2)));
  if (!p.air && !(p.on && p.on.grind)) sensor.twist *= Math.exp(-real * 1.2); p.lean = (p.lean || 0) + (lean - (p.lean || 0)) * (1 - Math.exp(-real * 12));
  if (p.on && p.on.grind) { p.x += (p.gx - p.x) * Math.min(1, real * 14); }
  else if (!spinning && go) { p.vx += (p.lean * 5.2 - p.vx) * Math.min(1, dt * (p.air ? 3 : 9)); p.x = clamp(p.x + p.vx * dt, -World.W + .35, World.W - .35); }
  const near = G.items.filter(o => p.s + .5 > o.s0 && p.s - .3 < o.s1), over = near.filter(o => Math.abs(p.x - o.x) < o.w / 2 + .17 && p.s >= o.s0 - .3 && p.s < o.s1);
  let floor = floorAt(p.s), surf = floor;
  if (p.air) {
    if (segAt(p.s).mega) p.big = true; for (const o of over) if (p.y > topOf(o, p.s)) p.info.over.add(o.type);
    const m = G.items.find(o => o.grind && p.s > o.s0 - 5 && p.s < o.s1 - 1 && Math.abs(o.x - p.x) < o.w / 2 + 1 && p.y > topOf(o, p.s) - .75); // rails pull you in a little
    if (m) { const tx = m.w > .5 ? m.x + Math.sign(p.x - m.x || 1) * (m.w / 2 - .06) : m.x; p.x += (tx - p.x) * Math.min(1, (spinning ? real * 4 : dt * 7.5)); }
    p.vy -= GRAV * dt; let y = p.y + p.vy * dt; if (spinning && y < p.y) { const under = Math.max(floor, ...over.map(o => topOf(o, p.s))); if (y < under + .45) { y = Math.max(y, Math.min(p.y, under + .45)); p.vy = Math.max(p.vy, -.3); } }
    p.y = y;
    // Any part of the board touching a rail or ledge on the way down catches it: edge, nose or tail.
    if (p.vy <= 0 && !spinning) { const a = landAngle(), wide = .33 + .54 * Math.abs(Math.sin(a)), long = .3 + .45 * Math.abs(Math.cos(a));
      const hit = G.items.filter(o => o.grind && p.s > o.s0 - long && p.s < o.s1 && Math.abs(p.x - o.x) < o.w / 2 + wide && p.y <= topOf(o, p.s) && p.y > topOf(o, p.s) - .5).sort((m, n) => Math.abs(m.x - p.x) - Math.abs(n.x - p.x))[0];
      if (hit) { p.y = topOf(hit, p.s); startGrind(hit); return; } }
    for (const o of over) { const t = topOf(o, p.s); if (o.soft) { if (p.y < t) smash(o); continue; } if (o.type === 'kicker') { if (p.y <= t) { p.air = false; p.on = o; } continue; }
      if (p.y > t) continue;
      if (o.grind || o.roof) { if (p.y > t - .5 || p.vy > 0 && p.y > t - .7) { if (p.vy > 0) { p.y = t + .01; continue; } p.y = t; if (o.grind) startGrind(o); else { p.on = o; land(); } break; } }
      else if (p.vy > 0 && p.y > t - .55) { p.y = t + .01; continue; }
      if (!p.safe) { view.knock(o, p.x, G.speed); return bail(o.type === 'can' ? 'Trashed' : 'Clipped it'); } }
    if (p.air && p.y <= floor && !spinning) { const k = segAt(p.s).kind; if (k === 'stairs' && !p.safe) { p.y = floor; return bail('Down the stairs'); } if (k === 'gap') { if (!p.safe) return bail('Missed the gap'); p.y = segAt(p.s).y1; } else { p.y = floor; land(); } }
    else if (p.air && segAt(p.s).kind === 'gap' && p.y < Math.min(segAt(p.s).y0, segAt(p.s).y1) - .5 && !p.safe) return bail('Missed the gap');
  } else {
    if (p.on) { const o = p.on; if (p.s >= o.s1 || (!o.grind && Math.abs(p.x - o.x) > o.w / 2 + .2)) { if (o.grind) endGrind(); p.on = null; p.air = true; lift(); p.big = !!o.mega && p.s >= o.s1; p.vy = o.type === 'kicker' && p.s >= o.s1 ? 6.6 : o.grind ? 1.8 : 0; if (o.type === 'kicker') { snd.pop(); addTrick('Kicker', 40); } } else p.y = topOf(o, p.s); }
    else { const r = over.find(o => o.type === 'kicker'); if (r) p.on = r; else if (floor < p.y - .06) { p.air = true; lift(); p.vy = 0; } else p.y = floor;
      for (const o of over) if (o.soft && !p.on) smash(o);
      const h = over.find(o => !o.soft && o.type !== 'kicker' && topOf(o, p.s) - p.y > .12); if (h && !p.safe && !p.on) { view.knock(h, p.x, G.speed); return bail(h.type === 'can' ? 'Trashed' : h.grind || h.roof ? 'Pop earlier!' : 'Slam!'); } }
    if (p.on && p.on.grind) { p.gt += dt; const g = Math.min(1, p.gt / .8); p.bal += (p.bal * 1.1 + Math.sin(clock * 2.3 + p.gs) * .45 + p.lean * 1.9) * dt * g; if (Math.abs(p.bal) > .8) p.wob = true; else if (p.wob && Math.abs(p.bal) < .3) { p.wob = false; addTrick('Saved it', 80); shout('Saved it!'); snd.near(); heat(.08); evt('save'); } if (Math.random() < .7) view.spark(p.x, p.y + .05, -p.s); if (Math.abs(p.bal) > 1) return bail('Lost balance'); }
    if (go && !p.on && !p.air && !p.safe) for (const o of G.items) if (!o.gone && p.s > o.s1) { o.gone = true; const d = Math.abs(p.x - o.x) - o.w / 2 - .17; if (!o.soft && !o.hit && o.type !== 'kicker' && o.type !== 'none' && p.s < o.s1 + .4 && d > -.05 && d < .3 && G.nearT <= 0) { G.nearT = .8; addTrick('Close one', 40); shout('Close one!'); snd.near(); heat(.06); evt('near'); } }
    if (p.on && p.on.grind) {} else if (G.combo.length && (G.bank += dt) > .45) bank();
  }
  function land() { const fell = Math.abs(p.vy), big = p.big && !segAt(p.s).mega; p.air = false; p.big = false; p.vy = 0; G.bank = 0; let wet = false; snd.land(); buzz(20); view.shake = .07; if (!p.on && segAt(p.s).kind === 'flat') { const w = view.land({ x: p.x, y: p.y, s: p.s, speed: G.speed }, Math.min(1, fell / 6)); if (w === 'wet') { wet = true; snd.splash(1); } }
    if (go) { const on = p.on ? (p.on.type === 'none' ? 'car' : p.on.type) : null; if (on === 'car') p.info.over.delete('car'); if (big) { snd.boom(); view.shake = .2; buzz([60, 30, 40]); addTrick('Mega drop', 400); heat(.25); shout(p.info.tricks.length ? 'Mega ' + p.info.tricks.at(-1).toLowerCase() : 'Huge!'); } evt('air', { ...p.info, big, wet, on }); } }
  function smash(o) { if (o.hit) return; o.hit = true; view.knock(o, p.x, G.speed); snd.smash(); buzz(25); view.shake = .06; addTrick('Smash', 30); heat(.03); evt('smash'); }
  // sound cues so you can time the pop without staring at the screen
  if (go) for (const c of G.cues) { const t = (c.s - 1.6 - p.s) / G.speed; if (c.n === 0 && t < .9) { c.n = 1; snd.tick(); } else if (c.n === 1 && t < .45) { c.n = 2; snd.tick(); } else if (c.n === 2 && t < 0) { c.n = 3; snd.now(); } }
}
const qa = new T.Quaternion, qb = new T.Quaternion, eul = new T.Euler, eua = new T.Euler(0, 0, 0, 'YXZ'), qz = new T.Quaternion, Z = new T.Vector3(0, 0, 1), HALF = new T.Quaternion(0, 1, 0, 0);
function pose(real) {
  const p = G.p; if (G.down > 0) return;
  if (G.replay) { const r = G.replay, at = r.t - BEAT, i = r.path.findIndex(q => q[0] >= at), B = r.path[i], A = r.path[i - 1], k = i < 0 ? 1 : i === 0 ? 0 : A[1] + (B[1] - A[1]) * (at - A[0]) / (B[0] - A[0]);
    qa.setFromEuler(eua.set(r.pitch * 2 * Math.PI * k + Math.sin(k * Math.PI) * .18, r.yaw * 2 * Math.PI * k + r.end * k, -r.roll * 2 * Math.PI * k)); p.quat.slerp(qa, Math.min(1, r.t * 9 + .15)); return; }
  if (sensor.active && G.waiting && !G.spun) { const q = sensor.g.q; p.quat.set(q[0], q[2], -q[1], q[3]); return; } // board copies the phone exactly
  eua.set(p.gp && p.on ? p.gp : p.air && G.spun && sensor.active ? .3 : p.air ? clamp(p.vy * .05, -.12, .25) : p.on && p.on.type === 'kicker' ? .33 : 0, p.on && p.on.grind ? p.slide || 0 : p.air && !(sensor.active && G.waiting) ? landAngle() : p.on || p.air ? 0 : -p.vx * .05, 0); qa.setFromEuler(eua);
  qa.premultiply(qz.setFromAxisAngle(Z, -(p.lean || 0) * .22 - (p.on && p.on.grind ? p.bal * .35 : 0))); // tipping is always across the rail, whichever way the board points
 
  qb.copy(qa).multiply(HALF); if (Math.abs(p.quat.dot(qb)) > Math.abs(p.quat.dot(qa)) + .3) qa.copy(qb).multiply(HALF), p.quat.multiply(HALF); // board is the same both ways round
  p.quat.slerp(qa, 1 - Math.exp(-real * 13));
}
let shown = {};
function hud() { const set = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).innerHTML = v; } }; set('score', G.score.toLocaleString()); set('lives', [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'off'}"></i>`).join('')); set('heat', `<i style="width:${Math.round(Math.min(1, G.heat) * 50) * 2}%"></i>`); set('hot', G.fire ? 'On fire: 2×' : ''); $('heat').classList.toggle('on', G.fire); set('called', G.called ? 'Called trick, 2×<br>' + G.called : '');
  const [a, m] = comboSum(); set('combo', G.combo.length ? `${G.combo.slice(-4).map(t => t.name).join(' + ')}<b>${a.toLocaleString()} × ${m}</b>` : ''); }

let prev = 0, menuT = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(.05, (now - prev) / 1000 || 0); prev = now; clock += real;
  if (mode !== 'paused' && playing === 'swipe') pumpFake(real);
  const p = G.p;
  if (mode === 'garage') garagePose(real); else if (mode === 'menu') { menuT += real; p.s += 2.2 * real; if (p.s > 30) { reset('menu'); } const k = menuT % 2.6 / 2.6, a = clamp((k - .3) / .42, 0, 1); G.p.y = .35 + Math.sin(a * Math.PI) * .75; G.p.quat.setFromEuler(eul.set(.12, .35, a * a * (3 - 2 * a) * Math.PI * 2 + .12)); }
  else if (live()) { let left = real; while (left > 1e-4 && live()) { const d = Math.min(left, 1 / 90); sim(d); left -= d; } pose(real);
    if (mode === 'play') { extend(G.p.s + 95); if (G.items.length > 60) { G.items = G.items.filter(o => o.s1 > p.s - 8); G.segs = G.segs.filter(o => o.s1 > p.s - 14); G.cues = G.cues.filter(o => o.s > p.s - 5); } view.prune(p.s); }
    if (mode === 'coach') coachTick(real); if (mode === 'last') lastTick(real); if (mode === 'skate') skateTick(real); if (mode === 'play') { hudT += real; if (hudT > .12) { hudT = 0; hud(); } } toastTick(real);
    const gr = p.on && p.on.grind && !p.air; $('bal').hidden = !gr; if (gr) $('bal').firstElementChild.style.left = 50 + p.bal * 48 + '%';
    const sp = sensor.active ? Math.min(1, sensor.speed / 900) : 0; snd.mix(p.air || G.down || mode !== 'play' ? 0 : gr ? .1 : G.speed / 10, gr ? 1 : 0, G.replay ? .35 + .4 * Math.sin(Math.PI * G.replay.t / G.replay.len) : G.waiting && p.air ? sp * .5 : 0); }
  const fl = Math.max(floorAt(G.p.s), ...G.items.filter(o => G.p.s >= o.s0 && G.p.s < o.s1 && Math.abs(G.p.x - o.x) < o.w / 2 + .1 && topOf(o, G.p.s) <= G.p.y + .1).map(o => topOf(o, G.p.s)));
  view.board.visible = !(G.p.safe > 0 && Math.floor(clock * 12) % 2); const fly = G.replay ? Math.sin(Math.PI * Math.min(1, G.replay.t / G.replay.len)) * .3 : 0; // the board rises and drops through its flip instead of hanging
  // over a gap the camera rides the street, not the bottom of the hole, and only drops once it's clear of the lip
  const sg = segAt(G.p.s), camFloor = sg.kind === 'gap' ? sg.y0 + (sg.y1 - sg.y0) * clamp((G.p.s - sg.s0 - 4.5) / 5, 0, 1) : fl;
  view.render({ ...G.p, y: G.p.y + fly, floor: fl, camFloor, level: segAt(G.p.s + 2.5).y0, focus: mode === 'garage' || G.replay || G.spun && G.waiting ? 1 : 0, show: mode === 'garage', fire: G.fire && mode !== 'over', big: G.p.air && G.p.big && !G.replay, ts: G.ts, speed: G.speed, rolling: mode === 'play' && !G.p.air && !G.p.on && !G.down && segAt(G.p.s).kind === 'flat' }, mode === 'paused' ? 0 : real);
  const cm = comboSum()[1]; Music.set({ level: mode === 'play' || mode === 'paused' ? G.fire ? 5 : Math.min(4, 1 + G.heat * 2.6 + (cm > 1 ? .7 : 0) + (cm > 2 ? .6 : 0)) : mode === 'last' ? 1 : 2, air: live() && (G.waiting && G.spun || !!G.replay), quiet: !music ? 0 : mode === 'play' ? 1 : mode === 'paused' ? .3 : mode === 'last' ? .35 : .55, on: music });
  const u = view.ground; G.wet += ((u ? u.wet : 0) - G.wet) * Math.min(1, real * 8); snd.under(u, G.speed, real); if (view.entered) { view.entered = false; snd.splash(.55); }
}

// ---------- practice ----------
const coachMsg = (a, b) => { $('ct').textContent = a; $('cp').textContent = b; };
function coachSet(n) { coachStep = n; coachT = clock; G.leanL = G.leanR = false;
  const sw = playing === 'swipe';
  [() => coachMsg('Hold it like a board', 'Screen up, top of the phone pointing away from you. Keep still.'),
   () => coachMsg('Tilt to steer', sw ? 'Hold the left side of the screen, then the right.' : 'Lean the phone left, then right.'),
   () => coachMsg('Pop an ollie', sw ? 'Swipe up.' : 'Quick jerk upward, then hold it still. No flip yet.'),
   () => coachMsg('Now kickflip it', sw ? 'Swipe left.' : `Toss it up a little and spin it one full turn, rolling the ${goofy ? 'left' : 'right'} edge up. Catch it screen up.`)][n](); }
function coachTick() {
  const l = playing === 'motion' ? sensor.lean : steer, t = clock - coachT;
  if (coachStep === 0 && (playing === 'swipe' || t > 1.8)) { if (playing === 'motion') { if (!motionOn) return; const a = Math.hypot(...sensor.rawAcc); if (Math.abs(a - 9.81) > 1.5 || sensor.steady < .6 && t < 8) return; sensor.calibrate(); snd.caught(); } if (G.quick) return begin(); coachSet(1); }
  else if (coachStep === 1) { if (l < -.45 && !G.leanL) { G.leanL = true; snd.tick(); } if (l > .45 && !G.leanR) { G.leanR = true; snd.tick(); } if (G.leanL && G.leanR && Math.abs(l) < .3) { snd.caught(); coachSet(2); } }
}
function coachTrick(t, k) {
  if (coachStep === 2) { shout(k.name === 'Ollie' ? 'Ollie!' : k.name + '?!'); snd.caught(); setTimeout(() => mode === 'coach' && coachStep === 2 && coachSet(3), 1100); }
  else if (coachStep === 3) { if (k.name === 'Ollie') return coachMsg('Needs more spin', `That turned ${Math.round(t.deg.roll)}°. Go for the full 360°.`); shout(k.name); coachMsg('That works!', 'Any flip counts in the alley. Listen for tick, tick, beep: pop on the beep.'); store.set('practised', playing); setTimeout(() => mode === 'coach' && coachStep === 3 && begin(), 2800); }
}
function toCoach(quick) { hideAll(); mode = 'coach'; $('timer').hidden = true; reset('coach'); G.quick = quick; $('coach').hidden = false; $('skip').hidden = quick; $('trick').textContent = ''; $('hud').hidden = false; $('score').style.visibility = $('lives').style.visibility = 'hidden'; if (playing === 'swipe') { sensor.accSign = 1; sensor.map = 'xyz'; sensor.up = [0, 0, 1]; sensor.calm = null; sensor.calibrate(); } coachSet(0); }
function begin() { hideAll(); SK = null; if (playing === 'motion' && !sensor.neutral) sensor.calibrate(); reset('play'); mode = 'play'; $('hud').hidden = false; $('score').style.visibility = $('lives').style.visibility = ''; }
function hideAll() { for (const i of ['menu', 'coach', 'paused', 'over', 'hud', 'daily', 'party', 'turn', 'garage']) $(i).hidden = true; }
function awake() { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} }

// ---------- swipe and keyboard: these play back a made-up phone throw through the same trick reader ----------
const FAKE = { ollie: {}, kick: { roll: -360 }, heel: { roll: 360 }, shuv: { turn: -360 }, tre: { roll: -360, turn: -360 }, laser: { roll: 360, turn: 360 }, imp: { pitch: 360 } };
function fake(k) { if (playing !== 'swipe' || fakeQueue.length || sensor.active) return; const o = { ...FAKE[k] }; if (goofy) { if (o.roll) o.roll *= -1; if (o.turn) o.turn *= -1; } fakeQueue = synth({ ...o, air: k === 'ollie' ? .15 : .42, settle: .2 }); fakeT = 0; }
function pumpFake(real) { fakeT += real * 1000; for (;;) { const x = fakeQueue[0] || { dt: 1000 / 60, acc: [0, 0, 9.81], rate: [0, 0, 0] }; if (fakeT < x.dt) break; fakeT -= x.dt; fakeQueue.shift(); pumpFake.t = (pumpFake.t || 0) + x.dt; sensor.feed(pumpFake.t, x.acc, x.rate); }
  const k = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + (hold || 0); steer += (clamp(k, -1, 1) - steer) * Math.min(1, real * 10); }
let tp = null, hold = 0;
addEventListener('pointerdown', e => { if (playing !== 'swipe' || e.target.closest('button') || !live()) return; tp = { x: e.clientX, y: e.clientY, id: e.pointerId }; hold = e.clientX < innerWidth / 2 ? -1 : 1; });
addEventListener('pointermove', e => { if (!tp || tp.id !== e.pointerId) return; const dx = e.clientX - tp.x, dy = e.clientY - tp.y; if (Math.hypot(dx, dy) < 42) return; const a = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)); tp = null; hold = 0;
  fake({ 0: 'heel', 1: 'laser', 2: 'ollie', 3: 'tre', 4: 'kick', '-4': 'kick', '-3': 'tre', '-2': 'shuv', '-1': 'laser' }[a]); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { tp = null; hold = 0; });
addEventListener('keydown', e => { keys[e.code] = 1; if (e.repeat) return; const k = { Space: 'ollie', ArrowUp: 'ollie', KeyK: 'kick', KeyH: 'heel', KeyS: 'shuv', ArrowDown: 'shuv', KeyT: 'tre', KeyL: 'laser', KeyI: 'imp' }[e.code]; if (k && live()) { e.preventDefault(); fake(k); } if (e.code === 'Escape' || e.code === 'KeyP') mode === 'paused' ? resume() : pause(); });
addEventListener('keyup', e => { keys[e.code] = 0; });
document.addEventListener('touchmove', e => { if (!e.target.closest('.panel') || live() && mode !== 'skate') e.preventDefault(); }, { passive: false });

// ---------- buttons ----------
const HELP = { motion: 'Lean to steer and to balance grinds. Jerk up for an ollie. Spin the phone along its length for kickflips and heelflips, flat like a steering wheel for shuvits, end over end for impossibles. Catch it and the board does your flip, just as fast as you did. Turn the phone sideways as you land on a rail to boardslide.',
  swipe: 'Hold a side of the screen to steer and balance, or while landing on a rail to boardslide. Swipe up: ollie. Left: kickflip. Right: heelflip. Down: 360 shuvit. Diagonal left: tre flip. Keyboard: arrows, space, K, H, S, T, L, I.' };
function pause() { if (mode !== 'play') return; mode = 'paused'; goalList($('pgoals')); $('help').textContent = HELP[playing]; $('paused').hidden = false; $('hud').hidden = true; snd.mix(0, 0, 0); snd.under(null, 0, 0); }
function resume() { if (mode !== 'paused') return; $('paused').hidden = true; $('hud').hidden = false; if (playing === 'motion') { sensor.g = null; G.waiting = false; sensor.cool = sensor.last + 600; } mode = 'play'; G.p.safe = Math.max(G.p.safe, 1.2); snd.start(); }
// A catch can land a thumb on a button, so ignore taps right around a throw.
const tap = (id, f) => $(id).addEventListener('click', e => { if (sensor.active || (playing === 'motion' && live() && !(mode === 'skate' && SK.state === 'card') && sensor.last < sensor.cool + 300)) return; f(e); });
let busy = false;
const launch = async next => { if (busy) return; busy = true; snd.start(); say(''); const r = await startMotion(); busy = false;
  if (r === 'ok') { playing = 'motion'; awake(); next(); }
  else say(r === 'denied' ? 'Motion access was turned down. Close this tab, open the game again and tap Allow, or use swipes.' : r === 'again' ? 'Almost there. Tap Drop in once more to allow motion.' : touchy ? 'This app blocks the motion sensors. Open the game’s link in Safari or Chrome instead, or use swipes here.' : 'No motion sensors here. Open this on your phone to throw it, or use swipes and the keyboard.'); };
const launchSwipe = next => { snd.start(); say(''); playing = 'swipe'; awake(); next(); }, drop = k => () => { kind = k; toCoach(store.get('practised') === playing); };
tap('play', () => launch(drop('run'))); tap('swipe', () => launchSwipe(drop('run'))); tap('dgo', () => launch(drop('daily'))); tap('dswipe', () => launchSwipe(drop('daily'))); tap('sgo', () => launch(skateStart)); tap('sswipe', () => launchSwipe(skateStart));
const stanceText = () => { $('stance').textContent = goofy ? 'Stance: goofy' : 'Stance: regular'; };
tap('stance', () => { goofy = stance0 = !goofy; store.set('goofy', goofy); stanceText(); });
tap('skip', () => { if (playing === 'motion' && coachStep === 0) { if (!sensor.rawAcc) return; sensor.calibrate(); } begin(); }); tap('pause', pause); tap('resume', resume);
tap('retry', () => { snd.start(); awake(); toCoach(true); }); tap('again', () => toCoach(false));
const home = () => { hideAll(); say(''); playing = null; SK = null; goofy = stance0; kind = 'run'; mode = 'menu'; menuInfo(); sensor.g = null; if (sensor.turned) sensor.setTurned(false); reset('menu'); $('menu').hidden = false; }; tap('quit', home); tap('home', home);
tap('todaily', openDaily); tap('dback', home); tap('toparty', () => { $('menu').hidden = true; $('party').hidden = false; say(''); partyList(); }); tap('pback', home); tap('more', () => { party.push({ name: '', goofy: false }); store.set('party', party); partyList(); }); tap('fewer', () => { party.pop(); store.set('party', party); partyList(); });
tap('got', () => skateGo()); tap('tquit', home); tap('togarage', openGarage); tap('gback', home); tap('copy', copyResult); tap('post', postScore); for (const b of $('tabs').children) b.onclick = () => { tab = b.dataset.tab; if (tab !== 'place' && shownPlace !== gear.place) { shownPlace = gear.place; reset('garage'); } shelf(); };
tap('mute', () => { muted = !muted; store.set('muted', muted); snd.vol(); muteText(); }); const muteText = () => { $('mute').textContent = muted ? 'Sound off' : 'Sound on'; };
const GFX = ['auto', 'high', 'medium', 'low']; let gfx = store.get('gfx', 0); const setGfx = () => { view.auto = !gfx; view.quality([2, 3, 1, 0][gfx]); $('gfx').textContent = 'Graphics: ' + GFX[gfx]; };
tap('gfx', () => { gfx = (gfx + 1) % 4; store.set('gfx', gfx); setGfx(); }); setGfx();
tap('popf', () => { popLevel = (popLevel + 1) % 3; store.set('pop', popLevel); setPop(); });
addEventListener('resize', () => view.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); snd.hush(document.hidden); }); 
tap('music', () => { music = !music; store.set('music', music); musicText(); }); const musicText = () => { $('music').textContent = music ? 'Music on' : 'Music off'; }; musicText();
stanceText(); muteText(); setPop(); reset('menu'); menuInfo(); requestAnimationFrame(frame); $('loading').hidden = true; for (const b of document.querySelectorAll('#menu button')) b.disabled = false;
window.__game = { view, segAt, floorAt, get G() { return G; }, get mode() { return mode; }, sensor, fake, set playing(v) { playing = v; }, get SK() { return SK; }, set kind(v) { kind = v; }, goals, rec, gear, sim, begin, reset, Music };
})();
