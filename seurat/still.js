/* A Sunday on La Grande Jatte (Art Institute of Chicago) as one still view: every figure traced and stood at its own distance, all of it in separate touches.
   Canvas coordinates are 1686 x 1130. With the horizon at y = 205 the tall couple and the mother with the child agree on one eye level, 1.66 m. */
import { THREE, studio } from '../common/stroke.js';
const Q = new URLSearchParams(location.search), F = 1500, HZ = 205, EYE = 1.66;
const [brush, img] = await Promise.all([new THREE.TextureLoader().loadAsync('../monet/still/brush.png'), new THREE.ImageLoader().loadAsync('painting.jpg')]);
brush.generateMipmaps = true; brush.minFilter = THREE.LinearMipmapLinearFilter; brush.anisotropy = 4;
const S = studio({ F, HZ, EYE, CX: 843, brush, seed: 1886 }), { R, rr, G, mix, cl, V, at, gd, vary, mixc, dab, under, quadT, U } = S;
const canvas2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
const cx = canvas2(1686, 1130); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, 1686, 1130).data;
const X0 = 22, X1 = 1662, Y0 = 20, Y1 = 1110, fold = (x, a, b) => { const m = b - a; x = (((x - a) % (2 * m)) + 2 * m) % (2 * m); return a + (x > m ? 2 * m - x : x); }, idx = (x, y) => (fold(y, Y0, Y1) | 0) * 1686 + (fold(x, X0, X1) | 0);
const raw = (x, y) => { const i = idx(x, y) * 4; return [D[i] / 255, D[i + 1] / 255, D[i + 2] / 255]; };
/* he mixed by eye: each touch leans a little to a pure hue, warm or cool, and the neighbours answer it */
const touch = c => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; c = c.map(v => (l + (v - l) * 1.28 - .5) * 1.10 + .53); const r = R(), k = .055 + .05 * R(); return r < .22 ? [c[0] + k, c[1] + k * .35, c[2] - k] : r < .44 ? [c[0] - k * .8, c[1] - k * .1, c[2] + k] : r < .52 ? [c[0] + k * .5, c[1] - k * .6, c[2] + k * .5] : vary(c, .022); };

