/* Starry Night over the Rhône (Musée d'Orsay, Paris) as one still view. The direction of every touch is read from the canvas itself.
   Canvas coordinates are 1400 x 1085. Horizon at y = 480; the couple, 1.65 m tall, put his eye about 5 m above the water, up on the quay. */
import { THREE, studio } from '../common/stroke.js';
const Q = new URLSearchParams(location.search), F = 1300, HZ = 480, EYE = 4.95, W = 1400, H = 1085, FAR = 150;
const [brush, img] = await Promise.all([new THREE.TextureLoader().loadAsync('../monet/still/brush.png'), new THREE.ImageLoader().loadAsync('images/rhone.jpg')]);
brush.generateMipmaps = true; brush.minFilter = THREE.LinearMipmapLinearFilter; brush.anisotropy = 4;
const S = studio({ F, HZ, EYE, CX: 700, brush, seed: 1888 }), { R, rr, G, mix, cl, V, at, gd, vary, dab, under, quadT, line, U } = S;
const canvas2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
const cx = canvas2(W, H); cx.filter = 'blur(1.3px)'; cx.drawImage(img, 0, 0, W, H); const D = cx.getImageData(0, 0, W, H).data;
const fold = (x, a, b) => { const m = b - a; x = (((x - a) % (2 * m)) + 2 * m) % (2 * m); return a + (x > m ? 2 * m - x : x); }, fx = x => fold(x, 12, 1390), fy = y => fold(y, 14, 1078);
const raw = (x, y) => { const i = ((fy(y) | 0) * W + (fx(x) | 0)) * 4; return [D[i] / 255, D[i + 1] / 255, D[i + 2] / 255]; };
/* which way his brush went: the direction along which the paint changes least */
const gw = W >> 1, gh = H >> 1, ANG = new Float32Array(gw * gh), COH = new Float32Array(gw * gh); {
  const L = new Float32Array(gw * gh); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = (y * 2 * W + x * 2) * 4; L[y * gw + x] = D[i] * .3 + D[i + 1] * .59 + D[i + 2] * .11; }
  const A = [0, 1, 2].map(() => new Float32Array(gw * gh)); for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x, a = L[i + 1] - L[i - 1], b = L[i + gw] - L[i - gw]; A[0][i] = a * a; A[1][i] = b * b; A[2][i] = a * b; }
  const box = (a, r) => { for (const [n, m, s, t] of [[gh, gw, 1, gw], [gw, gh, gw, 1]]) { const o = new Float32Array(m); for (let j = 0; j < n; j++) { let q = 0; for (let k = -r; k < m; k++) { if (k + r < m) q += a[j * t + (k + r) * s]; if (k - r - 1 >= 0) q -= a[j * t + (k - r - 1) * s]; if (k >= 0) o[k] = q; } for (let k = 0; k < m; k++) a[j * t + k * s] = o[k]; } } };
  A.forEach(a => { box(a, 4); box(a, 4); }); for (let i = 0; i < gw * gh; i++) { const [a, b, c] = [A[0][i], A[1][i], A[2][i]]; ANG[i] = .5 * Math.atan2(2 * c, a - b) + Math.PI / 2; COH[i] = Math.hypot(a - b, 2 * c) / (a + b + 1e-3); } }
const way = (x, y) => { const X = fx(x), i = Math.min(gh - 1, fy(y) >> 1) * gw + Math.min(gw - 1, X >> 1), a = ANG[i] + G() * (.55 - .4 * COH[i]); return [Math.cos(a), Math.sin(a)]; };
/* colour gathered along the touch, so each is one loaded brush */
const load = (x, y, [a, b], l) => { const t = [0, 0, 0]; for (let i = -2; i < 3; i++) raw(x + a * l * i * .17, y + b * l * i * .17).forEach((v, k) => t[k] += v / 5); const m = t[0] * .3 + t[1] * .59 + t[2] * .11; return t.map(v => (m + (v - m) * 1.16) * 1.13 + .012); };
const P = (...n) => { const o = []; for (let i = 0; i < n.length; i += 2) o.push([n[i], n[i + 1]]); return o; }, curve = p => x => { for (let i = 1; i < p.length; i++) if (x < p[i][0]) return mix(p[i - 1][1], p[i][1], cl((x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]))); return p[p.length - 1][1]; };
const foot = curve(P(-300,800,0,638,100,588,200,552,300,527,400,515,550,508,690,496,1000,503,1200,507,1400,514,1700,520)), top = curve(P(-300,400,20,405,50,385,92,385,120,425,140,400,158,350,184,398,192,428,240,412,262,428,300,430,430,428,550,434,680,440,740,456,843,462,857,436,870,466,1000,484,1400,486,1700,486));
const dw = y => y <= HZ + EYE * F / FAR ? FAR : gd(y), db = x => dw(foot(x));

