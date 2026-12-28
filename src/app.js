import * as THREE from 'three';
import { Skin, Sand, R, N, DX } from './phys.js';
import { NOTES, THINGS } from './layout.js';
import { build } from './things.js';
import { World } from './world.js';
import { Sound } from './audio.js';
const $ = q => document.querySelector(q), touch = matchMedia('(pointer:coarse)').matches, low = touch;
const LINES = {
  marble: ['The marble', 'A small boy wanted to know if I was hollow.'],
  button: ['The button', 'The dancing got out of hand.'],
  ring: ['The ring', 'He took it off to play. He always took it off to play.'],
  key: ['The key', 'They searched the whole house. They never thought to shake me.'],
  tooth: ['The tooth', 'It came out in the middle of a song. She did not miss a beat.'],
  coin: ['The coin', 'Thrown for the music. It was all somebody had that evening.'],
  pencil: ['The pencil', 'For writing the song down. That is why nobody ever did.'],
};
const HIGH = { marble: .9, button: 2, ring: 1.9, key: 1.6, tooth: .8, coin: 2.7, pencil: 1.1 };
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.6 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.xr.enabled = true; $('#view').append(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, .08, 1200), rig = new THREE.Group(); rig.add(cam); scene.add(rig);
const skin = new Skin(), sand = new Sand(skin), world = new World(renderer, scene, skin, sand, low);
const S = window.__drum = { skin, sand, world, scene, cam, rig, renderer, things: [], state: 'title', loud: 0, freq: 156, want: 0, found: 0, x: 4, z: 34, yaw: .06, pitch: -.03, keys: {}, move: [0, 0], shot: null, mic: false };

// ---- the sand as you find it: long dunes, a little deeper over each lost thing
function pour() {
  for (const id of sand.cells) { const x = (id % N + .5) * DX - R, z = (Math.floor(id / N) + .5) * DX - R, r = Math.hypot(x, z); let h = 1.25 + .75 * Math.sin(x * .19 + 1.4 * Math.sin(z * .11) + 1) * Math.cos(z * .13 - .4) + .4 * Math.sin(x * .33 - z * .27) + .22 * Math.sin(z * .6 + x * .14); h *= 1 - .5 * Math.max(0, (r - 33) / 7); sand.h[id] = Math.max(.35, h); }
  for (const T of THINGS) for (const id of sand.cells) { const x = (id % N + .5) * DX - R - T.x, z = (Math.floor(id / N) + .5) * DX - R - T.z, d = Math.hypot(x, z) / (T.r + 2.4); if (d < 1.6) { const want = T.id === 'marble' ? 2.1 : T.top + .75, k = Math.exp(-d * d * 1.6); sand.h[id] += Math.max(0, want - sand.h[id]) * k; } }
  sand.slide(60); world.refresh(true);
}
pour();
for (const T of THINGS) {
  const g = build[T.id](); g.position.set(T.x, 0, T.z); g.rotation.y = { key: 2.3, pencil: -.5, coin: .6, ring: 2.4, tooth: 1, button: -.6 }[T.id] || 0; g.rotation.order = 'YXZ'; scene.add(g);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, t: world.duU.uSec }, vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 u;varying vec3 n,w;uniform float a,t;void main(){float e=pow(abs(dot(n,w)),1.6);float s=.7+.3*sin(u.x*44.+sin(u.y*9.-t*.8)*2.);gl_FragColor=vec4(1.,.74,.38,1.)*a*e*s*pow(1.-u.y,1.7);}' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(T.r * 1.25, T.r * .8, 17, 40, 1, true), mat); beam.position.set(T.x, 8.5, T.z); scene.add(beam);
  S.things.push({ ...T, g, beam, base: g.rotation.y, wake: 0, bare: 0, lift: 0, seen: 0 });
}
// ---- words, on the page or (in a headset) in the world
const say = (a = '', b = '', hold = 7) => { $('#say b').textContent = a; $('#say span').textContent = b; $('#say').classList.toggle('on', !!(a || b)); clearTimeout(say.t); if (hold) say.t = setTimeout(() => say('', '', 0), hold * 1000); panel(a, b); };
const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 256; const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthTest: false, fog: false, toneMapped: false })); pm.renderOrder = 50; pm.visible = false; rig.add(pm);
function panel(a, b) { const c = pc.getContext('2d'); c.clearRect(0, 0, 1024, 256); if (a || b) { c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 14; c.fillStyle = '#ffd89a'; c.font = 'italic 64px Georgia,serif'; c.fillText(a, 512, 92, 1000); c.fillStyle = '#fff6e6'; c.font = '40px Georgia,serif'; const w = b.split(' '); let l = '', y = 156; for (const q of w) { if (c.measureText(l + q).width > 940) { c.fillText(l, 512, y); y += 50; l = ''; } l += q + ' '; } c.fillText(l, 512, y); } pt.needsUpdate = true; pm.userData.on = !!(a || b); }