const P = (...n) => { const o = []; for (let i = 0; i < n.length; i += 2) o.push([n[i], n[i + 1]]); return o; };
/* [foot y (which gives the distance), outline, nudge towards us] */
const FIG = [
 [1002, P(1312,235,1322,180,1345,170,1402,175,1432,230,1400,245,1398,290,1420,330,1436,380,1425,500,1480,515,1535,590,1560,760,1582,900,1614,940,1560,985,1450,1017,1330,997,1303,960,1318,890,1325,690,1335,560,1310,400,1312,370,1365,300,1330,290,1322,255)],
 [1002, P(1365,122,1430,117,1500,143,1547,200,1555,260,1540,332,1510,262,1475,207,1415,292,1408,285,1465,195,1400,150), .05],
 [930, P(1288,205,1305,200,1302,143,1380,139,1382,172,1345,180,1325,235,1325,290,1362,300,1312,380,1335,560,1325,690,1318,742,1240,747,1232,640,1250,500,1265,420,1285,330,1308,290,1312,215)],
 [1010, P(1185,922,1205,900,1240,903,1275,886,1310,900,1312,960,1325,1002,1300,1012,1270,962,1240,967,1227,1017,1205,1012,1215,950,1190,942)],
 [1034, P(1052,970,1070,948,1110,957,1160,973,1160,956,1182,960,1187,1000,1217,1037,1192,1032,1202,1060,1160,1027,1110,1012,1065,1017,1085,1000,1075,985)],
 [955, P(638,935,650,888,675,868,685,828,720,783,790,772,830,740,892,743,887,757,835,754,802,795,797,830,810,900,802,932,765,917,775,870,745,852,727,900,730,947,705,937,690,880,670,962,645,964)],
 [1022, P(10,962,75,958,105,868,140,851,200,873,262,933,300,898,395,860,400,815,378,800,410,768,450,756,491,783,494,830,472,855,499,890,503,1012,420,1022,310,1020,285,1002,160,1022,10,1024)],
 [884, P(180,858,240,820,270,747,345,733,323,715,363,680,343,660,343,640,336,635,348,593,404,593,412,638,398,662,430,690,450,745,450,757,402,770,378,800,397,820,390,857,340,842,300,792,240,852,190,864)],
 [884, P(249,815,295,646,302,643,306,652,298,655,257,819), .03],
 [908, P(485,690,488,650,515,610,560,610,584,640,570,667,572,695,600,730,607,790,612,825,642,845,647,880,622,907,540,907,503,905,528,850,523,820,528,740,550,712,515,692)],
 [672, P(128,375,126,350,150,330,182,345,172,387,182,420,184,475,212,515,225,650,190,674,143,670,140,600,146,495,120,487,143,470,150,400)],
 [634, P(270,470,280,446,310,445,322,480,312,500,330,530,332,575,342,610,290,637,223,634,223,605,273,590,273,530,288,505)],
 [622, P(393,600,408,530,438,505,430,480,455,465,477,480,472,510,502,535,514,595,480,622,430,622)],
 [592, P(463,450,490,413,540,404,587,430,592,447,520,442), .05], [592, P(508,455,545,443,557,470,580,500,584,570,540,592,510,587,518,530,510,490)],
 [492, P(560,270,563,243,590,236,605,258,600,283,635,268,651,263,651,273,632,290,612,305,614,370,620,482,590,494,586,430,588,370,570,320,583,290)],
 [388, P(656,290,667,248,685,253,695,242,711,248,718,285,717,330,710,387,669,390,666,335,656,325)],
 [630, P(740,222,775,173,830,153,885,163,922,185,850,197,790,207), .08], [630, P(813,250,818,203,857,203,862,245,852,285,877,310,884,380,887,430,907,615,870,632,803,630,806,500,801,420,806,310,828,285)],
 [660, P(728,485,733,455,765,436,797,465,787,490,802,510,800,605,780,612,778,660,760,660,758,610,730,607,733,500)],
 [737, P(888,470,920,430,975,418,1040,438,1072,480,1030,472,980,467,930,464), .06], [737, P(946,520,948,490,985,476,1022,490,1027,530,1007,545,1024,590,1024,680,1072,700,1067,732,960,737,850,732,838,715,930,688,966,680,970,590,983,570,963,545)],
 [727, P(1068,530,1088,495,1125,493,1147,530,1162,590,1157,680,1184,690,1177,727,1075,727,1068,690,1098,640,1063,620,1058,583,1085,593,1100,618,1118,570,1083,545)],
 [462, P(1168,392,1193,350,1198,313,1224,313,1224,345,1252,370,1224,372,1228,425,1207,467,1198,430,1168,427,1188,385)],
 [387, P(1093,310,1103,238,1140,223,1167,270,1164,320,1157,387,1093,387)], [418, P(918,420,923,338,942,338,962,412,940,420)], [413, P(983,410,1028,333,1049,338,1057,412)], [425, P(878,405,888,383,927,383,927,427,890,427), .1],
 [474, P(338,345,360,326,400,343,404,362,380,359,387,400,400,440,377,474,360,442,363,362)], [374, P(468,372,470,290,478,276,489,290,488,374)], [446, P(623,442,638,363,662,363,677,430,692,447)], [440, P(684,436,720,388,740,388,740,434)],
 [524, P(1453,502,1458,423,1485,423,1493,455,1493,373,1535,368,1555,418,1543,348,1592,348,1607,440,1642,502,1560,527,1475,522)],
 [317, P(1241,317,1243,223,1259,223,1262,317)], [317, P(1264,317,1264,228,1287,228,1287,317)], [284, P(118,278,150,178,184,281,122,287)], [320, P(940,322,975,280,1005,280,1010,320)],
 [594, P(368,592,408,480,413,225,442,225,437,470,407,597)], [420, P(1053,416,1048,272,880,142,750,48,790,45,1040,233,1048,110,960,10,990,10,1060,80,1068,10,1082,10,1077,100,1077,240,1098,420)],
 [347, P(773,195,795,195,807,347,790,347)], [344, P(873,190,890,190,909,344,890,344)],
 ...[[1303,1323,292],[1366,1389,312],[1414,1433,382],[1474,1493,392],[1540,1561,384],[1581,1603,384],[1624,1646,384]].map(([a, b, y]) => [y, P(a, 5, b, 5, b + 3, y, a - 3, y)])];
