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
 vec3 c=vC*(.90+.17*b.r)+(b.b-.5)*vec3(.10,.075,.03)+(b.r-.5)*vec3(.02,.03,.05); float D=-vW.z; c*=mix(vec3(.84,.91,.97),vec3(1.05,1.03,.97),smoothstep(5.,14.,D)); c=mix(c,vec3(.70,.71,.55),.13*smoothstep(60.,120.,D)*step(D,200.)); gl_FragColor=vec4(c,b.r*.8+.1+.1*vR); }`;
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
for (let row = 0; row < 6; row++) for (let x = -880 + row * 23; x < 2250; x += rr(46, 96)) {
  const d = 132 - row * 4.4, tp = topAt(x), low = row > 4, y0 = low ? rr(322, 350) : mix(tp + 34, 318, row / 4.4) + G() * 24, r = rr(48, 98) * (low ? .55 : 1), key = low ? 'bush' : 'bank', tilt = rr(-.6, .6), tone = G() * .24, green = Math.max(0, G() + .15) * .5, big = rr(1.1, 1.9), lum = .10 * Math.sin(x * .0062 + 1.2) + .07 * Math.sin(x * .017 + row);
  for (let i = 0, n = Math.round(r * 1.75 / big); i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()), nx = Math.cos(a) * q, ny = Math.sin(a) * q, nz = Math.sqrt(1 - q * q);
    const l = nx * -.5 + ny * .8 + nz * .12, lit = cl(.40 + .62 * l + tone * .7 + lum); let c = vary(col(key, lit, .06), .016);
    if (l < -.05) { const k = cl(-l * 1.1 + .08) * rr(.6, 1); c = [mix(c[0], .33, k), mix(c[1], .37, k), mix(c[2], .20, k)]; } else if (l > .5) c = [c[0] + .05, c[1] + .045, c[2] + .01];
    c = c.map((v, q) => v * [.90, .905, .93][q]); c = [c[0] * (1 - .20 * green), c[1] * (1 - .03 * green), c[2] * (1 + .25 * green)]; const u = R() < .16 ? .5 : 1;
    dab(at(x + nx * r, y0 - ny * r * .95, d - nz * 3), V(nx * .7 + tilt + G() * .5, .6 + G() * .7, 0), rr(1.5, 3.6) * big * u, rr(.6, 1.5) * big * u, c); } }
for (let i = 0; i < 330; i++) { const x = 560 + 1500 * Math.sqrt(R()), y = rr(topAt(x) + 40, 350); dab(at(x, y, 108.6), V(1, G() * .6, 0), rr(.8, 2), rr(.5, 1), vary(R() < .7 ? [.36, .40, .29] : [.42, .48, .47], .04)); }
for (let i = 0; i < 46; i++) { const x = rr(-300, 1000), y = rr(topAt(x) + 25, 330); if (R() < .5) dab(at(x, y, 109), V(.1 * G(), 1, 0), rr(1.2, 2.6), .5, vary(col('bush', .97), .04)); }
for (const [x, y, h] of [[172, 318, 62], [228, 300, 60], [302, 290, 58], [124, 335, 40], [885, 215, 62], [548, 205, 40]]) for (let i = 0; i < 9; i++) dab(at(x + G() * 11, y + G() * h * .6, 108.5), V(G() * .5, 1, 0), rr(1.2, 2.4), rr(.6, 1.1), vary(col('sky', .7), .03));
for (let i = 0; i < 900; i++) { const x = rr(-880, 2250); dab(at(x, rr(360, 385), 107), V(1, G() * .06, 0), rr(1.6, 4), rr(.3, .6), vary(R() < .35 ? [.89, .77, .50] : col('shore', .3 + .7 * R(), .2), .03)); }

/* ---------- islet ---------- */
const IC = V((628 - 700) / F * 18, .45, -18.4), IRX = 3.75, IRZ = 4.7, isl = (a, q = 1, h = .45) => V(IC.x + Math.cos(a) * IRX * q, h, IC.z + Math.sin(a) * IRZ * q);
{ const t = [], s = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832; t.push(IC, isl(a), isl(b)); s.push(...quadT(isl(a), isl(b), isl(b, .95, -.05), isl(a, .95, -.05))); } under(t, [.42, .36, .32]); under(t.map(v => v.clone().setY(.39)), [.10, .11, .085]); under(s, [.14, .13, .09]); }
for (let i = 0; i < 1500; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * .97, p = isl(a, q, .46 + .015 * R()); dab(p, V(1, 0, G() * .35), rr(.5, 1.1), rr(.14, .26), vary(col('deck', .62 + .16 * Math.sin(a), .10), .015), V(0, 1, 0)); }
for (let i = 0; i < 620; i++) { const a = rr(-.15, 3.3), v = R(), p = isl(a, 1.01 - v * .05, .45 - v * .42); dab(p, V(-Math.sin(a) * IRX, 0, Math.cos(a) * IRZ), rr(.35, .7), rr(.07, .13), v < .28 ? vary(col('deck', .6), .04) : col('hullIslet', .75 - v * .7)); }

/* ---------- foliage helper: leaf dabs in clumps ---------- */
function clump(c, rad, n, key, len, wid, droop = 0, light = .45) { for (let i = 0; i < n; i++) { const a = R() * 6.283, b = Math.acos(2 * R() - 1), q = rr(.15, 1) ** .7 * (R() < .12 ? 1.25 : 1), z = R() < .35 ? rr(.35, .6) : R() < .82 ? rr(.7, 1.2) : rr(1.4, 2), o = V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
    const lit = light + .34 * o.dot(SUN) + G() * .18, dir = V(o.x * .7 + G() * .6, o.y * .4 + G() * .5 - droop, 0);
    dab(c.clone().add(o.multiplyScalar(q).multiply(rad)), dir, len * z * rr(.8, 1.2), wid * z ** .7 * rr(.75, 1.3), vary(R() < .06 ? [.33, .42, .38] : col(key, lit, .12), .03)); } }

/* ---------- the tree on the islet ---------- */
{ const T = 18.2, tr = [[642, 432], [641, 370], [634, 290], [622, 215], [612, 150], [606, 80], [612, 0], [620, -90]].map(p => at(p[0], p[1], T));
  for (let i = 0; i < tr.length - 1; i++) { const w = mix(.3, .12, i / 7); for (const [o, t] of [[-.09, .75], [.0, .4], [.09, .12]]) line(tr[i].clone().add(V(o * w / .3, 0, .03 - Math.abs(o))), tr[i + 1].clone().add(V(o * w / .3, 0, 0)), w * .55, t > .6 ? hex(0x7d7350) : t > .2 ? hex(0x4c4735) : hex(0x2b2c25), 0, 6); }
  const br = (a, b, w) => line(at(...a, T), at(...b, T), w, 'canopy', .12);
  br([622, 215], [700, 110], .09); br([700, 110], [810, 60], .06); br([612, 160], [540, 95], .08); br([540, 95], [450, 60], .05); br([608, 110], [660, 20], .07); br([606, 80], [560, -10], .06);
  for (const [x, y, rx, ry, n] of [[470, 40, 62, 34, 210], [520, 90, 60, 36, 230], [560, 30, 70, 44, 260], [585, 140, 50, 30, 150], [640, 60, 70, 48, 280], [690, 120, 52, 30, 170], [730, 45, 80, 42, 290], [770, 100, 58, 26, 170], [830, 50, 62, 34, 210], [860, 90, 34, 14, 50], [650, 185, 30, 20, 50], [600, -60, 190, 60, 600], [760, -60, 150, 60, 420], [470, -50, 120, 50, 330], [620, -170, 220, 70, 650]])
    clump(at(x, y, T), V(rx / F * T, ry / F * T, 1.3), n, 'canopy', .30, .13, .25, .42); }

/* ---------- near leaves, top left ---------- */
for (const [x, y, rx, ry, n, d] of [[60, 60, 60, 60, 150, 7.6], [55, 170, 34, 60, 95, 7.4], [70, 260, 30, 50, 75, 7.4], [50, 340, 32, 44, 70, 7.3], [55, 415, 26, 36, 45, 7.3], [160, 70, 48, 50, 110, 7.8], [185, 150, 38, 40, 75, 7.7], [205, 215, 26, 36, 42, 7.7], [300, 50, 55, 34, 90, 8], [330, 110, 48, 34, 75, 8], [365, 155, 28, 22, 28, 8], [230, 20, 90, 30, 110, 8], [-60, 120, 90, 130, 330, 7.2], [-150, 260, 90, 170, 360, 7], [-90, 400, 60, 90, 150, 7.1], [-230, 420, 80, 150, 260, 6.9], [100, -60, 260, 60, 500, 7.8], [60, -190, 330, 100, 800, 7.7], [-330, 60, 150, 260, 800, 7.2], [-420, 330, 120, 200, 420, 7], [-300, -190, 260, 120, 600, 7.4]])
  clump(at(x, y, d), V(rx / F * d, ry / F * d, .5), n, 'leaves', .155, .068, .55, .4);
for (const [a, b] of [[[-40, -40], [55, 380]], [[120, -40], [205, 220]], [[230, -30], [370, 150]], [[-240, -20], [-120, 420]]]) line(at(...a, 7.7), at(...b, 7.5), .03, 'leaves', .08);

/* ---------- the floating café ---------- */
{ const W0 = 12.25, W1 = 1.6, X = d => 3.34 + (12.25 - d) * .195, w = (d, h, o = 0) => V(X(d) + o, h, -d), hT = 2.58, hB = 1.12, BK = 4.2;
  under(quadT(w(W0, -.05, .22), w(W1, -.05, .22), w(W1, hB, 0), w(W0, hB, 0)), [.09, .11, .10]); // hull
  surf(w(W0, 0, .2), w(W1, 0, .2), w(W1, hB, 0), w(W0, hB, 0), 760, 1.25, .15, (u, v) => vary(col('hull', .10 + .5 * v * v, .09), .015));
  surf(w(W0, hB), w(W1, hB), w(W1, hT), w(W0, hT), 2700, .42, .085, (u, v) => { const b = Math.floor(u * 64) % 2; return vary(col('wall', .60 - .22 * u + b * .13 + .14 * v, .10), .015).map((q, i) => q * (1 + (Math.sin(u * 19 + v * 3) > .55 ? .10 : 0) * [1, .9, .6][i])); }, { along: 1, wob: .07, base: [.36, .37, .35] });
  for (let i = 0; i < 34; i++) { const d = mix(W0, W1, i / 34); line(w(d, hB + .05, -.012), w(d, hT - .08, -.012), .018, 'hull', .22, 3); }
  line(w(W0, hB, -.03), w(W1, hB, -.03), .07, 'hull', .05); line(w(W0, hT, -.04), w(W1, hT, -.04), .1, 'wall', .95); line(w(W0, hT - .1, -.05), w(W1, hT - .1, -.05), .05, 'hull', .15);
  under(quadT(V(X(W0), -.05, -W0), V(X(W0) + BK, -.05, -W0), V(X(W0) + BK, hT, -W0), V(X(W0), hT, -W0)), [.2, .22, .2]);
  under(quadT(w(W0, hB, .02), w(W1, hB, .02), w(W1, hB, BK), w(W0, hB, BK)), [.2, .16, .12]);
  // far rail, posts, eaves, roof
  line(w(W0, hT, BK), w(W1, hT, BK), .1, 'hull', .3); line(V(X(W0), hT, -W0), V(X(W0) + BK, hT, -W0), .1, 'wall', .7);
  for (const d of [12.1, 10.9, 9.7, 8.5, 7.5, 6.6, 5.7, 4.6, 3.4, 2.2]) for (const [o, t] of [[0, .22], [.05, .75]]) line(w(d, hT, o - .02), w(d, 3.9, o - .02), .075, t > .5 ? hex(0x5e4336) : hex(0x2a2320), 0, 34);
  const eH = 3.82, rH = 4.62, e0 = W0 + .9, O = -.55; 
  under(quadT(w(e0, eH, O), w(W1 - 1, eH, O), w(W1 - 1, rH, .32), w(e0 - .5, rH, .32)), [.36, .40, .43]); under(quadT(w(e0, eH, O), w(W1 - 1, eH, O), w(W1 - 1, eH, BK + .5), w(e0, eH, BK + .5)), [.17, .14, .11]);
  under([w(e0, eH, O), w(e0 - .5, rH, .32), w(e0, eH, BK + .5)], [.3, .33, .34]);
  surf(w(e0, eH, O), w(W1 - 1, eH, O), w(W1 - 1, rH, .32), w(e0 - .5, rH, .32), 1900, .6, .15, (u, v) => vary(col('roof', .62, .25), .02), { along: 1, wob: .2 });
  for (let i = 0; i < 13; i++) { const d = e0 - .5 - i * 1.05; line(w(d, eH + .1, O - .02), w(d - .35, rH + .02, .3), .11, 'hull', .12, 9); }
  for (let i = 0; i < 380; i++) { const d = mix(e0, W1 - 1, R()); dab(w(d, eH + G() * .05, O - .03), V(.195, 0, 1), .5, .09, vary(R() < .7 ? hex(0x7a4630) : hex(0x4a3026), .07)); }
  for (let i = 0; i < 440; i++) { const d = mix(e0, W1 - 1, R()); dab(w(d, eH - .16 - R() * .08, O), V(.1 * G(), 1, 0), .24, .11, vary(hex(R() < .3 ? 0x5b4a35 : 0x2b2a22), .05)); }
  for (let i = 0; i < 20; i++) dab(w(e0 + .02, eH + i * .025, O - .06), V(G() * .5, 1, 0), .2, .1, hex(0x5c3a2a));
  // LOCATION CANOTS
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 256; const g = cv.getContext('2d'); g.font = 'bold 205px Didot, Georgia, serif'; g.textBaseline = 'middle'; g.fillText('LOCATION  CANOTS', 20, 132, 2010);
  const px = g.getImageData(0, 0, 2048, 256).data; for (let y = 4; y < 256; y += 13) for (let x = 4; x < 2048; x += 9) if (px[(y * 2048 + x) * 4 + 3] > 120) { const d = mix(11.9, 6.6, x / 2048); dab(w(d, 2.36 - y / 256 * .5, -.035), V(0, 1, 0), .085, .036, vary([.16, .19, .19], .06), V(-1, 0, .1).normalize()); }
}

/* ---------- gangways ---------- */
function plank(a, b, w, posts, k = 'deck') { surf(a, b, b.clone().add(V(0, 0, -w)), a.clone().add(V(0, 0, -w)), Math.ceil(a.distanceTo(b) * 46), .5, .1, () => col(k, .55, .3), { base: [.25, .27, .24], wob: .03 });
  line(a.clone().add(V(0, -.05, .02)), b.clone().add(V(0, -.05, .02)), .11, 'hullIslet', .12); for (const t of posts) { const p = a.clone().lerp(b, t); line(V(p.x, p.y, p.z + .04), V(p.x, -.1, p.z + .04), .13, 'hull', .12, 8); } }
plank(at(-330, 618, 10.2), at(358, 536, 14.9), .5, [.18, .47, .67, .72, .97]); plank(at(872, 462, 19), at(1090, 466, 19), .6, [.2]);
line(at(905, 455, 15.4), at(908, 585, 15.4), .2, 'hull', .1, 14);

/* ---------- people: Monet's own patches of paint, traced from the canvas, laid down again as strokes ---------- */
const inside = (p, x, y) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) != (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; };
function patch(d, pts, cols, ang, len, wid, z, dens = 7) { { const sh = pts.map(p => new THREE.Vector2(p[0], p[1])), f = THREE.ShapeUtils.triangulateShape(sh, []); under(f.flat().map(i => at(pts[i][0], pts[i][1], d - z)), hex(cols[0]).map(v => v * .92)); }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), n = Math.ceil((x1 - x0) * (y1 - y0) / (len * wid) * dens) + 4, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let i = 0; i < n; i++) { const x = rr(x0, x1), y = rr(y0, y1); if (!inside(pts, x, y)) continue; const l = len * rr(.55, 1), e = l * .36; if (!inside(pts, x + ca * e, y + sa * e) || !inside(pts, x - ca * e, y - sa * e)) { if (R() < .82) continue; }
    const u = (x - x0) / (x1 - x0 + 1e-3), m = 1.13 - .26 * u, c = vary(hex(cols[R() < .74 ? 0 : 1 + Math.floor(R() * (cols.length - 1))] ?? cols[0]), .035), bulge = 1 - (2 * u - 1) ** 2;
    dab(at(x, y, d - z - .03 - .13 * bulge - .02 * R()), V(ca + G() * .16, -sa + G() * .16, 0), l / F * d, wid * rr(.75, 1.2) / F * d, c.map((v, q) => v * m * (q == 2 ? 1.04 - .08 * (1 - u) : 1))); } }
const A = (...n) => { const o = []; for (let i = 0; i < n.length; i += 2) o.push([n[i], n[i + 1]]); return o; };
function group(ox, oy, k, foot, list, dOf) { list.forEach(([pts, cols, deg, L = 46, Wd = 17], i) => { const p = pts.map(([x, y]) => [ox + x * k, oy + (y - foot) * k]); const cx = p.reduce((t, q) => t + q[0], 0) / p.length; patch(dOf(cx, i), p, cols, deg / 57.3, L * k, Wd * k, i * .012); }); }
const SK = 0x8f8a74, isleY = y => gd(320 + y * .4133, .45);
const FIGS = [
 [455, [[A(250,415,282,415,276,468,250,468), [0x9a8f7c, 0x7f7a68], 90, 30, 14], [A(288,415,308,415,324,462,296,464), [0x9a8f7c, 0x6f7060], 80, 30, 14], [A(255,150,312,152,328,200,312,240,308,425,250,425,220,310,213,240,243,212), [0x1b2521, 0x2e3a33, 0x12191a], 88], [A(312,165,336,170,362,255,340,262), [0x94907a, 0x6f7462], 70, 34, 15], [A(290,88,328,86,336,138,302,152,286,120), [SK, 0xa7a38c, 0x6b6a58], 80, 26, 14]]],
 [447, [[A(428,380,458,380,458,452,428,452), [0x9c9684, 0x777564], 90, 30, 14], [A(385,128,470,118,497,158,482,210,494,285,470,392,424,392,400,285,405,200,378,165), [0x1a2420, 0x2c3933, 0x11181a], 90], [A(378,165,398,172,408,250,390,250), [0x8f8d78, 0x6a6f60], 84, 32, 13], [A(480,165,499,168,502,255,486,252), [0x8f8d78, 0x6a6f60], 92, 32, 13], [A(398,58,436,52,444,108,412,118), [0x8c8f7c, 0xa3a591, 0x676b5c], 85, 26, 14]]],
 [470, [[A(635,178,664,176,672,300,640,300), [0x25332a, 0x3f4a34], 88, 34, 16], [A(525,332,600,332,612,375,565,415,585,440,535,497,462,480,498,440,518,390), [0xc4cbc0, 0xa3b4b0, 0xe0e0d2, 0x7f9390], 125, 44, 17], [A(588,372,684,362,640,425,602,442,562,494,536,482), [0x8f8a68, 0xa39c78, 0x6e6a4e], 130, 44, 17], [A(684,258,736,262,744,416,684,422,668,368,606,356,614,332,650,300), [0x4685ac, 0x5f9cc0, 0x2f6488], 62, 46, 18], [A(660,222,702,222,706,262,672,270), [0x8a6a4c, 0xa5825e], 20, 24, 13]]],
 [485, [[A(868,418,930,415,1002,486,902,490), [0x8b7468, 0x6f5d56, 0xa8988a], 25, 38, 15], [A(628,426,872,398,868,482,702,512,622,496), [0xa19f76, 0x24543a, 0xb5b18c, 0x2f6442], 12, 36, 20], [A(790,276,880,306,928,330,958,372,940,412,880,402,850,446,738,404,744,330), [0x23272f, 0x3a3d4c, 0x171b22, 0x4a4c5a], 28, 44, 17], [A(795,193,856,198,882,312,788,312,774,272), [0x9b7c66, 0xb08f76, 0x83674f], 80, 36, 16], [A(806,150,846,146,850,192,815,206), [0x7a5a40, 0x5a4030], 80, 26, 14], [A(796,140,850,138,858,184,838,168,798,174), [0x2d4a66, 0x1f3448], 15, 28, 13]]],
 [450, [[A(960,112,992,116,1008,200,1060,328,1010,352,922,346,936,200), [0x232822, 0x3a4038, 0x161b1a], 82, 48, 18], [A(925,58,962,58,968,112,934,112), [0xa0705a, 0x7c5442], 85, 24, 13], [A(916,38,986,32,994,60,928,66), [0x8a7434, 0x6a5526], 4, 36, 13], [A(956,206,990,206,988,238,956,240), [0xc98a2c], 30, 20, 11], [A(958,362,1062,344,1078,426,968,432), [0x7c86b4, 0x959dc4, 0x626b98], 6, 44, 20]]],
 [462, [[A(1068,322,1106,330,1102,468,1078,464), [0x9a9a88, 0xb5b5a4, 0x77786a], 90, 38, 14], [A(1043,128,1112,128,1124,200,1102,328,1064,328,1043,220), [0x1f2738, 0x31404c, 0x151b26], 86, 44, 17], [A(1066,92,1096,92,1096,130,1070,130), [0x8a6a50], 85, 22, 13], [A(1046,72,1080,38,1100,60,1094,98,1054,98), [0x1b212b, 0x2b3540], 60, 28, 14]]],
 [468, [[A(1190,170,1214,98,1256,104,1284,180,1270,280,1216,374,1194,300), [0x23492f, 0x356040, 0x173422], 76, 48, 18], [A(1224,68,1252,72,1254,106,1222,106), [0x6a4c38, 0x3a2c22], 85, 22, 13]]],
 [470, [[A(1134,262,1162,262,1162,468,1128,468), [0xd0d4c6, 0xe6e6d8, 0xa9b4ac], 91, 52, 16], [A(1164,262,1194,262,1236,466,1196,472), [0xc6ccc0, 0xe2e3d6, 0x9fada8], 79, 52, 16], [A(1140,108,1190,108,1204,200,1194,274,1136,270,1116,226), [0x24442f, 0x3a6144, 0x182e22], 82, 42, 17], [A(1145,84,1182,84,1182,114,1148,114), [0xb08a70, 0xc9c3b2], 10, 22, 12], [A(1136,58,1182,52,1188,86,1138,90), [0x24382c, 0x16241d], 10, 28, 13]]],
 [420, [[A(1280,198,1340,192,1374,260,1370,312,1292,346,1252,402,1212,386,1250,310), [0xc4c6dc, 0xe4e4dc, 0xa3a6c6], 118, 44, 15], [A(1268,158,1302,162,1302,202,1276,208), [0x9a7a58, 0x7a5c40], 80, 22, 12]]]];
for (const [fy, l] of FIGS) group(340, 320, .4133, 0, l, () => isleY(fy));
group(340, 320, .4133, 0, [[A(1398,160,1422,160,1416,262,1394,262), [0x9a8a4c, 0x7f7344], 90, 36, 14], [A(1440,165,1472,165,1492,292,1452,292), [0xaab2a4, 0xc5cabb, 0x8c968a], 84, 40, 15], [A(1412,-6,1460,-6,1497,110,1490,176,1408,166,1392,90), [0x1f3c5a, 0x2e5578, 0x18283a], 84, 46, 18], [A(1416,-38,1450,-38,1450,2,1418,2), [0x8a6a4c], 85, 22, 13], [A(1408,-108,1456,-108,1452,-58,1476,-38,1400,-38,1414,-58), [0x1a1d22, 0x2b3036], 88, 28, 14]], () => 18.9);
group(340, 320, .4133, 0, [[A(20,370,60,365,100,328,118,345,76,395,62,455,22,460), [0xb08468, 0xc99e80, 0x8f664e], 110, 30, 15], [A(34,324,66,320,72,350,38,357), [0x2a241c], 20, 22, 12]], () => 17.2);
// drinkers behind the café rail
const behind = (px, o) => (3.34 + .195 * 12.25 + o) / ((px - 700) / F + .195);
group(1000, 180, .406, 685, [
 [A(200,965,305,970,312,1100,198,1100,183,1020), [0x8a7862, 0xb9bfc2, 0x6d5c4a], 60, 40, 16], [A(245,903,292,903,292,965,248,965), [0x8a6a4a, 0x6d4f36], 85, 26, 14],
 [A(395,960,480,948,508,1000,492,1110,388,1110), [0xa9ac9a, 0xc0c4b6, 0x868c7e], 95, 46, 18], [A(468,968,512,990,500,1066,452,1044), [0x9cc0cc, 0xc6dade], 115, 38, 14], [A(455,898,480,904,477,948,452,948), [0x8a6a4c], 85, 24, 12], [A(418,888,470,878,460,935,428,947), [0x1e1e1c, 0x35322c], 70, 26, 14],
 [A(590,960,650,953,668,1020,652,1110,558,1110,574,1000), [0xa9aa98, 0xd8dadc, 0x858a80], 105, 44, 17], [A(600,898,642,898,642,945,604,945), [0x22201c, 0x4a382a], 70, 24, 13], [A(543,938,584,958,582,1002,545,988), [0xdcdcd4], 50, 26, 13],
 [A(690,975,782,985,784,1110,652,1110,680,1010), [0x2a5a80, 0x3f7ba4, 0x2c241c], 60, 42, 17], [A(715,922,757,922,757,978,722,978), [0x96604a, 0xae7658], 80, 24, 13], [A(703,895,770,884,774,930,710,934), [0x2c2a22, 0x44402f], 8, 32, 14],
 [A(820,985,915,988,928,1110,812,1110), [0x1c2420, 0x2c3c38], 15, 44, 18], [A(813,935,880,924,888,975,828,987), [0x20221e, 0x33352c], 20, 30, 15],
 [A(1040,960,1150,960,1165,1120,1030,1120), [0xb5a892, 0xd0c8b4, 0x8f826c], 80, 46, 19], [A(1070,890,1118,890,1118,955,1074,955), [0x96664c], 85, 28, 15], [A(1050,862,1136,852,1140,900,1056,905), [0xb9a468, 0x927d48], 5, 40, 16],
 [A(1280,940,1420,945,1435,1130,1265,1130), [0x37463e, 0x4e6156, 0x222c28], 80, 52, 21], [A(1320,850,1375,850,1375,935,1322,935), [0x8c5f46], 85, 30, 16], [A(1310,810,1385,805,1390,865,1312,870), [0x1f1d1b], 10, 36, 17]], cx => behind(cx, .45));
{ const onW = (x, y) => { const px = 1000 + x * .406, d = behind(px, -.07); return at(px, 180 + (y - 685) * .406, d); };
  for (const path of [[470,1240,452,1160,480,1090,540,1062,590,1080,600,1150,598,1250], [500,1090,530,1150,520,1215,480,1255], [560,1075,545,1120,500,1180]]) for (let i = 0; i + 3 < path.length; i += 2) line(onW(path[i], path[i + 1]), onW(path[i + 2], path[i + 3]), .085, hex(R() < .6 ? 0xbdbfae : 0x9fa59c), 0, 14); }
// their shadows lie to the right across the boards
for (const [x, y, w] of [[458, 512, 60], [528, 506, 60], [600, 526, 70], [690, 526, 110], [752, 506, 60], [790, 512, 60], [826, 516, 66], [858, 508, 50]]) for (let i = 0; i < 26; i++) { const t = R(); dab(on(x + 10 + t * w, y + G() * 5 - t * 3, .468 + .004 * R()), V(1, 0, G() * .2), rr(.25, .45), rr(.09, .16), vary(hex(0x4d4540), .035), V(0, 1, 0)); }
for (const [x, y, c, s] of [[120, 512, 0x3a3f38, 1], [203, 518, 0x22333c, 1.1], [243, 512, 0x253642, 1], [292, 498, 0xb07a5c, 1.1], [180, 415, 0x3b4a48, .7], [322, 402, 0x4a4a40, .6], [60, 470, 0x9a725c, .8]]) { const p = on(x, y), z = gd(y) / 1302; for (let i = 0; i < 34; i++) { const v = R(); dab(V(p.x + G() * 12 * z * s * (v < .6 ? 1 : .45), v * 40 * z * s, p.z), V(G() * .5, 1, 0), 15 * z * s, 7 * z * s, vary(hex(v > .85 ? 0x3a2a20 : v > .62 ? 0xa87358 : c), .07)); } }

/* ---------- rowing boats ---------- */
function boat(bow, stern, B, H, rim, k = 0) { const ax = stern.clone().sub(bow), L = ax.length(); ax.normalize(); const sd = V(-ax.z, 0, ax.x), N = 26;
  const prof = t => Math.pow(Math.sin(Math.min(1, t * 1.35 + .02) * 1.5708), .8) * (t > .75 ? 1 - .35 * (t - .75) / .25 : 1), pt = (t, s, v) => bow.clone().addScaledVector(ax, t * L + (1 - v) * .22 * (1 - t)).addScaledVector(sd, s * B / 2 * prof(t) * mix(.66, 1, v)).setY(mix(-.06, H * (1 + .38 * (1 - t) ** 3), v));
  const T = [], I = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = i / N, b = (i + 1) / N; T.push(...quadT(pt(a, s, 0), pt(b, s, 0), pt(b, s, 1), pt(a, s, 1))); } T.push(...quadT(pt(1, -1, 0), pt(1, 1, 0), pt(1, 1, 1), pt(1, -1, 1))); under(T, [.10, .15, .13]);
  surf(pt(1, -1, 0), pt(1, 1, 0), pt(1, 1, 1), pt(1, -1, 1), 90, .4, .07, () => vary(col('boat', .4 + k, .1), .02));
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, f = p => p.setY(.07); I.push(...quadT(f(pt(a, -.9, .4)), f(pt(b, -.9, .4)), f(pt(b, .9, .4)), f(pt(a, .9, .4)))); } under(I, [.16, .17, .13]);
  for (let i = 0; i < 950; i++) { const t = R(), s = R() < .5 ? -1 : 1, v = R(), p = pt(t, s, v), e = pt(Math.min(1, t + .03), s, v).sub(pt(Math.max(0, t - .03), s, v)).normalize(), nr = e.clone().cross(pt(t, s, 1).sub(pt(t, s, 0))).normalize(); if (nr.dot(V(0, EYE, 0).sub(p)) < 0) nr.negate(); const out = nr.dot(sd) * s > 0; dab(p.addScaledVector(nr, .012), e, rr(.3, .62), rr(.045, .09), out ? vary(col('boat', .2 + .5 * v + k, .09), .015) : vary(col('boatIn', .25 + .4 * v + k, .1), .02), nr); }
  for (let i = 0; i < 900; i++) { const t = rr(.01, 1), p = pt(t, rr(-.98, .98), .4).setY(.085); dab(p, ax, rr(.16, .34), rr(.04, .08), vary(col('boatIn', .3 + k, .14), .02), V(0, 1, 0)); }
  for (const t of [.3, .56, .82]) { const a = pt(t, -.95, .74), b = pt(t, .95, .74), o = ax.clone().multiplyScalar(.2); surf(a, b, b.clone().add(o), a.clone().add(o), 60, .3, .06, () => vary([.34 + k, .43 + k, .41 + k], .06), { base: [.3, .36, .34], wob: .08 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const t = (i + R()) / 90, p = pt(t, s, 1), e = pt(Math.min(1, t + .03), s, 1).sub(pt(Math.max(0, t - .03), s, 1)); dab(p.clone().add(V(0, .015, 0)), e, .24, .055, vary(col('boat', .85 + k, .14), .03), V(0, 1, 0)); if (rim) dab(pt(t, s * 1.02, .88).addScaledVector(sd, s * .02).add(V(0, .004, .006)), e, rr(.18, .4), .022 + .014 * R(), vary(hex(R() < .35 ? 0x5d4a3a : rim), .07), sd.clone().multiplyScalar(s).add(V(0, .5, 0)).normalize()); } }
boat(on(438, 800, .42), on(-130, 985, .3), .96, .33, 0x9a5a3c); boat(on(738, 872, .4), on(610, 1240, .3), .84, .28, 0x54614e, -.06); boat(on(1200, 640, .4), on(1560, 860, .3), .78, .34, 0xa85a40, -.1);
boat(on(-150, 700, .4), on(-420, 790, .3), 1, .34, 0x7a4a38);
scene.add(strokesMesh(S, new THREE.ShaderMaterial({ side: 2, uniforms: U, vertexShader: VERT, fragmentShader: FRAG })));

/* ---------- water: long dabs that each carry a piece of the reflection ---------- */
const refl = new THREE.WebGLRenderTarget(1600, 1600, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const RP = new THREE.Matrix4(), W = { ...U, tR: { value: refl.texture }, uRP: { value: RP } };
const WAVE = `uniform sampler2D tR; uniform mat4 uRP; uniform float uT;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float slope(vec3 w,float d){ vec2 p=w.xz; float s=0.; float l=clamp(d*.055,.32,6.);
 s+=sin(p.y/l*3.2+4.2*ns(p*vec2(.55,.9)/l)+uT*1.1); s+=.75*sin(p.y/l*5.6+p.x/l*.7+3.4*ns(p*vec2(.8,1.2)/l+7.)-uT*1.4); return s/1.75; }
