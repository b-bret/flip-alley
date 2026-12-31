const { FlipSensor, synth, nameTrick } = require('../motion.js'); const assert = require('assert');
let n = 0;
function run(o, noise = 0) {
  const got = []; let pops = 0; const s = new FlipSensor({ pop: () => pops++, trick: t => got.push(t) }); let t = 1000;
  const R = () => (Math.random() - .5) * noise;
  const feed = x => { t += x.dt; s.feed(t, x.acc.map(v => v + R()), x.rate.map(v => v + R() * 20)); };
  const tl = (o.tilt || 0) * Math.PI / 180, sg = o.sign || 1;
  const rest = k => { for (let i = 0; i < k; i++) feed({ dt: 16.7, acc: [0, 9.81 * Math.sin(tl) * sg, 9.81 * Math.cos(tl) * sg], rate: [0, 0, 0] }); };
  rest(60); s.calibrate(); rest(20);
  // the practice warm-up: tilt side to side, which teaches the axes
  for (let i = 0; i < 180; i++) { const T = i / 60, p = 25 * Math.sin(T * 4), w = 100 * Math.cos(T * 4), c = Math.PI / 180;
    // rotate about y: up = Ry(-p) * rest
    const z = Math.cos(tl), y = Math.sin(tl); feed({ dt: 1000 / 60, acc: [-9.81 * z * Math.sin(p * c) * sg, 9.81 * y * sg, 9.81 * z * Math.cos(p * c) * sg], rate: o.order === 'zxy' ? [0, 0, w] : [0, w, 0] }); }
  rest(60); assert.equal(pops, 0, 'steering must not pop'); assert.equal(s.map, o.order || 'xyz');
  s.twist = 0; // the game eases this back to straight while rolling
  synth({ ...o, settle: 1.2 }).forEach(feed);
  assert.equal(got.length, 1, JSON.stringify([o, got])); return { ...got[0], turned: s.turned, twist: s.twist };
}
const is = (o, name, noise) => { const t = run(o, noise); assert.equal(t.primo ? 'Primo' : nameTrick(t).name, name, JSON.stringify([o, t])); n++; return t; };
for (const order of ['xyz', 'zxy']) for (const sign of [1, -1]) for (const tilt of [0, 35, 55]) for (const noise of [0, 1.5]) for (const air of [.4, .8]) {
  const b = { order, sign, tilt, air };
  is({ ...b }, 'Ollie', noise); is({ ...b, roll: -360 }, 'Kickflip', noise); is({ ...b, roll: 360 }, 'Heelflip', noise);
  is({ ...b, roll: -290 }, 'Kickflip', noise); is({ ...b, roll: -430 }, 'Kickflip', noise); is({ ...b, roll: -720 }, 'Double kickflip', noise);
  is({ ...b, turn: -360 }, '360 shuvit', noise); is({ ...b, turn: 360 }, 'Frontside 360 shuvit', noise);
  is({ ...b, roll: -360, turn: -360 }, 'Tre flip', noise); is({ ...b, roll: 360, turn: 360 }, 'Laser flip', noise); is({ ...b, pitch: 360 }, 'Impossible', noise);
  is({ ...b, roll: -180 }, 'Primo', noise);
  for (const [o, name, want] of [[{ turn: 80 }, 'Ollie', 80], [{ turn: -40 }, 'Ollie', -40], [{ roll: -360, turn: 75 }, 'Kickflip', 75], [{ roll: -360 }, 'Kickflip', 0], [{ turn: -360 }, '360 shuvit', 0]]) {
    const r = is({ ...b, ...o }, name, noise); assert(Math.abs(r.twist - want) < 14, 'landing angle ' + JSON.stringify([b, o, r])); }
  const v = is({ ...b, turn: -180 }, 'Shuvit', noise); const took = v.spin[v.spin.length - 1][0]; assert(Math.abs(took - air) < .13, 'playback speed ' + took + ' vs ' + air); assert(v.turned, 'no turn ' + JSON.stringify([b, v, noise])); assert(v.thrown);
}
assert.equal(nameTrick({ flips: 1, halves: 0, loops: 0 }, true).name, 'Kickflip');
console.log(n + ' tricks recognised correctly');