/* what stands in front is masked out, and the ground and leaves behind are painted in from their neighbours */
const mk = canvas2(1686, 1130); mk.fillStyle = mk.strokeStyle = '#fff'; mk.lineWidth = 11; mk.lineJoin = 'round'; for (const [, p] of FIG) { mk.beginPath(); p.forEach((q, i) => i ? mk.lineTo(...q) : mk.moveTo(...q)); mk.closePath(); mk.fill(); mk.stroke(); }
const M = mk.getImageData(0, 0, 1686, 1130).data, hid = (x, y) => M[idx(x, y) * 4 + 3] > 40;
const behind = (x, y, ok = () => true) => { for (let k = 0; k < 60; k++) { const a = x + G() * k * 9, b = y + G() * Math.min(k, 10) * 1.6; if (!hid(a, b)) { const c = raw(a, b); if (ok(c)) return c; } } return null; };

const lum = (x, y) => { const c = raw(x, y); return c[0] * .3 + c[1] * .59 + c[2] * .11; }, blur = (x, y) => { let t = 0; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) t += lum(x + i * 2, y + j * 2); return t / 25; };
const edge = (x, y) => cl((Math.abs(blur(x - 7, y) - blur(x + 7, y)) + Math.abs(blur(x, y - 7) - blur(x, y + 7)) - .07) / .2);
/* ---------- sky, far shore, river, lawn ---------- */
const sz = () => rr(4.2, 8.2), put = (p, c, k, s, dir = V(G(), G() * .5 + .001, 0)) => dab(p, dir, s * 1.35 * k, s * .92 * k, touch(c));
under(quadT(at(-900, 230, 150), at(2600, 230, 150), at(2600, -900, 150), at(-900, -900, 150)), [.62, .70, .74]);
for (let i = 0; i < 9000; i++) { const x = rr(-300, 1950), y = rr(-240, 165); put(at(x, y, 149), raw(rr(24, 205), y > 20 ? cl(y + G() * 14, 22, 88) : rr(22, 60)), 149 / F, sz() * 1.25); }
for (let i = 0; i < 9500; i++) { const x = rr(-300, 1950), y = rr(150, 242), wall = y > 208, sx = x > 24 && x < 560 && !hid(x, y) ? x : rr(30, 215); if (!wall && y < 176 + 16 * Math.sin(x * .02) + 9 * Math.sin(x * .053)) continue; put(at(x, y, 60 - .5 * R()), raw(sx, wall ? cl(y, 212, 238) : cl(y, 162, 204)), 60 / F, sz()); }
under(quadT(at(-300, 262, 61), at(1950, 262, 61), at(1950, 200, 61), at(-300, 200, 61)), [.72, .68, .55]);
const SHORE = [[-300, 830], [15, 712], [140, 650], [222, 560], [245, 495], [340, 468], [425, 398], [560, 348], [700, 308], [870, 286], [1000, 274], [1200, 243], [1950, 234]], shoreY = x => { for (let i = 1; i < SHORE.length; i++) if (x < SHORE[i][0]) { const [a, b] = [SHORE[i - 1], SHORE[i]]; return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return 234; };
const LOW = -.22, sea = S.set(); { const t = [], g = []; for (let x = -300; x < 1950; x += 30) { const y0 = Math.max(236, shoreY(x)), y1 = Math.max(236, shoreY(x + 30)); g.push(...quadT(at(x, 1500, gd(1500)), at(x + 30, 1500, gd(1500)), at(x + 30, y1, gd(y1)), at(x, y0, gd(y0)))); } for (let x = -300; x < 1950; x += 45) for (let y = 236; y < 1500; y += y < 420 ? 23 : 46) { const h = y < 420 ? 23 : 46, a = Math.max(y, shoreY(x)), b = Math.max(y, shoreY(x + 45)); if (y + h <= Math.min(a, b)) continue; const c = behind(x + 22, y + h / 2, q => q[1] > q[2] * 1.02) || [.36, .45, .24]; under(quadT(at(x, y + h, gd(y + h)), at(x + 45, y + h, gd(y + h)), at(x + 45, Math.min(b, y + h), gd(Math.min(b, y + h))), at(x, Math.min(a, y + h), gd(Math.min(a, y + h)))), c.map(v => v * .94)); } under(quadT(V(-60, LOW, -1), V(60, LOW, -1), V(60, LOW, -62), V(-60, LOW, -62)), [.42, .53, .62]); }
const blueish = c => c[2] > c[0] * .9;
for (let i = 0; i < 24000; i++) { const x = rr(-300, 1300), y = rr(236, 860); if (y > shoreY(x) + 26) continue; const c = behind(x, y, y < shoreY(x) - 6 ? undefined : blueish) || [.45, .56, .66], d = gd(y, LOW), s = sz(); S.dab(at(x, y, d), V(1, 0, G() * .2), s * 1.9 * d / F, s * .8 * d / F, touch(c), null, sea); }
S.strokes(sea, { colour: 'vC=iC*(1.+.13*sin(uT*1.2+iS.w*6.28+iP.z*.7));' });
const soft = (x, y, r = 5) => { const t = [0, 0, 0]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) raw(x + i * r, y + j * r).forEach((v, k) => t[k] += v / 9); const l = t[0] * .3 + t[1] * .59 + t[2] * .11; return t.map(v => ((l + (v - l) * 1.25) - .5) * 1.08 + .515); };
const green = c => c[1] > c[2] * 1.02;
for (let i = 0; i < 30000; i++) { const x = rr(-260, 1920), y = 234 + 1010 * R() ** .92; if (y < shoreY(x) + 5) continue; const h = hid(x, y), c = h ? behind(x, y, q => q[1] > q[2] * 1.02) : soft(x, y); if (!c) continue; const d = gd(y), l = 21 * d / F; dab(at(x, y, d).add(V(0, -.004, 0)), V(1, 0, G() * .25), l * 1.5, l * .62, c); }      /* base coat */
for (let i = 0; i < 80000; i++) { const x = rr(-260, 1920), y = 232 + 1010 * R() ** .92; if (y < shoreY(x) + G() * 3) continue; const c = behind(x, y, hid(x, y) ? green : undefined) || [.38, .47, .26], d = gd(y); put(at(x, y, d).add(V(0, .012 * R(), 0)), c, d / F, sz(), V(G(), G() * .9 + .3, 0)); }

