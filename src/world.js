import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { R, N, DX } from './phys.js';
import { rng } from './things.js';

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float dots(vec2 p,float r){vec2 i=floor(p),f=fract(p)-.5;vec2 o=(vec2(h21(i),h21(i+17.3))-.5)*.5;float q=r*(.55+.9*h21(i+5.1));vec2 d=f-o;return step(dot(d,d),q*q);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

// ---- what is painted on the skin, under the sand
function skinPaint(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = rng(21), o = size / 2, S = o; g.translate(o, o);
  const bg = g.createRadialGradient(0, 0, 0, 0, 0, S); bg.addColorStop(0, '#e2c08e'); bg.addColorStop(.6, '#d9b27c'); bg.addColorStop(1, '#a8794a'); g.fillStyle = bg; g.fillRect(-S, -S, size, size);
  for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * S, q = 10 + r() * 90; g.fillStyle = r() < .5 ? 'rgba(120,70,30,.035)' : 'rgba(255,240,210,.04)'; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, q, q * (.3 + r() * .7), r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(120,64,34,.16)'; for (let i = 0; i < 26; i++) { let a = r() * 6.28, x = Math.cos(a) * S, y = Math.sin(a) * S, w = 5; a += Math.PI + (r() - .5); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 40; k++) { a += (r() - .5) * .5; x += Math.cos(a) * S * .03; y += Math.sin(a) * S * .03; g.lineTo(x, y); } g.lineWidth = w * r() + 1; g.stroke(); }
  const ink = '#27406b', red = '#a53426', ochre = '#c77a1e', green = '#33664f', U = S / 40, ring = (d, w, col) => { g.strokeStyle = col; g.lineWidth = w * U; g.beginPath(); g.arc(0, 0, d * U, 0, 7); g.stroke(); };
  const around = (n, d, f, off = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i + off) / n * Math.PI * 2); g.translate(d * U, 0); g.scale(U, U); f(i); g.restore(); } };
  const petal = (l, w, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .3, w, l * .8, w * .8, l, 0); g.bezierCurveTo(l * .8, -w * .8, l * .3, -w, 0, 0); g.fill(); };
  // sun at the centre
  around(24, 3.2, i => petal(i % 2 ? 3.4 : 2.4, .55, i % 2 ? red : ochre)); g.fillStyle = red; g.beginPath(); g.arc(0, 0, 2.7 * U, 0, 7); g.fill(); g.fillStyle = '#e2c08e'; g.beginPath(); g.arc(0, 0, 2.1 * U, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(0, 0, 1.2 * U, 0, 7); g.fill();
  ring(7.4, .28, ink); ring(8, .12, ink); around(48, 8.7, () => { g.fillStyle = ink; g.beginPath(); g.arc(0, 0, .22, 0, 7); g.fill(); });
  // swallows flying round
  const bird = () => { g.rotate(Math.PI / 2); g.fillStyle = ink; g.beginPath(); g.moveTo(2.6, 0); g.quadraticCurveTo(1.2, .7, -.4, .42); g.quadraticCurveTo(-.9, 2.4, -2.6, 3.4); g.quadraticCurveTo(-1.9, 1.6, -1.5, .3); g.lineTo(-3.8, .95); g.lineTo(-2.6, 0); g.lineTo(-3.8, -.95); g.lineTo(-1.5, -.3); g.quadraticCurveTo(-1.9, -1.6, -2.6, -3.4); g.quadraticCurveTo(-.9, -2.4, -.4, -.42); g.quadraticCurveTo(1.2, -.7, 2.6, 0); g.fill(); g.fillStyle = red; g.beginPath(); g.ellipse(1.5, 0, .55, .3, 0, 0, 7); g.fill(); };
  around(8, 13.6, bird); ring(18.6, .14, red); ring(19.2, .4, red);
  // vine with leaves and flowers
  g.strokeStyle = green; g.lineWidth = .28 * U; g.beginPath(); for (let i = 0; i <= 720; i++) { const a = i / 720 * 6.2832, d = (23.2 + 1.7 * Math.sin(a * 16)) * U; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } g.stroke();
  around(32, 23.2, i => { const s = i % 2 ? 1 : -1; g.save(); g.translate(s * -.9, 0); for (const q of [-.7, 0, .7]) { g.save(); g.rotate(q + (s > 0 ? Math.PI : 0) * 0 + (s > 0 ? 3.14 : 0)); petal(1.7, .34, green); g.restore(); } g.restore(); g.save(); g.translate(s * 1.25, 0); for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * 1.047); petal(1.05, .36, i % 4 < 2 ? red : ochre); g.restore(); } g.fillStyle = ink; g.beginPath(); g.arc(0, 0, .3, 0, 7); g.fill(); g.restore(); }, .5);
  ring(27.4, .4, ink); ring(28.1, .14, ink);
  around(60, 28.8, i => petal(3.6, .95, i % 3 === 0 ? red : i % 3 === 1 ? ink : ochre)); ring(33.2, .16, red);
  around(120, 34.4, i => { g.fillStyle = i % 2 ? ink : red; g.beginPath(); g.moveTo(-.7, -.7); g.lineTo(.9, 0); g.lineTo(-.7, .7); g.fill(); }); ring(35.7, .5, ink);
  g.globalCompositeOperation = 'destination-out'; g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 2600; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * S, q = r() * r() * 11; g.fillStyle = 'rgba(217,178,124,.5)'; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, q, q * r(), r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}