float loz(vec3 w,float d){ float e=max(d,4.); float l=.05+.0135*e; vec2 p=vec2(w.x/l,-log(l)/.0135+(e-d)/l); p.x+=1.3*ns(p*.35)+uT*.12; p.y+=.9*ns(p*vec2(.3,.2)+9.)-uT*.10;
 float a=ns(p*vec2(.42,.74)),b=ns(p*vec2(.21,.30)+31.); return clamp((a*.78+b*.22-.5)*2.5+.5,0.,1.); }
vec3 dash(vec3 w,float rnd,float k){ vec4 q=uRP*vec4(w.x,0.,w.z,1.); vec2 u=clamp(q.xy/q.w*.5+.5,.003,.997); vec3 r=textureLod(tR,u,3.5).rgb; float L=dot(r,vec3(.3,.59,.11));
 float sky=smoothstep(.0,.12,r.b-r.r*.86); vec3 dk=k<.58?vec3(.085,.14,.135):k<.8?vec3(.15,.27,.32):vec3(.25,.42,.52); dk=mix(vec3(.17,.20,.10),dk,max(sky,step(.6,k)));
 vec3 lt=k<.45?vec3(.56,.72,.80):k<.72?vec3(.84,.86,.79):k<.88?vec3(.40,.58,.70):vec3(.62,.58,.28);
 return mix(lt,dk,step(.36+.08*(rnd-.5),L))*(.95+.1*rnd); }
