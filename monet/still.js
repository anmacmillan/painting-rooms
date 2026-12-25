/* La Grenouillère as one still view, built of brush strokes standing in 3D.
   Everything is placed from pixel positions in Monet's canvas (1400 x 1058) through a level camera
   whose horizon sits at y = 365, so the scene agrees with the painting's own perspective. */
import * as THREE from 'three';
const Q = new URLSearchParams(location.search), LIVE = Q.has('live');
const [PAL, brush] = await Promise.all([
  fetch('still/palette.json').then(r => r.json()), new THREE.TextureLoader().loadAsync('still/brush.png')]);
brush.generateMipmaps = true; brush.minFilter = THREE.LinearMipmapLinearFilter; brush.anisotropy = 4;

let sd = 20261225; const R = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * R(), G = () => (R() + R() + R() - 1.5) / 1.5, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const F = 1302, HZ = 365, EYE = 2.4, V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (px, py, d) => V((px - 700) / F * d, EYE + (HZ - py) / F * d, -d);          // painting pixel at a distance
const gd = (py, h = 0) => (EYE - h) * F / (py - HZ), on = (px, py, h = 0) => at(px, py, gd(py, h)); // painting pixel on a level
const col = (k, t, j = .12) => PAL[k][Math.round(cl(t + G() * j) * 63)];
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
const vary = (c, a = .05) => { const l = G() * a, w = G() * a * .6; return [c[0] + l + w, c[1] + l, c[2] + l - w]; };

/* ---------- strokes ---------- */
const S = { p: [], d: [], n: [], s: [], c: [] };
// flat: 1 lies on a surface with normal n, 0 faces the viewer
function dab(p, dir, len, wid, c, n = null) { S.p.push(p.x, p.y, p.z); S.d.push(dir.x, dir.y, dir.z, n ? 1 : 0); S.n.push(n ? n.x : 0, n ? n.y : 0, n ? n.z : 1); S.s.push(len, wid, Math.floor(R() * 16), R()); S.c.push(...c); }
const VERT = `attribute vec3 iP,iN,iC; attribute vec4 iD,iS; varying vec2 vUv; varying vec3 vC,vW; varying float vR; uniform float uT;
void main(){ vec4 vp=viewMatrix*vec4(iP,1.); vec3 dv=normalize((viewMatrix*vec4(iD.xyz,0.)).xyz); vec2 q=position.xy; vec3 ac;
 if(iD.w<.5){ dv=normalize(vec3(dv.xy,0.)+vec3(1e-4,0.,0.)); ac=vec3(-dv.y,dv.x,0.);} else ac=normalize(cross((viewMatrix*vec4(iN,0.)).xyz,dv));
 vp.xyz+=dv*q.x*iS.x+ac*q.y*iS.y; vC=iC; vR=iS.w; vW=iP; vUv=(vec2(mod(iS.z,4.),floor(iS.z/4.))+.02+.96*(q+.5))/4.; gl_Position=projectionMatrix*vp; }`;
const FRAG = `uniform sampler2D tB; uniform float uClip; varying vec2 vUv; varying vec3 vC,vW; varying float vR;
void main(){ if(vW.y<uClip) discard; vec3 b=texture2D(tB,vUv).rgb; if(b.g<.5) discard;
 vec3 c=vC*(.90+.17*b.r)+(b.b-.5)*vec3(.10,.075,.03)+(b.r-.5)*vec3(.02,.03,.05); gl_FragColor=vec4(c,b.r*.8+.1+.1*vR); }`;
const U = { tB: { value: brush }, uClip: { value: -99 }, uT: { value: 0 } };
const quad = new THREE.PlaneGeometry(1, 1);
function strokesMesh(S, mat) { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
  const A = (n, a, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k));
  A('iP', S.p, 3); A('iD', S.d, 4); A('iN', S.n, 3); A('iS', S.s, 4); A('iC', S.c, 3); g.instanceCount = S.p.length / 3;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; }
/* underpainting: plain dark forms so no stroke leaves a hole */
const scene = new THREE.Scene();
function under(tris, c) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap(v => [v.x, v.y, v.z]), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, uniforms: { ...U, c: { value: new THREE.Vector3(...c) } },
    vertexShader: 'varying vec3 vW; void main(){vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 c; uniform float uClip; varying vec3 vW; void main(){ if(vW.y<uClip) discard; gl_FragColor=vec4(c,.25);}' })); m.frustumCulled = false; scene.add(m); }
const quadT = (a, b, c, d) => [a, b, c, a, c, d];
/* cover a four-cornered surface (a-b along, a-d up) with strokes */
function surf(a, b, c, d, n, len, wid, pick, { along = 0, wob = .12, base = null, lift = .02 } = {}) {
  if (base) under(quadT(a, b, c, d), base);
  for (let i = 0; i < n; i++) { const u = R(), v = R(), p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v), nr = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    if (nr.dot(V(0, EYE, 0).sub(p)) < 0) nr.negate();
    const e = b.clone().sub(a).normalize(), f = d.clone().sub(a).normalize(), w = along ? f.clone().addScaledVector(e, G() * wob) : e.clone().addScaledVector(f, G() * wob);
    dab(p.addScaledVector(nr, lift * R()), w.normalize(), len * rr(.6, 1.3), wid * rr(.7, 1.3), pick(u, v), nr); } }
