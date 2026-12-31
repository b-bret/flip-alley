// Rules that don't need a screen: S.K.A.T.E., goals, unlocks and the daily seed.
(function (root) {
  const WORD = 'SKATE', art = n => /^[aeio]/i.test(n) ? 'an' : 'a';
  // One phone, two to four players. Tell it what trick was landed (or null for a miss) and it says what happens next.
  class Skate {
    constructor(players) { this.players = players.map(p => ({ name: p.name, goofy: !!p.goofy, l: 0 })); this.setter = 0; this.turn = 0; this.phase = 'set'; this.trick = null; this.used = []; this.queue = []; this.second = false; this.winner = null; }
    alive() { return this.players.filter(p => p.l < WORD.length); }
    after(i) { for (let k = 1; k <= this.players.length; k++) { const j = (i + k) % this.players.length; if (this.players[j].l < WORD.length) return j; } return i; }
    get who() { return this.players[this.turn]; }
    result(name) { // -> { kind, text }
      const p = this.who;
      if (this.phase === 'set') {
        if (name && this.used.includes(name)) return { kind: 'again', text: `${name} is already used. Pick another.` };
        if (!name) { this.setter = this.turn = this.after(this.turn); return { kind: 'miss', text: `${p.name} missed, so ${this.who.name} sets next.` }; }
        this.trick = name; this.used.push(name); this.phase = 'match'; this.queue = []; for (let j = this.after(this.turn); j !== this.setter; j = this.after(j)) this.queue.push(j); this.turn = this.queue.shift(); this.second = false;
        return { kind: 'set', text: `${p.name} set ${art(name)} ${name}.` };
      }
      let r;
      if (name === this.trick) r = { kind: 'match', text: `${p.name} matched it.` };
      else if (p.l === WORD.length - 1 && !this.second) { this.second = true; return { kind: 'again', text: `Last letter, so ${p.name} gets one more try.` }; }
      else { p.l++; r = p.l === WORD.length ? { kind: 'out', text: `${p.name} is out.` } : { kind: 'letter', text: `${p.name} gets ${'AEFHILMNORSX'.includes(WORD[p.l - 1]) ? 'an' : 'a'} ${WORD[p.l - 1]}.` }; }
      this.second = false; const left = this.alive(); if (left.length === 1) { this.winner = left[0]; this.phase = 'done'; return r; }
      if (this.queue.length) this.turn = this.queue.shift(); else { this.phase = 'set'; this.trick = null; this.turn = this.setter; }
      return r;
    }
  }

  // Goals. `see` gets every event in a run and returns how much progress it's worth. `run: true` starts over each run.
  const flip = f => f.tricks.filter(t => t !== 'Ollie');
  const GOALS = [
    { t: 'Land 3 kickflips', n: 3, see: (e, d) => e === 'trick' && d.name === 'Kickflip' }, { t: 'Smash 3 stacks of boxes', n: 3, see: e => e === 'smash' }, { t: 'Grind 40 m in one run', n: 40, run: true, see: (e, d) => e === 'grind' ? d.dist : 0 },
    { t: 'Land any shuvit', n: 1, see: (e, d) => e === 'trick' && /shuvit/i.test(d.name) }, { t: 'Flip over a parked car', n: 1, see: (e, d) => e === 'air' && d.over.has('car') && flip(d).length > 0 }, { t: 'Catch fire', n: 1, see: e => e === 'fire' },
    { t: 'Roll 500 m in one run', n: 500, run: true, top: true, see: (e, d) => e === 'dist' ? d.s : 0 }, { t: 'Land a flip in a puddle', n: 1, see: (e, d) => e === 'air' && d.wet && flip(d).length > 0 }, { t: 'Boardslide a barrier', n: 1, see: (e, d) => e === 'grind' && d.name === 'Boardslide' && d.type === 'barrier' },
    { t: 'Clear a mega drop', n: 1, see: (e, d) => e === 'air' && d.big }, { t: 'Get 3 close calls in one run', n: 3, run: true, see: e => e === 'near' }, { t: 'Land 2 heelflips', n: 2, see: (e, d) => e === 'trick' && d.name === 'Heelflip' },
    { t: 'Flip straight into a grind', n: 1, see: (e, d) => e === 'air' && d.grind && flip(d).length > 0 }, { t: 'Bank a combo worth 2,000', n: 1, see: (e, d) => e === 'bank' && d.v >= 2000 }, { t: 'Land the called trick', n: 1, see: e => e === 'called' },
    { t: 'Land a tre flip', n: 1, see: (e, d) => e === 'trick' && d.name === 'Tre flip' }, { t: 'Save a grind at the last moment', n: 1, see: e => e === 'save' }, { t: 'Score 10,000 in one run', n: 10000, run: true, top: true, see: (e, d) => e === 'score' ? d.v : 0 },
    { t: 'Land on a loading dock', n: 1, see: (e, d) => e === 'air' && d.on === 'dock' }, { t: 'Land 5 different tricks in one run', n: 5, run: true, see: (e, d) => e === 'trick' && d.fresh }, { t: 'Flip over a mega drop', n: 1, see: (e, d) => e === 'air' && d.big && flip(d).length > 0 },
    { t: 'Boardslide 3 rails', n: 3, see: (e, d) => e === 'grind' && d.name === 'Boardslide' && d.type === 'rail' }, { t: 'Land a varial kickflip', n: 1, see: (e, d) => e === 'trick' && d.name === 'Varial kickflip' }, { t: 'Use your last chance', n: 1, see: e => e === 'last' },
    { t: 'Roll 1,000 m in one run', n: 1000, run: true, top: true, see: (e, d) => e === 'dist' ? d.s : 0 }, { t: 'Tre flip into a puddle', n: 1, see: (e, d) => e === 'air' && d.wet && d.tricks.includes('Tre flip') }, { t: 'Kickflip into a boardslide', n: 1, see: (e, d) => e === 'air' && d.grind === 'Boardslide' && d.tricks.includes('Kickflip') },
    { t: 'Stay on fire for 25 seconds', n: 25, run: true, top: true, see: (e, d) => e === 'burn' ? d.t : 0 }, { t: 'Land a double kickflip', n: 1, see: (e, d) => e === 'trick' && d.name === 'Double kickflip' }, { t: 'Score 25,000 in one run', n: 25000, run: true, top: true, see: (e, d) => e === 'score' ? d.v : 0 }
  ];
  const UNLOCKS = [['wheel', 'cherry', 1], ['deck', 'checker', 2], ['place', 'night', 3], ['grip', 'check', 4], ['wheel', 'mint', 5], ['deck', 'flames', 6], ['place', 'roof', 8], ['wheel', 'smoke', 9], ['deck', 'grid', 10], ['grip', 'galaxy', 11], ['place', 'subway', 13], ['deck', 'tag', 15], ['grip', 'bret', 17], ['wheel', 'glow', 19], ['deck', 'gold', 22]];
  const NAMES = { deck: { sunset: 'Alley sunset', checker: 'Checkers', flames: 'Hot rod', grid: 'Night grid', tag: 'Bret mural', gold: 'Gold leaf' }, wheel: { cream: 'Cream', cherry: 'Cherry', mint: 'Mint', smoke: 'Smoke', glow: 'Glow' }, grip: { slash: 'Slash cut', check: 'Checker cut', galaxy: 'Galaxy', bret: 'Bret cut' }, place: { alley: 'Golden alley', night: 'Neon rain', roof: 'Rooftops', subway: 'Subway' } };
  class Goals {
    constructor(saved, save) { this.save = save; const s = saved || {}; this.stars = s.stars || 0; this.next = s.next || 0; this.active = (s.active || []).filter(a => GOALS[a.i]).map(a => ({ i: a.i, n: a.n || 0, done: false })); this.fill(); }
    fill() { this.active = this.active.filter(a => !a.done); while (this.active.length < 3) { let i = this.next++ % GOALS.length; while (this.active.some(a => a.i === i)) i = this.next++ % GOALS.length; this.active.push({ i, n: 0, done: false }); } this.keep(); }
    keep() { this.save({ stars: this.stars, next: this.next, active: this.active.filter(a => !a.done).map(a => ({ i: a.i, n: GOALS[a.i].run ? 0 : a.n })) }); }
    start() { this.fill(); for (const a of this.active) if (GOALS[a.i].run) a.n = 0; this.from = this.stars; }
    see(e, d = {}) { const won = []; for (const a of this.active) { if (a.done) continue; const g = GOALS[a.i], v = +g.see(e, d) || 0; if (!v) continue; a.n = g.top ? Math.max(a.n, v) : a.n + v; if (a.n >= g.n) { a.n = g.n; a.done = true; this.stars++; won.push(g.t); } if (a.done || !g.run) this.keep(); } return won; }
    list() { return this.active.map(a => ({ text: GOALS[a.i].t, n: Math.floor(a.n), of: GOALS[a.i].n, done: a.done })); }
    has(kind, id) { const u = UNLOCKS.find(q => q[0] === kind && q[1] === id); return !u || this.stars >= u[2]; }
    need(kind, id) { const u = UNLOCKS.find(q => q[0] === kind && q[1] === id); return u ? Math.max(0, u[2] - this.stars) : 0; }
    fresh() { return UNLOCKS.filter(u => u[2] > (this.from ?? this.stars) && u[2] <= this.stars).map(u => NAMES[u[0]][u[1]] + { deck: ' deck', wheel: ' wheels', grip: ' grip', place: '' }[u[0]]); }
    upcoming() { const u = UNLOCKS.find(q => q[2] > this.stars); return u && { left: u[2] - this.stars, name: NAMES[u[0]][u[1]] + { deck: ' deck', wheel: ' wheels', grip: ' grip', place: '' }[u[0]] }; }
  }
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const day = (d = new Date()) => { const n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return { n, seed: Math.imul(n, 2654435761) | 0, label: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }), place: ['alley', 'night', 'roof', 'subway'][n % 4] }; };
  const api = { art, Skate, Goals, GOALS, UNLOCKS, NAMES, rng, day, WORD };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(typeof window === 'undefined' ? globalThis : window);