/* ---------- who and what stands in front ---------- */
const FIG = [
 [790, P(525,737,560,742,640,752,700,750,760,755,780,768,850,770,890,768,935,757,900,785,820,790,640,788,560,772), 7],
 [826, P(500,778,525,782,580,800,645,800,700,785,830,783,815,800,745,800,690,808,640,822,600,830,545,814), 7],
 [792, P(945,750,1000,768,1080,779,1076,791,980,789,940,772), 6],
 [1070, P(1040,862,1022,873,1028,895,1008,915,1001,960,1002,985,1015,987,1017,1005,1009,1050,1001,1070,1028,1072,1041,1030,1049,992,1058,1040,1061,1074,1086,1074,1081,1010,1078,960,1076,915,1060,897,1060,873), 4.6],
 [1074, P(1083,878,1074,895,1080,920,1077,960,1082,1010,1086,1076,1110,1078,1132,1066,1136,1000,1133,950,1140,935,1126,910,1108,901,1104,880,1093,873), 4.6]];
const MAST = [[703,572,703,768,6.5],[650,588,650,802,5.5],[851,557,851,772,5],[703,578,676,746,2.4],[703,578,768,752,2.4],[650,690,684,750,2.2],[703,662,735,745,2]];
const mk = canvas2(W, H); mk.fillStyle = mk.strokeStyle = '#fff'; mk.lineJoin = 'round'; for (const [, p] of FIG) { mk.lineWidth = 9; mk.beginPath(); p.forEach((q, i) => i ? mk.lineTo(...q) : mk.moveTo(...q)); mk.closePath(); mk.fill(); mk.stroke(); } for (const [a, b, c, d, w] of MAST) { mk.lineWidth = w + 5; mk.beginPath(); mk.moveTo(a, b); mk.lineTo(c, d); mk.stroke(); }
const M = mk.getImageData(0, 0, W, H).data, hid = (x, y) => M[((fy(y) | 0) * W + (fx(x) | 0)) * 4 + 3] > 40;
const clear = (x, y, sx = 6, sy = 1.4) => { if (!hid(x, y)) return [x, y]; for (let k = 1; k < 50; k++) { const a = x + G() * k * sx, b = y + G() * k * sy; if (!hid(a, b)) return [a, b]; } return null; };
const LAMP = [[216,282,650],[338,432,545],[498,562,535],[618,682,520],[752,824,512],[876,984,508],[1118,1152,560],[1222,1278,530],[1294,1346,535],[1362,1412,540]], shore = curve(P(-300,1300,0,1085,120,1010,330,925,560,868,640,828,700,796,860,770,960,768,1080,800,1200,880,1400,960,1700,1000));
const inLamp = (x, y) => y > foot(x) + 8 && y < shore(x) && LAMP.some(([a, b, t]) => { const X = fx(x); return X > a && X < b && y > t; }), gold = c => c[0] > c[2] * .92 && c[0] + c[1] > .62;

