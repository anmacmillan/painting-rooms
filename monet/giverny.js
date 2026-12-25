/* Giverny, 1899: the footbridge as one still view, after The Japanese Footbridge (National Gallery of Art, Washington).
   Canvas coordinates are 1400 x 1129. The horizon at y = 300 makes the far handrail fall where Monet put it. */
import { THREE, studio } from '../common/stroke.js';
const Q = new URLSearchParams(location.search), F = 1300, HZ = 300, EYE = 1.9;
const [brush, img] = await Promise.all([new THREE.TextureLoader().loadAsync('still/brush.png'), new THREE.ImageLoader().loadAsync('giverny/colour.png')]);
brush.generateMipmaps = true; brush.minFilter = THREE.LinearMipmapLinearFilter; brush.anisotropy = 4;
const S = studio({ F, HZ, EYE, CX: 700, brush, seed: 1899, light: `float D=-vW.z; float far=smoothstep(13.,24.,D); c=mix(c,vec3(.45,.55,.33),.30*far); c=mix(vec3(dot(c,vec3(.33))),c,1.-.12*far);
 float sun=smoothstep(.1,.9,sin(vW.x*.55+vW.y*.8+1.3)*sin(vW.x*.23-vW.y*.5+D*.21)+.35); c*=mix(vec3(.90,.95,1.0),vec3(1.13,1.10,.98),sun);
 float sh=smoothstep(1.3,.3,abs(D-8.7+.05*vW.x*vW.x))*step(vW.y,.12); c*=1.-.34*sh*vec3(1.,.92,.75);` }), { R, rr, G, mix, cl, V, at, gd, on, vary, mixc, dab, under, quadT, line, U } = S;
/* the canvas as a colour chart; beyond its edges it folds back on itself */
const cv = document.createElement('canvas'); cv.width = 700; cv.height = 564; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, 700, 564).data;
const fold = (x, m) => { x = ((x % (2 * m)) + 2 * m) % (2 * m); return x > m ? 2 * m - x : x; }, raw = (x, y) => { const i = (Math.min(563, fold(y, 1120) / 2 | 0) * 700 + Math.min(699, fold(x, 1396) / 2 | 0)) * 4; return [D[i] / 255, D[i + 1] / 255, D[i + 2] / 255]; };
const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, wood = c => c[2] > .36 && c[2] > c[0] + .035 && c[2] > c[1] * .80;
const leaf = (x, y, j = 14) => { for (let i = 0; i < 14; i++) { const c = raw(x + G() * j * (1 + i * .7), y + G() * j * (1 + i * .7)); if (!wood(c) && lum(c) < .66) return c; } return [.30, .42, .20]; };
const ns = (() => { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g); }; })();

/* ---------- the garden wall: willow and shrubs in depth ---------- */
under(quadT(at(-1500, 470, 30), at(2900, 470, 30), at(2900, -1500, 30), at(-1500, -1500, 30)), [.17, .25, .12]);
under(quadT(at(-1500, 452, 19), at(2900, 452, 19), at(2900, 380, 24), at(-1500, 380, 24)), [.16, .24, .11]);
for (let i = 0; i < 17000; i++) { const x = rr(-620, 2020), up = R() < .42, y = up ? rr(-900, -10) : rr(-20, 462), n = ns(x * .011, y * .009 + 7), d = mix(28.5, 17.2, cl(n * .75 + (y - 60) / 900 + .1 * G())), low = cl((y - 180) / 250);
  let c = leaf(x, y); const v = .72 + .62 * ns(x * .0085 + 40, y * .011) ** 1.4; c = vary(c.map(q => q * v), .03);
  const sway = (ns(x * .006 + 3, y * .004) - .5) * 1.1, k = d / F; dab(at(x, y, d), V(sway * (1 - low) + G() * (.25 + .5 * low), 1, 0), rr(12, 50) * k, rr(5, 14) * k, c); }