/* a line of overlapping strokes */
function line(a, b, wid, k, t, n = 0) { const L = a.distanceTo(b); n ||= Math.ceil(L / wid / 1.1); const d = b.clone().sub(a).normalize();
  for (let i = 0; i < n; i++) dab(a.clone().lerp(b, (i + R()) / n).add(V(G() * wid * .2, G() * wid * .2, .02 * R())), d.clone().add(V(G() * .08, G() * .08, 0)), wid * rr(2, 3.4), wid * rr(.7, 1.1), typeof k === 'string' ? col(k, t) : vary(k, .06)); }
const SUN = V(-.45, .8, .4).normalize();

/* ---------- sky ---------- */
under(quadT(at(-900, 420, 420), at(2300, 420, 420), at(2300, -1500, 420), at(-900, -1500, 420)), [.70, .74, .74]);
for (let i = 0; i < 5200; i++) { const x = rr(-800, 2200), y = 400 - 1800 * R() ** 1.3, n = Math.sin(x * .006 + y * .011) + Math.sin(x * .013 - y * .02 + 2);
  const c = vary(col('sky', .45 + n * .22, .2), .02); dab(at(x, y, 418 - 6 * R()), V(1, .25 + G() * .5, 0), rr(16, 34), rr(4, 9), y < -200 ? c.map((v, i) => v * [.80, .9, 1.02][i]) : c); }

/* ---------- far bank ---------- */
const TOP = [[-900, 250], [-250, 270], [80, 285], [180, 235], [250, 205], [330, 190], [410, 215], [480, 178], [545, 205], [590, 215], [660, 170], [760, 150], [900, 108], [1080, 65], [1220, 40], [1370, 15], [1700, -20], [2300, 0]];
const topAt = x => { for (let i = 1; i < TOP.length; i++) if (x < TOP[i][0]) { const [a, b] = [TOP[i - 1], TOP[i]]; return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return 0; };
{ const t = []; for (let x = -900; x < 2300; x += 20) t.push(...quadT(at(x, 378, 134), at(x + 20, 378, 134), at(x + 20, topAt(x + 20) + 22, 134), at(x, topAt(x) + 22, 134))); under(t, [.42, .41, .17]); }
for (let row = 0; row < 6; row++) for (let x = -880 + row * 23; x < 2250; x += rr(40, 88)) {
  const d = 132 - row * 4.4, tp = topAt(x), low = row > 4, y0 = low ? rr(322, 350) : mix(tp + 34, 318, row / 4.4) + G() * 24, r = rr(38, 78) * (low ? .55 : 1), key = low ? 'bush' : 'bank', tilt = rr(-.6, .6), tone = G() * .24, green = Math.max(0, G() + .15) * .5, big = rr(.75, 1.35);
  for (let i = 0, n = Math.round(r * 1.75 / big); i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()), nx = Math.cos(a) * q, ny = Math.sin(a) * q, nz = Math.sqrt(1 - q * q);
    const l = nx * -.5 + ny * .8 + nz * .12, lit = cl(.46 + .55 * l + tone); let c = vary(col(key, lit, .14), .03);
    if (l < -.12 && R() < .62) { const k = rr(.18, .55); c = [mix(c[0], .27, k), mix(c[1], .33, k), mix(c[2], .17, k)]; }
    c = [c[0] * (1 - .20 * green), c[1] * (1 - .03 * green), c[2] * (1 + .25 * green)]; const u = R() < .16 ? .5 : 1;
    dab(at(x + nx * r, y0 - ny * r * .95, d - nz * 3), V(nx * .7 + tilt + G() * .5, .6 + G() * .7, 0), rr(1.5, 3.6) * big * u, rr(.6, 1.5) * big * u, c); } }
for (let i = 0; i < 260; i++) { const x = 760 + 1300 * R(); dab(at(x, rr(topAt(x) + 40, 345), 108.6), V(1, G(), 0), rr(.7, 1.6), rr(.4, .8), vary([.24, .30, .20], .05)); }
for (let i = 0; i < 46; i++) { const x = rr(-300, 1000), y = rr(topAt(x) + 25, 330); if (R() < .5) dab(at(x, y, 109), V(.1 * G(), 1, 0), rr(1.2, 2.6), .5, vary(col('bush', .97), .04)); }
for (const [x, y, h] of [[172, 318, 62], [228, 300, 60], [302, 290, 58], [124, 335, 40], [885, 215, 62], [548, 205, 40]]) for (let i = 0; i < 9; i++) dab(at(x + G() * 11, y + G() * h * .6, 108.5), V(G() * .5, 1, 0), rr(1.2, 2.4), rr(.6, 1.1), vary(col('sky', .7), .03));
for (let i = 0; i < 900; i++) { const x = rr(-880, 2250); dab(at(x, rr(360, 385), 107), V(1, G() * .06, 0), rr(1.6, 4), rr(.3, .6), vary(col('shore', R(), .2), .03)); }