/* ---------- leaves: a lit crown by the river, the wood on the right in ranks ---------- */
const leafy = c => c[1] > c[0] * .98 && c[0] * .3 + c[1] * .59 + c[2] * .11 < .60;
const crown = (p, d0, d1, n) => { const b = p.reduce((a, q) => [Math.min(a[0], q[0]), Math.max(a[1], q[0]), Math.min(a[2], q[1]), Math.max(a[3], q[1])], [9e9, -9e9, 9e9, -9e9]), c2 = new Path2D(); p.forEach((q, i) => i ? c2.lineTo(...q) : c2.moveTo(...q)); c2.closePath();
  for (let i = 0; i < n; i++) { const x = rr(b[0], b[1]), y = rr(b[2], b[3]); if (!mk.isPointInPath(c2, x + G() * 17, y + G() * 17)) continue; const d = mix(d0, d1, R()), c = behind(x, y, leafy) || [.22, .33, .22]; put(at(x, y, d), c, d / F, sz() * 1.08, V(G(), G(), 0)); } };
crown(P(196,-260,205,60,222,120,290,172,350,185,400,212,440,234,470,196,540,186,604,128,632,60,640,-260), 6.0, 7.4, 26000);
crown(P(600,-260,618,70,600,150,660,178,730,190,900,214,1100,196,1300,222,1560,214,1950,236,1950,-260), 11, 26, 58000);