const mounds = []; for (let i = 0; i < 150; i++) { const y = rr(-60, 430); mounds.push([rr(-560, 1960), y, rr(38, 105) * (1 + .3 * R()), mix(26, 17.4, cl((y + 60) / 490 + .1 * G())), rr(.88, 1.22), R()]); }
mounds.sort((a, b) => b[3] - a[3]);
for (const [x, y, r, d, v, kind] of mounds) { const k = d / F, warm = G() * .05; for (let i = 0, n = r * 1.75; i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()), nx = Math.cos(a) * q, ny = Math.sin(a) * q, l = ny * .75 - nx * .35, px = x + nx * r * 1.15, py = y - ny * r * .85; if (py > 462) continue;
    let c = leaf(px, py, 10).map((q, j) => q * v * (1 + .42 * l) + (l > .35 ? [.07, .085, .025][j] * l : 0) + [warm, 0, -warm][j]); const droop = kind < .4; dab(at(px, py, d - .9 * Math.sqrt(1 - q * q)), droop ? V(nx * .8 + G() * .25, .75 - Math.abs(nx) * .5, 0) : V(nx + G() * .7, ny * .7 + G() * .7 + .2, 0), rr(12, 34) * k * (droop ? 1.3 : 1), rr(5, 11.5) * k, vary(c, .03)); } }
/* willow strings falling in front of it */
for (let i = 0; i < 90; i++) { const x = rr(-500, 1900), top = rr(-420, -60), len = rr(200, 520), d = rr(13.5, 17), g = R(); for (let y = 0; y < len; y += 13) dab(at(x + Math.sin(y * .01 + i) * 9 + G() * 4, top + y, d), V(G() * .3, 1, 0), rr(14, 26) / F * d, rr(4, 7) / F * d, vary(mixc([.30, .46, .20], [.55, .66, .32], g * .6 + .4 * R()), .05)); }

/* ---------- banks ---------- */
const bankL = d => -2.95 - .16 * Math.max(0, d - 8), bankR = d => 2.72 + .10 * Math.max(0, d - 8);
for (const [f, s] of [[bankL, -1], [bankR, 1]]) for (let d = -2; d < 17; d += .5) under(quadT(V(f(d), -.03, -d), V(f(d + .5), -.03, -d - .5), V(f(d + .5) + s * 9, .5, -d - .5), V(f(d) + s * 9, .5, -d)), [.15, .21, .09]);
for (let i = 0; i < 9000; i++) { const d = rr(1, 17), s = R() < .5 ? -1 : 1, o = R() ** 1.6 * 7, x = (s < 0 ? bankL(d) : bankR(d)) + s * o, p = V(x, .05 + o * .05 + rr(0, .22), -d), px = 700 + x / d * F; dab(p, V(G() * .7, 1, 0), rr(.12, .3), rr(.03, .06), vary(mixc(leaf(px, rr(470, 640), 40), [.26, .44, .20], .45), .05)); }

/* ---------- blades: each a few pulls from dark root to bright tip ---------- */
function blade(root, h, lean, wid, c0, c1, bend = 1) { const n = 5; let p = root.clone(); for (let i = 0; i < n; i++) { const t = (i + 1) / n, q = V(root.x + lean * h * t ** 1.8, root.y + h * (t - .32 * bend * Math.abs(lean) * t ** 3), root.z + .02 * i), dir = q.clone().sub(p); dab(p.clone().lerp(q, .5), dir, dir.length() * 1.55, wid * (1.1 - .6 * t), vary(mixc(c0, c1, t * .9 + .2 * R()), .04)); p = q; } }
function clump(px, py, n, spread, h, lean, wid, c0, c1, h0 = 0) { const o = on(px, py, h0), k = -o.z / F; for (let i = 0; i < n; i++) { const g = G(); blade(V(o.x + g * spread * k, h0 - .02, o.z + G() * .35), h * k * rr(.5, 1.1), lean + g * .55 + G() * .25, wid * k, c0, c1); } }
const DK = [.10, .20, .11], MD = [.24, .50, .22], LT = [.52, .72, .34], BL = [.22, .50, .38], RU = [.46, .27, .13];
clump(95, 690, 190, 110, 330, .05, 9, DK, [.27, .56, .27]); clump(60, 715, 70, 90, 260, .28, 8, [.17, .17, .09], LT); clump(150, 650, 60, 60, 210, .2, 7, DK, MD); clump(20, 735, 60, 80, 200, .1, 8, [.26, .16, .10], MD);
clump(770, 462, 120, 60, 135, 0, 6, [.18, .30, .14], [.60, .74, .45]); clump(700, 458, 60, 50, 110, -.2, 6, DK, [.50, .68, .42]); clump(860, 466, 70, 60, 120, .2, 6, [.2, .34, .16], [.56, .72, .40]); clump(500, 452, 70, 80, 120, 0, 6, DK, MD);
clump(1262, 655, 200, 85, 255, 0, 7.5, RU, [.38, .66, .27]); clump(1330, 690, 90, 70, 270, .1, 8, [.36, .24, .11], LT); clump(1100, 560, 120, 110, 150, -.05, 7, DK, [.36, .62, .32]); clump(330, 470, 120, 160, 120, 0, 6, DK, MD); clump(1010, 500, 110, 90, 120, 0, 6, DK, [.42, .66, .34]);
for (let i = 0; i < 96; i++) { const s = i % 2 ? 1 : -1, d = rr(2.7, 9.5), x = (s < 0 ? bankL(d) : bankR(d)) + s * rr(.05, 2.6), g = R(); for (let j = 0; j < 30; j++) blade(V(x + G() * .3, .03, -d + G() * .3), rr(.35, 1.0) * (d < 5 ? .62 : 1.25), G() * .6, .038, g < .25 ? RU : DK, g < .5 ? BL : g < .8 ? MD : LT); }
/* yellow flags beyond the bridge, violet ones by the near banks */
for (const [x0, x1, y0, y1, n] of [[815, 985, 322, 352, 26], [1070, 1145, 355, 400, 24], [1195, 1335, 268, 312, 34]]) for (let i = 0; i < n; i++) dab(at(rr(x0, x1), rr(y0, y1), 12.8), V(G(), 1, 0), .13, .085, vary(R() < .8 ? [.88, .68, .14] : [.95, .83, .36], .05));
for (let i = 0; i < 60; i++) { const s = R() < .5 ? -1 : 1, d = rr(3.6, 8), x = (s < 0 ? bankL(d) : bankR(d)) + s * rr(.1, 1.7), y = rr(.75, 1.25); for (let j = 0; j < 6; j++) dab(V(x + G() * .06, y + G() * .07, -d + .1), V(G(), 1, 0), .1, .055, vary(R() < .7 ? [.44, .36, .68] : [.68, .60, .84], .05)); }