/* ---------- islet ---------- */
const IC = V((628 - 700) / F * 18, .45, -18.4), IRX = 3.75, IRZ = 4.7, isl = (a, q = 1, h = .45) => V(IC.x + Math.cos(a) * IRX * q, h, IC.z + Math.sin(a) * IRZ * q);
{ const t = [], s = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832; t.push(IC, isl(a), isl(b)); s.push(...quadT(isl(a), isl(b), isl(b, .95, -.05), isl(a, .95, -.05))); } under(t, [.42, .36, .32]); under(t.map(v => v.clone().setY(.39)), [.10, .11, .085]); under(s, [.14, .13, .09]); }
for (let i = 0; i < 1500; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * .97, p = isl(a, q, .46 + .015 * R()); dab(p, V(1, 0, G() * .35), rr(.3, .65), rr(.12, .24), col('deck', .55 + .2 * Math.sin(a) + G() * .1, .25), V(0, 1, 0)); }
for (let i = 0; i < 620; i++) { const a = rr(-.15, 3.3), v = R(), p = isl(a, 1.01 - v * .05, .45 - v * .42); dab(p, V(-Math.sin(a) * IRX, 0, Math.cos(a) * IRZ), rr(.35, .7), rr(.07, .13), v < .28 ? vary(col('deck', .6), .04) : col('hullIslet', .75 - v * .7)); }

/* ---------- foliage helper: leaf dabs in clumps ---------- */
function clump(c, rad, n, key, len, wid, droop = 0, light = .45) { for (let i = 0; i < n; i++) { const a = R() * 6.283, b = Math.acos(2 * R() - 1), q = Math.cbrt(rr(.25, 1)), o = V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
    const lit = light + .34 * o.dot(SUN) + G() * .18, dir = V(o.x * .7 + G() * .6, o.y * .4 + G() * .5 - droop, 0);
    dab(c.clone().add(o.multiplyScalar(q).multiply(rad)), dir, len * (R() < .3 ? .55 : rr(.7, 1.5)), wid * rr(.6, 1.5), vary(R() < .05 ? [.36, .45, .42] : col(key, lit, .16), .03)); } }

/* ---------- the tree on the islet ---------- */
{ const T = 18.2, tr = [[642, 432], [641, 370], [634, 290], [622, 215], [612, 150], [606, 80], [612, 0], [620, -90]].map(p => at(p[0], p[1], T));
  for (let i = 0; i < tr.length - 1; i++) { const w = mix(.3, .12, i / 7); for (const [o, t] of [[-.09, .75], [.0, .4], [.09, .12]]) line(tr[i].clone().add(V(o * w / .3, 0, .03 - Math.abs(o))), tr[i + 1].clone().add(V(o * w / .3, 0, 0)), w * .55, t > .6 ? hex(0x7d7350) : t > .2 ? hex(0x4c4735) : hex(0x2b2c25), 0, 6); }
  const br = (a, b, w) => line(at(...a, T), at(...b, T), w, 'canopy', .12);
  br([622, 215], [700, 110], .09); br([700, 110], [810, 60], .06); br([612, 160], [540, 95], .08); br([540, 95], [450, 60], .05); br([608, 110], [660, 20], .07); br([606, 80], [560, -10], .06);
  for (const [x, y, rx, ry, n] of [[470, 40, 62, 34, 210], [520, 90, 60, 36, 230], [560, 30, 70, 44, 260], [585, 140, 50, 30, 150], [640, 60, 70, 48, 280], [690, 120, 52, 30, 170], [730, 45, 80, 42, 290], [770, 100, 58, 26, 170], [830, 50, 62, 34, 210], [860, 90, 34, 14, 50], [650, 185, 30, 20, 50], [600, -60, 190, 60, 600], [760, -60, 150, 60, 420], [470, -50, 120, 50, 330], [620, -170, 220, 70, 650]])
    clump(at(x, y, T), V(rx / F * T, ry / F * T, 1.3), n, 'canopy', .30, .13, .25, .42); }

/* ---------- near leaves, top left ---------- */
for (const [x, y, rx, ry, n, d] of [[60, 60, 60, 60, 150, 7.6], [55, 170, 34, 60, 95, 7.4], [70, 260, 30, 50, 75, 7.4], [50, 340, 32, 44, 70, 7.3], [55, 415, 26, 36, 45, 7.3], [160, 70, 48, 50, 110, 7.8], [185, 150, 38, 40, 75, 7.7], [205, 215, 26, 36, 42, 7.7], [300, 50, 55, 34, 90, 8], [330, 110, 48, 34, 75, 8], [365, 155, 28, 22, 28, 8], [230, 20, 90, 30, 110, 8], [-60, 120, 90, 130, 330, 7.2], [-150, 260, 90, 170, 360, 7], [-90, 400, 60, 90, 150, 7.1], [-230, 420, 80, 150, 260, 6.9], [100, -60, 260, 60, 500, 7.8]])
  clump(at(x, y, d), V(rx / F * d, ry / F * d, .5), n, 'leaves', .155, .068, .55, .4);
for (const [a, b] of [[[-40, -40], [55, 380]], [[120, -40], [205, 220]], [[230, -30], [370, 150]], [[-240, -20], [-120, 420]]]) line(at(...a, 7.7), at(...b, 7.5), .03, 'leaves', .08);

