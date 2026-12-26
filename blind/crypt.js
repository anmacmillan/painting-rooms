// Lantern & Bell — a 3D first-person gothic guide game after Pieter Bruegel's
// The Blind Leading the Blind (1568). Walk at the front of the blind line with
// a flickering lantern and brass handbell; steer them past flooded ditches and
// shatter stalking skeletons in the dark.
import * as THREE from 'three';
import { keepScore } from '../common/keep.js';
import { row, quiz, league, medals } from '../common/onward.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const STORE_KEY = 'paintingRooms.blindCrypt.v1';

const STAGES = [
  {
    id: 0,
    name: 'The Flooded Nave',
    desc: 'Steer eight blind men past dark ditches. Ring to shatter bones.',
    len: 64, halfW: 6.2, need: 5, count: 8, fog: 0.048, sky: 0x090b16,
    pits: [
      { x0: -6.2, x1: 0.6, z0: -22, z1: -14 },
      { x0: -0.6, x1: 6.2, z0: -40, z1: -31 },
      { x0: -6.2, x1: 0.2, z0: -54, z1: -47 },
    ],
    pillars: [
      { x: 2.2, z: -26, r: 0.75 },
      { x: -2.2, z: -44, r: 0.75 },
    ],
    skels: [
      { type: 'patrol', x0: -3.4, x1: 3.8, z: -27, speed: 2.2 },
      { type: 'patrol', x0: -4.2, x1: 3.2, z: -45, speed: 2.6 },
      { type: 'patrol', x0: -1.5, x1: 4.4, z: -56, speed: 2.9 },
    ],
  },
  {
    id: 1,
    name: 'The Catacomb Fork',
    desc: 'A narrow bridge over black water, and something creeping behind you.',
    len: 78, halfW: 6.4, need: 5, count: 8, fog: 0.056, sky: 0x070813,
    pits: [
      { x0: -6.4, x1: -1.6, z0: -24, z1: -14 },
      { x0: 1.6, x1: 6.4, z0: -24, z1: -14 },
      { x0: -2.6, x1: 6.4, z0: -43, z1: -34 },
      { x0: -6.4, x1: 2.2, z0: -60, z1: -51 },
    ],
    pillars: [
      { x: 0, z: -30, r: 0.85 },
      { x: 0, z: -48, r: 0.85 },
    ],
    skels: [
      { type: 'patrol', x0: -1.2, x1: 1.2, z: -25.5, speed: 1.9 },
      { type: 'stalker', triggerZ: -28, speed: 3.2 },
      { type: 'patrol', x0: -5.2, x1: -2.8, z: -40, speed: 2.2 },
      { type: 'patrol', x0: -3.2, x1: 4.5, z: -65, speed: 3.0 },
    ],
  },
  {
    id: 2,
    name: 'Midnight Ossuary',
    desc: 'Deep fog, twin bridges, and bone stalkers closing from the dark.',
    len: 92, halfW: 6.5, need: 6, count: 8, fog: 0.064, sky: 0x05060e,
    pits: [
      { x0: -6.5, x1: 1.4, z0: -21, z1: -13 },
      { x0: -6.5, x1: -1.7, z0: -39, z1: -29 },
      { x0: 1.7, x1: 6.5, z0: -39, z1: -29 },
      { x0: -1.4, x1: 6.5, z0: -57, z1: -48 },
      { x0: -6.5, x1: -1.6, z0: -75, z1: -65 },
      { x0: 1.6, x1: 6.5, z0: -75, z1: -65 },
    ],
    pillars: [
      { x: 2.6, z: -25, r: 0.8 },
      { x: -2.6, z: -44, r: 0.8 },
      { x: 0, z: -62, r: 0.9 },
    ],
    skels: [
      { type: 'patrol', x0: -4.2, x1: 4.2, z: -25, speed: 2.6 },
      { type: 'stalker', triggerZ: -24, speed: 3.3 },
      { type: 'patrol', x0: -1.3, x1: 1.3, z: -41, speed: 2.2 },
      { type: 'patrol', x0: -4.6, x1: 3.8, z: -61, speed: 3.1 },
      { type: 'stalker', triggerZ: -58, speed: 3.6 },
      { type: 'patrol', x0: -1.4, x1: 1.4, z: -78, speed: 2.7 },
    ],
  },
];

