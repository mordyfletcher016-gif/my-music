// The pixel world: a runner whose feet land on the beat. Used by the app, the lock screen pictures and the icon.
// draw(ctx, w, h, beat, {place 0-2, sky 0-3, run, size, bare, fast 0-1, tricks}) paints w x h small pixels; the page scales them up.
const Arcade = (() => {
  const SKY = [['#1f6fe0', '#3b8df0', '#6db4ff', '#a9d8ff'], ['#3a1a78', '#8a2a8c', '#e8476a', '#ffa14a'], ['#070a2a', '#0b1b52', '#142c78', '#1d3fa8'], ['#1b1050', '#4a2a90', '#a05ac0', '#ffb0a0']];
  const FAR = [['#4a86c8', '#3f9a5a'], ['#6a2478', '#3c1458'], ['#142c78', '#0e1f5c'], ['#4a2a80', '#2c1860']];
  const mod = (a, b) => ((a % b) + b) % b, rnd = n => { let x = Math.imul(n ^ 0x9e37, 0x5bd1e995); x ^= x >>> 13; return (Math.imul(x, 0x5bd1e995) >>> 8) / 16777216; };
  // once in every 16 beats he may jump a hurdle, slide under a gate, spin or flip. It starts and ends on a beat, so the music still carries him
  const trick = block => { const x = rnd(block * 7 + 3), kind = x < .1 ? '' : x < .28 ? 'leap' : x < .45 ? 'flip' : x < .6 ? 'front' : x < .76 ? 'spin' : x < .93 ? 'slide' : 'double', len = kind === 'double' || kind === 'slide' ? 3 : 2; return kind && { kind, len, from: block * 16 + 11 }; };
  function draw(c, w, h, beat, { place = 0, sky = 2, run = true, size = 1, bare = false, fast = .5, tricks = false } = {}) {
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
    // what he is doing right now, and the hurdle he is heading for
    const near0 = Math.floor(beat / 16), T = tricks && run ? trick(near0) : null, frame = Math.floor(beat * 8) / 8, p = T ? (frame - T.from) / T.len : -1, air = p > 0 && p < 1, K = air ? T.kind : '';
    if (tricks) for (const b of [near0 - 1, near0, near0 + 1]) { const t = trick(b); if (t?.kind === 'slide' && u < 1.3) { const x = rx + (t.from + 1.25 - beat) * 13; R(x - 1, ground - 23, 3, 5, '#ffe600'); R(x - 1, ground - 21, 3, 2, '#d8112f'); R(x + 2, ground - 23, 1, 23, '#444a66'); } if (t?.kind !== 'leap') continue; const x = rx + u + (t.from + 1 - beat) * 13; R(x - 2, ground - 6, 5, 2, '#fff'); R(x - 1, ground - 6, 3, 2, '#ff3131'); R(x - 2, ground - 4, 1, 4, '#c9c9d8'); R(x + 2, ground - 4, 1, 4, '#c9c9d8'); }
    const since = T ? beat - T.from - T.len : -1; if (since >= 0 && since < .6) for (const k of [-1, 1]) for (let n = 0; n < 3; n++) R(rx + k * (3 + n * 2 + since * 9) * u, ground - (1 + n % 2 + since * 3) * u, u, u, '#ffffffb0');
    if (K === 'slide') for (let n = 0; n < 5; n++) R(rx - (3 + n * 4 + (frame * 8 + n) % 3) * u, ground - (1 + (n + Math.floor(frame * 8)) % 3) * u, u, u, '#ffffffb0');
    // the runner: jointed, drawn in blocks. Phase is set so that a foot lands on each beat
    const step = air ? (p < .5 ? T.from : T.from + T.len) : frame, a = Math.PI * (step + .82), f = ((step % 1) + 1) % 1, w1 = air ? Math.min(1, p * 2 * T.len, (1 - p) * 2 * T.len) : 0, mixTo = (x, y) => x + (y - x) * w1;
    const turn = { flip: 1, front: -1, double: 2 }[K] || 0, rot = turn ? Math.PI * 2 * turn * (1 - Math.cos(Math.PI * p)) / 2 : K === 'slide' ? 1.05 * w1 : 0, lean = run ? mixTo(-.16 - .16 * fast, K === 'leap' ? -.45 : .05) : 0;
    // turning on the spot: what is drawn of him is squeezed across, and mirrored while he faces the other way
    const cos = K === 'spin' ? Math.cos(Math.PI * 4 * p) : 1, sq = cos < 0 ? Math.min(-.4, cos) : Math.max(.4, cos), M = (x, y, a1, b1, col) => { const q = rx + (x - rx) * sq, z = rx + (x + a1 - rx) * sq, l = Math.round(Math.min(q, z)); R(l, y, Math.max(1, Math.round(Math.max(q, z)) - l), b1, col); };
    const P = (q, g, l) => [q[0] + Math.sin(g + rot) * l * u, q[1] + Math.cos(g + rot) * l * u];
    const limb = (q, z, t, col) => { const n = Math.ceil(Math.hypot(z[0] - q[0], z[1] - q[1])) || 1; for (let i = 0; i <= n; i++) M(q[0] + (z[0] - q[0]) * i / n - t * u / 2, q[1] + (z[1] - q[1]) * i / n - t * u / 2, t * u, t * u, col); };
    const legAt = (q, front) => { if (!run) return front ? [-.18, 0] : [.22, 0]; const t = (.78 + .2 * fast) * Math.sin(q) + .1, b = .1 + (1.6 + .5 * fast) * Math.max(0, Math.cos(q + .35)); return !air ? [t, b] : K === 'leap' ? [mixTo(t, front ? 1.5 : -1.15), mixTo(b, front ? .15 : .7)] : K === 'spin' ? [mixTo(t, front ? .5 : -.05), mixTo(b, front ? 1.1 : .1)] : K === 'slide' ? [mixTo(t, front ? .42 : .95), mixTo(b, front ? .05 : 1.75)] : [mixTo(t, front ? 2 : 1.8), mixTo(b, 2.3)]; };
    const back = legAt(a + Math.PI, false), lead = legAt(a, true), reach = ([t, b]) => 6 * Math.cos(t) + 6 * Math.cos(t - b) + .9, low = ([t, b]) => 6 * Math.max(0, Math.cos(t + rot), Math.cos(t + rot) + Math.cos(t - b + rot)) + 1.8, high = { leap: 8, flip: 13, front: 13, spin: 7, double: 8.5 }[K] || 0;
    const float = !run || air ? 0 : f > .5 ? 2 * Math.sin(Math.PI * (f - .5) * 2) : 0, stand = Math.min(13, Math.max(run ? 10.2 : 12.9, reach(back), reach(lead)));
    const hip = [rx, ground - (K === 'slide' ? Math.max(3.2, low(back), low(lead)) : air ? mixTo(stand, 12) + high * (4 * p * (1 - p)) ** (K === 'leap' ? .6 : 1) : stand + float) * u], neck = P(hip, Math.PI + lean, 8);
    const leg = ([t, b], col, shoe) => { const k = P(hip, t, 6), z = P(k, t - b, 6); limb(hip, k, 3, col); limb(k, z, 3, col); limb(z, P(z, t - b + 1.5, 2.2), 2.4, shoe); };
    const arm = (q, col, front) => { const s0 = P(neck, lean, 1.5); let t = run ? (.95 + .25 * fast) * Math.sin(q) - .15 : q ? .3 : -.3, e = run ? 1.75 : -t * .6; if (air) { t = mixTo(t, { leap: front ? 1.9 : -1.5, spin: front ? .5 : .1, slide: front ? .5 : -1.95 }[K] ?? 1.1); e = mixTo(e, { leap: .2, spin: 1.9, slide: .3 }[K] ?? .5); } const k = P(s0, t, 4.2); limb(s0, k, 2.2, col); limb(k, P(k, t + e, 4), 2.2, col); };
    // a block given in his own upright space, turned with him when he flips
    const B = (x, y, a1, b1, col) => { if (!rot) return M(neck[0] + x * u, neck[1] + y * u, a1 * u, b1 * u, col); const C = Math.cos(rot), Z = Math.sin(rot), m = Math.ceil(14 * u); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const px = (i + .5) * C - (j + .5) * Z, py = (i + .5) * Z + (j + .5) * C; if (px >= x * u && px < (x + a1) * u && py >= y * u && py < (y + b1) * u) R(neck[0] + i, neck[1] + j, 1, 1, col); } };
    arm(run ? a : 1, '#d98a52', false); leg(back, '#1f74c4', '#c9c9d8'); leg(lead, '#3ba7ff', '#fff');
    limb(hip, neck, 5, '#ff3131'); B(-1.5, -2, 3, 2, '#ffb27a');
    const hx = -3 + (run ? 1 : 0), hy = -8;
    B(hx, hy, 7, 7, '#ffb27a'); B(hx - 1, hy - 1, 7, 3, '#3a1c0c'); B(hx - 1, hy, 2, 5, '#3a1c0c'); B(hx - 1, hy + 1.4, 7.4, 1.4, '#ff3131'); B(hx + 3, hy + 3, 4.4, 2, '#111');
    if (run) B(hx - 4, hy + 1.4 + Math.floor(beat * 4) % 2, 3, 1.3, '#ff3131');
    arm(run ? a + Math.PI : 0, '#ffb27a', true);
  }
  return { draw, trick };
})();
if (typeof module !== 'undefined') module.exports = Arcade;