/* ---------- the floating café ---------- */
{ const W0 = 12.25, W1 = 4.6, X = d => 3.34 + (12.25 - d) * .195, w = (d, h, o = 0) => V(X(d) + o, h, -d), hT = 2.58, hB = 1.12, BK = 4.2;
  under(quadT(w(W0, -.05, .22), w(W1, -.05, .22), w(W1, hB, 0), w(W0, hB, 0)), [.09, .11, .10]); // hull
  surf(w(W0, 0, .2), w(W1, 0, .2), w(W1, hB, 0), w(W0, hB, 0), 900, .5, .1, (u, v) => col('hull', .12 + .5 * v * v, .16));
  surf(w(W0, hB), w(W1, hB), w(W1, hT), w(W0, hT), 1700, .42, .085, (u, v) => { const b = Math.floor(u * 46) % 2; return vary(col('wall', .52 + b * .16 + .14 * v, .2), .02); }, { along: 1, wob: .07, base: [.36, .37, .35] });
  for (let i = 0; i < 24; i++) { const d = mix(W0, W1, i / 24); line(w(d, hB + .05, -.012), w(d, hT - .08, -.012), .018, 'hull', .22, 3); }
  line(w(W0, hB, -.03), w(W1, hB, -.03), .07, 'hull', .05); line(w(W0, hT, -.04), w(W1, hT, -.04), .1, 'wall', .95); line(w(W0, hT - .1, -.05), w(W1, hT - .1, -.05), .05, 'hull', .15);
  under(quadT(V(X(W0), -.05, -W0), V(X(W0) + BK, -.05, -W0), V(X(W0) + BK, hT, -W0), V(X(W0), hT, -W0)), [.2, .22, .2]);
  under(quadT(w(W0, hB, .02), w(W1, hB, .02), w(W1, hB, BK), w(W0, hB, BK)), [.2, .16, .12]);
  // far rail, posts, eaves, roof
  line(w(W0, hT, BK), w(W1, hT, BK), .1, 'hull', .3); line(V(X(W0), hT, -W0), V(X(W0) + BK, hT, -W0), .1, 'wall', .7);
  for (const d of [12.1, 10.9, 9.7, 8.5, 7.5, 6.6, 5.7]) for (const [o, t] of [[0, .22], [.05, .75]]) line(w(d, hT, o - .02), w(d, 3.9, o - .02), .075, t > .5 ? hex(0x5e4336) : hex(0x2a2320), 0, 9);
  const eH = 3.82, rH = 4.62, e0 = W0 + .9, O = -.55; 
  under(quadT(w(e0, eH, O), w(W1 - 1, eH, O), w(W1 - 1, rH, .32), w(e0 - .5, rH, .32)), [.36, .40, .43]); under(quadT(w(e0, eH, O), w(W1 - 1, eH, O), w(W1 - 1, eH, BK + .5), w(e0, eH, BK + .5)), [.17, .14, .11]);
  under([w(e0, eH, O), w(e0 - .5, rH, .32), w(e0, eH, BK + .5)], [.3, .33, .34]);
  surf(w(e0, eH, O), w(W1 - 1, eH, O), w(W1 - 1, rH, .32), w(e0 - .5, rH, .32), 1300, .6, .15, (u, v) => vary(col('roof', .62, .25), .02), { along: 1, wob: .2 });
  for (let i = 0; i < 9; i++) { const d = e0 - .5 - i * 1.05; line(w(d, eH + .1, O - .02), w(d - .35, rH + .02, .3), .11, 'hull', .12, 9); }
  for (let i = 0; i < 260; i++) { const d = mix(e0, W1 - 1, R()); dab(w(d, eH + G() * .05, O - .03), V(.195, 0, 1), .5, .09, vary(R() < .7 ? hex(0x7a4630) : hex(0x4a3026), .07)); }
  for (let i = 0; i < 300; i++) { const d = mix(e0, W1 - 1, R()); dab(w(d, eH - .16 - R() * .08, O), V(.1 * G(), 1, 0), .24, .11, vary(hex(R() < .3 ? 0x5b4a35 : 0x2b2a22), .05)); }
  for (let i = 0; i < 20; i++) dab(w(e0 + .02, eH + i * .025, O - .06), V(G() * .5, 1, 0), .2, .1, hex(0x5c3a2a));
  // LOCATION CANOTS
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 256; const g = cv.getContext('2d'); g.font = 'bold 205px Didot, Georgia, serif'; g.textBaseline = 'middle'; g.fillText('LOCATION  CANOTS', 20, 132, 2010);
  const px = g.getImageData(0, 0, 2048, 256).data; for (let y = 4; y < 256; y += 13) for (let x = 4; x < 2048; x += 9) if (px[(y * 2048 + x) * 4 + 3] > 120) { const d = mix(11.9, 6.6, x / 2048); dab(w(d, 2.36 - y / 256 * .5, -.035), V(0, 1, 0), .085, .036, vary([.16, .19, .19], .06), V(-1, 0, .1).normalize()); }
  // towels over the rail, and the drinkers
  for (let i = 0; i < 90; i++) { const d = rr(9.1, 9.85), v = R(); dab(w(d, hT + .06 - v * .72 * (d > 9.55 ? 1 : .8), -.08), V(G() * .2, 1, 0), rr(.18, .34), .085, vary(R() < .75 ? [.80, .80, .75] : [.55, .62, .67], .04)); }
  [[11.4, 0xb3aea0, 0xa8785a, 0xb59a6a], [10.35, 0xa9c2cc, 0x9c6a4e, 0x1d1b1c], [9.2, 0xd6d6cc, 0xa06c50, 0x24201e], [8.55, 0x2b5376, 0x8f5d44, 0x2a231e], [7.75, 0x232c2c, 0x9a6a50, 0x1c1c1c], [6.8, 0xc9c4b6, 0xa8785a, 0x6b4a2c], [6.1, 0x39463a, 0x9a6a50, 0x20201e]].forEach(([d, c, f, h], i) => { const o = w(d, 0, .45 + .2 * (i % 2)), hd = 3.12 + .07 * G();
    for (let j = 0; j < 46; j++) { const v = R(); dab(V(o.x + G() * .3 * (.55 + v * .5), 2.93 - v * .55, o.z + .05 * R()), V(G() * .5, 1, 0), rr(.14, .26), .085, vary(hex(c), .1)); }
    for (let j = 0; j < 16; j++) dab(V(o.x + G() * .08, hd - .02 + G() * .12, o.z + .08), V(G(), 1, 0), .12, .07, vary(hex(f), .07)); for (let j = 0; j < 9; j++) dab(V(o.x + .03 + G() * .1, hd + .1 + G() * .06, o.z + .1), V(1, G() * .6, 0), .15, .07, vary(hex(h), .04)); }); }

