/* A new trick for each run. TRICKS({ THREE, scene, at, groundY, blocked, SC, runs, warn }): runs = [
   { kind: 'weave', s: [..], make | pool + pose, hit, cry, r }   things standing left, right, left: she runs round them, coins on the open side
   { kind: 'leap', s: [..], make, hit, cry, h }                  a row right across the road: she leaps it, and each clean leap rings higher
   { kind: 'sprint', s: [..], cry } ]                            bright arrows on the road: each one she runs over throws her forward.   spans() = distances other things must keep away from */
window.TRICKS = ({ THREE, scene, at, groundY, blocked, SC, runs, warn }) => {
  const arrowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; for (const [y, a] of [[104, .45], [72, .75], [40, 1]]) { g.strokeStyle = `rgba(255,214,64,${a})`; g.lineWidth = 17; g.beginPath(); g.moveTo(18, y); g.lineTo(64, y - 30); g.lineTo(110, y); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const flat = new THREE.PlaneGeometry(2.2, 2.6); flat.rotateX(-Math.PI / 2); const barG = new THREE.PlaneGeometry(6.4, .5); barG.rotateX(-Math.PI / 2);
  const arrowM = new THREE.MeshBasicMaterial({ map: arrowT, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), barM = new THREE.MeshBasicMaterial({ color: '#ffd640', transparent: true, opacity: .7, depthWrite: false, fog: false });
  const upM = new THREE.SpriteMaterial({ map: arrowT, transparent: true, depthWrite: false, fog: false });
  const spot = (s, off) => { const p = at(s); let x, z; for (let k = 0; k < 6; k++) { x = p.x - p.dz * off; z = p.z + p.dx * off; if (!blocked(x, z)) break; off *= .75; } return { p, off, x, z }; };
  const lay = (m, s, off, up = .16) => { const q = spot(s, off); m.position.set(q.x, groundY(q.x, q.z) + up, q.z); const e = 1.2, a = groundY(q.x + q.p.dx * e, q.z + q.p.dz * e), b = groundY(q.x - q.p.dx * e, q.z - q.p.dz * e); m.position.y = Math.max(m.position.y, (a + b) / 2 + up); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(-q.p.dx, -q.p.dz); m.rotation.x = Math.atan2(a - b, 2 * e); scene.add(m); return q; };
  for (const r of runs) { r.items = r.s.map((s, i) => { const it = { s0: s, s, i }, sd = i % 2 ? 1 : -1;
      if (r.kind === 'weave') { it.off = sd * 1.05; it.arrow = new THREE.Mesh(flat, arrowM); lay(it.arrow, s - 1, -sd * 1.7); if (r.make) { it.o = r.make(i); const q = spot(s, it.off); it.o.position.set(q.x, groundY(q.x, q.z), q.z); it.o.rotation.y += Math.atan2(q.p.dx, q.p.dz); scene.add(it.o); } }
      else if (r.kind === 'leap') { it.arrow = new THREE.Mesh(barG, barM); lay(it.arrow, s - 5, 0); it.g = new THREE.Group(); for (const o of [-2, 0, 2]) { const m = r.make(i, o), q = spot(s, o); if (Math.abs(q.off) < Math.abs(o) * .7) continue; m.position.set(q.x, groundY(q.x, q.z), q.z); m.rotation.y += Math.atan2(q.p.dx, q.p.dz); it.g.add(m); } { const q = spot(s, 0); it.up = new THREE.Sprite(upM); it.up.scale.set(1.5, 1.7, 1); it.up.position.set(q.x, groundY(q.x, q.z) + 2, q.z); it.y = it.up.position.y; it.g.add(it.up); } scene.add(it.g); }
      else { it.off = sd * 1.1; it.arrow = new THREE.Mesh(flat, arrowM); lay(it.arrow, s, it.off); }
      return it; }); }
  const vis = (it, on) => { it.arrow.visible = on; if (it.g) it.g.visible = on; if (it.o) it.o.visible = on; };
  const api = { runs, reset() { for (const r of runs) { r.clean = 0; r.told = false; for (const it of r.items) { it.done = false; it.s = it.s0; vis(it, false); } if (r.pool) r.pool.forEach(o => { o.visible = false; }); } },
    update(dt, me, s, playing, time) { arrowM.opacity = .72 + .28 * Math.sin(time * 9); barM.opacity = .45 + .4 * Math.sin(time * 9); const alt = me.y - groundY(me.x, me.z);
      for (const r of runs) { const a = r.items[0].s, z = r.items[r.items.length - 1].s; if (s < a - 80 || s > z + 30) { if (r.live) { r.live = false; r.items.forEach(it => vis(it, false)); if (r.pool) r.pool.forEach(o => { o.visible = false; }); } continue; }
        r.live = true; if (!r.told && playing && s > a - 26) { r.told = true; warn?.(r.cry, 2.4); }
        const q0 = at(s), mine = (me.x - q0.x) * -q0.dz + (me.z - q0.z) * q0.dx;
        if (r.pool) { const next = r.items.filter(it => it.s > s - 8).slice(0, r.pool.length); r.pool.forEach(o => { o.visible = false; }); for (const it of next) { const o = r.pool[it.i % r.pool.length], q = spot(it.s, it.off); o.visible = true; o.position.set(q.x, groundY(q.x, q.z), q.z); o.rotation.y = Math.atan2(q.p.dx, q.p.dz); r.pose(o, it.i); } }
        for (const it of r.items) { vis(it, Math.abs(it.s - s) < 75 && !(r.kind === 'sprint' && it.done)); if (it.done || !playing) continue; const d = it.s - s; if (it.up) it.up.position.y = it.y + .35 * Math.abs(Math.sin(time * 6));
          if (r.kind === 'sprint') { if (d < 1.2 && d > -1.4) { if (Math.abs(mine - it.off) < 1.35) { it.done = true; r.clean++; window.__zip = performance.now() + 1300; SC.gain(20, r.clean > 2 ? 'Flying!' : 'Faster!', 3); window.Sound?.bell?.(5 + Math.min(9, r.clean), .07); } } else if (d <= -1.4) it.done = true; continue; }
          if (d > .9) continue; const hit = r.kind === 'weave' ? Math.abs(mine - it.off) < (r.r || 1.05) && alt < 1.2 && d > -1.2 : d > -.6 && alt < (r.h || .3) && !me.air;
          if (hit) { it.done = true; r.clean = -99; SC.lose(10, r.hit); me.speed *= .3; if (it.g) it.g.visible = false; }
          else if (d < (r.kind === 'weave' ? -1.2 : -.6)) { it.done = true; r.clean++; SC.gain(20, r.kind === 'weave' ? 'Round it!' : 'Leapt it!', 3); window.Sound?.bell?.(6 + 2 * Math.min(5, it.i), .07); if (r.clean === r.items.length) { SC.gain(80, r.all, 4); window.__zip = performance.now() + 1500; } } } } } };
  window.__tricks = api; api.reset(); return api;
};
TRICKS.spans = runs => runs.flatMap(r => r.s.flatMap(s => [s - 5, s + 5]));