// ---- the room far away, out of focus, as an ant would see it. Places are given as compass angle and height in degrees.
export const LAMP = [141, 30];
function roomTexture(low) {
  const w = low ? 2048 : 3072, h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h; const layer = () => { const l = document.createElement('canvas'); l.width = w; l.height = h; return l.getContext('2d'); }, out = c.getContext('2d'), r = rng(5), D = w / 360, X = a => (a / 360 + .5) * w, Y = e => (.5 - e / 180) * h; let g = layer(); const settle = blur => { out.filter = `blur(${blur * D}px)`; for (const o of [-w, w, 0]) out.drawImage(g.canvas, o, 0); out.filter = 'none'; g.canvas.width = 1; g = layer(); };
  const wrap = f => { for (const o of [-w, 0, w]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  const glow = (a, e, R0, col) => wrap(() => { const x = X(a), y = Y(e), q = g.createRadialGradient(x, y, 0, x, y, R0 * D); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - R0 * D, y - R0 * D, 2 * R0 * D, 2 * R0 * D); });
  const box = (a0, e1, a1, e0, col) => { g.fillStyle = col; g.fillRect(X(a0), Y(e1), X(a1) - X(a0), Y(e0) - Y(e1)); };
  const wall = g.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, '#2a1a22'); wall.addColorStop(.25, '#472a2b'); wall.addColorStop(.46, '#6b4034'); wall.addColorStop(.5, '#4a2a22'); wall.addColorStop(.56, '#2a1613'); wall.addColorStop(.75, '#4b2a1c'); wall.addColorStop(1, '#6a3f29'); g.fillStyle = wall; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 360; i += 9) { g.fillStyle = 'rgba(255,190,130,.05)'; g.fillRect(X(i - 180), Y(70), 4 * D, Y(4) - Y(70)); }
  glow(LAMP[0], LAMP[1], 100, 'rgba(255,160,80,.62)'); glow(-48, 38, 60, 'rgba(120,150,235,.4)');
  // window, moon, cat
  box(-72, 62, -24, 14, '#2c1a1c'); const nt = g.createLinearGradient(0, Y(60), 0, Y(17)); nt.addColorStop(0, '#2b3f7d'); nt.addColorStop(1, '#8f9fd0'); g.fillStyle = nt; g.fillRect(X(-70), Y(60), 44 * D, 43 * D);
  g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(X(-37), Y(48), 4.4 * D, 0, 7); g.fill(); g.fillStyle = '#2f3c69'; g.beginPath(); g.moveTo(X(-70), Y(17)); for (let a = -70; a <= -26; a += 1) g.lineTo(X(a), Y(23 + 2.4 * Math.sin(a * .5) + 1.6 * Math.sin(a * 1.3))); g.lineTo(X(-26), Y(17)); g.fill(); for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(255,214,140,.9)'; g.beginPath(); g.arc(X(-69 + r() * 42), Y(18 + r() * 5), .36 * D, 0, 7); g.fill(); }
  box(-49, 61, -47, 16, '#3a2322'); box(-71, 40, -25, 38.4, '#3a2322'); box(-75, 17.4, -21, 14.6, '#7a4a35');
  g.fillStyle = '#120a10'; const cx = X(-59), cy = Y(17.4), k = D; g.beginPath(); g.ellipse(cx, cy - 4.6 * k, 3.5 * k, 5 * k, 0, 0, 7); g.fill(); g.beginPath(); g.arc(cx - .4 * k, cy - 11.2 * k, 2.7 * k, 0, 7); g.fill(); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(cx + (q * 2.5 - .4) * k, cy - 12 * k); g.lineTo(cx + (q * 2 - .4) * k, cy - 15.6 * k); g.lineTo(cx + (q * .3 - .4) * k, cy - 13.2 * k); g.fill(); } g.strokeStyle = '#120a10'; g.lineWidth = 1.3 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + 2.6 * k, cy - 1 * k); g.bezierCurveTo(cx + 8 * k, cy - .4 * k, cx + 7 * k, cy + 5 * k, cx + 5 * k, cy + 5.6 * k); g.stroke();
  for (const [a, q] of [[-76, 1], [-20, -1]]) { g.fillStyle = '#8c3a30'; g.beginPath(); g.moveTo(X(a - 6), Y(66)); g.lineTo(X(a + 6 + q * 3), Y(66)); g.quadraticCurveTo(X(a + q * 5), Y(36), X(a + 4), Y(6)); g.lineTo(X(a - 7), Y(6)); g.fill(); }
  // shelf with books and a pot
  for (const e of [16, 29, 42]) { box(24, e, 74, e - 1.4, '#8a5232'); let a = 25; while (a < 71) { const bw = 1 + r() * 1.5, bh = 5.5 + r() * 4.5; if (r() < .13) { a += 3; continue; } box(a, e + bh, a + bw - .15, e, ['#b2473a', '#d39a4a', '#4d7d70', '#66598f', '#e0cba0', '#325a80'][r() * 6 | 0]); a += bw; } }
  // a long-necked lute on the wall
  g.fillStyle = '#a5642f'; g.beginPath(); g.ellipse(X(97), Y(21), 5.4 * D, 6.6 * D, 0, 0, 7); g.fill(); g.fillStyle = '#2b1510'; g.beginPath(); g.arc(X(97), Y(23), 1.6 * D, 0, 7); g.fill(); box(96.1, 56, 97.9, 25, '#5a3018'); box(95, 60, 99, 55, '#5a3018');
  for (const [a, e, pw, ph, col] of [[-150, 36, 13, 17, '#c9a36a'], [-128, 31, 10, 10, '#8fa99a'], [-109, 38, 12, 15, '#c06b4d']]) { box(a - pw / 2, e + ph / 2, a + pw / 2, e - ph / 2, '#2a1512'); box(a - pw / 2 + 1, e + ph / 2 - 1, a + pw / 2 - 1, e - ph / 2 + 1, col); g.fillStyle = 'rgba(40,20,20,.5)'; g.beginPath(); g.ellipse(X(a), Y(e - 1), pw * .22 * D, ph * .3 * D, 0, 0, 7); g.fill(); }
  // the lamp
  wrap(() => { const x = X(LAMP[0]), y = Y(LAMP[1]); g.fillStyle = '#5a2f1c'; g.fillRect(x - .8 * D, y + 7 * D, 1.6 * D, 30 * D); const q = g.createLinearGradient(0, y - 9 * D, 0, y + 8 * D); q.addColorStop(0, '#ffce84'); q.addColorStop(.6, '#fff3cf'); q.addColorStop(1, '#ffd48c'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 7 * D, y - 9 * D); g.lineTo(x + 7 * D, y - 9 * D); g.lineTo(x + 12 * D, y + 8 * D); g.lineTo(x - 12 * D, y + 8 * D); g.fill(); }); glow(LAMP[0], LAMP[1] - 2, 26, 'rgba(255,226,160,.7)');
  // fairy lights, as soft discs
  settle(.5); for (let i = 0; i < 90; i++) { const a = i * 4 - 180, e = 53 - 15 * Math.abs(Math.sin((a + 20) / 180 * Math.PI * 2.5)) , q = (.75 + r() * .5) * D, col = ['#ffcf7a', '#ff9d5c', '#ffe6b0', '#ff7f6b'][i % 4]; g.globalAlpha = .5 + r() * .4; g.fillStyle = col; g.beginPath(); g.arc(X(a), Y(e), q, 0, 7); g.fill(); g.globalAlpha = .7; g.strokeStyle = '#fff2d0'; g.lineWidth = .1 * D; g.stroke(); }
  settle(.12); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