/* ---------- gangways ---------- */
function plank(a, b, w, posts, k = 'deck') { surf(a, b, b.clone().add(V(0, 0, -w)), a.clone().add(V(0, 0, -w)), Math.ceil(a.distanceTo(b) * 46), .5, .1, () => col(k, .55, .3), { base: [.25, .27, .24], wob: .03 });
  line(a.clone().add(V(0, -.05, .02)), b.clone().add(V(0, -.05, .02)), .11, 'hullIslet', .12); for (const t of posts) { const p = a.clone().lerp(b, t); line(V(p.x, p.y, p.z + .04), V(p.x, -.1, p.z + .04), .13, 'hull', .12, 8); } }
plank(at(-330, 618, 10.2), at(358, 536, 14.9), .5, [.18, .47, .67, .72, .97]); plank(at(872, 462, 19), at(1090, 466, 19), .6, [.2]);
line(at(905, 455, 15.4), at(908, 585, 15.4), .2, 'hull', .1, 14);

/* ---------- people, a few strokes each ---------- */
function person(px, py, H, o) { const d = o.d || gd(py, .45), f = at(px, py, d), k = H / F * d / 1.72, P = (x, y, z = 0) => V(f.x + x * k, f.y + y * k, f.z + z * k);
  // a limb or mass: strokes laid along it, width going from w0 to w1; light falls from the left
  const st = (n, x0, y0, x1, y1, w0, w1, c, l = .24, wd = .1, z = 0) => { for (let i = 0; i < n; i++) { const t = (i + R()) / n, e = rr(-1, 1), w = Math.max(0, mix(w0, w1, t) - wd * .4), q = e < -.35 && R() < .7 ? (o.lit && c !== o.c2 ? o.lit : c) : c, b = vary(hex(q), .05), m = e > .45 ? .74 : e < -.3 ? 1.1 : .95;
      dab(P(mix(x0, x1, t) + e * w, mix(y0, y1, t), z + .05 * R() + .09 * (1 - e * e)), V(x1 - x0 + e * (w1 - w0) + G() * .1, y1 - y0 + 1e-3, 0), l * k * rr(.6, 1.25), wd * k * rr(.75, 1.25), b.map(v => v * m)); } };
  const { c, c2 = c, face = 0xa06f55, hair = 0x2a211c, hat, turn = .03, lean = 0 } = o, sl = o.sleeve || c, y = o.sit ? .93 : 1.55, X = lean + (o.sit ? 0 : 0);
  if (o.sit) { st(44, 0, .28, o.sit * .52, .12, .17, .1, c2, .3, .12); st(16, o.sit * .3, .3, o.sit * .5, .04, .06, .05, c2, .2, .08, .08); st(46, 0, .22, X, .8, .19, .15, c, .24, .11); st(16, X - .12, .72, o.sit * .3, .34, .05, .04, sl, .2, .08, .12); }
  else if (o.skirt) { st(70, .02, .95, .07, .04, .13, .33, c2, .34, .12); st(26, .1, .95, .26, .5, .09, .13, c2, .24, .12, -.02); st(44, X, 1.4, 0, .9, .15, .11, c, .24, .1); }
  else if (o.suit) { st(18, -.07, .42, -.08, .0, .05, .035, sl, .2, .07); st(18, .08, .42, .1, .0, .05, .035, sl, .2, .07); st(60, X, 1.38, .01, .4, .16, .19, c, .28, .12); }
  else { st(26, -.075, .85, -.08, .02, .085, .06, c2, .3, .1); st(26, .08, .85, .1, .02, .085, .06, c2, .3, .1); st(58, X, 1.42, 0, o.coat || .74, .17, .2, c, .28, .115); st(6, .02, .03, .08, .02, .1, .1, 0x1f1b18, .16, .06); }
  if (!o.sit) { const [ax, ay] = o.arm || [.2, .82]; st(14, X - .16, 1.32, -ax, 1.06, .04, .035, sl, .18, .08, .1); st(12, -ax, 1.06, -ax + .1, ay, .035, .03, sl, .16, .07, .12); st(14, X + .16, 1.32, .2, 1.05, .04, .035, sl, .18, .08, .06); st(10, .2, 1.05, .13, .8, .035, .03, sl, .16, .07, .1); }
  st(5, X, y - .13, X, y - .08, .035, .035, face, .1, .07, .05); st(14, X + turn, y - .06, X + turn, y + .08, .062, .066, face, .13, .075, .1); st(14, X - turn, y + .02, X - turn, y + .14, .075, .07, hair, .13, .07, .125);
  if (o.beard) st(6, X + turn, y - .08, X + turn, y - .03, .04, .05, hair, .1, .06, .16);
  if (hat === 'top') { st(14, X, y + .16, X, y + .3, .075, .08, 0x1b1d20, .15, .08, .15); for (let i = 0; i < 4; i++) dab(P(X, y + .13, .2), V(1, .05, 0), .27 * k, .04 * k, vary([.1, .11, .12], .02)); }
  else if (hat) { for (let i = 0; i < 6; i++) dab(P(X + G() * .03, y + .115 + G() * .012, .19), V(1, G() * .15, 0), .27 * k, .05 * k, vary(hex(hat), .05)); st(8, X, y + .13, X, y + .2, .065, .055, hat, .13, .07, .16); } }
