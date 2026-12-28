// A round drum skin and the sand on it.
// Skin: modes of an ideal circular membrane, driven at the point where you stand.
// Sand: grains hop at random, further where the skin shakes more, so they pile up where it is still.
export const R = 40;            // world radius in metres (a 40 cm drum at 1:200)
export const N = 192;           // sand grid
export const DX = 2 * R / N;
export const F0 = 98;           // lowest note of the drum in Hz

export function besselJ(m, x) { // Bessel's integral, trapezoid rule (spectrally accurate here)
  const K = 64; let s = 0;
  for (let k = 0; k <= K; k++) { const t = Math.PI * k / K; s += (k === 0 || k === K ? .5 : 1) * Math.cos(m * t - x * Math.sin(t)); }
  return s / K;
}
export function besselZeros(m, count) {
  const out = []; let a = m + .5, fa = besselJ(m, a);
  while (out.length < count) {
    const b = a + .1, fb = besselJ(m, b);
    if (fa * fb < 0) { let lo = a, hi = b, fl = fa; for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2, fc = besselJ(m, c); if (fl * fc <= 0) hi = c; else { lo = c; fl = fc; } } out.push((lo + hi) / 2); }
    a = b; fa = fb;
  }
  return out;
}
export const HOP = .12, DRIFT = .3;
const J01 = 2.404825557695773;

export class Skin {
  constructor(maxRatio = 5.2) {
    this.modes = [];
    for (let m = 0; m <= 9; m++) besselZeros(m, 5).forEach((z, i) => {
      const ratio = z / J01; if (ratio > maxRatio) return;
      const norm = besselJ(m + 1, z) ** 2 * (m === 0 ? 1 : .5);
      const table = new Float32Array(258); for (let k = 0; k < 258; k++) table[k] = k > 255 ? 0 : besselJ(m, z * k / 255);
      this.modes.push({ m, n: i + 1, ratio, norm, table });
    });
    this.modes.sort((a, b) => a.ratio - b.ratio);
    const cells = []; // cells inside the rim
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * DX - R, z = (j + .5) * DX - R; if (x * x + z * z < (R - .3) ** 2) cells.push(j * N + i); }
    this.cells = new Int32Array(cells); const C = cells.length;
    for (const M of this.modes) {
      M.c = new Float32Array(C); if (M.m) M.s = new Float32Array(C);
      for (let q = 0; q < C; q++) {
        const id = cells[q], x = (id % N + .5) * DX - R, z = (Math.floor(id / N) + .5) * DX - R, r = Math.hypot(x, z), th = Math.atan2(z, x), v = this.radial(M, r);
        M.c[q] = v * Math.cos(M.m * th); if (M.m) M.s[q] = v * Math.sin(M.m * th);
      }
    }
    this.re = new Float32Array(N * N); this.im = new Float32Array(N * N); this.amp = new Float32Array(N * N);
    this._r = new Float32Array(C); this._i = new Float32Array(C);
  }
  radial(M, r) { const k = Math.min(255, r / R * 255), i = k | 0; return M.table[i] + (M.table[i + 1] - M.table[i]) * (k - i); }
  // sources: [{x, z, gain}], freq in Hz. Fills re, im and amp (0..1, peak is 1).
  drive(freq, sources, damping = .035) {
    const w = freq / F0, ar = this._r.fill(0), ai = this._i.fill(0), C = this.cells.length;
    for (const M of this.modes) {
      let a = 0, b = 0;
      for (const s of sources) { const r = Math.hypot(s.x, s.z), th = Math.atan2(s.z, s.x), v = this.radial(M, r) * (s.gain ?? 1); a += v * Math.cos(M.m * th); b += v * Math.sin(M.m * th); }
      const dr = M.ratio ** 2 - w * w, di = damping * 2 * w * M.ratio, d = (dr * dr + di * di) * M.norm, gr = dr / d, gi = -di / d;
      if (Math.hypot(a, b) * Math.hypot(gr, gi) < 1e-3) continue;
      const c = M.c, s = M.s;
      if (s) for (let q = 0; q < C; q++) { const u = a * c[q] + b * s[q]; ar[q] += u * gr; ai[q] += u * gi; }
      else for (let q = 0; q < C; q++) { const u = a * c[q]; ar[q] += u * gr; ai[q] += u * gi; }
    }
    let max = 1e-9; for (let q = 0; q < C; q++) { const v = ar[q] * ar[q] + ai[q] * ai[q]; if (v > max) max = v; }
    const k = 1 / Math.sqrt(max);
    for (let q = 0; q < C; q++) { const id = this.cells[q], x = ar[q] * k, y = ai[q] * k; this.re[id] = x; this.im[id] = y; this.amp[id] = Math.sqrt(x * x + y * y); }
    return Math.sqrt(max);
  }
}

