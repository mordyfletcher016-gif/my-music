// The pixel world: a runner whose feet land on the beat. Used by the app, the lock screen pictures and the icon.
// draw(ctx, w, h, beat, {place 0-2, sky 0-3, run, size, bare}) paints w x h small pixels; the page scales them up.
const Arcade = (() => {
  const SKY = [['#1f6fe0', '#3b8df0', '#6db4ff', '#a9d8ff'], ['#3a1a78', '#8a2a8c', '#e8476a', '#ffa14a'], ['#070a2a', '#0b1b52', '#142c78', '#1d3fa8'], ['#1b1050', '#4a2a90', '#a05ac0', '#ffb0a0']];
  const FAR = [['#4a86c8', '#3f9a5a'], ['#6a2478', '#3c1458'], ['#142c78', '#0e1f5c'], ['#4a2a80', '#2c1860']];
  const mod = (a, b) => ((a % b) + b) % b, rnd = n => { let x = Math.imul(n ^ 0x9e37, 0x5bd1e995); x ^= x >>> 13; return (Math.imul(x, 0x5bd1e995) >>> 8) / 16777216; };
  function draw(c, w, h, beat, { place = 0, sky = 2, run = true, size = 1, bare = false } = {}) {
    const R = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
    const ground = h - (bare ? Math.round(h * .16) : 14), walked = beat * 13, S = SKY[sky], [far, near] = FAR[sky], night = sky >= 2;
    S.forEach((col, i) => R(0, ground * i / 4, w, ground / 4 + 1, col));
    if (night) for (let i = 0; i < w * ground / 260; i++) if (rnd(i + 900) > .25) R(rnd(i) * w, rnd(i + 99) * ground * .6, 1, 1, i % 3 ? '#8fb4ff' : '#fff');
    // sun or moon
    const mx = w * .8, my = ground * .24, md = Math.max(8, Math.round(ground * .16)), mc = sky === 1 ? '#ffe600' : sky === 0 ? '#fff6a0' : '#e8ecff';
    if (!bare) { R(mx - md / 2, my - md / 2 + 2, md, md - 4, mc); R(mx - md / 2 + 2, my - md / 2, md - 4, md, mc); }
    if (sky < 2 && !bare) for (let i = 0; i < 3; i++) { const x = mod(i * 61 - walked * .12, w + 40) - 30, y = 5 + rnd(i + 5) * ground * .3; R(x, y + 3, 22, 4, '#fff'); R(x + 5, y, 12, 3, '#fff'); }
    const span = (step, speed, f) => { const off = walked * speed, a = Math.floor(off / step) - 1; for (let i = a; i * step - off < w + step; i++) f(i * step - off, i); };
    if (!bare && place === 0) { // city
      span(17, .15, (x, i) => { const b = 12 + rnd(i + 50) * ground * .4; R(x, ground - b, 17, b, far); });
      span(24, .35, (x, i) => { const b = 8 + rnd(i + 7) * ground * .34; R(x, ground - b, 20, b, near); for (let y = ground - b + 3; y < ground - 3; y += 5) for (let k = 3; k < 17; k += 5) if (rnd(i * 31 + y + k * 7) > .5) R(x + k, y, 2, 2, night || sky === 1 ? '#ffe600' : '#cfe9ff'); });
    }
    if (!bare && place === 1) { // sea and palms
      R(0, ground - ground * .24, w, ground * .24, sky === 0 ? '#1f8fd0' : '#2a2f90'); span(23, .1, (x, i) => R(x, ground - ground * .22 + rnd(i) * ground * .17, 9, 1, '#ffffff90'));
      span(58, .5, (x, i) => { const b = 26 + rnd(i) * 10, t = ground - b; for (let y = 0; y < b; y += 3) R(x + 12 + Math.round(y / 12), t + y, 3, 3, y % 6 ? '#7a4a1c' : '#93602a'); const g = sky === 0 ? '#2f9a3e' : '#12603f'; R(x + 4, t - 3, 19, 3, g); R(x, t, 7, 3, g); R(x + 20, t, 7, 3, g); R(x + 8, t - 6, 11, 3, g); R(x - 2, t + 3, 4, 4, g); R(x + 25, t + 3, 4, 4, g); });
    }
    if (!bare && place === 2) { // mountains and trees
      span(52, .12, (x, i) => { const b = Math.round(ground * (.3 + rnd(i) * .25)); for (let y = 0; y < b; y += 3) { const v = (y + 3) * .8; R(x + 26 - v, ground - b + y, v * 2, 3, y < b * .25 ? '#fff' : far); } });
      span(21, .4, (x, i) => { const b = 10 + rnd(i + 3) * 10; for (let y = 0; y < b; y += 3) R(x + 8 - y / 2 - 1, ground - b - 3 + y, y + 3, 3, near); R(x + 7, ground - 3, 3, 3, '#5a3414'); });
    }
    // ground
    R(0, ground, w, h - ground, '#c4501b'); R(0, ground, w, 3, '#38c43a');
    for (let y = ground + 3, r = 0; y < h; y += 5, r++) { R(0, y + 4, w, 1, '#7a2a08'); for (let x = -mod(walked + r * 8, 16); x < w; x += 16) R(x, y, 1, 4, '#7a2a08'); }
    const rx = Math.round(w * (bare ? .47 : .36)), u = size;
    // music notes to catch, one every two steps
    if (!bare) span(26, 1, (x, i) => { if (x < rx + 9 * u) return; const y = ground - 20 - (run && mod(i + Math.floor(beat), 2) ? 2 : 0); R(x + 3, y, 2, 9, '#ffe600'); R(x + 3, y, 6, 2, '#ffe600'); R(x + 7, y, 2, 4, '#ffe600'); R(x, y + 7, 5, 4, '#ffe600'); R(x + 1, y + 8, 1, 1, '#fff'); });
    // the runner: jointed, drawn in blocks. Phase is set so that a foot lands on each beat
    const a = run ? Math.PI * (Math.floor(beat * 4) / 4 + .5) : 0, P = (p, g, l) => [p[0] + Math.sin(g) * l * u, p[1] + Math.cos(g) * l * u];
    const limb = (p, q, t, col) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1; for (let i = 0; i <= n; i++) R(p[0] + (q[0] - p[0]) * i / n - t * u / 2, p[1] + (q[1] - p[1]) * i / n - t * u / 2, t * u, t * u, col); };
    const hip = [rx, ground - 12.9 * u - (run ? 2 * u * Math.abs(Math.cos(a)) : 0)], neck = [rx + (run ? 1.5 * u : 0), hip[1] - 8 * u];
    const leg = (q, col, shoe) => { const t = run ? .8 * Math.sin(q) + .1 : q ? .22 : -.18, b = run ? .2 + 1.3 * Math.max(0, Math.cos(q + .5)) : 0, k = P(hip, t, 6), f = P(k, t - b, 6); limb(hip, k, 3, col); limb(k, f, 3, col); limb(f, P(f, t - b + 1.5, 2.2), 2.4, shoe); };
    const arm = (q, col) => { const s = [neck[0], neck[1] + 1.5 * u], t = run ? .9 * Math.sin(q) : q ? .3 : -.3, e = P(s, t, 4.2); limb(s, e, 2.2, col); limb(e, P(e, run ? t + 1.5 : t * .4, 4), 2.2, col); };
    arm(a, '#d98a52'); leg(a + Math.PI, '#1f74c4', '#c9c9d8'); leg(run ? a : 0, '#3ba7ff', '#fff');
    limb(hip, neck, 5, '#ff3131'); R(neck[0] - 1.5 * u, neck[1] - 2 * u, 3 * u, 2 * u, '#ffb27a');
    const hx = neck[0] - 3 * u + (run ? u : 0), hy = neck[1] - 8 * u;
    R(hx, hy, 7 * u, 7 * u, '#ffb27a'); R(hx - u, hy - u, 7 * u, 3 * u, '#3a1c0c'); R(hx - u, hy, 2 * u, 5 * u, '#3a1c0c'); R(hx - u, hy + 1.4 * u, 7.4 * u, 1.4 * u, '#ff3131'); R(hx + 3 * u, hy + 3 * u, 4.4 * u, 2 * u, '#111');
    if (run) { const fl = Math.floor(beat * 4) % 2; R(hx - 4 * u, hy + (1.4 + fl) * u, 3 * u, 1.3 * u, '#ff3131'); }
    arm(run ? a + Math.PI : 0, '#ffb27a');
  }
  return { draw };
})();
if (typeof module !== 'undefined') module.exports = Arcade;