/* -------- Persistent stars -------- */
function loadProg() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); }
  catch { return {}; }
}
function saveProg(id, stars, perfect) {
  const p = loadProg();
  const prev = p[id] || { stars: 0, perfect: false };
  p[id] = { stars: Math.max(prev.stars, stars), perfect: prev.perfect || perfect };
  try { localStorage.setItem(STORE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

/* -------- Web Audio Synth -------- */
let AC = null, master = null, noiseBuf = null, droneGain = null;
const S = {
  on() {
    if (AC) { AC.resume?.(); return; }
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain();
      master.gain.value = 0.52;
      master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // eerie crypt wind hum
      const src = AC.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      const flt = AC.createBiquadFilter();
      flt.type = 'lowpass'; flt.frequency.value = 175;
      droneGain = AC.createGain();
      droneGain.gain.value = 0.07;
      src.connect(flt).connect(droneGain).connect(master);
      src.start();
    } catch { /* silent */ }
  },
  tone(f, v, dur, type = 'sine', delay = 0, to = null) {
    if (!AC) return;
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.04);
  },
  noise(v, dur, freq, delay = 0, to = null) {
    if (!AC || !noiseBuf) return;
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime + delay;
    s.buffer = noiseBuf; s.loop = true;
    f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  bell(v = 0.34, f = 540) {
    for (const [m, a] of [[1, 1], [2.02, 0.55], [2.74, 0.35], [0.5, 0.5], [3.85, 0.2]]) {
      S.tone(f * m, v * a, 1.55 / Math.sqrt(m), 'sine');
    }
  },
  step(crowd = 1) {
    S.noise(0.05 + crowd * 0.012, 0.07, 260 + Math.random() * 80);
  },
  rattle(vol = 0.12) {
    for (let i = 0; i < 4; i++) S.tone(rnd(880, 1750), vol, 0.038, 'square', i * 0.042);
  },
  shatter() {
    for (let i = 0; i < 11; i++) S.tone(rnd(650, 1950), 0.1, 0.05, 'square', i * 0.032);
    S.noise(0.28, 0.22, 1200, 0, 380);
  },
  splash() {
    S.noise(0.42, 0.55, 860, 0, 260);
    S.tone(310, 0.16, 0.35, 'triangle', 0, 110);
  },
  spook() {
    S.tone(rnd(360, 480), 0.16, 0.32, 'sawtooth', 0, 190);
  },
  win(n) {
    const notes = [392, 440, 494, 587, 659, 784, 880, 988];
    for (let i = 0; i < Math.min(n, notes.length); i++) {
      S.tone(notes[i], 0.2, 0.75, 'triangle', i * 0.11);
    }
    setTimeout(() => S.bell(0.32, 494), 350);
  },
  drip() {
    S.tone(rnd(1100, 1650), 0.04, 0.08, 'sine', 0, rnd(600, 820));
  },
};

/* -------- Three.js Setup -------- */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 110);
scene.add(camera);

const texLoader = new THREE.TextureLoader();
const loadTex = (path, repeat = false) => {
  const t = texLoader.load(path);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  return t;
};

const TEX = {
  men: ['a.webp', 'b.webp', 'c.webp', 'd.webp'].map(f => loadTex(f)),
  fall: loadTex('fall.webp'),
  church: loadTex('church.webp'),
  earth: loadTex('earth.webp', true),
  deep: loadTex('deep.webp', true),
};

// Procedural gothic Bruegel-ink skeleton + matched fog-piercing red-eye overlay
function makeSkeletonTextures() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const g = c.getContext('2d');
  const cx = 128;
  g.lineCap = 'round'; g.lineJoin = 'round';

  // Tattered gothic funeral shroud behind the ribs
  g.fillStyle = 'rgba(26, 22, 30, 0.84)';
  g.beginPath();
  g.moveTo(cx - 42, 118); g.quadraticCurveTo(cx - 64, 215, cx - 52, 315);
  g.lineTo(cx - 26, 286); g.lineTo(cx, 322); g.lineTo(cx + 28, 282); g.lineTo(cx + 54, 310);
  g.quadraticCurveTo(cx + 62, 210, cx + 42, 118);
  g.closePath(); g.fill();

  const boneStroke = fn => {
    g.strokeStyle = '#1b130c'; g.lineWidth = 22; g.beginPath(); fn(); g.stroke();
    g.strokeStyle = '#d9caa2'; g.lineWidth = 13; g.beginPath(); fn(); g.stroke();
    g.strokeStyle = '#f5ebd0'; g.lineWidth = 6; g.beginPath(); fn(); g.stroke();
  };
  boneStroke(() => {
    g.moveTo(cx, 216); g.lineTo(cx - 30, 290); g.lineTo(cx - 42, 366);
    g.moveTo(cx, 216); g.lineTo(cx + 30, 290); g.lineTo(cx + 42, 366);
    g.moveTo(cx - 26, 216); g.lineTo(cx + 26, 216);
    g.moveTo(cx, 216); g.lineTo(cx, 102);
    g.moveTo(cx, 126); g.lineTo(cx - 62, 152); g.lineTo(cx - 94, 116);
    g.moveTo(cx, 126); g.lineTo(cx + 62, 152); g.lineTo(cx + 94, 116);
  });
  // Bony claw fingers
  g.strokeStyle = '#e8dbb8'; g.lineWidth = 4;
  for (const sx of [-1, 1]) {
    const fx = cx + sx * 94, fy = 116;
    for (let k = -1; k <= 1; k++) {
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + sx * 14, fy - 16 + k * 9); g.stroke();
    }
  }
  boneStroke(() => {
    for (let i = 0; i < 4; i++) {
      const y = 134 + i * 20, w = 34 - i * 4;
      g.moveTo(cx - w, y); g.quadraticCurveTo(cx, y + 10, cx + w, y);
    }
  });
  // Aged skull with shaded cranium
  const sg = g.createRadialGradient(cx - 10, 52, 6, cx, 66, 40);
  sg.addColorStop(0, '#faf1d8'); sg.addColorStop(1, '#bda87c');
  g.fillStyle = sg; g.strokeStyle = '#1b130c'; g.lineWidth = 7;
  g.beginPath(); g.arc(cx, 66, 36, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillRect(cx - 20, 82, 40, 26); g.strokeRect(cx - 20, 82, 40, 26);
  g.fillStyle = '#e5d6b0'; g.fillRect(cx - 17, 78, 34, 14);
  g.fillStyle = '#140705';
  g.beginPath(); g.ellipse(cx - 14, 65, 10, 12, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(cx + 14, 65, 10, 12, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(cx, 75); g.lineTo(cx - 5, 85); g.lineTo(cx + 5, 85); g.closePath(); g.fill();
  for (let i = -2; i <= 2; i++) g.fillRect(cx + i * 7 - 1.5, 92, 3, 14);
  const bodyTex = new THREE.CanvasTexture(c);
  bodyTex.colorSpace = THREE.SRGBColorSpace;

  // Matched overlay canvas containing ONLY the glowing crimson eyes (never drifts!)
  const e = document.createElement('canvas');
  e.width = 256; e.height = 384;
  const eg = e.getContext('2d');
  for (const ex of [cx - 14, cx + 14]) {
    const gr = eg.createRadialGradient(ex, 65, 2, ex, 65, 28);
    gr.addColorStop(0, 'rgba(255,245,210,1)');
    gr.addColorStop(0.28, 'rgba(255,75,26,0.95)');
    gr.addColorStop(1, 'rgba(255,20,0,0)');
    eg.fillStyle = gr;
    eg.beginPath(); eg.arc(ex, 65, 28, 0, Math.PI * 2); eg.fill();
  }
  const eyesTex = new THREE.CanvasTexture(e);
  eyesTex.colorSpace = THREE.SRGBColorSpace;
  return { bodyTex, eyesTex };
}

function makeGlowTex(inner, mid, outer) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.35, mid);
  gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const { bodyTex: SKEL_TEX, eyesTex: SKEL_EYES_TEX } = makeSkeletonTextures();
const GOLD_GLOW_TEX = makeGlowTex('rgba(255,248,200,1)', 'rgba(255,196,80,.6)', 'rgba(255,140,20,0)');
const MIST_TEX = makeGlowTex('rgba(130,190,175,.38)', 'rgba(70,115,120,.16)', 'rgba(20,40,55,0)');

/* -------- First-Person Viewmodels (Lantern left, Bell right) -------- */
const lanternRig = new THREE.Group();
lanternRig.position.set(-0.42, -0.17, -0.72);
camera.add(lanternRig);

const ironMat = new THREE.MeshStandardMaterial({ color: 0x352e32, roughness: 0.65, metalness: 0.65 });
const glassMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
const lCore = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.16, 6), glassMat);
lanternRig.add(lCore);
const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.08, 6), ironMat);
lTop.position.y = 0.12; lanternRig.add(lTop);
const lBot = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.072, 0.03, 6), ironMat);
lBot.position.y = -0.09; lanternRig.add(lBot);
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2 + Math.PI / 4;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.18, 5), ironMat);
  bar.position.set(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07);
  lanternRig.add(bar);
}
const lanternLight = new THREE.PointLight(0xffbd64, 13.5, 38, 1.12);
lanternLight.position.set(0.12, 0.15, -0.2);
lanternRig.add(lanternLight);

