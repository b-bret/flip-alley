// Turns raw phone motion (gyro + accelerometer) into skateboard tricks.
// The phone is the board: x = right edge, y = nose (top of phone), z = grip (screen).
// No DOM in here, so it can be tested with made-up sensor readings.
(function (root) {
  const RAD = Math.PI / 180, G = 9.81;
  const len = v => Math.hypot(v[0], v[1], v[2]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function qmul(a, b) { // [x,y,z,w]
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  function qrot(q, v) { const u = [q[0], q[1], q[2]], t = cross(u, v).map(n => n * 2), c = cross(u, t); return v.map((n, i) => n + q[3] * t[i] + c[i]); }
  function dq(w, dt) { // w in deg/s
    const a = len(w) * RAD * dt; if (a < 1e-9) return [0, 0, 0, 1];
    const s = Math.sin(a / 2) / len(w); return [w[0] * s, w[1] * s, w[2] * s, Math.cos(a / 2)];
  }
  const half = d => d - 180 * Math.round(d / 180);
  // Total travel of an angle during the throw, so a small wind-up the other way doesn't cost you the trick.
  class Travel {
    constructor() { this.v = this.min = this.max = 0; }
    add(d) { this.v += d; this.min = Math.min(this.min, this.v); this.max = Math.max(this.max, this.v); }
    get range() { return this.max - this.min; }
    get sign() { return this.max >= -this.min ? 1 : -1; }
  }

  class FlipSensor {
    constructor(on = {}) {
      this.on = on; this.up = [0, 0, 1]; this.neutral = null; this.accSign = 1; this.turned = false;
      this.popForce = 7; this.map = 'xyz'; this.err = { xyz: 0, zxy: 0 };
      this.ring = []; this.hist = []; this.g = null; this.last = null; this.cool = 0; this.wrongWay = 0; this.seen = 0;
      this.trim = 0; // correction to "straight", learned while you roll
      this.twist = 0; // which way the board points, -90..90 degrees off straight (it's the same both ways round)
    }
    // Call while the player holds the phone still, screen up.
    calibrate() {
      let a = this.calm || [0, 0, G];
      if (a[1] + a[2] < 0) { this.accSign *= -1; a = this.calm = a.map(n => -n); }
      this.up = a.map(n => n / len(a));
      // "Straight" can only be a few degrees off level, so a phone caught mid-tilt can't leave the board pulling to one side.
      const X = Math.sin(6 * RAD), x = Math.max(-X, Math.min(X, this.up[0])), k = Math.sqrt((1 - x * x) / (1 - this.up[0] ** 2 || 1)); this.neutral = [x, this.up[1] * k, this.up[2] * k]; if (this.turned) { this.turned = false; this.on.turned && this.on.turned(false); } this.trim = 0; this.g = null; this.ring = []; this.cool = 0; this.twist = 0;
    }
    get lean() { // -1..1ish, right edge down is positive
      const n = this.neutral ? Math.asin(Math.max(-1, Math.min(1, this.neutral[0]))) : 0;
      return (n - Math.asin(Math.max(-1, Math.min(1, this.up[0])))) / (32 * RAD) - this.trim;
    }
    // Nobody holds a phone the same way after every catch. Small steady leans become the new straight; real steering is quicker and bigger.
    recenter(dt) { const l = this.lean; if (Math.abs(l) < .42) this.trim += l * (1 - Math.exp(-dt / 2.5)); }
    // Pinned against a wall and still leaning into it: that's a wrong idea of straight, not steering.
    pinned(dt) { this.trim += this.lean * (1 - Math.exp(-dt / .5)); }
    get nose() { // nose up is positive, degrees from how you normally hold it
      const e = u => Math.atan2(u[1], u[2]); return this.neutral ? (e(this.up) - e(this.neutral)) / RAD : 0;
    }
    get active() { return !!this.g; }
    // Browsers disagree on which axis alpha/beta/gamma mean. Gravity tells us: it must swing exactly as the gyro says.
    learnAxes(t, a, r) {
      this.hist.push({ t, a, r }); if (this.hist.length < 8) return;
      const h = this.hist; this.hist = [];
      if (h.some(s => Math.abs(len(s.a) - G) > 1.6) || Math.max(...h.map(s => len(s.r))) < 25) return;
      const test = pick => {
        let g = h[0].a;
        for (let i = 1; i < h.length; i++) { const d = dq(pick(h[i].r), (h[i].t - h[i - 1].t) / 1000); g = qrot([-d[0], -d[1], -d[2], d[3]], g); }
        return len(g.map((n, i) => n - h[7].a[i]));
      };
      this.err.xyz = this.err.xyz * .97 + test(r => r); this.err.zxy = this.err.zxy * .97 + test(r => [r[1], r[2], r[0]]);
      if (this.err.xyz + this.err.zxy > 2) this.map = this.err.xyz <= this.err.zxy * (this.map === 'xyz' ? 1.3 : .7) ? 'xyz' : 'zxy';
    }
    feed(t, acc, rate) { // t ms, acc m/s² incl. gravity, rate [alpha,beta,gamma] deg/s
      let dt = this.last == null ? 1 / 60 : (t - this.last) / 1000; if (dt <= 0) return; if (dt > .1) dt = 1 / 60;
      this.last = t; this.seen++; this.rawAcc = acc.map(n => n * this.accSign);
      this.calm = this.calm ? this.calm.map((n, i) => n + (this.rawAcc[i] - n) * .12) : this.rawAcc.slice();
      let a = this.rawAcc; this.learnAxes(t, a, rate);
      let w = this.map === 'xyz' ? rate : [rate[1], rate[2], rate[0]];
      if (this.turned) { a = [-a[0], -a[1], a[2]]; w = [-w[0], -w[1], w[2]]; }
      const A = len(a), W = this.speed = len(w); this.steady = W < 25 && Math.abs(A - G) < 1.2 ? (this.steady || 0) + dt : 0;
      // gravity direction: follow the gyro, corrected by the accelerometer whenever it is calm
      const d = dq(w, dt); this.up = qrot([-d[0], -d[1], -d[2], d[3]], this.up);
      const push = dot(a, this.up) - G;
      if (Math.abs(A - G) < 2.5) { const k = Math.min(1, dt * 6); this.up = this.up.map((n, i) => n + (a[i] / A - n) * k); }
      const L = len(this.up) || 1; this.up = this.up.map(n => n / L);

      if (!this.g) {
        const yaw = dot(w, this.up) * dt; this.twist = half(this.twist + yaw); this.ring.push([w, dt, yaw]); if (this.ring.length > 14) this.ring.shift();
        this.pushed = push > this.popForce ? (this.pushed || 0) + dt : 0;
        this.fast = W > 420 ? (this.fast || 0) + dt : 0;
        this.checkTurned(dt);
        if (t > this.cool && this.neutral && (this.pushed > .024 || this.fast > .03)) this.begin(t);
        return;
      }
      this.spin(w, dt); const g = this.g;
      if (A < 3.5) g.free += dt;
      g.quiet = W < 130 && A > 6 && A < 14.5 ? g.quiet + dt : 0;
      const age = (t - g.t0) / 1000;
      if (age > 3 || (age > .2 && g.quiet > .085)) this.finish(t);
    }
    begin(t) {
      this.g = { t0: t, q: [0, 0, 0, 1], roll: new Travel, pitch: new Travel, turn: new Travel, head: 0, free: 0, quiet: 0, time: 0, gone: 0, path: [[0, 0]], from: this.twist - this.ring.reduce((a, r) => a + r[2], 0) };
      this.pushed = this.fast = 0; for (const [w, dt] of this.ring) this.spin(w, dt); this.ring = [];
      this.on.pop && this.on.pop();
    }
    spin(w, dt) {
      const g = this.g; g.time += dt; g.gone += len(w) * dt; g.path.push([g.time, g.gone]); g.q = qmul(g.q, dq(w, dt)); g.roll.add(w[1] * dt); g.pitch.add(w[0] * dt);
      const f = qrot(g.q, [0, 1, 0]); // where the nose points, seen from above
      if (Math.hypot(f[0], f[1]) > .4) { const h = Math.atan2(-f[0], f[1]) / RAD; let d = h - g.head; d -= 360 * Math.round(d / 360); g.head = h; g.turn.add(d); }
    }
    finish(t) {
      const g = this.g, n = r => Math.floor(r / 360 + .35);
      let flips = n(g.roll.range), loops = n(g.pitch.range), halves = Math.floor(g.turn.range / 180 + .35);
      if (loops && g.pitch.range > g.roll.range) { flips = 0; halves = 0; } else loops = 0;
      this.twist = half(g.from + g.turn.v);
      const primo = !flips && !loops && g.roll.range > 126 && g.roll.range < 234 && !halves;
      if (Math.round(g.turn.v / 180) % 2 && !this.tilted && !loops) this.setTurned(!this.turned);
      this.g = null; this.cool = t + 350;
      this.on.trick && this.on.trick({ flips: flips * g.roll.sign || 0, halves: halves * g.turn.sign || 0, loops: loops * g.pitch.sign || 0, primo, dir: g.roll.sign, spin: this.timing(g), thrown: g.free > .13, free: g.free,
        deg: { roll: g.roll.range, turn: g.turn.range, pitch: g.pitch.range } });
    }
    // How far through the spin the phone was at each moment, as [seconds, 0..1], without the still bits before and after.
    timing(g) {
      const a = g.gone * .03, b = g.gone * .96, p = g.path.filter(r => r[1] >= a && r[1] <= b); if (p.length < 2) return [[0, 0], [.3, 1]];
      const [t0, d0] = p[0], [t1, d1] = p[p.length - 1]; return p.map(([t, d]) => [t - t0, (d - d0) / (d1 - d0 || 1)]);
    }
    // A 180 shuvit leaves the phone upside down in your hands, so the picture turns with it.
    get tilted() { return this.neutral && this.neutral[1] > .22; }
    checkTurned(dt) {
      this.wrongWay = this.tilted && this.up[1] < -.2 ? this.wrongWay + dt : 0;
      if (this.wrongWay > .35) { this.wrongWay = 0; this.setTurned(!this.turned); }
    }
    setTurned(v) { this.turned = v; this.up = [-this.up[0], -this.up[1], this.up[2]]; this.ring = []; this.on.turned && this.on.turned(v); }
  }

  // Made-up sensor readings for one trick: used by swipe/keyboard controls and by the tests.
  function synth({ roll = 0, turn = 0, pitch = 0, tilt = 0, air = .55, hz = 60, order = 'xyz', sign = 1, settle = .4 } = {}) {
    const out = [], dt = 1 / hz; let up = [0, Math.sin(tilt * RAD), Math.cos(tilt * RAD)], th = 0;
    const step = (w, force) => {
      const d = dq(w, dt); up = qrot([-d[0], -d[1], -d[2], d[3]], up);
      out.push({ dt: dt * 1000, acc: up.map(n => n * force * sign), rate: order === 'xyz' ? w : [w[2], w[0], w[1]] });
    };
    for (let i = 0; i < .1 * hz; i++) step([0, 0, 0], G + 13);
    const n = Math.round(air * hz);
    for (let i = 0; i < n; i++) {
      const r = roll / air, z = turn / air; th += r * dt * RAD;
      step([pitch / air - 0, r, 0].map((v, k) => v + z * [-Math.sin(th - r * dt * RAD / 2), 0, Math.cos(th - r * dt * RAD / 2)][k]), .4);
    }
    for (let i = 0; i < .05 * hz; i++) step([0, 0, 0], G + 18);
    for (let i = 0; i < settle * hz; i++) step([0, 0, 0], G);
    return out;
  }

  // What skaters call it. Regular stance: kickflip rolls the right (toe) edge up; goofy mirrors everything.
  function nameTrick(t, goofy) {
    const m = goofy ? -1 : 1, kick = -t.flips * m, back = -t.halves * m;
    const f = Math.abs(kick), h = Math.abs(back), many = ['', '', 'Double ', 'Triple ', 'Quad '];
    if (t.loops) return { name: (many[Math.abs(t.loops)] ?? 'Endless ') + (t.loops > 0 ? 'Impossible' : 'Front foot impossible'), points: 250 * Math.abs(t.loops) };
    if (!f && !h) return { name: 'Ollie', points: 25 };
    const flip = kick > 0 ? 'kickflip' : 'heelflip', M = many[f] ?? 'Endless ';
    const cap = s => s[0].toUpperCase() + s.slice(1);
    let name;
    if (!h) name = cap(M + flip);
    else if (!f) name = (back > 0 ? '' : 'Frontside ') + (h > 1 ? h * 180 + ' shuvit' : 'shuvit');
    else {
      const k = kick > 0, b = back > 0;
      name = h === 1 ? (k ? (b ? 'Varial kickflip' : 'Hardflip') : (b ? 'Inward heelflip' : 'Varial heelflip'))
        : h === 2 ? (k ? (b ? 'Tre flip' : '360 hardflip') : (b ? '360 inward heel' : 'Laser flip')) : h * 180 + ' ' + flip;
      name = M + name;
    }
    return { name: cap(name), points: Math.round((f * 150 + h * 100) * (f && h ? 1.3 : 1)) };
  }
  const api = { FlipSensor, synth, nameTrick, qrot };
  if (typeof module !== 'undefined') module.exports = api; else root.Motion = api;
})(typeof window === 'undefined' ? globalThis : window);
