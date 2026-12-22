/* Original wedding music made in the browser: tanpura drone, santoor in raag Bhoopali, dholak in the sangeet room.
   startMusic() -> {on(bool), zone(n), bell()} */
function makeMusic(ctx, out) {
  const SR = ctx.sampleRate, SA = 146.83, G = v => {const g = ctx.createGain(); g.gain.value = v; return g};
  const dry = G(.8), wet = G(.42), room = ctx.createConvolver(), ir = ctx.createBuffer(2, SR * 2.4, SR);
  for (let c = 0; c < 2; c++) {const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2)}
  room.buffer = ir; dry.connect(out); room.connect(wet); wet.connect(out);
  const drum = G(0); drum.connect(dry);
  const cache = {};
  const pluck = (f, dur, bright, damp) => cache[f + '|' + dur + bright] ||= (() => {const n = Math.floor(SR * dur), b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0), N = Math.floor(SR / f), fr = SR / f - N, z = new Float32Array(N + 1); let lp = 0;
    for (let i = 0; i <= N; i++) {lp += ((Math.random() * 2 - 1) - lp) * bright; z[i] = lp} let p = 0, pk = 0;
    for (let i = 0; i < n; i++) {const a = z[p], q = z[(p + 1) % (N + 1)], r = z[(p + 2) % (N + 1)]; const v = a * (1 - fr) + q * fr; d[i] = v; z[p] = damp * (.5 * (q * (1 - fr) + r * fr) + .5 * v); p = (p + 1) % (N + 1); pk = Math.max(pk, Math.abs(v))}
    for (let i = 0; i < n; i++) d[i] = d[i] / pk * Math.min(1, (n - i) / (SR * .2)) * Math.min(1, i / 40); return b})();
  const play = (b, t, v, to, rate = 1, rev = .5) => {const s = ctx.createBufferSource(), g = G(v), r = G(rev); s.buffer = b; s.playbackRate.value = rate; s.connect(g); g.connect(to); g.connect(r); r.connect(room); s.start(t)};
  const tan = [[.75, 0], [1, 1], [1, 2], [.5, 3.1]].map(([m, o]) => [pluck(SA * m, 5, .38, .9992), o]);
  const RAAG = [0, 2, 4, 7, 9]; const note = i => SA * 2 * 2 ** (Math.floor(i / 5) + RAAG[((i % 5) + 5) % 5] / 12);
  const thump = (f0, f1, dur, noise) => {const n = Math.floor(SR * dur), b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0); let ph = 0; for (let i = 0; i < n; i++) {const t = i / SR; ph += 6.2832 * (f1 + (f0 - f1) * Math.exp(-t * 26)) / SR; d[i] = (Math.sin(ph) * (1 - noise) + (Math.random() * 2 - 1) * noise * Math.exp(-t * 60)) * Math.exp(-t * 5.5 / dur) * Math.min(1, i / 60)} return b};
  const dha = thump(170, 78, .42, .12), na = thump(520, 390, .16, .45), ge = thump(120, 92, .34, .05);
  const bellB = (() => {const n = SR * 4, b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0); for (const [m, a, k] of [[1, .5, 1.1], [2.01, .32, 1.7], [2.76, .22, 2.4], [4.1, .14, 3.6], [5.43, .1, 5]]) for (let i = 0; i < n; i++) d[i] += Math.sin(6.2832 * 880 * m * i / SR) * a * Math.exp(-i / SR * k) * Math.min(1, i / 30) * .7; return b})();
  let step = 0, next = 0, at = 4, dir = 1, zone = 0; const B = .29; // one beat step, seconds
  const P = 'D.nnG.n.D.nnG.nn';
  const one = t => {const bar = step % 16; if (step % 16 === 0) tan.forEach(([b, o]) => play(b, t + o * B * 4, o === 0 || o > 3 ? .3 : .24, dry, 1, .35));
    const busy = zone === 2 ? .82 : .52; if (step > 6 && (bar % 4 === 0 || Math.random() < busy * (bar % 2 ? .55 : 1)) && !(step % 64 > 54)) {if (Math.random() < .24 || at > 10 || at < 1) dir = at > 9 ? -1 : at < 2 ? 1 : -dir; at += dir * (Math.random() < .16 ? 2 : 1); at = Math.max(0, Math.min(11, bar === 0 && Math.random() < .6 ? (at > 7 ? 10 : 5) : at)); const b = pluck(note(at), 2.2, .8, .996), v = bar % 4 ? .15 : .22; play(b, t, v, dry); if (Math.random() < .3) play(b, t + B / 2, v * .6, dry)}
    const k = P[bar]; if (k !== '.') play(k === 'D' ? dha : k === 'G' ? ge : na, t, k === 'n' ? .28 : .7, drum, 1, 0); step++};
  return {until(t) {if (next < ctx.currentTime) next = ctx.currentTime + .06; while (next < t) {one(next); next += B}}, zone(z) {zone = z; drum.gain.setTargetAtTime(z === 2 ? .75 : z === 4 ? .22 : z === 5 ? .5 : 0, ctx.currentTime, .9)}, bell(t = ctx.currentTime) {[0, .42, .9].forEach((o, i) => play(bellB, t + o, [.2, .15, .22][i], dry, [1, 1.12, .84][i], .8))}};
}
function startMusic() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), master = ctx.createGain(), lim = ctx.createDynamicsCompressor(); master.gain.value = 0; lim.threshold.value = -10; lim.ratio.value = 8; master.connect(lim); lim.connect(ctx.destination);
  const m = makeMusic(ctx, master); let want = false, timer = 0;
  const pump = () => m.until(ctx.currentTime + 1.3);
  const set = () => {const live = want && !document.hidden; clearInterval(timer); if (live) {ctx.resume(); pump(); timer = setInterval(pump, 300); master.gain.setTargetAtTime(.75, ctx.currentTime, .5)} else {master.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => {if (!(want && !document.hidden)) ctx.suspend()}, 500)}};
  document.addEventListener('visibilitychange', set);
  return {on(v) {want = v; set()}, zone: m.zone, bell() {if (want) m.bell(ctx.currentTime + .05)}};
}