/* ---------- the footbridge, near side at 9, far side at 10.2 ---------- */
const TOPR = [[-420, 420], [-300, 325], [-150, 235], [0, 168], [110, 126], [280, 86], [440, 63], [620, 49], [810, 48], [980, 62], [1130, 88], [1270, 120], [1400, 158], [1550, 215], [1700, 300], [1820, 390]], N = 9, FAR = 10.2;
const curve = off => x => { let i = 1; while (i < TOPR.length - 1 && x > TOPR[i][0]) i++; const [a, b] = [TOPR[i - 1], TOPR[i]], t = (x - a[0]) / (b[0] - a[0]), p0 = TOPR[Math.max(0, i - 2)], p3 = TOPR[Math.min(TOPR.length - 1, i + 1)], h = b[0] - a[0], m0 = (b[1] - p0[1]) / (b[0] - p0[0]) * h, m1 = (p3[1] - a[1]) / (p3[0] - a[0]) * h; return off + (2 * t ** 3 - 3 * t * t + 1) * a[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * b[1] + (t ** 3 - t * t) * m1; };
const w3 = (x, y, d) => { const p = at(x, y, N); return V(p.x, p.y, -d); }, TQ = [.29, .55, .53], TL = [.60, .77, .75], LI = [.55, .61, .76], TD = [.15, .35, .37], BR = [.24, .15, .16];
function beam(off, d, half, dim = 0) { const f = curve(off); for (let x = -420; x < 1820; x += 20) { const a = w3(x, f(x), d), b = w3(x + 20, f(x + 20), d), h = half / F * N, u = V(0, h, 0); under(quadT(a.clone().sub(u), b.clone().sub(u), b.clone().add(u), a.clone().add(u)), mixc(TD, [.1, .2, .15], dim)); }
  for (const [o, c, w] of [[-.62, TD, .8], [-.15, TQ, .95], [.2, mixc(TQ, TL, .3), .85], [.78, R() < .5 ? TL : [.72, .82, .80], .42]]) for (let x = -420; x < 1820; x += half * 1.05) { const L = rr(half * 2.6, half * 6), y = f(x) - o * half + G() * half * .16, a = w3(x, y, d), b = w3(x + 30, f(x + 30) - o * half, d); if (w < .5 && R() < .22) continue;
    const cc = R() < .05 ? mixc(TQ, LI, .75) : R() < .08 ? mixc(TQ, TL, .6) : c; dab(a.add(V(0, 0, .03 + .02 * R())), b.sub(w3(x, f(x) - o * half, d)), L / F * N, half * w * rr(.8, 1.2) / F * N, vary(mixc(cc, [.20, .38, .28], dim), .035)); } }
function post(x, d, half, y0, y1, dim = 0) { const a = w3(x, y0, d), b = w3(x, y1, d), h = half / F * N; under(quadT(V(a.x - h, b.y, -d), V(a.x + h, b.y, -d), V(a.x + h, a.y, -d), V(a.x - h, a.y, -d)), TD);
  for (const [o, c] of [[-.6, LI], [-.1, TQ], [.3, TQ], [.68, TD]]) for (let y = y0; y < y1; y += half * .75) dab(w3(x + o * half + G() * 2, y, d).add(V(0, 0, .06 + .02 * R())), V(G() * .05, 1, 0), rr(34, 62) / F * N, half * .72 / F * N, vary(mixc(R() < .16 ? TL : c, [.20, .38, .28], dim), .04)); }
const POSTS = [-250, 112, 447, 812, 1138, 1490];
for (const x of POSTS) post(x, FAR, 11, curve(0)(x), curve(228)(x), .3); beam(125, FAR, 8, .3); beam(0, FAR, 8.5, .25); beam(248, FAR, 18, .5);
{ const f = curve(262); for (let x = -420; x < 1820; x += 40) under(quadT(w3(x, f(x), N), w3(x + 40, f(x + 40), N), w3(x + 40, f(x + 40), FAR), w3(x, f(x), FAR)), BR); for (let i = 0; i < 900; i++) { const x = rr(-420, 1820); dab(w3(x, f(x) + 3, rr(N, FAR)), V(1, -(f(x + 10) - f(x)) / 10, 0), .4, .06, vary(R() < .7 ? BR : [.20, .24, .40], .04)); } }
beam(246, N, 23); beam(125, N, 9.5); beam(0, N, 10.5); for (const x of POSTS) { post(x, N - .02, 14, curve(2)(x), curve(232)(x)); const y = curve(230)(x); for (let i = 0; i < 9; i++) dab(w3(x + G() * 18, y + G() * 5, N - .1), V(1, 0, 0), .24, .06, vary(TL, .05)); }
{ const f = curve(271); for (let x = -420; x < 1820; x += 13) dab(w3(x, f(x) + G() * 2, N - .03), V(1, -(f(x + 10) - f(x)) / 10, 0), rr(.25, .5), .045, vary(R() < .7 ? BR : [.30, .22, .40], .04)); }

/* ---------- water ---------- */
const uni = { tR: { value: S.refl.texture }, uRP: { value: S.RP } }, WD = `uniform sampler2D tR; uniform mat4 uRP; vec3 mir(vec3 w,vec2 j,float l){ vec4 q=uRP*vec4(w.x,0.,w.z,1.); vec2 u=q.xy/q.w*.5+.5+j; return textureLod(tR,clamp(u,.003,.997),l).rgb; }`;
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 26).rotateX(-1.5708).translate(0, 0, -8), new THREE.ShaderMaterial({ uniforms: { ...U, ...uni }, vertexShader: 'varying vec3 vW; void main(){vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vW; uniform float uT; ${WD} void main(){ gl_FragColor=vec4(mir(vW,vec2(0.),3.)*vec3(.62,.68,.62),.3); }` })); m.name = 'water'; m.frustumCulled = false; S.scene.add(m); }
const wet = S.set(), pads = S.set(), UP = V(0, 1, 0), pale = c => lum(c) > .47 && c[2] > c[0] * .72 && c[2] > .37;
const anyX = d => rr(bankL(d) - .3, bankR(d) + .3);
for (let i = 0; i < 26000; i++) { const y = 452 + 760 * R() ** 1.15, d = gd(y), x = anyX(d), px = 700 + x / d * F, z = y - HZ; let c = null; for (let k = 0; k < 10 && !c; k++) { const q = raw(px + G() * 16 * (1 + k), y + G() * 7 * (1 + k)); if (!pale(q) && lum(q) < .5) c = q; } c ??= [.25, .32, .16];
  const L = (13 + z * .045) * rr(.6, 1.5) * d * d / (EYE * F), w = (4 + z * .009) * rr(.7, 1.3) / F * d; dab(V(x, .004 + .006 * R(), -d), V(x / d + G() * .04, 0, -1).normalize(), L, w, vary(c, .025), UP, wet); }
S.strokes(wet, { water: 1, uniforms: uni, decl: WD, colour: 'vec3 m=mir(iP,vec2(iS.w-.5,sin(uT*.9+iS.w*6.28)*.5)*vec2(.006,.012),2.5); vC=mix(m*vec3(.80,.86,.80),iC,.52);' });
/* lily rafts: wherever the canvas is pale there is a pad */
let np = 0; for (let i = 0; i < 90000 && np < 14000; i++) { const y = 455 + 760 * R(), d = gd(y), x = anyX(d), px = 700 + x / d * F, q = raw(px, y); if (!pale(q) || (lum(q) < .53 && R() < .55)) continue; np++; const z = y - HZ, L = (9 + z * .056) * (R() < .3 ? rr(.35, .6) : rr(.7, 1.6)), k = d / F;
  const c = vary(R() < .10 ? [.36, .56, .38] : R() < .10 ? [.70, .61, .77] : q.map(v => (v - .5) * 1.12 + .555), .03); dab(V(x, .02 + .02 * R(), -d), V(1, 0, G() * .35), L * k, L * k * rr(.34, .66), c, UP, pads); if (R() < .3) dab(V(x + L * k * .1, .012, -d + L * k * .45), V(1, 0, G() * .2), L * k, L * k * .35, vary([.14, .25, .15], .03), UP, pads); }
S.strokes(pads);
/* blossoms */
const W1 = [.97, .95, .91], PK = [.93, .74, .76], RD = [.72, .28, .34], YE = [.90, .86, .42];
function bloom(px, y, yellow = 0, k = 1) { const o = on(px, y), s = (13 + (y - HZ) * .033) / F * -o.z * k * rr(.72, 1.22), open = rr(1.5, 2.9), tip = G() * .35, pink = R() ** 1.5; for (let i = 0; i < 9; i++) dab(V(o.x + G() * s * .7, .03, o.z + .02), V(1, G() * .3, 0), s * .8, s * .3, vary(yellow ? [.62, .62, .24] : R() < .6 ? RD : PK, .05));
  for (let i = 0; i < 15; i++) { const a = (R() - .5) * open + tip, r = s * rr(.3, .78); dab(V(o.x + Math.sin(a) * r * .75, .05 + Math.cos(a) * r * .62 + s * .12, o.z + .04 + .02 * (i % 3)), V(Math.sin(a), Math.cos(a) * .85 + .1, 0), s * rr(.45, .8), s * rr(.2, .36), vary(yellow ? mixc(YE, [.97, .95, .72], R()) : mixc(W1, PK, cl(pink * .55 + G() * .35)), .03)); }
  for (let i = 0; i < (yellow || pink < .3 ? 3 : 0); i++) dab(V(o.x + G() * s * .12, .05 + s * .28, o.z + .12), V(G(), 1, 0), s * .28, s * .16, vary(yellow ? [.86, .68, .20] : [.95, .80, .38], .04)); }
for (const [x, y] of [[145, 884], [215, 880], [362, 878], [118, 918], [597, 866], [706, 872], [668, 842], [805, 828], [1030, 806], [765, 768], [960, 734], [900, 790], [865, 722], [378, 636], [240, 626], [493, 630], [600, 640], [960, 612], [900, 614], [1030, 614], [870, 596], [690, 588], [740, 494], [848, 548], [946, 546], [806, 552], [368, 572], [282, 566], [320, 526], [430, 494], [548, 470], [440, 462], [640, 462], [360, 490], [768, 486], [1500, 860], [1610, 800], [-90, 860], [-170, 790], [98, 1106]]) bloom(x + G() * 5, y);
for (let i = 0; i < 46; i++) { const y = rr(470, 660), d = gd(y); const x = rr(200, 1190); if (pale(raw(x, y))) bloom(x, y, R() < .25 ? 1 : 0, .55); }
for (const [x, y, k] of [[85, 778, 1], [157, 780, .8], [398, 768, 1], [480, 752, .8], [958, 926, 1.1], [1250, 882, 1], [1105, 626, 1], [835, 524, 1], [905, 512, .9], [668, 552, 1], [1395, 900, .9], [1560, 930, 1]]) bloom(x, y, 1, k);

S.strokes(); S.layGround();
const view = S.show(document.getElementById('c'), { x0: 0, x1: 1400, y0: 12, y1: 1117, rwin: [-900, 2300, 290, 2100], clear: 0x2c4020 });
let mx = 0, my = 0, need = 1; const LIVE = Q.has('live'); view.size(); addEventListener('resize', () => { view.size(); need = 1; }); addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; need = 1; });
const t0 = performance.now(); (function loop() { requestAnimationFrame(loop); if (LIVE) { U.uT.value = (performance.now() - t0) / 1000; need = 1; } if (need) { need = 0; view.draw(mx * .6, EYE + my * .15, 0); window.__ready = true; } })();
window.__info = () => ({ strokes: (S.main.p.length + wet.p.length + pads.p.length) / 3, pads: np });