vec3 water(vec3 w,float s,float rnd,float lod){ vec4 q=uRP*vec4(w.x,0.,w.z,1.); vec2 u=q.xy/q.w*.5+.5; float d=max(-w.z,4.), z=mix(.5,loz(w,-w.z),.62)+(rnd-.5)*.10;
 float amp=mix(.045,.012,smoothstep(12.,60.,d)); u.y-=(z-.4)*amp*1.5; u.x+=(z-.5)*.010;
 vec3 r=textureLod(tR,clamp(u,.003,.997),lod).rgb; float L=dot(r,vec3(.3,.59,.11)), near=smoothstep(26.,4.5,d), sky=smoothstep(.0,.12,r.b-r.r*.86);
 vec3 c=mix(r,r*vec3(.77,.90,.985),near*sky);
 vec3 dk=mix(vec3(.085,.135,.13),vec3(.20,.31,.35),step(.52,rnd)), md=mix(vec3(.30,.45,.55),vec3(.42,.58,.67),rnd), lt=mix(vec3(.60,.73,.78),vec3(.86,.87,.80),step(.55,rnd));
 float br=smoothstep(.34,.56,L), on=smoothstep(110.,45.,d);
 float dark=smoothstep(.31,.25,z)*br, light=smoothstep(.76,.82,z)*(1.-br);
 c=mix(c,md,br*sky*smoothstep(.50,.42,z)*.75*on); c=mix(c,mix(dk,r*.42,(1.-sky)*.6),dark*.93*on);
 c=mix(c,mix(c*.8,lt,.88),light*on*.85); c=mix(c,lt,br*sky*smoothstep(.66,.74,z)*.7);
 c=mix(c,mix(vec3(.09,.13,.115),c,.62),(1.-br)*(1.-light));
 float far=smoothstep(26.,60.,d); float bar=ns(vec2(w.x*.035,log(d)*17.))+(rnd-.5)*.28; vec3 blue=bar<.40?vec3(.22,.46,.64):bar<.52?vec3(.42,.60,.70):vec3(.76,.78,.73); return mix(c,blue,far*.86*step(.14,h21(vec2(rnd,floor(d))))); }`;
{ const g = new THREE.PlaneGeometry(400, 138, 1, 1).rotateX(-1.5708).translate(0, 0, -57); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: W, vertexShader: 'varying vec3 vW; void main(){vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vW; ${WAVE} void main(){ float s=slope(vW,-vW.z); gl_FragColor=vec4(water(vW,s,.5,2.)*.93,.3);}` })); m.name = 'water'; m.frustumCulled = false; scene.add(m);
  const K = { p: [], d: [], n: [], s: [], c: [] };
  for (let i = 0; i < 56000; i++) { const nr = R() < .31, py = nr ? 1090 : 379 + 720 * R() ** 1.25, z = py - HZ, d = gd(py), big = R() < .12 ? 1.6 : 1, L = (7 + z * .072) * rr(.5, 1.6) * big, w = (3 + z * .025) * rr(.65, 1.35) * (big > 1 ? 1.2 : 1);
    const wx = .75 * (d + 5) + 2, p = V(rr(-wx, wx), 0, nr ? rr(-4.6, 7) : -d); K.p.push(p.x, .004 + .02 * R() * d / 60, p.z); K.d.push(1, G() * .09, 0, 0); K.n.push(0, 1, 0); K.s.push(L / F * d, w / F * d, [0, 1, 3, 5, 7, 9, 11, 13, 15][Math.floor(R() * 9)], R()); K.c.push(R(), R(), R()); }
  const wm = strokesMesh(K, new THREE.ShaderMaterial({ side: 2, uniforms: W, vertexShader: VERT.replace('void main(){', WAVE.replace('uniform float uT;', '') + 'void main(){').replace('vC=iC;', 'float sl=slope(iP,-iP.z)+(iC.x-.5)*.35; vC=water(iP,sl,iC.y,1.5)*(.95+.1*iC.z);').replace('uniform float uT;', 'uniform float uT;'), fragmentShader: FRAG })); wm.name = 'water'; scene.add(wm);
  // the dashes themselves, row behind row, each two or three pulls of one colour that swell and shrink with the ripple
  const D = { p: [], d: [], n: [], s: [], c: [] };
  for (let d = 70; d > -6;) { const e = Math.max(d, 4.3), z = EYE * F / e, row = (4.6 + z * .031) * e * e / (EYE * F), stp = (15 + z * .165) / F * e, wx = .75 * (e + 5) + 2;
    for (let x = -wx + R() * stp; x < wx; x += stp * rr(.75, 1.35)) { if (R() < .22) continue; const k = R(), ph = R(), L = stp * rr(.42, .92), w = (2.6 + z * .0125) / F * e * rr(.75, 1.25), z0 = -d + G() * row * .4, tilt = G() * .05;
      for (let i = 0, n = 2 + (R() < .5); i < n; i++) { D.p.push(x + (i - n / 2) * L * .16 + G() * L * .08, .03 + .012 * R() + e * .0006, z0 + (i - (n - 1) / 2) * row * .23); D.d.push(1, tilt + G() * .03, 0, 0); D.n.push(0, 1, 0); D.s.push(L * (i == 1 ? 1 : .8), w, [1, 3, 5, 7, 11, 15][Math.floor(R() * 6)], R()); D.c.push(ph, R(), k); } }
    d -= row; }
  const dm = strokesMesh(D, new THREE.ShaderMaterial({ side: 2, uniforms: W, vertexShader: VERT.replace('void main(){', WAVE.replace('uniform float uT;', '') + 'void main(){').replace('vC=iC;', 'vC=dash(iP,iC.y,iC.z);').replace('dv*q.x*iS.x+ac*q.y*iS.y', '(dv*q.x*iS.x+ac*q.y*iS.y)*(.80+.32*sin(uT*1.25+iC.x*6.283))'), fragmentShader: FRAG })); dm.name = 'water'; scene.add(dm); }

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
let mx = 0, my = 0, need = 1, scale = 2, gx = 0, gy = EYE, gz = 0, calm = 1; const flip = new THREE.Matrix4().makeScale(1, -1, 1);
function size() { const w = innerWidth, h = innerHeight, s = scale; ren.setPixelRatio(s); ren.setSize(w, h, false); rt?.dispose(); rt = new THREE.WebGLRenderTarget(w * s, h * s, { samples: 0, minFilter: THREE.LinearFilter }); post.uniforms.t.value = rt.texture; post.uniforms.r.value.set(w * s, h * s); need = 1; }
function draw() { const H = 1000, Wd = H * innerWidth / innerHeight, cx = 712; cam.matrixAutoUpdate = rcam.matrixAutoUpdate = false;
  cam.matrixWorld.makeTranslation(gx + mx * .7 * calm, gy + my * .2 * calm, gz); cam.matrix.copy(cam.matrixWorld); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); proj(cam, cx - Wd / 2, cx + Wd / 2, 28, 1028); cam.matrixWorldAutoUpdate = false;
  rcam.matrixWorldAutoUpdate = false; rcam.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flip); rcam.matrixWorld.copy(rcam.matrixWorldInverse).invert(); proj(rcam, -500, 1900, 345, 1900);
  RP.multiplyMatrices(rcam.projectionMatrix, cam.matrixWorldInverse);
  const wat = scene.children.filter(o => o.name === 'water'); wat.forEach(o => o.visible = false); U.uClip.value = 0; ren.setRenderTarget(refl); ren.clear(); ren.render(scene, rcam);
  wat.forEach(o => o.visible = true); U.uClip.value = -99; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, cam); ren.setRenderTarget(null); ren.render(ps, cam); }
