// Everything you hear is made here: the hum, the skin, the sand, the jingles and the song.
const mid = n => 440 * 2 ** ((n - 69) / 12);
export class Sound {
  constructor() {
    const C = this.C = new (window.AudioContext || window.webkitAudioContext)(); this.out = C.createGain(); this.out.gain.value = .9; const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; this.out.connect(comp); comp.connect(C.destination);
    const len = 2.6 * C.sampleRate, ir = C.createBuffer(2, len, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; } this.rev = C.createConvolver(); this.rev.buffer = ir; const rg = C.createGain(); rg.gain.value = .32; this.rev.connect(rg); rg.connect(this.out);
    const nb = this.noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // your hum
    this.saw = C.createOscillator(); this.saw.type = 'sawtooth'; this.humG = C.createGain(); this.humG.gain.value = 0; const vib = C.createOscillator(), vg = C.createGain(); vib.frequency.value = 5.2; vg.gain.value = 5; vib.connect(vg); vg.connect(this.saw.detune); vib.start();
    for (const [f, q, g] of [[280, 2.5, .9], [900, 6, .16], [2300, 8, .05]]) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const a = C.createGain(); a.gain.value = g; this.saw.connect(b); b.connect(a); a.connect(this.humG); } this.humG.connect(this.out); this.humG.connect(this.rev); this.saw.start();
    // the skin answering it
    this.skinG = C.createGain(); this.skinG.gain.value = 0; this.sk = [1, 1.593, 2.136].map((r, i) => { const o = C.createOscillator(), g = C.createGain(); g.gain.value = [.5, .14, .07][i]; o.connect(g); g.connect(this.skinG); o.start(); return [o, r]; }); this.skinG.connect(this.out); this.skinG.connect(this.rev);
    // sand and jingles
    const loop = (type, f, q) => { const s = C.createBufferSource(); s.buffer = nb; s.loop = true; const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = C.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(0, Math.random()); return g; };
    this.sandG = loop('bandpass', 5200, .6); this.jing = loop('bandpass', 7800, 5); this.air = loop('lowpass', 240, .3); this.air.gain.value = .035;
    this.parts = {}; this.step = 0; this.next = C.currentTime + .2;
  }
  hum(freq, loud, own) { const t = this.C.currentTime; this.saw.frequency.setTargetAtTime(freq, t, .03); this.humG.gain.setTargetAtTime(own ? loud * .34 : 0, t, .06); for (const [o, r] of this.sk) o.frequency.setTargetAtTime(freq * r, t, .04); this.skinG.gain.setTargetAtTime(loud * (own ? .2 : .07), t, loud ? .12 : .5); this.sandG.gain.setTargetAtTime(loud * .05, t, .15); this.jing.gain.setTargetAtTime(loud * .012, t, .12); }
  place(id, x, y, z) { // a spot in the world that can sound
    const C = this.C, p = C.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 5; p.rolloffFactor = 1.7; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; const call = C.createGain(); call.gain.value = 0; call.connect(p); const near = C.createGain(), far = C.createGain(); near.gain.value = 0; far.gain.value = 0; near.connect(p); far.connect(this.out); far.connect(this.rev); p.connect(this.out); p.connect(this.rev); return this.parts[id] = { p, call, near, far, on: false };
  }
  calling(id, freq) { const C = this.C, P = this.parts[id], g = C.createGain(); g.gain.value = .5; const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = .27 + Math.random() * .1; lg.gain.value = .4; l.connect(lg); lg.connect(g.gain); for (const [r, a] of [[1, .5], [2, .22], [3, .06]]) { const o = C.createOscillator(), q = C.createGain(); o.type = 'sine'; o.frequency.value = freq * r; q.gain.value = a; o.connect(q); q.connect(g); o.start(); } l.start(); g.connect(P.call); }
  ear(cam) { const L = this.C.listener, e = cam.matrixWorld.elements, t = this.C.currentTime; const set = (n, v) => L[n] ? L[n].setTargetAtTime(v, t, .03) : 0; if (L.positionX) { set('positionX', e[12]); set('positionY', e[13]); set('positionZ', e[14]); set('forwardX', -e[8]); set('forwardY', -e[9]); set('forwardZ', -e[10]); set('upX', e[4]); set('upY', e[5]); set('upZ', e[6]); } else { L.setPosition(e[12], e[13], e[14]); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); } }
  level(id, v) { this.parts[id].call.gain.setTargetAtTime(v, this.C.currentTime, .3); }
  wake(id) { const P = this.parts[id], t = this.C.currentTime; P.on = true; P.call.gain.setTargetAtTime(0, t, .4); P.near.gain.setTargetAtTime(1, t, .3); P.far.gain.setTargetAtTime(.16, t, .3); [0, 7, 12, 15, 19].forEach((n, i) => this.bell(P.near, mid(72 + n), t + i * .09, .5)); }
  finale() { const t = this.C.currentTime; for (const k in this.parts) { this.parts[k].near.gain.setTargetAtTime(.45, t, 1); this.parts[k].far.gain.setTargetAtTime(.75, t, 1); } }
  env(g, t, a, d, v) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + d); }
  osc(dst, type, f, t, a, d, v, end) { const C = this.C, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + .09); this.env(g, t, a, d, v); o.connect(g); for (const q of dst) g.connect(q); o.start(t); o.stop(t + a + d + .05); return o; }
  bell(dst, f, t, v) { for (const [r, a, d] of [[1, .5, 1.6], [2.76, .18, .9], [5.4, .07, .4]]) this.osc([dst].flat(), 'sine', f * r, t, .003, d, v * a); }
  hiss(dst, t, f, q, d, v) { const C = this.C, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; this.env(g, t, .002, d, v); s.connect(b); b.connect(g); for (const x of dst) g.connect(x); s.start(t, Math.random()); s.stop(t + d + .05); }
  pluck(dst, f, t, v) { const C = this.C, b = C.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(f * 7, t); b.frequency.exponentialRampToValueAtTime(f * 1.4, t + .5); for (const d of dst) b.connect(d); this.osc([b], 'triangle', f, t, .003, .9, v); this.osc([b], 'sawtooth', f * 1.003, t, .003, .6, v * .35); }
  sing(dst, f, t, d, v) { const C = this.C, o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .07); l.frequency.value = 5.4; lg.gain.value = f * .009; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); for (const [q, Q, a] of [[420, 3, 1], [1050, 6, .4], [2600, 9, .12]]) { const b = C.createBiquadFilter(), k = C.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = Q; k.gain.value = a; o.connect(b); b.connect(k); k.connect(g); } for (const x of dst) g.connect(x); o.start(t); l.start(t); o.stop(t + d + .05); l.stop(t + d + .05); }
  // the song: eight bars of 6/8, seven parts, one per lost thing
  tick() {
    const C = this.C, E = .235; if (this.next < C.currentTime - .5) this.next = C.currentTime + .05;
    while (this.next < C.currentTime + .25) {
      const s = this.step % 48, bar = s / 6 | 0, q = s % 6, t = this.next, P = this.parts, on = id => P[id]?.on && [P[id].near, P[id].far], root = [48, 48, 44, 46, 48, 53, 43, 48][bar], minor = [1, 1, 0, 0, 1, 1, 1, 1][bar], ch = [0, minor ? 3 : 4, 7, 12]; let d;
      if (d = on('ring')) { if (q === 0) { this.osc(d, 'sine', 150, t, .003, .55, .85, 62); this.osc(d, 'triangle', mid(root - 12), t, .01, 1, .32); } if (q === 3 || (q === 5 && bar % 2)) this.osc(d, 'sine', 210, t, .003, .22, .4, 110); }
      if (d = on('button')) { if (q === 3) { for (const o of [0, .012, .023]) this.hiss(d, t + o, 1500, 1.4, .13, .5); } if (bar % 4 === 3 && q === 5) this.hiss(d, t, 1700, 1.4, .1, .35); }
      if (d = on('coin')) this.hiss(d, t, q % 3 ? 7200 : 9000, 3, q % 3 ? .06 : .16, q % 3 ? .16 : .34);
      if (d = on('key')) this.pluck(d, mid(root + 12 + ch[[0, 2, 1, 3, 2, 1][q]]), t, .26);
      if (d = on('marble')) { const m = { 0: 79, 2: 82, 5: 84, 12: 80, 14: 84, 17: 82, 24: 79, 26: 82, 29: 87, 36: 82, 38: 79, 41: 75, 44: 72 }[s]; if (m) this.bell(d, mid(m), t, .36); }
      if (d = on('tooth')) { const m = { 3: 75, 9: 79, 15: 80, 21: 77, 27: 75, 33: 77, 39: 74, 45: 72 }[s]; if (m) { this.osc(d, 'sine', mid(m + 12), t, .05, .5, .2); this.osc(d, 'sine', mid(m + 12) * 1.004, t, .05, .5, .1); } }
      if (d = on('pencil')) { const m = { 0: [67, 3], 3: [72, 2], 5: [74, 1], 6: [75, 5], 12: [72, 3], 15: [68, 2], 17: [70, 1], 18: [70, 5], 24: [67, 3], 27: [72, 2], 29: [74, 1], 30: [77, 3], 33: [75, 3], 36: [74, 3], 39: [70, 2], 41: [71, 1], 42: [72, 6] }[s]; if (m) this.sing(d, mid(m[0]), t, m[1] * E * .97, .5); }
      this.step++; this.next += E;
    }
    return (this.step % 48) / 6 | 0;
  }
  // microphone: only the pitch is used; nothing is recorded or sent
  async mic() { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } }); const src = this.C.createMediaStreamSource(s), a = this.an = this.C.createAnalyser(); a.fftSize = 2048; src.connect(a); this.buf = new Float32Array(2048); }
  listen() { if (!this.an) return null; this.an.getFloatTimeDomainData(this.buf); return pitch(this.buf, this.C.sampleRate); }
}
// McLeod-style normalised difference; returns {freq, loud} or null
export function pitch(b, sr, lo = 70, hi = 700) {
  let e = 0; for (const v of b) e += v * v; const rms = Math.sqrt(e / b.length); if (rms < .008) return null;
  const W = b.length >> 1, max = Math.min(W - 2, sr / lo | 0), min = sr / hi | 0, n = new Float32Array(max + 2); let top = 0;
  for (let t = min - 1; t <= max + 1; t++) { let r = 0, m = 0; for (let i = 0; i < W; i++) { const x = b[i], y = b[i + t]; r += x * y; m += x * x + y * y; } n[t] = 2 * r / (m || 1); if (n[t] > top) top = n[t]; }
  if (top < .8) return null; for (let t = min; t <= max; t++) if (n[t] > top * .93 && n[t] >= n[t - 1] && n[t] > n[t + 1]) { const d = (n[t - 1] - n[t + 1]) / (2 * (n[t - 1] - 2 * n[t] + n[t + 1])); return { freq: sr / (t + d), loud: Math.min(1, .45 + rms * 6) }; } return null;
}