// Forward warm lantern cone so vaulted arches and water edges read dramatically ahead
const lanternSpot = new THREE.SpotLight(0xffc876, 18, 42, Math.PI / 3.1, 0.65, 1.05);
lanternSpot.position.set(-0.2, 0.1, -0.3);
lanternSpot.target.position.set(0, -0.45, -10);
camera.add(lanternSpot);
camera.add(lanternSpot.target);

const lanternHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: GOLD_GLOW_TEX, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
}));
lanternHalo.scale.set(0.45, 0.45, 1);
lanternRig.add(lanternHalo);

// Brass handbell (right hand — raised above touch buttons)
const bellRig = new THREE.Group();
bellRig.position.set(0.44, -0.18, -0.68);
camera.add(bellRig);

const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b24c, roughness: 0.32, metalness: 0.78, emissive: 0x3a2004, emissiveIntensity: 0.35 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b2d16, roughness: 0.85 });
const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.11, 0.16, 14, 1, false), brassMat);
bellBody.position.y = 0.02; bellRig.add(bellBody);
const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.014, 8, 18), brassMat);
bellRim.rotation.x = Math.PI / 2; bellRim.position.y = -0.058; bellRig.add(bellRim);
const bellHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.13, 8), woodMat);
bellHandle.position.y = 0.15; bellRig.add(bellHandle);

// 3D golden shockwave ring
const waveGeo = new THREE.RingGeometry(0.55, 0.92, 36);
const waveMat = new THREE.MeshBasicMaterial({
  color: 0xffe28a, transparent: true, opacity: 0, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
});
const ringWave = new THREE.Mesh(waveGeo, waveMat);
ringWave.rotation.x = -Math.PI / 2;
scene.add(ringWave);

/* -------- Game State -------- */
const world = new THREE.Group();
scene.add(world);

const G = {
  mode: 'menu', // 'menu' | 'play' | 'done'
  stageIdx: 0,
  stage: STAGES[0],
  px: 0, pz: 2,
  yaw: 0, pitch: -0.04,
  lookBack: false,
  lookBlend: 0,
  walkBob: 0,
  stepTimer: 0,
  dripTimer: 2,
  score: 0,
  shattered: 0,
  startTime: 0,
  bellCool: 0,
  bellSwing: 0,
  sinceBell: 0,
  waveT: 9,
  shake: 0,
  rearThreat: 0,
  warnTimer: 0,
  stumbleCool: 0,
  men: [],
  skels: [],
  sticks: [],
  shards: [],
  waters: [],
  mists: [],
  trail: [],
};

/* -------- World Builder -------- */
function clearWorld() {
  while (world.children.length) {
    const o = world.children.pop();
    o.traverse?.(n => {
      if (n.geometry) n.geometry.dispose?.();
      if (n.material && !Array.isArray(n.material)) n.material.dispose?.();
    });
  }
  G.men = []; G.skels = []; G.sticks = []; G.shards = []; G.waters = []; G.mists = []; G.trail = [];
}

function inPit(x, z, pad = 0) {
  for (const p of G.stage.pits) {
    if (x > p.x0 + pad && x < p.x1 - pad && z > p.z0 + pad && z < p.z1 - pad) return p;
  }
  return null;
}

function hitPillar(x, z, r = 0.45) {
  for (const c of G.stage.pillars) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + r) return c;
  }
  return null;
}

