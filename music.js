// The beat. Everything is synthesised, and layers come and go with how well you're skating.
const Music = (() => {
  const N = n => 440 * 2 ** ((n - 69) / 12);
  const SONGS = {
    alley: { bpm: 90, swing: .16, ch: [[57, 60, 64, 67], [50, 60, 65, 69], [53, 57, 60, 64], [52, 56, 62, 67]], kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', bass: 'x..x....x.x...x.', lead: [76, 0, 0, 74, 0, 72, 0, 0, 69, 0, 72, 0, 74, 0, 0, 0], wave: 'triangle', padw: 'sawtooth' },
    night: { bpm: 104, swing: 0, ch: [[57, 64, 69, 72], [53, 60, 65, 69], [48, 55, 60, 64], [55, 62, 67, 71]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'x.xxx.xxx.xxx.xx', lead: [81, 0, 79, 0, 76, 0, 0, 72, 0, 74, 0, 76, 0, 0, 69, 0], wave: 'sawtooth', padw: 'sawtooth' },
    roof: { bpm: 98, swing: .08, ch: [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 71]], kick: 'x..x..x...x..x..', snare: '....x.......x..x', hat: 'x.xxx.x.x.xxx.x.', bass: 'x..x..x...x..x..', lead: [78, 0, 0, 81, 0, 0, 78, 0, 76, 0, 0, 74, 0, 0, 69, 0], wave: 'triangle', padw: 'triangle' },
    subway: { bpm: 94, swing: .12, ch: [[52, 59, 62, 67], [52, 59, 62, 66], [50, 57, 60, 65], [47, 54, 57, 62]], kick: 'x..x....x..x.x..', snare: '....x..x.x..x...', hat: 'xxx.xxx.xxx.xxx.', bass: 'x.....x.x..x....', lead: [71, 0, 74, 0, 0, 76, 0, 0, 74, 0, 71, 0, 0, 67, 0, 0], wave: 'square', padw: 'triangle' }
  };
  let c, out, bus, lp, noise, song = SONGS.alley, step = 0, at = 0, timer, level = 0, want = 0, on = true, air = false, quiet = 1;
  const env = (v, t, a, d) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0005, t + a + d); g.connect(bus); return g; };
  const osc = (type, f, v, t, a, d, to, cut) => { const o = c.createOscillator(), g = env(v, t, a, d); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * .7); if (cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l).connect(g); } else o.connect(g); o.start(t); o.stop(t + a + d + .02); };
  const hiss = (f, type, v, t, d) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = env(v, t, .002, d); s.buffer = noise; F.type = type; F.frequency.value = f; s.connect(F).connect(g); s.start(t, Math.random()); s.stop(t + d + .03); };
  function play(i, t) { // one sixteenth note
    const S = song, k = i % 16, bar = (i >> 4) % 4, C = S.ch[bar], L = level, len = 60 / S.bpm / 4;
    if (k === 0) for (const n of C) osc(S.padw, N(n), .035, t, .12, len * 15, 0, 500 + L * 180);
    if (S.kick[k] === 'x') osc('sine', 118, L < 1.5 ? .28 : .42, t, .002, .2, 42);
    if (S.hat[k] === 'x' && (L >= 2.5 || k % 4 === 2)) hiss(8200, 'highpass', k % 4 === 2 ? .07 : .04, t, .035);
    if (L >= 1.5 && S.bass[k] === 'x') { let r = C[0]; while (r > 45) r -= 12; osc(S.wave === 'sawtooth' ? 'sawtooth' : 'triangle', N(r + (k === 14 ? 7 : 0)), .2, t, .008, len * 2.2, 0, 420 + L * 90); }
    if (L >= 2.5 && S.snare[k] === 'x') { hiss(1900, 'bandpass', .3, t, .13); osc('triangle', 190, .1, t, .002, .08, 130); }
    if (L >= 3.5 && S.lead[(k + (bar % 2 ? 8 : 0)) % 16]) { const n = S.lead[(k + (bar % 2 ? 8 : 0)) % 16]; osc(S.wave, N(n), .055, t, .006, .28, 0, 2600); osc(S.wave, N(n), .022, t + len * 3, .006, .25, 0, 1600); }
    if (L >= 4.5) { osc('sawtooth', N(C[k % 4] + 12), .03, t, .004, .11, 0, 3400); if (k % 4 === 2) hiss(6500, 'highpass', .09, t, .16); }
  }
  const tick = () => { if (!c || c.state !== 'running' || !on) { at = 0; return; } if (!at || at < c.currentTime - .1) at = c.currentTime + .06; while (at < c.currentTime + .22) { const len = 60 / song.bpm / 4; if (step % 4 === 0) level += Math.sign(want - level) * Math.min(1, Math.abs(want - level)); play(step, at + (step % 2 ? len * song.swing : 0)); at += len; step++; } };
  const shape = () => { if (!c) return; const t = c.currentTime; lp.frequency.setTargetAtTime(air ? 480 : 1500 + level * 2600, t, air ? .05 : .16); bus.gain.setTargetAtTime(on ? quiet * .62 : 0, t, .12); };
  return {
    SONGS, start(ctx, dest, buf) { if (!c) { c = ctx; out = dest; noise = buf; lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; bus = c.createGain(); bus.gain.value = 0; const comp = c.createDynamicsCompressor(); bus.connect(lp).connect(comp).connect(out); timer = setInterval(tick, 50); } shape(); },
    set(o) { if ('level' in o) want = o.level; if ('air' in o) air = o.air; if ('quiet' in o) quiet = o.quiet; if ('on' in o) on = o.on; if (o.place && SONGS[o.place] !== song) { song = SONGS[o.place]; step = 0; } shape(); },
    duck() { if (!c || !on) return; const t = c.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(.2, t, .01); bus.gain.setTargetAtTime(quiet * .62, t + .14, .08); }, get state() { return { level, want, step, on }; }, render: (i, t) => play(i, t), force(l) { level = want = l; }
  };
})();