addEventListener('resize', size); addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; need = 1; });
/* about half a minute: from out on the river to the exact spot where he stood, then the canvas itself */
const RIDE = 27, still = Q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches, pic = document.getElementById('pic'), cap = document.getElementById('cap'), veil = document.getElementById('veil');
const ease = t => t * t * t * (t * (t * 6 - 15) + 10), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
function placePicture(k) { const h = innerHeight, u = h / 1000, W0 = 1400 * u, H0 = 1058 * u, x0 = innerWidth / 2 - 712 * u, y0 = -28 * u, fit = Math.min(.84 * h / H0, .9 * innerWidth / W0), z = mix(1, fit, k);
  pic.style.width = W0 + 'px'; pic.style.height = H0 + 'px'; pic.style.transform = `translate(${mix(x0, (innerWidth - W0 * fit) / 2, k)}px,${mix(y0, (h - H0 * fit) * .42, k)}px) scale(${z})`; }
function pose(t) { const p = cl(t / RIDE), e = mix(p, ease(p), .72), q = 1 - e; gx = -1.5 * q - .25 * Math.sin(p * 3.1416); gz = 5 * q; gy = EYE - .28 * q + .025 * Math.sin(t * 1.1) * (1 - sm(.8, 1, p)); calm = 1 - sm(.7, .97, p); U.uT.value = t;
  veil.style.opacity = .45 * (1 - sm(0, 1.8, t)) + sm(RIDE + 4, RIDE + 7, t); pic.style.opacity = sm(RIDE + .4, RIDE + 3.6, t); placePicture(sm(RIDE + 4, RIDE + 10, t)); cap.style.opacity = sm(RIDE + 18, RIDE + 20, t); speak(t); }