export class World {
  constructor(renderer, scene, skin, sand, low) {
    this.skin = skin; this.sand = sand; this.scene = scene; this.u = { uT: { value: 0 }, uLoud: { value: 0 }, uWarm: { value: 0 } };
    const room = roomTexture(low); scene.background = room; scene.backgroundIntensity = .82;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(room).texture; scene.environmentIntensity = .75; pm.dispose();
    scene.fog = new THREE.FogExp2('#7a4a36', .0055);
    const sun = this.sun = new THREE.DirectionalLight('#ffd2a0', 4.4); this.sunDir = new THREE.Vector3().setFromSphericalCoords(1, (90 - LAMP[1] - 2) * Math.PI / 180, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), (90 - LAMP[0]) * Math.PI / 180); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 10, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; sun.shadow.radius = 5; sun.position.copy(this.sunDir).multiplyScalar(120); scene.add(sun, sun.target);
    this.hemi = new THREE.HemisphereLight('#8f94c8', '#9a5a34', .95); scene.add(this.hemi); const moon = new THREE.DirectionalLight('#8fa8ee', .8); moon.position.set(67, 62, -74); scene.add(moon);
    this.ground(low); this.rim(); this.grains(low ? 16000 : 60000); this.dust();
  }
  wave(shader) { Object.assign(shader.uniforms, this.u); return shader; }
  ground(low) {
    // one grid carries both the skin and the sand; the sand also carries its depth
    const pos = [], idx = [], id = new Int32Array(N * N).fill(-1); let c = 0; const inn = this.sand.inside; this.vert = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = (i + .5) * DX - R, z = (j + .5) * DX - R; if (x * x + z * z < (R + .6) ** 2) { id[k] = c++; pos.push(x, 0, z); this.vert.push(k); } }
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = id[j * N + i], b = id[j * N + i + 1], d = id[(j + 1) * N + i], e = id[(j + 1) * N + i + 1]; if (a >= 0 && b >= 0 && d >= 0 && e >= 0) idx.push(a, d, b, b, d, e); }
    this.src = this.vert.map(k => { if (inn[k]) return k; const x = (k % N + .5) * DX - R, z = (Math.floor(k / N) + .5) * DX - R, r = Math.hypot(x, z); for (let q = R - .4; q > R - 4; q -= .1) { const e = Math.min(N - 1, Math.floor((z / r * q + R) / DX)) * N + Math.min(N - 1, Math.floor((x / r * q + R) / DX)); if (inn[e]) return e; } return k; });
    this.edge = []; this.vert.forEach((k, i) => { if (inn[k]) return; const x = (k % N + .5) * DX - R, z = (Math.floor(k / N) + .5) * DX - R, r = Math.hypot(x, z), px = x / r * (R - 1), pz = z / r * (R - 1), near = []; const ci = Math.floor((px + R) / DX), cj = Math.floor((pz + R) / DX); for (let j = -3; j <= 3; j++) for (let q = -3; q <= 3; q++) { const e = (cj + j) * N + ci + q; if (inn[e] && ((ci + q + .5) * DX - R - px) ** 2 + ((cj + j + .5) * DX - R - pz) ** 2 < 1.1) near.push(e); } this.edge.push([i, near]); });
    const V = c; this.V = V; const xz = new THREE.Float32BufferAttribute(pos, 3), nor = new THREE.BufferAttribute(new Float32Array(V * 3), 3), wv = this.wv = new THREE.BufferAttribute(new Float32Array(V * 2), 2); for (let i = 0; i < V; i++) nor.setY(i, 1);
    const sandGeo = this.sandGeo = new THREE.BufferGeometry(); sandGeo.setIndex(idx); sandGeo.setAttribute('position', xz.clone()); sandGeo.setAttribute('normal', nor.clone()); sandGeo.setAttribute('wv', wv); for (const a of ['position', 'normal']) sandGeo.attributes[a].usage = THREE.DynamicDrawUsage; wv.usage = THREE.DynamicDrawUsage;
    const skinGeo = new THREE.BufferGeometry(); skinGeo.setIndex(idx); skinGeo.setAttribute('position', xz); skinGeo.setAttribute('normal', nor); skinGeo.setAttribute('wv', wv); const uv = new Float32Array(V * 2); for (let i = 0; i < V; i++) { uv[i * 2] = pos[i * 3] / 80 + .5; uv[i * 2 + 1] = .5 - pos[i * 3 + 2] / 80; } skinGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const vs = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wv;uniform float uT,uLoud;varying vec3 vP;varying float vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vW=length(wv)*uLoud;transformed.y+=(wv.x*cos(uT)-wv.y*sin(uT))*uLoud*.22;'); };
    const skinMat = new THREE.MeshPhysicalMaterial({ map: skinPaint(low ? 2048 : 4096), roughness: .62, sheen: .4, sheenColor: new THREE.Color('#ffcf9a') });
    skinMat.onBeforeCompile = q => { this.wave(q); vs(q); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying float vW;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      float gr=vn(vP.xz*9.)*.5+vn(vP.xz*23.)*.5; diffuseColor.rgb*=.86+.2*gr; float st=max(dots(vP.xz*17.,.13),dots(vP.xz*29.+5.,.16)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.55,.29),st*.75);`); };
    this.skinMesh = new THREE.Mesh(skinGeo, skinMat); this.skinMesh.receiveShadow = true; this.skinMesh.position.y = -.03; this.scene.add(this.skinMesh);
    const sandMat = new THREE.MeshStandardMaterial({ color: '#e2ad72', roughness: .95, envMapIntensity: .5 });
    sandMat.onBeforeCompile = q => { this.wave(q); vs(q); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying float vW;uniform float uT;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float gA=vn(vP.xz*47.),gB=vn(vP.xz*5.); float full=.10+.13*gB; if(vP.y<full){ float q=smoothstep(0.,1.,vP.y/full)*.5; if(max(dots(vP.xz*31.,q),max(dots(vP.xz*19.+3.7,q),dots(vP.xz*53.+9.1,q)))<.5) discard; }
      float dist=length(vViewPosition); float big=fbm(vP.xz*.16); diffuseColor.rgb*=mix(vec3(.90,.78,.70),vec3(1.10,1.02,.92),big); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.02,.84,.72),diffuseColor.rgb,smoothstep(.2,1.6,vP.y)); diffuseColor.rgb*=.90+.2*mix(gA,.5,smoothstep(6.,26.,dist));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float calm=1.-smoothstep(.05,.3,vW); vec2 p=vP.xz; float wob=fbm(p*.35)*7.; vec2 e=vec2(.05,0.);
        #define RP(q) (sin((q.x*.75+q.y*.55)*7.5+wob)*.5+.5)*.045*calm+vn((q)*16.)*.018
        float a=RP(p),b=RP((p+e.xy)),c2=RP((p+e.yx)); vec3 bn=vec3(-(b-a)/e.x,0.,-(c2-a)/e.x)*(1.-smoothstep(10.,60.,dist)); normal=normalize(normal+(viewMatrix*vec4(bn,0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `{ vec2 cell=floor(vP.xz*42.); float s=h21(cell+3.); vec3 v=normalize(vViewPosition); float tw=pow(max(0.,sin(s*400.+dot(v,vec3(31.,17.,23.))*3.)),30.); outgoingLight+=vec3(1.,.86,.62)*step(.982,s)*dots(vP.xz*42.,.26)*tw*.9*(1.-smoothstep(3.,16.,dist)); }
      #include <opaque_fragment>`); };
    this.sandMesh = new THREE.Mesh(sandGeo, sandMat); this.sandMesh.receiveShadow = this.sandMesh.castShadow = true; this.sandMesh.frustumCulled = false; this.scene.add(this.sandMesh);
    this.hTex = new THREE.DataTexture(new Float32Array(N * N * 2), N, N, THREE.RGFormat, THREE.FloatType); this.hTex.needsUpdate = true;
  }
  refresh(waveToo) {
    const h = this.sand.h, p = this.sandGeo.attributes.position, n = this.sandGeo.attributes.normal, P = p.array, M = n.array, v = this.src, inn = this.sand.inside, T = this.hTex.image.data, re = this.skin.re, im = this.skin.im, amp = this.skin.amp, W = this.wv.array;
    for (let i = 0; i < v.length; i++) { const k = v[i]; P[i * 3 + 1] = h[k]; const l = inn[k - 1] ? h[k - 1] : h[k], r = inn[k + 1] ? h[k + 1] : h[k], u = inn[k - N] ? h[k - N] : h[k], d = inn[k + N] ? h[k + N] : h[k], x = (l - r) / (2 * DX), z = (u - d) / (2 * DX), q = 1 / Math.sqrt(x * x + z * z + 1); M[i * 3] = x * q; M[i * 3 + 1] = q; M[i * 3 + 2] = z * q; if (waveToo) { W[i * 2] = re[k]; W[i * 2 + 1] = im[k]; } }
    for (const [i, near] of this.edge) { let a = 0; for (const e of near) a += h[e]; P[i * 3 + 1] = a / near.length; }
    p.needsUpdate = n.needsUpdate = true; if (waveToo) this.wv.needsUpdate = true; for (let k = 0; k < N * N; k++) { T[k * 2] = h[k]; T[k * 2 + 1] = amp[k]; } this.hTex.needsUpdate = true;
  }
  rim() {
    const g = this.jingles = []; const H = 11, slots = 8, r = rng(2), wood = document.createElement('canvas'); wood.width = 1024; wood.height = 256; const c = wood.getContext('2d'); c.fillStyle = '#6b3a1d'; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 420; i++) { c.strokeStyle = r() < .5 ? `rgba(40,16,6,${r() * .3})` : `rgba(200,120,60,${r() * .16})`; c.lineWidth = 1 + r() * 3; const y = r() * 256; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(340, y + r() * 26 - 13, 680, y + r() * 26 - 13, 1024, y); c.stroke(); }
    const wt = new THREE.CanvasTexture(wood); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = 1000; wt.repeat.set(.03, .09); wt.anisotropy = 8; const wm = new THREE.MeshPhysicalMaterial({ map: wt, roughness: .42, clearcoat: .35, clearcoatRoughness: .4, side: 2 });
    // hoop: a wall with eight slots for the jingles
    const parts = [], ex = (a0, a1, y0, y1) => { const s = new THREE.Shape(); s.absarc(0, 0, R + 2.6, a0, a1); s.absarc(0, 0, R + .1, a1, a0, true); const e = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 40 }); e.rotateX(-Math.PI / 2); e.translate(0, y0, 0); return e; };
    const A = Math.PI * 2 / slots, half = .115; for (let i = 0; i < slots; i++) { const a = i * A; parts.push(ex(a + half, a + A - half, -1, H)); parts.push(ex(a - half, a + half, -1, 2.6), ex(a - half, a + half, 8.6, H)); }
    const hoop = new THREE.Mesh(mergeGeometries(parts), wm); hoop.castShadow = hoop.receiveShadow = true; this.scene.add(hoop);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R + 1.35, 1.5, 20, 160), wm); lip.rotation.x = Math.PI / 2; lip.position.y = H; lip.castShadow = lip.receiveShadow = true; this.scene.add(lip);
    // inlay and nails
    const inlay = new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: .4 }), brass = new THREE.MeshStandardMaterial({ color: '#d8a548', metalness: 1, roughness: .25, envMapIntensity: 1.6 }), D = [], B = [];
    for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2; for (const y of [1.55, 9.7]) { const o = new THREE.OctahedronGeometry(.42, 0); o.scale(.5, 1, 1.25); o.rotateY(-a); o.translate(Math.cos(a) * (R + .1), y, Math.sin(a) * (R + .1)); D.push(o); } }
    for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, o = new THREE.SphereGeometry(.55, 20, 12); o.scale(.5, 1, 1); o.rotateY(-a); o.translate(Math.cos(a) * (R + .15), .45, Math.sin(a) * (R + .15)); B.push(o); }
    const im = new THREE.Mesh(mergeGeometries(D), inlay), bm = new THREE.Mesh(mergeGeometries(B), brass); im.receiveShadow = bm.receiveShadow = true; this.scene.add(im, bm);
    // jingles: two cupped brass discs on a pin in each slot
    const cup = new THREE.LatheGeometry([[.25, 0], [.3, .5], [.8, .62], [1.25, .3], [1.6, .08], [2.55, .03], [2.62, -.05], [2.55, -.1]].map(p => new THREE.Vector2(...p)), 72), cm = new THREE.MeshStandardMaterial({ color: '#e0ad50', metalness: 1, roughness: .22, side: 2, envMapIntensity: 1.9 });
    for (let i = 0; i < slots; i++) { const a = -i * A, h = new THREE.Group(); h.position.set(Math.cos(a) * (R + 1.35), 5.6, Math.sin(a) * (R + 1.35)); const pin = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, 6.4, 16), cm); h.add(pin); const pair = [1, -1].map(s => { const d = new THREE.Mesh(cup, cm); d.scale.y = s; d.castShadow = true; h.add(d); return d; }); this.scene.add(h); g.push({ pair, ph: i * 1.7, s: 0 }); }
  }
  grains(n) { // grains in the air above the shaking skin
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), r = rng(8), s = new Float32Array(n); for (let i = 0; i < n; i++) { const q = r() * 6.283, d = Math.sqrt(r()) * (R - .5); a[i * 3] = Math.cos(q) * d; a[i * 3 + 1] = r(); a[i * 3 + 2] = Math.sin(q) * d; s[i] = r(); }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...this.u, uH: { value: this.hTex }, uSec: { value: 0 }, uPx: { value: 1 } }, vertexShader: `attribute float seed;uniform sampler2D uH;uniform float uSec,uLoud,uPx;varying float vA;varying float vS;
      void main(){ vec3 p=position; float per=.42+.5*seed; float k=uSec/per+seed*17.; float c=floor(k),t=fract(k); vec2 j=fract(sin(vec2(c+seed*91.,c*1.7+seed*37.))*43758.5)-.5; p.xz+=j*1.6+j.yx*t*1.4; vec2 uv=(p.xz+${R.toFixed(1)})/${(2 * R).toFixed(1)}; vec2 d=texture2D(uH,uv).rg; float a=d.g*uLoud; float hop=a*a*(1.+3.2*position.y); p.y=d.r+.05+4.*t*(1.-t)*hop; vA=smoothstep(.04,.25,a)*smoothstep(.02,.16,d.r)*.95; vS=seed; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uPx*(.05+.05*seed)/-mv.z,1.,9.)*step(.01,vA); if(length(p.xz)>${(R - .3).toFixed(1)})vA=0.; }`,
      fragmentShader: `varying float vA,vS;void main(){ vec2 q=gl_PointCoord-.5; float d=dot(q,q); if(d>.25||vA<.01)discard; gl_FragColor=vec4(mix(vec3(.95,.62,.3),vec3(1.,.86,.6),vS)*(1.15-d*2.),vA); #include <colorspace_fragment>
      }`.replace('#include', '\n#include') });
    this.gr = new THREE.Points(g, m); this.scene.add(this.gr);
  }
  dust() { const n = 700, a = new Float32Array(n * 3), r = rng(77); for (let i = 0; i < n; i++) { a[i * 3] = (r() - .5) * 78; a[i * 3 + 1] = r() * 22 + .5; a[i * 3 + 2] = (r() - .5) * 78; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.du = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.duU = { uSec: { value: 0 }, uPx: { value: 1 } }, vertexShader: `uniform float uSec,uPx;varying float vA;void main(){vec3 p=position;float s=p.x*3.1+p.z;p.x+=sin(uSec*.13+s)*1.6;p.y+=sin(uSec*.17+s*1.7)*1.1;p.z+=cos(uSec*.11+s)*1.6;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vA=.35+.35*sin(uSec*.6+s*9.);gl_PointSize=clamp(uPx*.09/-mv.z,1.,16.);}`, fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.78,.5,1.)*vA*smoothstep(.5,.05,d)*.5;}` })); this.du.frustumCulled = false; this.scene.add(this.du); }
  frame(sec, dt, loud, px) {
    this.u.uT.value += dt * 26; this.u.uLoud.value = loud; const g = this.gr.material.uniforms; g.uSec.value = this.duU.uSec.value = sec; g.uPx.value = this.duU.uPx.value = px;
    for (const j of this.jingles) { j.s += (loud - j.s) * Math.min(1, dt * (loud > j.s ? 9 : 1.6)); const w = j.s; j.pair.forEach((d, i) => { const s = i ? -1 : 1; d.position.y = s * (.12 + w * .5 * Math.abs(Math.sin(sec * 23 + j.ph + i))); d.rotation.x = w * .13 * Math.sin(sec * 31 + j.ph * 3 + i); d.rotation.z = w * .13 * Math.cos(sec * 27 + j.ph + i * 2); }); }
  }
}