function buildStage(idx) {
  clearWorld();
  const L = STAGES[idx];
  G.stageIdx = idx; G.stage = L;
  scene.background = new THREE.Color(L.sky);
  scene.fog = new THREE.FogExp2(L.sky, L.fog);

  // Subtle moonlight ambient + hemisphere fill so silhouettes and gothic vaults read crisply
  world.add(new THREE.HemisphereLight(0x7c92cc, 0x352a1e, 1.15));

  const W = L.halfW * 2;
  const totalLen = L.len + 26;

  // Floor (sliced around pits by laying raised stone slabs + sunken pit basins)
  const floorTex = TEX.earth.clone();
  floorTex.needsUpdate = true;
  floorTex.repeat.set(W / 4, totalLen / 4);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, color: 0xa6967f, roughness: 0.88, metalness: 0.06 });

  // Base floor slightly below pit rims; solid stone road covers non-pit areas using grid tiles (1m resolution)
  const tileGeo = new THREE.BoxGeometry(1, 0.3, 1);
  const solidPositions = [];
  for (let z = 15; z >= -L.len - 4; z -= 1) {
    for (let x = -Math.ceil(L.halfW); x <= Math.ceil(L.halfW); x += 1) {
      if (Math.abs(x) > L.halfW + 0.5) continue;
      if (!inPit(x, z, 0.08)) solidPositions.push([x, z]);
    }
  }
  const floorInst = new THREE.InstancedMesh(tileGeo, floorMat, solidPositions.length);
  const dummy = new THREE.Object3D();
  solidPositions.forEach(([x, z], i) => {
    dummy.position.set(x, -0.15, z);
    dummy.updateMatrix();
    floorInst.setMatrixAt(i, dummy.matrix);
  });
  floorInst.instanceMatrix.needsUpdate = true;
  world.add(floorInst);

  // Stone crypt side walls + vaulted ceiling + rear entrance gate behind the start
  const wallTex = TEX.deep.clone();
  wallTex.needsUpdate = true;
  wallTex.repeat.set(totalLen / 5, 1.5);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0x7c7b90, roughness: 0.86 });
  const wallH = 6.2;
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(totalLen, wallH), wallMat);
    wall.position.set(side * (L.halfW + 0.45), wallH / 2 - 0.1, -L.len / 2 + 5);
    wall.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    world.add(wall);
  }
  const entryWall = new THREE.Mesh(new THREE.PlaneGeometry(W + 2, wallH + 1), wallMat);
  entryWall.position.set(0, wallH / 2 - 0.1, 16);
  entryWall.rotation.y = Math.PI;
  world.add(entryWall);
  const entryDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 0.4), new THREE.MeshStandardMaterial({ color: 0x2b1b10, roughness: 0.9 }));
  entryDoor.position.set(0, 1.8, 15.8);
  world.add(entryDoor);

  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x222436, roughness: 0.95 });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.4, totalLen), ceilMat);
  ceil.position.set(0, wallH - 0.1, -L.len / 2 + 5);
  ceil.rotation.x = Math.PI / 2;
  world.add(ceil);

  // Gothic stone ribs & buttresses every 8m
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x585666, roughness: 0.84 });
  const archCount = Math.floor((L.len + 12) / 8) + 1;
  for (let i = 0; i < archCount; i++) {
    const z = 12 - i * 8;
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, wallH, 0.95), stoneMat);
      col.position.set(side * (L.halfW + 0.12), wallH / 2 - 0.1, z);
      world.add(col);
    }
    for (const side of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(L.halfW * 0.72, 0.58, 0.75), stoneMat);
      rib.position.set(side * (L.halfW * 0.48), wallH - 0.85, z);
      rib.rotation.z = side * -0.24;
      world.add(rib);
    }
    if (i > 0 && i % 2 === 0 && z > -L.len + 4) {
      const sx = (i % 4 === 0 ? 1 : -1) * (L.halfW - 0.28);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: GOLD_GLOW_TEX, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      glow.position.set(sx, 2.8, z);
      glow.scale.set(2.1, 2.1, 1);
      world.add(glow);
    }
  }

  // Central stone pillars
  for (const c of L.pillars) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(c.r * 0.88, c.r, wallH, 10), stoneMat);
    cyl.position.set(c.x, wallH / 2 - 0.1, c.z);
    world.add(cyl);
  }

  // Flooded pits: eerie bioluminescent marsh water + weathered pale stone curbs + mist
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x8a8272, roughness: 0.82 });
  for (const p of L.pits) {
    const pw = p.x1 - p.x0, pd = p.z1 - p.z0;
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), new THREE.MeshBasicMaterial({ color: 0x050d10 }));
    bed.rotation.x = -Math.PI / 2; bed.position.set(cx, -1.6, cz); world.add(bed);
    const wMat = new THREE.MeshStandardMaterial({
      color: 0x2f6c66, emissive: 0x164444, emissiveIntensity: 0.95,
      roughness: 0.18, metalness: 0.45, transparent: true, opacity: 0.93,
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), wMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(cx, -0.52, cz);
    world.add(water);
    G.waters.push({ mesh: water, baseY: -0.52, ph: rnd(0, 6) });

    // Low pale stone edge lips so kids read ditch edges clearly in lantern light
    const rimH = 0.14;
    const addRim = (rx, rz, rw, rd) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(rw, rimH, rd), curbMat);
      m.position.set(rx, rimH / 2 - 0.04, rz);
      world.add(m);
    };
    addRim(cx, p.z1, pw, 0.28);
    addRim(cx, p.z0, pw, 0.28);
    if (p.x0 > -L.halfW + 0.2) addRim(p.x0, cz, 0.28, pd);
    if (p.x1 < L.halfW - 0.2) addRim(p.x1, cz, 0.28, pd);

    // Rising pale-teal mist sprites over water
    for (let k = 0; k < 4; k++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: MIST_TEX, transparent: true, opacity: 0.55, depthWrite: false,
      }));
      const mx = rnd(p.x0 + 0.6, p.x1 - 0.6);
      const mz = rnd(p.z0 + 0.6, p.z1 - 0.6);
      sp.position.set(mx, 0.35, mz);
      sp.scale.set(rnd(2.6, 4.0), rnd(1.5, 2.2), 1);
      world.add(sp);
      G.mists.push({ sp, baseX: mx, ph: rnd(0, 6) });
    }
  }

  // Far end: Glowing Church of Sint-Anna-Pede!
  const endZ = -L.len - 2;
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W + 2, wallH + 1), wallMat);
  backWall.position.set(0, wallH / 2, endZ - 2.5);
  world.add(backWall);

  const churchSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: TEX.church, transparent: true, fog: false,
  }));
  churchSprite.position.set(0, 2.9, endZ);
  churchSprite.scale.set(5.4, 7.6, 1);
  world.add(churchSprite);

  const churchGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GOLD_GLOW_TEX, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  churchGlow.position.set(0, 2.1, endZ + 0.6);
  churchGlow.scale.set(8.5, 8.5, 1);
  world.add(churchGlow);

  const churchLight = new THREE.PointLight(0xffd278, 7.5, 28, 1.1);
  churchLight.position.set(0, 3.0, endZ + 2.5);
  world.add(churchLight);

  // Spawn 8 blind followers queued behind player
  G.px = 0; G.pz = 3.2; G.yaw = 0; G.pitch = -0.03;
  G.lookBack = false; G.lookBlend = 0;
  G.bellCool = 0; G.bellSwing = 0; G.sinceBell = 0; G.waveT = 9;
  G.rearThreat = 0; G.shattered = 0; G.score = 0; G.stumbleCool = 0;

  // Pre-seed breadcrumb trail behind starting point so the 8 men start lined up cleanly
  for (let i = 0; i < 120; i++) {
    G.trail.push({ x: 0, z: G.pz + i * 0.22 });
  }

  const stickMat = new THREE.MeshStandardMaterial({ color: 0x6f4a28, roughness: 0.9 });
  for (let i = 0; i < L.count; i++) {
    const tex = TEX.men[i % 4];
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.12 }));
    const h = 1.65 + (i % 3) * 0.06;
    sp.scale.set(h * 0.72, h, 1);
    const z = G.pz + 1.55 + i * 1.18;
    sp.position.set(0, h * 0.5, z);
    world.add(sp);

    // Walking stick connecting man to the one ahead
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 5), stickMat);
    world.add(stick);
    G.sticks.push(stick);

    G.men.push({
      i, sp, stick, h,
      x: 0, z,
      drift: 0, driftDir: i % 2 === 0 ? 1 : -1,
      spook: 0, spookVx: 0, spookVz: 0,
      ph: rnd(0, 6),
      lost: false, lostT: 0,
    });
  }

  // Spawn skeletons (matched body + fog-piercing glowing eyes overlay)
  for (const s of L.skels) {
    const grp = new THREE.Group();
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SKEL_TEX, transparent: true, alphaTest: 0.08 }));
    sp.scale.set(1.5, 2.2, 1);
    sp.position.y = 1.1;
    grp.add(sp);

    const eyes = new THREE.Sprite(new THREE.SpriteMaterial({
      map: SKEL_EYES_TEX, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }));
    eyes.scale.set(1.5, 2.2, 1);
    eyes.position.y = 1.1;
    eyes.renderOrder = 2;
    grp.add(eyes);

    const startX = s.type === 'patrol' ? (s.x0 + s.x1) / 2 : (Math.random() < 0.5 ? -L.halfW + 1 : L.halfW - 1);
    const startZ = s.type === 'patrol' ? s.z : 14;
    grp.position.set(startX, 0, startZ);
    grp.visible = s.type === 'patrol';
    world.add(grp);

    G.skels.push({
      ...s,
      grp, sp, eyes,
      x: startX, z: startZ,
      dir: 1,
      active: s.type === 'patrol',
      down: 0,
      rattleT: rnd(0.2, 1.0),
      hitCool: 0,
    });
  }

  updateFlockHud();
}

/* -------- Shatter Bone Burst -------- */
const boneShardGeo = new THREE.BoxGeometry(0.14, 0.52, 0.14);
const boneShardMat = new THREE.MeshStandardMaterial({ color: 0xf1e6c9, roughness: 0.7 });
function spawnBoneBurst(x, z, color = 0xf1e6c9) {
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(boneShardGeo, boneShardMat);
    m.position.set(x + rnd(-0.3, 0.3), rnd(0.4, 1.7), z + rnd(-0.3, 0.3));
    m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    world.add(m);
    G.shards.push({
      m,
      vx: rnd(-4.8, 4.8), vy: rnd(2.2, 6.4), vz: rnd(-4.8, 4.8),
      rx: rnd(-9, 9), ry: rnd(-9, 9),
      life: rnd(1.1, 1.9),
    });
  }
}

