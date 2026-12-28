import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// Every model here is written as code: no downloaded models, no scans, no image generator.
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const rng = (s => () => (s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296));
const std = o => new THREE.MeshStandardMaterial(o), phy = o => new THREE.MeshPhysicalMaterial(o);
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
const warp = (g, f) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };

function marble() {
  const g = new THREE.Group(), R = 1.6;
  const ribbons = [['#ff5a36', 0], ['#ffd166', 2.1], ['#1fb5c9', 4.2]];
  for (const [col, ph] of ribbons) {
    const b = new THREE.PlaneGeometry(1, 2.5, 6, 60); warp(b, v => { const k = v.y / 1.25, w = Math.sqrt(Math.max(0, 1 - k * k)) * .55, a = ph + v.y * 1.9, r = .28 + w * .8 * (v.x + .5); v.x = Math.cos(a) * r; v.z = Math.sin(a) * r; });
    const m = mesh(b, std({ color: col, side: 2, roughness: .35, emissive: col, emissiveIntensity: .16 })); m.castShadow = false; m.position.y = R; m.rotation.set(.5, 0, .35); g.add(m);
  }
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), phy({ color: '#000', roughness: .02, clearcoat: 1, clearcoatRoughness: 0, ior: 1.9, envMapIntensity: 2.6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glass.castShadow = true; glass.position.y = R; glass.renderOrder = 3; g.add(glass);
  const back = new THREE.Mesh(new THREE.SphereGeometry(R * .985, 48, 32), new THREE.MeshBasicMaterial({ color: '#0f4a45', side: THREE.BackSide, transparent: true, opacity: .3, depthWrite: false })); back.position.y = R; back.renderOrder = 1; g.add(back);
  for (let i = 0, r = rng(4); i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.03 + r() * .05, 10, 8), phy({ color: '#fff', transparent: true, opacity: .6, roughness: 0 })); b.position.set((r() - .5) * 1.8, R + (r() - .5) * 1.8, (r() - .5) * 1.8); g.add(b); }
  return g;
}
function button() {
  const s = new THREE.Shape(); s.absarc(0, 0, 1.7, 0, Math.PI * 2); for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = Math.PI / 4 + i * Math.PI / 2; h.absarc(Math.cos(a) * .47, Math.sin(a) * .47, .21, 0, Math.PI * 2, true); s.holes.push(h); }
  const e = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 5, curveSegments: 64 }); e.rotateX(-Math.PI / 2); e.translate(0, .1, 0);
  const pearl = phy({ color: '#fff0dc', roughness: .24, metalness: 0, iridescence: .45, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 620, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.5 });
  pearl.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat w=sin(vL.x*3.1+sin(vL.z*2.3)*1.7+sin(vL.x*1.1-vL.z*3.7)*1.3);diffuseColor.rgb*=mix(vec3(.80,.86,.93),vec3(1.08,.98,.96),w*.5+.5);'); };
  const g = new THREE.Group(); g.add(mesh(e, pearl));
  const rim = mesh(new THREE.TorusGeometry(1.32, .13, 14, 80), pearl); rim.rotation.x = Math.PI / 2; rim.position.y = .4; g.add(rim);
  const c = new THREE.CatmullRomCurve3([[-.33, .1, -.33], [-.33, .5, -.33], [0, .62, 0], [.33, .5, .33], [.33, .15, .33]].map(p => new THREE.Vector3(...p)));
  const thread = std({ color: '#a5243d', roughness: .9 });
  for (const o of [0, .09]) { const t = mesh(new THREE.TubeGeometry(c, 30, .055, 8), thread); t.position.set(o, 0, -o); g.add(t); }
  const tail = new THREE.CatmullRomCurve3([[.33, .5, .33], [.9, .62, .9], [1.7, .5, .8], [2.4, .12, 1.3], [3.1, .07, .9], [3.6, .07, 1.5]].map(p => new THREE.Vector3(...p))); g.add(mesh(new THREE.TubeGeometry(tail, 60, .055, 8), thread));
  return g;
}
function ring() {
  const g = new THREE.Group(), gold = std({ color: '#f0b64a', metalness: 1, roughness: .2, envMapIntensity: 1.7 });
  const band = new THREE.TorusGeometry(1.65, .2, 24, 120); warp(band, v => { v.z *= 1.35; }); const b = mesh(band, gold); b.rotation.x = Math.PI / 2; b.position.y = .3; g.add(b);
  for (let i = 0; i < 40; i++) { const a = .4 + i / 39 * (Math.PI * 2 - .8), d = mesh(new THREE.SphereGeometry(.055, 10, 8), gold); d.position.set(Math.cos(a) * 1.84, .3, Math.sin(a) * 1.84); g.add(d); }
  const top = new THREE.Group(); top.position.set(1.9, .3, 0); top.rotation.z = -Math.PI / 2; g.add(top);
  const cup = mesh(new THREE.CylinderGeometry(.42, .2, .3, 8), gold); cup.position.y = .1; top.add(cup);
  const gem = new THREE.LatheGeometry([[0, 0], [.42, .38], [.42, .44], [.25, .6], [0, .6]].map(p => new THREE.Vector2(...p)), 8).toNonIndexed(); gem.computeVertexNormals();
  const stone = mesh(gem, phy({ color: '#d81e3f', roughness: .02, metalness: .1, clearcoat: 1, envMapIntensity: 3, emissive: '#7a0018', emissiveIntensity: .5, flatShading: true })); stone.position.y = .12; top.add(stone);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, p = mesh(new THREE.CapsuleGeometry(.045, .5, 4, 8), gold); p.position.set(Math.cos(a) * .4, .4, Math.sin(a) * .4); p.rotation.set(Math.sin(a) * -.2, 0, Math.cos(a) * .2); top.add(p); }
  return g;
}
function key() {
  const g = new THREE.Group(), iron = std({ color: '#8d7a63', metalness: .95, roughness: .38, envMapIntensity: 1.5 }), inner = new THREE.Group(); inner.position.y = .42; g.add(inner);
  const cyl = (r1, r2, l, x) => { const m = mesh(new THREE.CylinderGeometry(r1, r2, l, 28), iron); m.rotation.z = Math.PI / 2; m.position.x = x; inner.add(m); };
  cyl(.3, .3, 6.2, .6); cyl(.46, .46, .22, -2.3); cyl(.4, .4, .14, -2.02); cyl(.46, .46, .2, 1.9); cyl(.36, .36, .5, 3.7);
  for (const [x, z, r] of [[-3.55, 0, .0], [-4.1, 0, .72], [-3.2, .82, .66], [-3.2, -.82, .66]]) if (r) { const t = mesh(new THREE.TorusGeometry(r, .2, 16, 48), iron); t.rotation.x = Math.PI / 2; t.position.set(x, 0, z); inner.add(t); }
  const s = new THREE.Shape([[0, 0], [1.5, 0], [1.5, 1.5], [1.1, 1.5], [1.1, .95], [.85, .95], [.85, 1.5], [.35, 1.5], [.35, 1.1], [0, 1.1]].map(p => new THREE.Vector2(...p)));
  const bit = new THREE.ExtrudeGeometry(s, { depth: .26, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 2 }); bit.rotateX(Math.PI / 2); const b = mesh(bit, iron); b.position.set(2.05, .13, .2); inner.add(b);
  return g;
}
function tooth() {
  const g = new THREE.Group(), enamel = phy({ color: '#fdf6e8', roughness: .22, clearcoat: .8, clearcoatRoughness: .12, sheen: .4, sheenColor: new THREE.Color('#ffd9c0'), envMapIntensity: 1.2 }), root = phy({ color: '#ecd2a4', roughness: .5, clearcoat: .2 }), t = new THREE.Group();
  const crown = new THREE.SphereGeometry(1, 96, 64), box = (c, e) => Math.sign(c) * Math.abs(c) ** e;
  warp(crown, v => { const r = Math.hypot(v.x, v.z) || 1e-6, ca = v.x / r, sa = v.z / r, e = .72, y = v.y; let x = box(ca, e) * r, z = box(sa, e) * r; if (y > 0) { let top = .52 * y ** .55; const cusp = Math.exp(-((Math.abs(x) - .47) ** 2 + (Math.abs(z) - .44) ** 2) * 11), cross = Math.exp(-x * x * 60) + Math.exp(-z * z * 60); top += (.24 * cusp - .10 * Math.min(1, cross)) * Math.min(1, y * 2.2); v.y = top; } else { const k = -y; v.y = -.72 * k; const w = 1 - .2 * k * k; x *= w; z *= w; } v.x = x * .82; v.z = z * .72; });
  t.add(mesh(crown, enamel));
  for (const [x, z, lean] of [[-.36, .2, .22], [.36, .2, -.22], [0, -.3, 0]]) { const c = new THREE.LatheGeometry([[0, -1.02], [.07, -1], [.15, -.88], [.23, -.55], [.32, -.15], [.36, .15], [0, .2]].map(q => new THREE.Vector2(...q)), 28), m = mesh(c, root); m.position.set(x, -.5, z); m.rotation.z = lean * -.7; m.rotation.x = z < 0 ? .16 : -.1; t.add(m); }
  t.position.y = .78; t.rotation.set(.2, .5, 1.25); g.add(t); return g;
}
function coin() {
  const draw = (c, w, h) => { const o = w / 2; c.fillStyle = '#777'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ddd'; c.lineWidth = 14; c.beginPath(); c.arc(o, o, o - 24, 0, 7); c.stroke(); c.fillStyle = '#ddd'; for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832; c.beginPath(); c.arc(o + Math.cos(a) * (o - 56), o + Math.sin(a) * (o - 56), 6, 0, 7); c.fill(); }
    c.beginPath(); c.arc(o + 26, o - 50, 100, 0, 7); c.fill(); c.fillStyle = '#777'; c.beginPath(); c.arc(o + 66, o - 74, 88, 0, 7); c.fill();
    c.fillStyle = c.strokeStyle = '#ddd'; c.lineWidth = 7; for (const d of [-1, 1]) { c.save(); c.translate(o, o + 160); c.scale(d, 1); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(150, -20, 176, -190); c.stroke(); for (let i = 0; i < 9; i++) { const k = i / 8, x = 40 + 134 * Math.sin(k * 1.45), y = -8 - 185 * k * k; for (const s of [-1, 1]) { c.save(); c.translate(x, y); c.rotate(-.3 - k * 1.1 + s * .6); c.beginPath(); c.ellipse(17, s * 6, 20, 8, 0, 0, 7); c.fill(); c.restore(); } } c.restore(); } };
  const bump = canvas(1024, 1024, (c, w, h) => { c.scale(2, 2); draw(c, 512, 512); }); bump.colorSpace = THREE.NoColorSpace;
  const face = std({ color: '#d9a65a', metalness: 1, roughness: .34, bumpMap: bump, bumpScale: 9, envMapIntensity: 1.6 }), side = std({ color: '#c08d47', metalness: 1, roughness: .4 });
  const body = new THREE.CylinderGeometry(2.4, 2.4, .32, 960, 1, true); { const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .007 * Math.sin(a * 120); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } body.computeVertexNormals(); }
  const g = new THREE.Group(), t = new THREE.Group(); t.position.y = .2; t.rotation.z = .035; t.add(mesh(body, side)); for (const s of [1, -1]) { const f = mesh(new THREE.CircleGeometry(2.4, 96), face); f.rotation.x = -s * Math.PI / 2; f.position.y = s * .16; t.add(f); } g.add(t); return g;
}
function pencil() {
  const g = new THREE.Group(), b = new THREE.Group(); b.position.y = .72; b.rotation.x = Math.PI / 6; g.add(b);
  const r = rng(9), dents = Array.from({ length: 12 }, () => [-1.2 - r() * 1.7, r() * 6.28]);
  const body = new THREE.CylinderGeometry(.74, .74, 5.4, 6, 70); body.rotateZ(Math.PI / 2); const nb = body.toNonIndexed(); warp(nb, v => { for (const [x, a] of dents) { const d = Math.hypot(v.x - x, (Math.atan2(v.z, v.y) - a) * .7); const k = 1 - .16 * Math.exp(-d * d * 22); v.y *= k; v.z *= k; } });
  b.add(mesh(nb, phy({ color: '#1f6f5c', roughness: .4, clearcoat: .5, clearcoatRoughness: .3, flatShading: true })));
  const wood = canvas(512, 256, (c, w, h) => { c.fillStyle = '#d9a873'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(120,70,30,${.05 + r() * .16})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const x = r() * w; c.moveTo(x, 0); c.lineTo(x + r() * 20 - 10, h); c.stroke(); } });
  const cone = mesh(new THREE.CylinderGeometry(.16, .72, 1.9, 40), std({ map: wood, roughness: .8 })); cone.rotation.z = -Math.PI / 2; cone.position.x = 3.62; b.add(cone);
  const lead = mesh(new THREE.ConeGeometry(.165, .5, 24), std({ color: '#26262b', roughness: .35, metalness: .4 })); lead.rotation.z = -Math.PI / 2; lead.position.x = 4.8; b.add(lead);
  const brass = std({ color: '#caa15a', metalness: 1, roughness: .32 }), fer = [0, .16, .32, .48, .64, .8].map((x, i) => { const c = new THREE.CylinderGeometry(i % 2 ? .77 : .7, i % 2 ? .7 : .77, .16, 40); c.rotateZ(Math.PI / 2); c.translate(-2.78 - x, 0, 0); return c; }); b.add(mesh(mergeGeometries(fer), brass));
  const rub = new THREE.CapsuleGeometry(.66, .35, 10, 30); rub.rotateZ(Math.PI / 2); warp(rub, v => { if (v.x < -.3) v.x += .25 * (v.y + .5); }); const e = mesh(rub, std({ color: '#d9858a', roughness: .95 })); e.position.x = -3.85; b.add(e);
  return g;
}
export const build = { marble, button, ring, key, tooth, coin, pencil };