/* ---------- sky ---------- */
const STAR = P(530,130,665,150,772,182,868,248,965,222,948,135,366,180,72,200,1284,213,1366,246,1205,325,525,22,757,18,962,18,551,282,571,372,927,370,467,258,1282,115,1095,143,1055,372,1318,381,1206,70,1240,102,254,126,1181,172,1316,40,179,54,606,288).map((p, i) => [...p, [40,38,46,38,42,36,42,38,34,34,36,34,28,30,24,22,18,17,17,15,13,13,14,12,20,26,18,12,14][i]]);
under(quadT(at(-900, 620, 190), at(2300, 620, 190), at(2300, -900, 190), at(-900, -900, 190)), [.10, .22, .42]);
const inStar = (x, y, k = 1) => STAR.find(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < r * r * k), sky = (n, l0, l1, w0, w1, d) => { for (let i = 0; i < n; i++) { let x = rr(-330, 1730), y = rr(-240, 500); if (y > top(x) + 16) continue; let X = x, Y = y; if ((x < 12 || x > 1390 || y < 14) && inStar(fx(x), fy(y), 1.7)) { X = fx(x) + 95; Y = fy(y) + 60; if (inStar(X, Y, 1.7)) continue; } if (inStar(x, y, .8)) continue; const l = rr(l0, l1), v = way(X, Y); dab(at(x, y, d - R()), V(v[0], -v[1], 0), l * d / F, rr(w0, w1) * d / F, vary(load(X, Y, v, l), .02)); } };
sky(17000, 44, 62, 14, 20, 189); sky(24000, 22, 42, 6.5, 10, 187);
const star = S.set(); for (const [x, y, r] of STAR) { const d = 185, k = d / F;
  for (let i = 0, n = 60 + r * 7; i < n; i++) { const a = R() * 6.283, q = r * Math.sqrt(R()) * 1.02, u = Math.cos(a), v = Math.sin(a), X = x + u * q, Y = y + v * q, l = rr(.32, .55) * r; S.dab(at(X, Y, d - .8 * (1 - q / r)), V(u, -v, 0).add(V(G() * .25, G() * .25, 0)), l * k, rr(3.2, 5.4) * k * (r > 20 ? 1 : .75), vary(load(X, Y, [u, v], l * .7).map(c => c * 1.07), .03), null, star); }
  for (let i = 0; i < 9; i++) S.dab(at(x + G() * r * .13, y + G() * r * .13, d - 2 - R()), V(G(), G(), 0), r * .34 * k, r * .22 * k, vary([.97, .96, .72], .04), null, star); }

/* ---------- the town, the quay, the lamps ---------- */
{ for (let x = -330; x < 1730; x += 20) { const a = db(x), b = db(x + 20); under(quadT(at(x, foot(x) + 3, a + 3), at(x + 20, foot(x + 20) + 3, b + 3), at(x + 20, top(x + 20) + 9, b + 3), at(x, top(x) + 9, a + 3)), [.07, .11, .17]); } }
for (let i = 0; i < 34000; i++) { const big = i < 9000, x = rr(-330, 1730), a = top(x), b = foot(x) + 2, y = rr(a - 2, b); const X = fx(x), Y = x < 12 ? cl(y - foot(x) + foot(X), top(X), foot(X)) : y, d = db(x) - (big ? 0 : .1 + .3 * R()), v = x < 12 && y > b - 90 ? [.9, -.42] : way(X, Y), l = big ? rr(24, 34) : rr(11, 24); dab(at(x, y, d), V(v[0], -v[1], 0), l * d / F, (big ? rr(10, 14) : rr(3.6, 6)) * d / F, vary(load(X, Y, v, l), .02)); }
const glow = S.set(); for (const [x, y, r] of [[525,472,17],[632,470,16],[384,468,13],[242,470,17],[771,480,8],[799,481,8],[884,488,6],[923,490,8],[957,491,8],[1012,491,7],[1118,499,8],[1237,498,9],[1298,498,17],[1356,498,17],[305,465,6]]) for (let i = 0; i < r * 5; i++) { const a = R() * 6.283, q = r * Math.sqrt(R()), d = db(x) - .6 - .3 * R(); S.dab(at(x + Math.cos(a) * q, y + Math.sin(a) * q * .9, d), V(-Math.sin(a), -Math.cos(a), 0), r * .62 * d / F, r * .24 * d / F, vary(q < r * .45 ? [.99, .90, .46] : [.86, .66, .20], .06), null, glow); }