/* -------- UI Helpers -------- */
function popText(msg, bad = false, xPct = 50, yPct = 44) {
  const d = document.createElement('div');
  d.className = 'pop' + (bad ? ' bad' : '');
  d.textContent = msg;
  d.style.left = xPct + '%';
  d.style.top = yPct + '%';
  $('hud').appendChild(d);
  setTimeout(() => d.remove(), 1060);
}

function showWarn(msg, danger = false, secs = 2.6) {
  const w = $('warn');
  w.textContent = msg;
  w.className = 'on' + (danger ? ' danger' : '');
  G.warnTimer = secs;
}

function updateFlockHud() {
  const alive = G.men.filter(m => !m.lost).length;
  const dots = $('flockDots');
  if (dots.children.length !== G.men.length) {
    dots.innerHTML = '';
    for (let i = 0; i < G.men.length; i++) {
      const s = document.createElement('span');
      s.className = 'dot';
      dots.appendChild(s);
    }
  }
  G.men.forEach((m, i) => {
    const el = dots.children[i];
    el.className = 'dot' + (m.lost ? ' lost' : m.spook > 0 ? ' scared' : '');
  });
  $('flockLabel').textContent = window.innerWidth <= 520 ? `${alive}/${G.men.length}` : `${alive}/${G.men.length} following`;
  $('scoreVal').textContent = G.score;
  const rem = Math.max(0, Math.round(G.stage.len + G.pz));
  $('distPill').textContent = window.innerWidth <= 520 ? `${rem}m` : `Church ${rem}m`;
}

/* -------- Bell Action -------- */
function ringBell() {
  if (G.mode !== 'play' || G.bellCool > 0) return;
  S.on();
  G.bellCool = 1.05;
  G.bellSwing = 1.0;
  G.sinceBell = 0;
  G.waveT = 0;
  ringWave.position.set(G.px, 0.32, G.pz);
  S.bell(0.36, 540);
  $('bellBtn').classList.add('cool');
  $('vignette').className = 'flash';
  setTimeout(() => { if ($('vignette').className === 'flash') $('vignette').className = ''; }, 180);

  // Rally all living blind men tightly back onto the safe path
  let calmed = 0;
  for (const m of G.men) {
    if (m.lost) continue;
    if (Math.abs(m.drift) > 0.25 || m.spook > 0) calmed++;
    m.drift *= 0.15;
    m.spook = 0;
  }

  // Shatter skeletons within bell range (extra reach behind you when looking back!)
  const aliveTail = G.men.filter(m => !m.lost).at(-1);
  let hits = 0;
  for (const s of G.skels) {
    if (!s.active || s.down > 0) continue;
    const dPlayer = Math.hypot(s.x - G.px, s.z - G.pz);
    const dTail = aliveTail ? Math.hypot(s.x - aliveTail.x, s.z - aliveTail.z) : 999;
    const frontHit = dPlayer < 12.2;
    const rearLookHit = G.lookBack && (dPlayer < 17.5 || dTail < 10.5);
    const rearCloseHit = dTail < 8.5;
    if (frontHit || rearLookHit || rearCloseHit) {
      s.down = s.type === 'stalker' ? 999 : 18;
      s.grp.visible = false;
      spawnBoneBurst(s.x, s.z);
      S.shatter();
      hits++;
      G.shattered++;
      const pts = (s.type === 'stalker' && G.lookBack) ? 150 : 100;
      G.score += pts;
      G.shake = 0.24;
      popText(s.type === 'stalker' ? `CLATTER! +${pts}` : `SHATTER! +${pts}`, false, 50, 38);
    }
  }
  if (!hits && calmed > 0) {
    popText('Line steadied!', false, 50, 52);
  }
  updateFlockHud();
}

/* -------- Menu & End Screens -------- */
function showMenu() {
  G.mode = 'menu';
  $('hud').classList.remove('on');
  $('controls').classList.remove('on');
  const prog = loadProg();
  const c = $('card');
  c.classList.remove('hidden');
  c.innerHTML = `
    <div class="eyebrow">Pieter Bruegel · 1568 · 3D Gothic Edition</div>
    <h1>Lantern &amp; Bell</h1>
    <p class="sub">Eight blind men hold your cloak in the dark. Guide them past flooded ditches, glance back for bone stalkers, and ring your bell to shatter the dead.</p>
    <div id="stageGrid">
      ${STAGES.map(st => {
        const p = prog[st.id] || { stars: 0, perfect: false };
        const stars = '★'.repeat(p.stars) + `<span class="dim">${'★'.repeat(3 - p.stars)}</span>`;
        return `<button class="stageCard" data-stage="${st.id}" type="button">
          <div class="stageTop"><span class="stageNum">Crypt ${st.id + 1}</span><span class="stageStars">${stars}</span></div>
          <h2>${st.name}</h2>
          <p>${st.desc}</p>
          ${p.perfect ? '<span class="stageBadge">☠ All 8 Saved</span>' : `<span class="stageBadge">Need ${st.need} of ${st.count}</span>`}
        </button>`;
      }).join('')}
    </div>
    <div class="btnRow">
      <button id="playNow" class="priBtn" type="button">Enter Crypt 1</button>
      <a class="secBtn" href="index.html">2D Puzzle</a>
    </div>
    <div class="helpStrip">iPad: Left pad to walk, drag screen to turn, hold Behind to check your line, tap RING. Desktop: WASD / Arrows, Space to ring, Shift to look back.</div>
  `;
  c.querySelectorAll('.stageCard').forEach(btn => {
    btn.addEventListener('click', () => startStage(Number(btn.dataset.stage)));
  });
  $('playNow').addEventListener('click', () => startStage(0));
}

function startStage(idx) {
  S.on();
  buildStage(idx);
  G.mode = 'play';
  G.startTime = performance.now();
  $('card').classList.add('hidden');
  $('hud').classList.add('on');
  $('controls').classList.add('on');
  showWarn(idx === 0 ? 'Steer past the water. Tap RING when red eyes appear!' : STAGES[idx].desc, false, 4.2);
}