// ---- the pitch line: slide or hold anywhere to hum
const line = $('#line'), dots = NOTES.map((f, i) => { const d = document.createElement('i'); d.innerHTML = `<em>${i + 1}</em>`; line.append(d); return d; });
const LO = Math.log2(88), HI = Math.log2(382), toX = f => (Math.log2(f) - LO) / (HI - LO), toF = x => 2 ** (LO + x * (HI - LO)); dots.forEach((d, i) => d.style.left = toX(NOTES[i]) * 100 + '%');
const snap = f => { const n = NOTES.reduce((a, b) => Math.abs(Math.log2(b / f)) < Math.abs(Math.log2(a / f)) ? b : a); return Math.abs(Math.log2(n / f)) < .055 ? n : f; };
const press = e => { const r = line.getBoundingClientRect(); S.freq = snap(toF(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)))); S.want = 1; };
line.addEventListener('pointerdown', e => { line.setPointerCapture(e.pointerId); line.dataset.on = 1; press(e); e.stopPropagation(); }); line.addEventListener('pointermove', e => line.dataset.on && press(e)); for (const k of ['pointerup', 'pointercancel']) line.addEventListener(k, () => { delete line.dataset.on; S.want = 0; });
// ---- keys, look, walk
addEventListener('keydown', e => { if (e.repeat || S.state === 'title') return; S.keys[e.code] = 1; const n = e.code.match(/^(?:Digit|Numpad)([1-8])$/); if (n) { S.freq = NOTES[n[1] - 1]; S.want = 1; } if (e.code === 'Space') { S.want = 1; e.preventDefault(); } });
addEventListener('keyup', e => { delete S.keys[e.code]; if (/^(Digit|Numpad)[1-8]$|^Space$/.test(e.code) && !Object.keys(S.keys).some(k => /^(Digit|Numpad)[1-8]$|^Space$/.test(k))) S.want = 0; }); addEventListener('blur', () => { S.keys = {}; S.want = 0; });
const P = new Map(); const view = $('#view');
view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, walk: e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 }); });
view.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (p.walk) { S.move = [Math.max(-1, Math.min(1, (p.x - p.sx) / 55)), Math.max(-1, Math.min(1, (p.y - p.sy) / 55))]; const s = $('#stick'); s.style.cssText = `display:block;left:${p.sx}px;top:${p.sy}px`; s.firstChild.style.transform = `translate(${S.move[0] * 30}px,${S.move[1] * 30}px)`; } else { const k = touch ? .0052 : .0034; S.yaw += dx * k; S.pitch = Math.max(-1.2, Math.min(1.2, S.pitch + dy * k)); } });
for (const k of ['pointerup', 'pointercancel']) view.addEventListener(k, e => { if (P.get(e.pointerId)?.walk) { S.move = [0, 0]; $('#stick').style.display = 'none'; } P.delete(e.pointerId); });
// ---- start
async function start(mic) {
  if (S.state !== 'title') return; S.state = 'play'; document.body.classList.add('play'); const A = S.A = new Sound(); A.C.resume(); for (const t of S.things) { A.place(t.id, t.x, 1.2, t.z); A.calling(t.id, NOTES[t.note]); }
  if (mic) A.mic().then(() => { S.mic = true; document.body.classList.add('mic'); }, () => say('No microphone', 'Hold the line below to hum instead.', 6));
  say('You are eight millimetres tall.', 'This is the skin of a drum. Nobody has played it for thirty years.', 6.5); setTimeout(() => S.found || say('Something is under the sand.', 'Walk towards the light. ' + (S.mic ? 'Hum out loud.' : touch ? 'Hold the line below to hum.' : 'Hold the line below, or keys 1 to 8, to hum.'), 9), 7200);
}
$('#go').onclick = () => start(false); $('#gomic').onclick = () => start(true); S.start = start;
// ---- headset
const ctl = [0, 1].map(i => { const c = renderer.xr.getController(i); c.addEventListener('connected', e => { c.userData.src = e.data; }); c.addEventListener('selectstart', () => { c.userData.sel = 1; }); c.addEventListener('selectend', () => { c.userData.sel = 0; }); const wand = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(.006, .009, .2, 10), new THREE.MeshStandardMaterial({ color: '#7a431f' })); stick.rotation.x = Math.PI / 2; stick.position.z = -.06; const felt = new THREE.Mesh(new THREE.SphereGeometry(.028, 20, 14), new THREE.MeshStandardMaterial({ color: '#f2e6cf', roughness: 1, emissive: '#ff9a3d', emissiveIntensity: 0 })); felt.position.z = -.18; wand.add(stick, felt); c.add(wand); c.userData.felt = felt; rig.add(c); return c; });
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) return; const b = $('#vr'); b.hidden = false; b.onclick = async () => { const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); await renderer.xr.setSession(s); if (S.state === 'title') start(false); }; }).catch(() => { });
renderer.xr.addEventListener('sessionstart', () => { rig.rotation.set(0, S.yaw, 0); cam.rotation.set(0, 0, 0); }); let turned = false;
function headset(dt) {
  S.move = [0, 0]; let hum = 0; for (const c of ctl) { const src = c.userData.src, ax = src?.gamepad?.axes; if (ax) { const x = ax[2] ?? ax[0] ?? 0, y = ax[3] ?? ax[1] ?? 0; if (src.handedness === 'left') S.move = [Math.abs(x) > .15 ? x : 0, Math.abs(y) > .15 ? y : 0]; else { if (Math.abs(x) > .6 && !turned) { S.yaw -= Math.sign(x) * Math.PI / 6; turned = true; } if (Math.abs(x) < .3) turned = false; } } if (c.userData.sel) { hum = 1; const k = Math.min(1, Math.max(0, (c.position.y - .75) / 1)); S.freq = NOTES[Math.round(k * 7)]; } c.userData.felt.material.emissiveIntensity = c.userData.sel ? 1.4 : 0; if (S.loud > .3) src?.gamepad?.hapticActuators?.[0]?.pulse?.(.25 * S.loud, 40); } S.want = hum;
  const head = renderer.xr.getCamera(); const d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); d.y = 0; d.normalize(); pm.visible = pm.userData.on; pm.position.lerp(new THREE.Vector3(cam.position.x + d.x * 2.6, cam.position.y + .62, cam.position.z + d.z * 2.6), Math.min(1, dt * 3)); pm.lookAt(cam.getWorldPosition(new THREE.Vector3()));
}
// ---- one step of the world
let last = 0, sec = 0, acc = 0, driveT = 9, key = '', bob = 0, moved = true, endT = 0; const v = new THREE.Vector3();
function step(dt) {
  sec += dt; const xr = renderer.xr.isPresenting; if (xr) headset(dt); else pm.visible = false; const A = S.A;
  if (S.mic && !xr) { const p = A.listen(); if (p) { let f = p.freq; const w = S.things.filter(t => !t.found && t.d < 13).sort((a, b) => a.d - b.d)[0], o = w ? Math.log2(f / NOTES[w.note]) : .5; if (Math.abs(o - Math.round(o)) < .045) f = NOTES[w.note]; while (f > 372) f /= 2; while (f < 90) f *= 2; S.freq += (f - S.freq) * .5; S.want = p.loud; S.hold = .18; } else { S.hold = (S.hold || 0) - dt; if (S.hold <= 0 && !line.dataset.on && !Object.keys(S.keys).length) S.want = 0; } }
  // walk
  let mx = S.move[0] + (S.keys.KeyD || S.keys.ArrowRight ? 1 : 0) - (S.keys.KeyA || S.keys.ArrowLeft ? 1 : 0), mz = S.move[1] + (S.keys.KeyS || S.keys.ArrowDown ? 1 : 0) - (S.keys.KeyW || S.keys.ArrowUp ? 1 : 0); const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  if (S.state !== 'title' && !S.shot) {
    let yaw = S.yaw; if (xr) { v.set(0, 0, -1).applyQuaternion(cam.quaternion); yaw = S.yaw + Math.atan2(-v.x, -v.z); } const sp = 6.2 * dt * (S.keys.ShiftLeft ? 1.7 : 1), c = Math.cos(yaw), s = Math.sin(yaw); S.x += (mx * c + mz * s) * sp; S.z += (-mx * s + mz * c) * sp; if (ml > .1) bob += dt * 8;
    const d = Math.hypot(S.x, S.z), lim = R - 1.6; if (d > lim) { S.x *= lim / d; S.z *= lim / d; } for (const t of S.things) { const rr = { marble: 2.5, pencil: 1.6, tooth: 1.6 }[t.id]; if (!rr) continue; const dx = S.x - t.x, dz = S.z - t.z, q = Math.hypot(dx, dz); if (q < rr && q > .01) { S.x = t.x + dx / q * rr; S.z = t.z + dz / q * rr; } }
  }
  // hum, and whatever answers
  const auto = S.state === 'end' && S.want < .05; let src, freq = S.freq, own = !auto, want = S.want; let near = null, nd = 99; for (const t of S.things) { const q = Math.hypot(t.x - S.x, t.z - S.z); t.d = q; if (!t.found && q < nd) { nd = q; near = t; } }
  if (auto) { endT += dt; const b = S.bar || 0; freq = NOTES[[1, 4, 2, 6, 5, 7, 3, 0][b]]; want = .62 + .2 * Math.sin(endT * 2.2); src = [{ x: 24 * Math.cos(b * .8), z: 24 * Math.sin(b * .8) }]; } else src = [{ x: S.x, z: S.z }];
  S.loud += (want - S.loud) * Math.min(1, dt * (want > S.loud ? 7 : 3.2)); if (S.loud < .004) S.loud = 0;
  for (const t of S.things) { const hit = !t.found && t === near && t.d < 13 && S.loud > .25 && !auto && Math.abs(Math.log2(freq / NOTES[t.note])) < .045; t.wake = Math.max(0, Math.min(1, t.wake + (hit ? dt * 1.1 : -dt * 1.5))); if (t.wake > .05 && !t.found) src.push({ x: t.x, z: t.z, gain: 2.5 * t.wake }); t.hit = hit; }
  if (S.loud > .02) { driveT += dt; const k = freq.toFixed(1) + src.map(q => q.x.toFixed(1) + q.z.toFixed(1) + (q.gain || 1).toFixed(1)).join(); if (k !== key && driveT > .066) { driveT = 0; key = k; skin.drive(freq, src); S.fresh = true; } sand.setShake(skin.amp, Math.min(1, S.loud * 1.15)); acc += dt; let n = 0; while (acc > 1 / 60 && n < 3) { sand.hop(12); sand.slide(2); acc -= 1 / 60; n++; } if (n === 3) acc = 0; world.refresh(S.fresh); S.fresh = false; moved = true; } else if (moved) { sand.slide(3); world.refresh(false); if (++S.calm > 40) { moved = false; S.calm = 0; } } if (S.loud > .02) S.calm = 0;
  // the things themselves
  for (const t of S.things) {
    const deep = sand.mean(t.x, t.z, t.r); t.bare += ((deep < .2 ? 1 : 0) - t.bare) * Math.min(1, dt * 3); if (!t.found && t.hit && t.wake > .9 && deep < .16) find(t);
    if (t.found) t.age += dt; const up = t.found ? (S.state === 'end' ? HIGH[t.id] + 1.6 + Math.sin(sec * 1.6 + t.x) * .6 : (HIGH[t.id]) * Math.max(0, Math.sin(Math.min(1, t.age / 9) * Math.PI)) ** .6) : 0; t.lift += (up - t.lift) * Math.min(1, dt * 1.6); const i = Math.min(N - 1, ((t.z + R) / DX) | 0) * N + Math.min(N - 1, ((t.x + R) / DX) | 0), w = (skin.re[i] * Math.cos(world.u.uT.value) - skin.im[i] * Math.sin(world.u.uT.value)) * S.loud; t.g.position.y = t.lift + w * .3; { const k = Math.min(1, t.lift / (HIGH[t.id] * .8)), face = Math.atan2(S.x - t.x, S.z - t.z) + .35 * Math.sin(sec * .7) + (t.id === 'pencil' ? .3 : 0); let dy = face - t.base; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); t.g.rotation.y = t.base + dy * k; t.g.rotation.x = k * ({ marble: .3, tooth: .2, pencil: .25 }[t.id] ?? 1.0); }
    t.g.rotation.z = t.wake * .05 * Math.sin(sec * 40) * (t.found ? 0 : 1);
    const a = t.beam.material.uniforms.a, target = t.found ? (S.state === 'end' ? .35 : t.age < 8 ? .5 : .05) : (t.id === 'marble' || S.found ? .26 : .1) + t.wake * .5 + (t === near && t.d < 13 ? .06 : 0); a.value += (target - a.value) * Math.min(1, dt * 2); if (A && !t.found) A.level(t.id, S.state === 'title' ? 0 : t.d < 26 ? .5 * (1 - S.loud * .5) : .1);
  }
  // eyes
  const warm = S.state === 'end' ? Math.min(1, (S.warm = (S.warm || 0) + dt * .2)) : 0; world.sun.intensity = 4.4 + warm * 1.2; world.hemi.intensity = .95 + warm * .5;
  const gy = sand.at(S.x, S.z); S.gy = (S.gy ?? gy) + (gy - (S.gy ?? gy)) * Math.min(1, dt * 7);
  if (S.shot) { cam.position.set(...S.shot.p); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); cam.lookAt(...S.shot.l); cam.fov = S.shot.fov || 60; cam.updateProjectionMatrix(); }
  else if (S.state === 'title') { const a = 2.02 + .16 * Math.sin(sec * .12); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); const px = Math.cos(a) * 33, pz = Math.sin(a) * 33; cam.position.set(px, Math.max(3.4, sand.at(px, pz) + 2), pz); cam.lookAt(-px * .2, 5.2, -pz * .2); }
  else if (xr) { rig.position.set(S.x, S.gy, S.z); rig.rotation.set(0, S.yaw, 0); }
  else { rig.position.set(S.x, S.gy + 1.7 + (ml > .1 ? Math.sin(bob) * .045 : 0) + S.loud * .03 * Math.sin(sec * 60), S.z); rig.rotation.set(0, S.yaw, 0); cam.position.set(0, 0, 0); cam.rotation.set(S.pitch, 0, 0); if (cam.fov !== S.fov) { cam.fov = S.fov; cam.updateProjectionMatrix(); } }
  // when the song plays, rise above the drum for a while, then come back down
  if (S.state === 'end' && !xr && !S.shot) { if (ml > .1 && endT > 3) S.down = true; const up = S.down ? 0 : Math.min(1, Math.max(0, (endT - 1.5) / 7)) * Math.min(1, Math.max(0, (34 - endT) / 7)); S.up = (S.up || 0) + (up - (S.up || 0)) * Math.min(1, dt * 2); const k = S.up * S.up * (3 - 2 * S.up); if (k > .001) { const t = endT * .06, h = cam.aspect < 1 ? 1.5 : 1, to = v.set(Math.sin(t) * 30 * h, 60 * h, Math.cos(t) * 30 * h); rig.updateMatrixWorld(); const p0 = rig.position.clone(), q0 = rig.quaternion.clone().multiply(cam.quaternion), m = new THREE.Matrix4().lookAt(to, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)), q1 = new THREE.Quaternion().setFromRotationMatrix(m); rig.position.lerpVectors(p0, to, k); rig.quaternion.copy(q0).slerp(q1, k); cam.rotation.set(0, 0, 0); } }
  if (A) { A.hum(freq, S.loud, own && !S.mic); cam.updateMatrixWorld(); A.ear(cam); S.bar = A.tick(); }
  world.frame(sec, dt, S.loud, renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
  // the line
  if (S.state !== 'title') { const m = $('#me'); m.style.left = toX(freq) * 100 + '%'; m.style.opacity = S.loud > .05 ? 1 : .35; m.style.transform = `translate(-50%,-50%) scale(${1 + S.loud * .7})`; if (near && nd < 15) near.seen += dt; dots.forEach((d, i) => { const h = near && nd < 15 && near.note === i; d.classList.toggle('hear', !!h); d.classList.toggle('hit', !!(h && near.hit)); d.classList.toggle('got', S.things.some(t => t.found && t.note === i)); }); }
}
function find(t) {
  t.found = true; t.age = 0; S.found++; S.A?.wake(t.id); say(...LINES[t.id], 8); navigator.vibrate?.(60); $('#count').textContent = S.found + ' of 7';
  if (S.found === 7) setTimeout(() => { S.state = 'end'; endT = 0; S.A?.finale(); document.body.classList.add('end'); say('That is the song.', 'Nobody wrote it down. It was in here.', 14); }, 8500);
}
S.find = find; S.step = step;
function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); cam.aspect = w / h; S.fov = cam.fov = h > w ? 78 : 66; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
renderer.setAnimationLoop(ms => { const dt = Math.min(.05, Math.max(.001, (ms - last) / 1000)); last = ms; step(dt); renderer.render(scene, cam); S.frames = (S.frames || 0) + 1; }); document.body.classList.add('ready');