person(455, 506, 146, { c: 0x1d2a26, c2: 0x20302a, suit: 1, lean: -.02, hair: 0x8a7b58, lit: 0x3a4d44, sleeve: 0x9a6f58 });
person(521, 492, 142, { c: 0x1c2825, c2: 0x20302b, suit: 1, lean: .04, hair: 0x7e6f55, lit: 0x35463f, arm: [.24, 1.0], sleeve: 0x96705c });
person(745, 498, 158, { c: 0x2b2623, c2: 0x1f2322, skirt: 1, bustle: .1, hat: 0x6b4a33, lit: 0x57443a, lean: -.03 });
person(788, 486, 140, { c: 0x1d2628, c2: 0x2c3230, hat: 'top', lit: 0x344449, lean: .02, beard: 1 });
person(822, 515, 168, { c: 0x2a4034, c2: 0xc9cabf, hat: 0x3a3026, lit: 0x476450 });
person(852, 512, 158, { c: 0x2c4136, c2: 0xbfc4bd, hair: 0x2c2a20, lit: 0x4a6552 });
person(883, 506, 150, { c: 0xd3d3c8, c2: 0xb9c2c4, sit: -1, lit: 0xeceadd, hair: 0x4a3828, hat: 0xc8b98e });
person(628, 512, 150, { c: 0x3f79a6, c2: 0x8d8b7c, sit: -1.05, lean: -.1, lit: 0x6aa0c4, hat: 0xa58a55 });
person(690, 512, 176, { c: 0xa87f70, c2: 0x23292b, sit: 1, lean: .02, lit: 0xc79d86, hat: 0x2d3c49 });
person(566, 520, 120, { c: 0xb9b8a8, c2: 0x8f9a94, sit: -.8, lit: 0xdcd9c8 });
person(935, 456, 160, { d: 18.9, c: 0x22384e, c2: 0xb3ada0, coat: .62, hat: 'top', lit: 0x36587a });
for (let i = 0; i < 40; i++) dab(on(rr(738, 782), 0, 0).set(0, 0, 0).copy(at(rr(738, 780), rr(468, 500), 16.6)), V(1, G() * .4, 0), .2, .1, vary(hex(0x7f7fa6), .06));
for (let i = 0; i < 60; i++) dab(at(rr(600, 676), rr(494, 522), 15.6), V(1, G() * .5, 0), .22, .1, vary(hex(R() < .6 ? 0x3c5a38 : 0x6d7f4c), .06));
for (const [x, y, c, s] of [[120, 512, 0x3a3f38, 1], [203, 518, 0x22333c, 1.1], [243, 512, 0x253642, 1], [292, 498, 0xb07a5c, 1.1], [374, 486, 0xb67f60, 1.25], [180, 415, 0x3b4a48, .7], [322, 402, 0x4a4a40, .6], [60, 470, 0x9a725c, .8]]) { const p = on(x, y), z = gd(y) / 1302; for (let i = 0; i < 34; i++) { const v = R(); dab(V(p.x + G() * 12 * z * s * (v < .6 ? 1 : .45), v * 40 * z * s, p.z), V(G() * .5, 1, 0), 15 * z * s, 7 * z * s, vary(hex(v > .85 ? 0x3a2a20 : v > .62 ? 0xa87358 : c), .07)); } }