/* ---------- river and shore: base coat, then his touches ---------- */
under(quadT(V(-90, -.05, -1), V(90, -.05, -1), V(200, -.05, -FAR - 2), V(-200, -.05, -FAR - 2)), [.06, .13, .26]);
const dark = (x, y) => { for (let k = 0; k < 24; k++) { const c = clear(x + G() * k * 7, y + G() * 6); if (!c) continue; const q = raw(...c); if (!gold(q)) return c; } return null; };
const river = S.set(), wet = (n, l0, l1, w0, w1, lift) => { for (let i = 0; i < n; i++) { const x = rr(-330, 1730), y = 500 + 730 * R() ** 1.05; if (y < foot(x) - 1) continue; const w = y < shore(x), p = inLamp(x, y) ? dark(x, y) : clear(x, y); if (!p) continue; const d = dw(y) - lift, v = way(...p), l = rr(l0, l1); if (w) { v[1] *= .45; } S.dab(at(x, y, d), V(v[0], -v[1], 0), l * d / F, rr(w0, w1) * d / F, vary(load(...p, v, l), .02), null, w ? river : S.main); } };
wet(21000, 40, 58, 13, 18, 0); wet(34000, 18, 40, 4.6, 8, .06);
/* lamplight on water stays beneath its lamp wherever you stand */
const gleam = S.set(); for (let i = 0; i < 120000; i++) { const x = rr(-330, 1730), y = rr(505, 960); if (!inLamp(x, y)) continue; const p = clear(x, y, 1.5, 7); if (!p) continue; const c = raw(...p); if (!gold(c)) continue; const d = dw(y) * (.955 - .005 * R()), l = rr(13, 25); S.dab(at(x, y, d), V(1, G() * .16, 0), l * d / F, rr(4.4, 7) * d / F, vary(c.map((q, j) => q * [1.34, 1.27, .82][j] + [.05, .04, 0][j]), .04), null, gleam); }

/* ---------- boats and the two walkers ---------- */
for (const [f, p, s] of FIG) { const d = gd(f), k = d / F, xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.min(...xs), b = Math.max(...xs), t = Math.min(...ys), u = Math.max(...ys), path = new Path2D(); p.forEach((q, i) => i ? path.lineTo(...q) : path.moveTo(...q)); path.closePath();
  under(THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), []).flat().map(i => at(p[i][0], p[i][1], d)), [.07, .10, .15]);
  for (let i = 0, n = (b - a) * (u - t) / (s * s) * 5.5; i < n; i++) { const x = rr(a, b), y = rr(t, u); if (!mk.isPointInPath(path, x, y)) continue; const v = way(x, y), w = (x - a) / (b - a) * 2 - 1, l = s * rr(1.9, 3.4); dab(at(x, y, d - .02 - (f > 1000 ? .16 * Math.sqrt(1 - w * w) : .1 * R())), V(v[0], -v[1], 0), l * k, s * rr(.55, .85) * k, vary(load(x, y, v, l), .02)); } }
for (const [a, b, c, e, w] of MAST) { const d = gd(a === 650 ? 812 : 785) - .15; line(at(a, b, d), at(c, e, d), w * d / F, [.07, .09, .13]); }

S.strokes(); S.layGround();
S.strokes(star, { colour: 'vC=iC*(1.+.10*sin(uT*(.7+iS.w)+iS.w*40.));', grow: '(1.+.06*sin(uT*1.1+iP.x*.4))' }); S.strokes(glow, { colour: 'vC=iC*(1.+.05*sin(uT*3.+iS.w*9.));' });
S.strokes(river, { colour: 'vC=iC*(1.+.12*sin(uT*.9+iS.w*6.28+iP.z*.5));' });
S.strokes(gleam, { colour: `float cX=inverse(viewMatrix)[3].x, cd=-iP.z/${FAR}.; vp.x+=cX*(1.-cd)+.0016*-iP.z*sin(uT*1.4+iP.z*1.7+iS.w*2.); vC=iC*(1.+.12*sin(uT*1.6+iS.w*6.28));` });
const view = S.show(document.getElementById('c'), { x0: 0, x1: 1400, y0: 88, y1: 1084, rwin: [0, 1400, 200, 1000], clear: 0x0d1f3c });
let mx = 0, my = 0, need = 1; const LIVE = Q.has('live'); view.size(); addEventListener('resize', () => { view.size(); need = 1; }); addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; need = 1; });
const t0 = performance.now(); (function loop() { requestAnimationFrame(loop); if (LIVE) { U.uT.value = (performance.now() - t0) / 1000; need = 1; } if (need) { need = 0; view.draw(mx * .9, EYE + my * .3, 0); window.__ready = true; } })();
window.__info = () => ({ strokes: [S.main, star, glow, river, gleam].map(s => s.p.length / 3) });