/* ---------- everyone, each at a true distance ---------- */
for (const [fy, p, nudge = 0] of FIG) { const d = gd(fy) - nudge, k = d / F, xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.min(...xs), b = Math.max(...xs), t = Math.min(...ys), u = Math.max(...ys), path = new Path2D(); p.forEach((q, i) => i ? path.lineTo(...q) : path.moveTo(...q)); path.closePath();
  { const l = cl((b - a) * .075, 5, 12), n = (b - a) * (u - t) / (l * l) * 3.4; for (let i = 0; i < n; i++) { const x = rr(a, b), y = rr(t, u); if (!mk.isPointInPath(path, x, y)) continue; const z = edge(x, y) > .3 ? .55 : 1; dab(at(x, y, d - .012), V(G() * .4, 1, 0), l * 1.5 * z * k, l * z * k, soft(x, y, 2)); } }      /* base coat */
  const head = fy > 480 && u - t > 120 ? t + (u - t) * (fy > 900 && u - t < 300 ? .42 : .24) : -1;
  if (head > 0) for (let i = 0, m2 = (b - a) * (head - t) / 5.2; i < m2; i++) { const x = rr(a, b), y = rr(t, head); if (!mk.isPointInPath(path, x, y)) continue; const w = (x - a) / (b - a) * 2 - 1, q = raw(x, y), s2 = rr(2.6, 4.2); dab(at(x, y, d - .036 - .10 * Math.sqrt(1 - w * w) * cl((b - a) * k)), V(G() * .6, 1, 0), s2 * 1.35 * k, s2 * k, touch(q).map((v, j) => mix(q[j] * 1.08, v, .3))); }      /* faces and hats, in small touches */
  const fine = cl((u - t) / 260, .5, 1), n = (b - a) * (u - t) / (30 * fine * fine) * 3.6, m = [0, 0, 0]; let c = 0;
  for (let i = 0; i < n; i++) { const x = rr(a, b), y = rr(t, u); if (!mk.isPointInPath(path, x, y)) continue; const q = raw(x, y), w = (x - a) / (b - a) * 2 - 1; m.forEach((_, j) => m[j] += q[j]); c++; const e = edge(x, y), s = rr(3.4, 6.2) * fine * mix(1, .46, e); if (e < .35 && R() < .4) continue; const o = touch(q), z = mix(1, .35, e); dab(at(x, y, d - .02 - .10 * Math.sqrt(1 - w * w) * cl((b - a) * k) - .006 * e), V(G() * .6, 1, 0), s * 1.35 * k, s * .92 * k, o.map((v, j) => mix(q[j] * 1.03, v, z))); }
  under(THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), []).flat().map(i => at(p[i][0], p[i][1], d)), m.map(v => v / Math.max(1, c) * .92)); }

S.strokes(); S.layGround();
const view = S.show(document.getElementById('c'), { get x0() { return 24; }, get x1() { return 1662; }, y0: 100, y1: 1021, rwin: [0, 1686, 200, 1200], clear: 0x6b7f66 });
let mx = 0, my = 0, need = 1; const LIVE = Q.has('live'); view.size(); addEventListener('resize', () => { view.size(); need = 1; }); addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; need = 1; });
const t0 = performance.now(); (function loop() { requestAnimationFrame(loop); if (LIVE) { U.uT.value = (performance.now() - t0) / 1000; need = 1; } if (need) { need = 0; view.draw(mx * .3, EYE + my * .08, 0); window.__ready = true; } })();
window.__info = () => ({ strokes: (S.main.p.length + sea.p.length) / 3, figures: FIG.length });