// an imagined memoir: the facts are sourced in research/FINDINGS.md, the words are ours
const LINES = [[2, 'It was the summer of 1869. I had no money, and no name. I had Renoir, at the next easel.'], [11, 'We came here to paint light on moving water. It would not keep still for us, so the brush learned to hurry.'],
  [19.8, 'I called these my bad sketches. The real picture, I said, was only a dream.'], [32, 'My Camille was alive that summer. She was at home nearby, with our little boy.'], [39.2, 'She had ten years left. And I was here, looking at the light.']];
const say = document.getElementById('say'), words = say.querySelector('p'), door = document.getElementById('door'); let ac = null, voices = null, playing = [], began = false;
const loadVoices = () => Promise.all(LINES.map((_, i) => fetch(`still/voice${i + 1}.mp3`).then(r => r.arrayBuffer()))); const raw = loadVoices().catch(() => null);
function speak(t) { let i = -1; LINES.forEach((l, k) => { if (t >= l[0]) i = k; }); const len = i < 0 ? 0 : (voices?.[i]?.duration ?? 7), a = i < 0 ? 0 : sm(0, .7, t - LINES[i][0]) * (1 - sm(len + .3, len + 1.2, t - LINES[i][0])); say.style.opacity = a; say.classList.toggle('hung', t > RIDE + 3.5); if (i >= 0 && words.textContent !== LINES[i][1]) words.textContent = LINES[i][1]; }
async function begin() { began = true; door.classList.add('gone'); playing.forEach(p => { try { p.stop(); } catch { } }); playing = []; start = performance.now(); const mine = start;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const r = await raw; voices ??= r && await Promise.all(r.map(b => ac.decodeAudioData(b)));
    if (!voices || mine !== start) return; const t = (performance.now() - start) / 1000; LINES.forEach(([at], i) => { const n = ac.createBufferSource(); n.buffer = voices[i]; n.connect(ac.destination); if (at >= t) { n.start(ac.currentTime + at - t); playing.push(n); } }); window.__sched = playing.length; } catch (e) { console.warn('no narration', e); } }
door.querySelector('button').addEventListener('click', e => { e.stopPropagation(); begin(); });
size(); let start = performance.now(), last = start, slow = 0; const fixed = Q.has('t') ? +Q.get('t') : null;
document.addEventListener('click', () => { if ((performance.now() - start) / 1000 > RIDE + 18) begin(); });
(function loop() { requestAnimationFrame(loop); const now = performance.now(), dt = now - last; last = now;
  if (still) { door.classList.add('gone'); veil.style.opacity = 0; if (LIVE) { U.uT.value = (now - start) / 1000; need = 1; } } else { const t = fixed ?? (began ? (now - start) / 1000 : 0); if (fixed !== null) door.classList.add('gone'); pose(t); if (!began && fixed === null) { veil.style.opacity = .45; } need = t < RIDE + 8 || fixed !== null;
    if (t > 1 && t < RIDE) { slow = slow * .95 + (dt > 42 ? .05 : 0); if (slow > .5 && scale > 1) { scale = Math.max(1, scale - .35); slow = 0; size(); } } }
  if (need) { need = 0; draw(); window.__ready = true; } })();
window.__info = () => ({ strokes: S.p.length / 3, scale, gz });