/* ---------- rowing boats ---------- */
function boat(bow, stern, B, H, rim, k = 0) { const ax = stern.clone().sub(bow), L = ax.length(); ax.normalize(); const sd = V(-ax.z, 0, ax.x), N = 26;
  const prof = t => Math.pow(Math.sin(Math.min(1, t * 1.35 + .02) * 1.5708), .8) * (t > .75 ? 1 - .35 * (t - .75) / .25 : 1), pt = (t, s, v) => bow.clone().addScaledVector(ax, t * L + (1 - v) * .22 * (1 - t)).addScaledVector(sd, s * B / 2 * prof(t) * mix(.66, 1, v)).setY(mix(-.06, H * (1 + .38 * (1 - t) ** 3), v));
  const T = [], I = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = i / N, b = (i + 1) / N; T.push(...quadT(pt(a, s, 0), pt(b, s, 0), pt(b, s, 1), pt(a, s, 1))); } under(T, [.10, .15, .13]);
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, f = p => p.setY(.07); I.push(...quadT(f(pt(a, -.9, .4)), f(pt(b, -.9, .4)), f(pt(b, .9, .4)), f(pt(a, .9, .4)))); } under(I, [.16, .17, .13]);
  for (let i = 0; i < 1500; i++) { const t = R(), s = R() < .5 ? -1 : 1, v = R(), p = pt(t, s, v), e = pt(Math.min(1, t + .03), s, v).sub(pt(Math.max(0, t - .03), s, v)).normalize(), nr = e.clone().cross(pt(t, s, 1).sub(pt(t, s, 0))).normalize(); if (nr.dot(V(0, EYE, 0).sub(p)) < 0) nr.negate(); const out = nr.dot(sd) * s > 0; dab(p.addScaledVector(nr, .012), e, rr(.16, .36), rr(.035, .07), out ? vary(col('boat', .25 + .45 * v + k, .2), .03) : vary(col('boatIn', .3 + .45 * v + k, .25), .03), nr); }
  for (let i = 0; i < 900; i++) { const t = rr(.01, 1), p = pt(t, rr(-.98, .98), .4).setY(.085); dab(p, ax, rr(.16, .34), rr(.04, .08), vary(col('boatIn', .32 + k, .3), .03), V(0, 1, 0)); }
  for (const t of [.3, .56, .82]) { const a = pt(t, -.95, .74), b = pt(t, .95, .74), o = ax.clone().multiplyScalar(.2); surf(a, b, b.clone().add(o), a.clone().add(o), 60, .3, .06, () => vary([.34 + k, .43 + k, .41 + k], .06), { base: [.3, .36, .34], wob: .08 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const t = (i + R()) / 90, p = pt(t, s, 1), e = pt(Math.min(1, t + .03), s, 1).sub(pt(Math.max(0, t - .03), s, 1)); dab(p.clone().add(V(0, .015, 0)), e, .24, .055, vary(col('boat', .85 + k, .14), .03), V(0, 1, 0)); if (rim) dab(pt(t, s * 1.02, .88).addScaledVector(sd, s * .02).add(V(0, .004, .006)), e, rr(.18, .4), .022 + .014 * R(), vary(hex(R() < .35 ? 0x5d4a3a : rim), .07), sd.clone().multiplyScalar(s).add(V(0, .5, 0)).normalize()); } }
boat(on(438, 800, .42), on(-190, 1010, .3), 1.12, .36, 0x9a5a3c); boat(on(738, 872, .4), on(560, 1330, .3), .98, .33, 0, -.04); boat(on(1200, 640, .4), on(1560, 860, .3), .78, .34, 0xa85a40, -.1);
boat(on(-150, 700, .4), on(-420, 790, .3), 1, .34, 0x7a4a38);
scene.add(strokesMesh(S, new THREE.ShaderMaterial({ side: 2, uniforms: U, vertexShader: VERT, fragmentShader: FRAG })));

/* ---------- water: long dabs that each carry a piece of the reflection ---------- */
const refl = new THREE.WebGLRenderTarget(1600, 1600, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const RP = new THREE.Matrix4(), W = { ...U, tR: { value: refl.texture }, uRP: { value: RP } };
const WAVE = `uniform sampler2D tR; uniform mat4 uRP; uniform float uT;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float slope(vec3 w,float d){ vec2 p=w.xz; float s=0.; float l=clamp(d*.055,.32,6.);
 s+=sin(p.y/l*3.2+4.2*ns(p*vec2(.55,.9)/l)+uT*1.1); s+=.75*sin(p.y/l*5.6+p.x/l*.7+3.4*ns(p*vec2(.8,1.2)/l+7.)-uT*1.4); return s/1.75; }
float loz(vec3 w,float d){ float l=.05+.0135*d; vec2 p=vec2(w.x/l,-log(l)/.0135); p.x+=1.3*ns(p*.35)+uT*.12; p.y+=.9*ns(p*vec2(.3,.2)+9.)-uT*.10;
 float a=ns(p*vec2(.42,.74)),b=ns(p*vec2(.21,.30)+31.); return clamp((a*.78+b*.22-.5)*2.5+.5,0.,1.); }
vec3 water(vec3 w,float s,float rnd,float lod){ vec4 q=uRP*vec4(w.x,0.,w.z,1.); vec2 u=q.xy/q.w*.5+.5; float d=-w.z, z=loz(w,d)+(rnd-.5)*.10;
 float amp=mix(.045,.012,smoothstep(12.,60.,d)); u.y-=(z-.4)*amp*1.5; u.x+=(z-.5)*.010;
 vec3 r=textureLod(tR,clamp(u,.003,.997),lod).rgb; float L=dot(r,vec3(.3,.59,.11)), near=smoothstep(26.,4.5,d), sky=smoothstep(.0,.12,r.b-r.r*.86);
 vec3 c=mix(r,r*vec3(.77,.90,.985),near*sky);
 vec3 dk=mix(vec3(.085,.135,.13),vec3(.20,.31,.35),step(.52,rnd)), md=mix(vec3(.30,.45,.55),vec3(.42,.58,.67),rnd), lt=mix(vec3(.60,.73,.78),vec3(.86,.87,.80),step(.55,rnd));
 float br=smoothstep(.34,.56,L), on=smoothstep(110.,45.,d);
 float dark=smoothstep(.31,.25,z)*br, light=smoothstep(.76,.82,z)*(1.-br);
 c=mix(c,md,br*sky*smoothstep(.50,.42,z)*.75*on); c=mix(c,mix(dk,r*.42,(1.-sky)*.6),dark*.93*on);
 c=mix(c,mix(c*.8,lt,.88),light*on*.85); c=mix(c,lt,br*sky*smoothstep(.66,.74,z)*.7);
 c=mix(c,mix(vec3(.09,.13,.115),c,.62),(1.-br)*(1.-light));
 float far=smoothstep(26.,60.,d); vec3 blue=rnd<.45?vec3(.27,.46,.62):rnd<.72?vec3(.70,.75,.74):vec3(.50,.62,.66); return mix(c,blue,far*.8*step(.2,h21(vec2(rnd,floor(d))))); }`;
{ const g = new THREE.PlaneGeometry(400, 125).rotateX(-1.5708).translate(0, 0, -63.5); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: W, vertexShader: 'varying vec3 vW; void main(){vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vW; ${WAVE} void main(){ float s=slope(vW,-vW.z); gl_FragColor=vec4(water(vW,s,.5,2.)*.93,.3);}` })); m.name = 'water'; m.frustumCulled = false; scene.add(m);
  const K = { p: [], d: [], n: [], s: [], c: [] };
  for (let i = 0; i < 34000; i++) { const py = 379 + 720 * R() ** 1.25, px = rr(-330, 1730), z = py - HZ, d = gd(py), big = R() < .12 ? 1.6 : 1, L = (7 + z * .072) * rr(.5, 1.6) * big, w = (3 + z * .025) * rr(.65, 1.35) * (big > 1 ? 1.2 : 1);
    const p = at(px, py, d); K.p.push(p.x, .004 + .02 * R() * d / 60, p.z); K.d.push(1, G() * .09, 0, 0); K.n.push(0, 1, 0); K.s.push(L / F * d, w / F * d, [0, 1, 3, 5, 7, 9, 11, 13, 15][Math.floor(R() * 9)], R()); K.c.push(R(), R(), R()); }
  const wm = strokesMesh(K, new THREE.ShaderMaterial({ side: 2, uniforms: W, vertexShader: VERT.replace('void main(){', WAVE.replace('uniform float uT;', '') + 'void main(){').replace('vC=iC;', 'float sl=slope(iP,-iP.z)+(iC.x-.5)*.35; vC=water(iP,sl,iC.y,1.5)*(.95+.1*iC.z);').replace('uniform float uT;', 'uniform float uT;'), fragmentShader: FRAG })); wm.name = 'water'; scene.add(wm); }

/* ---------- camera, reflection, varnish ---------- */
const ren = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false, powerPreference: 'high-performance' }); ren.outputColorSpace = THREE.LinearSRGBColorSpace; ren.setClearColor(0xb0babc, .4);
const cam = new THREE.PerspectiveCamera(), rcam = new THREE.PerspectiveCamera(); let rt;
const post = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, r: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D t; uniform vec2 r; varying vec2 u; float h(vec2 p){return texture2D(t,p).a;}
  void main(){ vec2 e=1./r; vec3 c=texture2D(t,u).rgb; float hx=h(u+vec2(e.x,0.))-h(u-vec2(e.x,0.)),hy=h(u+vec2(0.,e.y))-h(u-vec2(0.,e.y));
  vec2 px=u*r; float lit=clamp(-hx*.55+hy*.75,-.5,.5); float L=dot(c,vec3(.3,.59,.11)); c+=lit*(.05+.10*L); c+=(sin(px.x*2.1)*sin(px.y*2.1))*.010;
  c=mix(vec3(L),c,1.06); c=(c-.5)*1.05+.5; vec2 q=u-.5; c*=1.-.32*dot(q,q); gl_FragColor=vec4(c,1.);}` });
const ps = new THREE.Scene(); ps.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post)); ps.children[0].frustumCulled = false;
const proj = (c, x0, x1, yT, yB) => { const n = .3, k = n / F; c.projectionMatrix.makePerspective((x0 - 700) * k, (x1 - 700) * k, (HZ - yT) * k, (HZ - yB) * k, n, 900); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); };
let mx = 0, my = 0, need = 1; const flip = new THREE.Matrix4().makeScale(1, -1, 1);
function size() { const w = innerWidth, h = innerHeight, s = 2; ren.setPixelRatio(s); ren.setSize(w, h, false); rt?.dispose(); rt = new THREE.WebGLRenderTarget(w * s, h * s, { samples: 0, minFilter: THREE.LinearFilter }); post.uniforms.t.value = rt.texture; post.uniforms.r.value.set(w * s, h * s); need = 1; }
function draw() { const H = 1000, Wd = H * innerWidth / innerHeight, cx = Q.has('canvas') ? 700 : 712; cam.matrixAutoUpdate = rcam.matrixAutoUpdate = false;
  cam.matrixWorld.makeTranslation(mx * .9, EYE + my * .3, 0); cam.matrix.copy(cam.matrixWorld); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); proj(cam, cx - Wd / 2, cx + Wd / 2, 28, 1028); cam.matrixWorldAutoUpdate = false;
  rcam.matrixWorldAutoUpdate = false; rcam.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flip); rcam.matrixWorld.copy(rcam.matrixWorldInverse).invert(); proj(rcam, -500, 1900, 345, 1900);
  RP.multiplyMatrices(rcam.projectionMatrix, cam.matrixWorldInverse);
  const wat = scene.children.filter(o => o.name === 'water'); wat.forEach(o => o.visible = false); U.uClip.value = 0; ren.setRenderTarget(refl); ren.clear(); ren.render(scene, rcam);
  wat.forEach(o => o.visible = true); U.uClip.value = -99; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, cam); ren.setRenderTarget(null); ren.render(ps, cam); }
addEventListener('resize', size); addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; need = 1; });
size(); const t0 = performance.now(); (function loop() { requestAnimationFrame(loop); if (LIVE) { U.uT.value = (performance.now() - t0) / 1000; need = 1; } if (need) { need = 0; draw(); window.__ready = true; } })();
window.__info = () => ({ strokes: S.p.length / 3, ...ren.info.render });