export class Sand {
  constructor(skin) {
    this.h = new Float32Array(N * N); this.k = new Float32Array(N * N); this.f = new Float32Array(N * N);
    this.inside = new Uint8Array(N * N); for (const id of skin.cells) this.inside[id] = 1;
    this.cells = skin.cells;
    const right = [], down = []; for (const id of skin.cells) { if (this.inside[id + 1]) right.push(id); if (this.inside[id + N]) down.push(id); }
    this.right = new Int32Array(right); this.down = new Int32Array(down);
    this.ur = new Float32Array(right.length); this.ud = new Float32Array(down.length);
  }
  volume() { let s = 0; for (const id of this.cells) s += this.h[id]; return s * DX * DX; }
  // Two effects: grains hop at random (k), and a tilted, shaking skin throws them towards calmer ground (ur, ud).
  setShake(amp, loud) {
    const { cells, k, right, down } = this, a2 = this.f;
    for (const id of cells) { const a = amp[id] * loud; a2[id] = a * a; k[id] = .16 * Math.min(1, Math.max(0, a * a * 2 - HOP * HOP)); }
    const push = (a, b) => Math.max(-.1, Math.min(.1, DRIFT * (a2[a] - a2[b])));
    for (let q = 0; q < right.length; q++) this.ur[q] = push(right[q], right[q] + 1);
    for (let q = 0; q < down.length; q++) this.ud[q] = push(down[q], down[q] + N);
  }
  hop(steps) {
    const { h, k, f, ur, ud, right, down, cells } = this;
    for (let s = 0; s < steps; s++) {
      for (const id of cells) f[id] = h[id];
      for (let q = 0; q < right.length; q++) { const a = right[q], b = a + 1, u = ur[q], d = k[a] * f[a] - k[b] * f[b] + (u > 0 ? u * f[a] : u * f[b]); h[a] -= d; h[b] += d; }
      for (let q = 0; q < down.length; q++) { const a = down[q], b = a + N, u = ud[q], d = k[a] * f[a] - k[b] * f[b] + (u > 0 ? u * f[a] : u * f[b]); h[a] -= d; h[b] += d; }
    }
  }
  // Slopes steeper than the angle of repose slide.
  slide(passes = 1, slope = .62) {
    const { h, right, down } = this, lim = slope * DX;
    for (let s = 0; s < passes; s++) for (const [list, o] of [[right, 1], [down, N]]) for (let q = 0; q < list.length; q++) {
      const a = list[q], d = h[a] - h[a + o]; if (d > lim) { const m = (d - lim) * .25; h[a] -= m; h[a + o] += m; } else if (d < -lim) { const m = (-d - lim) * .25; h[a] += m; h[a + o] -= m; }
    }
  }
  at(x, z) { // bilinear height
    const u = Math.min(N - 1.001, Math.max(0, (x + R) / DX - .5)), v = Math.min(N - 1.001, Math.max(0, (z + R) / DX - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, h = this.h, o = j * N + i;
    return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + N] * (1 - a) + h[o + N + 1] * a) * b;
  }
  mean(x, z, r) { let s = 0, n = 0; const i0 = Math.max(0, ((x - r + R) / DX) | 0), i1 = Math.min(N - 1, ((x + r + R) / DX) | 0), j0 = Math.max(0, ((z - r + R) / DX) | 0), j1 = Math.min(N - 1, ((z + r + R) / DX) | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = (i + .5) * DX - R - x, Z = (j + .5) * DX - R - z; if (X * X + Z * Z < r * r && this.inside[j * N + i]) { s += this.h[j * N + i]; n++; } } return n ? s / n : 0; }
}