function finishStage(won) {
  G.mode = 'done';
  $('controls').classList.remove('on');
  $('vignette').className = '';
  const L = G.stage;
  const saved = G.men.filter(m => !m.lost).length;
  const secs = Math.max(1, Math.round((performance.now() - G.startTime) / 1000));
  const all = saved === L.count;
  const stars = !won ? 0 : all ? 3 : saved >= L.count - 1 ? 2 : 1;
  if (won) {
    G.score += saved * 80 + (all ? 250 : 0);
    saveProg(L.id, stars, all);
    S.win(saved);
  } else {
    S.tone(190, 0.24, 0.85, 'sawtooth', 0, 85);
  }
  const k = won ? keepScore('blind', G.score, secs, ['The Blind Leading the Blind']) : null;
  const hasNext = L.id < STAGES.length - 1;
  const c = $('card');
  c.classList.remove('hidden');
  c.innerHTML = `
    <div class="eyebrow">${L.name}</div>
    <h1>${won ? (all ? 'Every One of Them!' : 'Safe at Church') : 'Lost in the Crypt…'}</h1>
    <p style="font-size:clamp(28px,5vw,44px);margin:4px 0 8px;color:#ffd97a;letter-spacing:4px">
      ${won ? '★'.repeat(stars) + `<span style="opacity:.25">${'★'.repeat(3 - stars)}</span>` : `${saved} of ${L.need} needed`}
    </p>
    <p class="sub">${saved} of ${L.count} reached church · ${G.shattered} skeletons shattered · ${secs}s${won ? ` · Score ${G.score}` : ''}</p>
    ${won && !hasNext ? '<p class="sub" style="font-style:italic;color:#dfd0b4">In Bruegel’s 1568 painting nobody holds a lantern. The first man is already falling into the ditch.</p>' : ''}
    <div class="btnRow">
      ${won && hasNext ? `<button id="nextBtn" class="priBtn" type="button">Next: ${STAGES[L.id + 1].name}</button>` : ''}
      <button id="againBtn" class="${won && hasNext ? 'secBtn' : 'priBtn'}" type="button">${won ? 'Replay Crypt' : 'Try Again'}</button>
      <button id="stagesBtn" class="secBtn" type="button">All Crypts</button>
    </div>
  `;
  if (won && !hasNext) {
    c.append(
      medals('blind', [['Saved', saved, `${saved} of ${L.count}`], ['Time', secs, `${secs} s`, true]]),
      quiz('blind', n => { G.score += n; keepScore('blind', G.score, secs); }),
      league('blind', G.score),
      row(() => startStage(0), 'Play Again')
    );
  }
  $('nextBtn')?.addEventListener('click', () => startStage(L.id + 1));
  $('againBtn').addEventListener('click', () => startStage(L.id));
  $('stagesBtn').addEventListener('click', showMenu);
}

/* -------- Input (iPad Touch + Desktop Keyboard/Mouse) -------- */
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); ringBell(); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyB') setLookBack(true);
});
addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyB') setLookBack(false);
});

function setLookBack(on) {
  G.lookBack = on;
  $('lookBtn').classList.toggle('active', on);
}

// Left virtual walk/steer pad
const pad = { id: null, dx: 0, dy: 0 };
const walkPad = $('walkPad'), walkKnob = $('walkKnob');
function updatePad(e) {
  const r = walkPad.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const maxR = r.width * 0.36;
  let vx = e.clientX - cx, vy = e.clientY - cy;
  const dist = Math.hypot(vx, vy) || 1;
  if (dist > maxR) { vx = vx / dist * maxR; vy = vy / dist * maxR; }
  pad.dx = vx / maxR;
  pad.dy = vy / maxR;
  walkKnob.style.transform = `translate(${vx}px, ${vy}px)`;
}
walkPad.addEventListener('pointerdown', e => {
  e.stopPropagation(); S.on();
  pad.id = e.pointerId;
  walkPad.setPointerCapture?.(e.pointerId);
  updatePad(e);
});
walkPad.addEventListener('pointermove', e => { if (pad.id === e.pointerId) updatePad(e); });
const endPad = e => {
  if (pad.id !== e.pointerId) return;
  pad.id = null; pad.dx = 0; pad.dy = 0;
  walkKnob.style.transform = 'translate(0,0)';
};
walkPad.addEventListener('pointerup', endPad);
walkPad.addEventListener('pointercancel', endPad);

// Drag anywhere on the canvas to turn head
const lookDrag = { id: null, x: 0, y: 0 };
canvas.addEventListener('pointerdown', e => {
  if (G.mode !== 'play') return;
  S.on();
  lookDrag.id = e.pointerId; lookDrag.x = e.clientX; lookDrag.y = e.clientY;
});
addEventListener('pointermove', e => {
  if (lookDrag.id !== e.pointerId || G.mode !== 'play') return;
  const dx = e.clientX - lookDrag.x, dy = e.clientY - lookDrag.y;
  lookDrag.x = e.clientX; lookDrag.y = e.clientY;
  G.yaw -= dx * 0.0046;
  G.pitch = clamp(G.pitch - dy * 0.0028, -0.35, 0.25);
});
const endLook = e => { if (lookDrag.id === e.pointerId) lookDrag.id = null; };
addEventListener('pointerup', endLook);
addEventListener('pointercancel', endLook);

// Bell & Look Back buttons
$('bellBtn').addEventListener('pointerdown', e => { e.stopPropagation(); ringBell(); });
$('lookBtn').addEventListener('pointerdown', e => { e.stopPropagation(); S.on(); setLookBack(true); });
const releaseLook = e => { if (G.lookBack && !keys.ShiftLeft && !keys.ShiftRight && !keys.KeyB) setLookBack(false); };
$('lookBtn').addEventListener('pointerup', releaseLook);
$('lookBtn').addEventListener('pointercancel', releaseLook);
$('lookBtn').addEventListener('pointerleave', releaseLook);

addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* -------- Simulation Loop -------- */
let clock = 0;
function updatePlay(dt) {
  const L = G.stage;
  if (G.warnTimer > 0) {
    G.warnTimer -= dt;
    if (G.warnTimer <= 0) $('warn').className = '';
  }
  if (G.bellCool > 0) {
    G.bellCool = Math.max(0, G.bellCool - dt);
    if (G.bellCool === 0) $('bellBtn').classList.remove('cool');
  }
  if (G.stumbleCool > 0) G.stumbleCool -= dt;
  G.sinceBell += dt;

  // Ambient water drips
  G.dripTimer -= dt;
  if (G.dripTimer <= 0) { G.dripTimer = rnd(2.2, 5.2); S.drip(); }

  // Movement input (pad + keyboard)
  let fwd = -pad.dy;
  let turn = 0;
  let strafe = pad.dx;
  if (keys.KeyW || keys.ArrowUp) fwd += 1;
  if (keys.KeyS || keys.ArrowDown) fwd -= 1;
  if (keys.KeyA) strafe -= 0.85;
  if (keys.KeyD) strafe += 0.85;
  if (keys.ArrowLeft) turn += 1;
  if (keys.ArrowRight) turn -= 1;

  G.yaw += turn * 2.15 * dt;
  // Gentle turning also when nudging pad sideways if moving forward
  if (Math.abs(pad.dx) > 0.15 && Math.abs(pad.dy) < 0.3) {
    G.yaw -= pad.dx * 1.45 * dt;
    strafe *= 0.35;
  }

  const speed = 5.4;
  const sinY = Math.sin(G.yaw), cosY = Math.cos(G.yaw);
  let vx = (-sinY * fwd + cosY * strafe) * speed;
  let vz = (-cosY * fwd - sinY * strafe) * speed;
  const mag = Math.hypot(vx, vz);
  if (mag > speed) { vx = vx / mag * speed; vz = vz / mag * speed; }

  let nx = clamp(G.px + vx * dt, -L.halfW + 0.55, L.halfW - 0.55);
  let nz = clamp(G.pz + vz * dt, -L.len - 0.5, 4.5);

  // Pillar collision
  const pil = hitPillar(nx, nz, 0.55);
  if (pil) {
    const ang = Math.atan2(nz - pil.z, nx - pil.x);
    nx = pil.x + Math.cos(ang) * (pil.r + 0.56);
    nz = pil.z + Math.sin(ang) * (pil.r + 0.56);
  }

  // Player pit guard: splash and bounce back onto stone rim rather than unfair instant death
  const pitHit = inPit(nx, nz, 0.05);
  if (pitHit) {
    if (G.stumbleCool <= 0) {
      G.stumbleCool = 0.8;
      S.splash();
      G.shake = 0.22;
      showWarn('Watch the water! Steer around the pit edge.', true, 2.0);
    }
    // Keep player on safe ground
    if (!inPit(G.px, nz, 0.05)) nx = G.px;
    else if (!inPit(nx, G.pz, 0.05)) nz = G.pz;
    else { nx = G.px; nz = G.pz; }
  }

  const moved = Math.hypot(nx - G.px, nz - G.pz);
  G.px = nx; G.pz = nz;

  if (moved > 0.005) {
    G.walkBob += moved * 2.4;
    G.stepTimer -= dt;
    if (G.stepTimer <= 0) {
      G.stepTimer = 0.36;
      S.step(G.men.filter(m => !m.lost).length);
    }
    // Record breadcrumb every 0.22m
    const head = G.trail[0];
    if (!head || Math.hypot(G.px - head.x, G.pz - head.z) >= 0.22) {
      G.trail.unshift({ x: G.px, z: G.pz });
      if (G.trail.length > 260) G.trail.pop();
    }
  }

  // Update 8 blind followers
  let prevPos = { x: G.px, z: G.pz, lost: false };
  let aliveCount = 0;
  for (let i = 0; i < G.men.length; i++) {
    const m = G.men[i];
    if (m.lost) {
      m.lostT += dt;
      m.sp.position.set(m.x, -0.18 + Math.sin(clock * 6 + m.i) * 0.09, m.z);
      m.sp.material.rotation = Math.sin(clock * 4 + m.i) * 0.28;
      m.stick.visible = false;
      continue;
    }
    aliveCount++;
    const trailIdx = Math.min(G.trail.length - 1, Math.round((i + 1) * 5.2));
    const tgt = G.trail[trailIdx] || { x: G.px, z: G.pz + (i + 1) * 1.15 };

    // Blind drift increases slightly if you don't ring the bell for a while
    if (G.sinceBell > 8.5 && moved > 0.003) {
      m.drift = clamp(m.drift + m.driftDir * dt * 0.16 * (0.5 + i * 0.12), -1.1, 1.1);
    }
    let tx = tgt.x + m.drift;
    let tz = tgt.z;

    if (m.spook > 0) {
      m.spook -= dt;
      m.x += m.spookVx * dt;
      m.z += m.spookVz * dt;
      m.spookVx *= 0.94; m.spookVz *= 0.94;
    } else {
      m.x += (tx - m.x) * Math.min(1, dt * 4.4);
      m.z += (tz - m.z) * Math.min(1, dt * 4.4);
    }
    m.x = clamp(m.x, -L.halfW + 0.45, L.halfW - 0.45);
    const mp = hitPillar(m.x, m.z, 0.35);
    if (mp) {
      const a = Math.atan2(m.z - mp.z, m.x - mp.x);
      m.x = mp.x + Math.cos(a) * (mp.r + 0.36);
      m.z = mp.z + Math.sin(a) * (mp.r + 0.36);
    }

    // Did this blind man slip into a flooded pit?
    if (inPit(m.x, m.z, 0.16)) {
      m.lost = true;
      m.sp.material.map = TEX.fall;
      m.sp.material.needsUpdate = true;
      m.sp.scale.set(1.5, 1.2, 1);
      S.splash();
      popText('Splash!', true, 50, 56);
      showWarn(`A blind man fell into the ditch! (${aliveCount - 1} left)`, true, 2.6);
      updateFlockHud();
      continue;
    }

    m.ph += dt * (moved > 0.004 ? 9 : 2.5);
    m.sp.position.set(m.x, m.h * 0.5 + Math.abs(Math.sin(m.ph)) * 0.08, m.z);

    // Connect walking stick to the previous living person
    if (!prevPos.lost && m.spook <= 0) {
      const dx = prevPos.x - m.x, dz = prevPos.z - m.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.6 && dist > 0.2) {
        m.stick.visible = true;
        m.stick.position.set((prevPos.x + m.x) / 2, 0.85, (prevPos.z + m.z) / 2);
        m.stick.scale.set(1, dist, 1);
        m.stick.rotation.set(0, Math.atan2(dx, dz), Math.PI / 2);
        m.stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, 0, dz).normalize());
      } else {
        m.stick.visible = false;
      }
    } else {
      m.stick.visible = false;
    }
    prevPos = m;
  }

  if (aliveCount < L.need) {
    finishStage(false);
    return;
  }

  // Update skeletons
  let rearDanger = 0;
  const tailMan = G.men.filter(m => !m.lost).at(-1);
  for (const s of G.skels) {
    if (s.down > 0) {
      s.down -= dt;
      if (s.down <= 0 && s.type === 'patrol') {
        s.grp.visible = true;
        S.rattle(0.09);
      }
      continue;
    }
    if (!s.active) {
      if (s.type === 'stalker' && G.pz < s.triggerZ) {
        s.active = true;
        s.z = (tailMan ? tailMan.z : G.pz) + 12.5;
        s.x = clamp((tailMan ? tailMan.x : G.px) + rnd(-1.5, 1.5), -L.halfW + 0.8, L.halfW - 0.8);
        s.grp.position.set(s.x, 0, s.z);
        s.grp.visible = true;
        S.rattle(0.18);
        showWarn('Bones rattling BEHIND your line! Hold Behind & RING!', true, 3.6);
      } else continue;
    }

    if (s.hitCool > 0) s.hitCool -= dt;

    if (s.type === 'patrol') {
      const distP = Math.hypot(G.px - s.x, G.pz - s.z);
      if (distP < 12.5 && G.pz > s.z - 2) {
        // Lunge toward player/front of line while avoiding deep pit centres
        const dx = G.px - s.x, dz = G.pz - s.z, d = Math.hypot(dx, dz) || 1;
        const tx = s.x + (dx / d) * s.speed * 1.15 * dt;
        const tz = s.z + (dz / d) * s.speed * 0.72 * dt;
        if (!inPit(tx, tz, 0.1)) { s.x = tx; s.z = tz; }
      } else {
        s.x += s.dir * s.speed * dt;
        if (s.x > s.x1) s.dir = -1;
        if (s.x < s.x0) s.dir = 1;
      }
    } else if (s.type === 'stalker' && tailMan) {
      const dx = tailMan.x - s.x, dz = tailMan.z - s.z, d = Math.hypot(dx, dz) || 1;
      s.x += (dx / d) * s.speed * dt;
      s.z += (dz / d) * s.speed * dt;
      if (d < 13) rearDanger = Math.max(rearDanger, 1 - d / 13);
    }

    // Bobbing & glowing red eye pulse (perfectly locked onto skull sockets)
    s.eyes.material.opacity = 0.72 + 0.28 * Math.sin(clock * 9 + s.z);
    s.grp.position.set(s.x, Math.abs(Math.sin(clock * 7 + s.x)) * 0.12, s.z);

    // Distance-scaled bone rattle warning
    const nearDist = Math.min(Math.hypot(G.px - s.x, G.pz - s.z), tailMan ? Math.hypot(tailMan.x - s.x, tailMan.z - s.z) : 99);
    s.rattleT -= dt;
    if (nearDist < 15 && s.rattleT <= 0) {
      s.rattleT = clamp(nearDist / 12, 0.35, 1.3);
      S.rattle(clamp(0.18 * (1 - nearDist / 16), 0.03, 0.18));
    }

    // Skeleton scares / shoves any blind man it reaches!
    if (s.hitCool <= 0) {
      for (const m of G.men) {
        if (m.lost) continue;
        const dm = Math.hypot(m.x - s.x, m.z - s.z);
        if (dm < 1.35) {
          s.hitCool = 1.65;
          m.spook = 1.35;
          // Push sideways toward nearest danger or away from skeleton
          const pushDir = m.x >= 0 ? 1 : -1;
          m.spookVx = pushDir * 3.8;
          m.spookVz = 1.4;
          G.shake = 0.25;
          S.spook();
          popText('Aaagh! Bones!', true, 50, 48);
          showWarn('A skeleton spooked the line! RING the bell!', true, 2.3);
          updateFlockHud();
          break;
        }
      }
    }
  }

  G.rearThreat = rearDanger;
  $('lookBtn').classList.toggle('pulse', rearDanger > 0.25 && !G.lookBack);
  if ($('vignette').className !== 'flash') {
    $('vignette').className = rearDanger > 0.32 && !G.lookBack ? 'rear' : '';
  }

  // Reach the glowing Church threshold!
  if (G.pz <= -L.len + 2.4) {
    finishStage(true);
    return;
  }

  updateFlockHud();
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - (animate.last || now)) / 1000);
  animate.last = now;
  clock += dt;

  if (G.mode === 'play') {
    updatePlay(dt);
  } else {
    // Atmospheric slow crypt preview behind title/end cards
    camera.position.set(Math.sin(clock * 0.25) * 1.4, 1.85 + Math.sin(clock * 0.7) * 0.08, 1.5 - (clock * 1.2) % 24);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(-0.04, Math.sin(clock * 0.2) * 0.18, 0);
  }

  // Camera placement in play mode (with smooth 180° Look Back whip + subtle walk bob + screen shake)
  if (G.mode === 'play') {
    const wantLook = G.lookBack ? 1 : 0;
    G.lookBlend += (wantLook - G.lookBlend) * Math.min(1, dt * 14);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.2);
    const sx = (Math.random() - 0.5) * G.shake * 0.25;
    const sy = (Math.random() - 0.5) * G.shake * 0.25;
    camera.position.set(G.px + sx, 1.66 + Math.sin(G.walkBob) * 0.055 + sy, G.pz);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(G.pitch, G.yaw + G.lookBlend * Math.PI, 0);
  }

  // Flickering lantern + swaying viewmodels
  const flick = 13.0 + Math.sin(clock * 17) * 1.1 + Math.sin(clock * 31) * 0.55;
  lanternLight.intensity = flick;
  lanternSpot.intensity = 17.5 + Math.sin(clock * 19) * 1.4;
  lanternRig.position.y = -0.17 + Math.sin(G.walkBob) * 0.018;
  lanternRig.rotation.z = Math.cos(G.walkBob * 0.5) * 0.06;

  if (G.bellSwing > 0) G.bellSwing = Math.max(0, G.bellSwing - dt * 1.7);
  bellRig.position.y = -0.18 + Math.cos(G.walkBob) * 0.016 + G.bellSwing * 0.08;
  bellRig.rotation.z = Math.sin(clock * 38) * G.bellSwing * 0.55;
  bellRig.rotation.x = G.bellSwing * 0.35;

  // Expanding golden bell shockwave ring
  if (G.waveT < 0.75) {
    G.waveT += dt;
    const u = G.waveT / 0.75;
    const sc = 1 + u * 16;
    ringWave.scale.set(sc, sc, 1);
    waveMat.opacity = (1 - u) * 0.82;
    ringWave.visible = true;
  } else {
    ringWave.visible = false;
  }

  // Water shimmer + marsh mist drift
  for (const w of G.waters) {
    w.mesh.position.y = w.baseY + Math.sin(clock * 2.4 + w.ph) * 0.03;
  }
  for (const ms of G.mists) {
    ms.sp.position.x = ms.baseX + Math.sin(clock * 0.7 + ms.ph) * 0.55;
    ms.sp.material.opacity = 0.36 + 0.16 * Math.sin(clock * 1.3 + ms.ph);
  }

  // Tumbling shattered bones
  for (let i = G.shards.length - 1; i >= 0; i--) {
    const sh = G.shards[i];
    sh.life -= dt;
    sh.vy -= 14 * dt;
    sh.m.position.x += sh.vx * dt;
    sh.m.position.y += sh.vy * dt;
    sh.m.position.z += sh.vz * dt;
    if (sh.m.position.y < 0.08) {
      sh.m.position.y = 0.08;
      sh.vy = Math.abs(sh.vy) * 0.35;
      sh.vx *= 0.7; sh.vz *= 0.7;
    }
    sh.m.rotation.x += sh.rx * dt;
    sh.m.rotation.y += sh.ry * dt;
    if (sh.life <= 0) {
      world.remove(sh.m);
      G.shards.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

// Start with Stage 0 rendered in the background behind the stage select card
buildStage(0);
showMenu();
requestAnimationFrame(animate);

window.__crypt = { G, STAGES, startStage, ringBell, setLookBack, showMenu };
