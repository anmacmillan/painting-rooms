/* Fast running for the street levels. Hold the thumb up and she gathers pace to half as fast again, and the road carries her round its bends;
   steer, meet a wall or come near a stop (o.stops: distances along the route) and she drops back to her ordinary pace.
   let R = RUN({ at, nearest, stops: () => [s...] });   then each frame, before the yaw and speed lines:  const rb = R.step(me, turn, go, dt, playing);  me.yaw += rb.yaw;  top speed * rb.k  */
{ let tapped = -1e9; addEventListener('pointerdown', () => { tapped = performance.now(); }); window.__tap = () => { const y = performance.now() - tapped < 160; if (y) tapped = -1e9; return y; }; }
window.RUN = o => {
  let lane = 0, b = 0, last = null, stuck = 0, back = 0; const max = o.max || 1.5, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, c) => Math.max(a, Math.min(c, v));
  const lines = document.createElement('div'); lines.style.cssText = 'position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 46%,rgba(255,255,255,.34) 0 .45deg,transparent .55deg 5.3deg,rgba(255,255,255,.22) 5.4deg 5.7deg,transparent 5.8deg 11deg);-webkit-mask:radial-gradient(circle at 50% 46%,transparent 46%,#000 86%);mask:radial-gradient(circle at 50% 46%,transparent 46%,#000 86%)'; document.body.appendChild(lines);
  return { get boost() { return b; },
    step(me, turn, go, dt, playing) {
      if (!playing || go < .35) { b = Math.max(0, b - dt * 3); lines.style.opacity = 0; last = null; return { yaw: 0, k: 1 + b * (max - 1), turn: 1 }; }
      const q = o.nearest(me.x, me.z), p = o.at(q.s), off = Math.hypot(p.x - me.x, p.z - me.z), ry = Math.atan2(p.dx, -p.dz), rel = wrap(me.yaw - ry), way0 = Math.abs(rel) < Math.PI / 2 ? 1 : -1; back = way0 < 0 && Math.abs(turn) < .15 ? back + dt : way0 > 0 && back > 0 && Math.abs(rel) > .5 ? back : 0; const home = o.onward && back > .8, way = home ? 1 : way0;      /* facing back down the road with nobody steering: she turns round by herself */
      const moved = last ? Math.hypot(me.x - last[0], me.z - last[1]) : 1; last = [me.x, me.z]; if (moved < Math.abs(me.speed) * dt * .35 && !me.air) stuck = Math.min(1, stuck + dt * 3); else stuck = Math.max(0, stuck - dt * 2);
      if (stuck > .35 && off < 40) { const k = Math.min(1, dt * 3.2); me.x += (p.x - me.x) * k; me.z += (p.z - me.z) * k; }      /* nose to a wall: she slides back to the road */
      const free = Math.abs(turn) < .72, look = { ...o.at(q.s + way * (4 + Math.abs(me.speed) * .42)) }; if (o.lane) { const side = (me.x - p.x) * -p.dz + (me.z - p.z) * p.dx; if (Math.abs(turn) > .06) { lane = cl(side + turn * way * 2.4, -o.lane, o.lane); window.__lane = null; } else if (window.__lane && way > 0) lane = cl(window.__lane.off, -o.lane, o.lane);      /* a tap on a pot: she makes for it herself */ if (stuck > .3 || off > 8) lane = 0; const w = Math.abs(lane); if (w > .05) { look.x -= look.dz * lane; look.z += look.dx * lane; } }      /* she keeps to the side of the road she was steered to */
      let yaw = 0, near = 1e9; for (const s of (o.stops ? o.stops() : [])) near = Math.min(near, Math.abs(s - q.s));
      if (free && off < 45 && (home || Math.abs(Math.atan2(Math.sin(rel), Math.cos(rel))) < 1.15 || way < 0 && Math.PI - Math.abs(rel) < 1.15 || stuck > .3 || off > 8)) { const want = Math.atan2(look.x - me.x, -(look.z - me.z)); yaw = cl(wrap(want - me.yaw), -1, 1) * Math.min(1, dt * (2.2 + b * 4 + stuck * 4 + Math.min(3, off * .25))) * Math.max(.35, 1 - Math.abs(turn) * .8); }
      const bend = Math.abs(wrap(Math.atan2(look.dx, -look.dz) - ry)), want = !free || stuck > .3 || near < 16 || off > 14 ? 0 : bend > .5 ? .35 : 1; b += cl(want - b, -dt * 2.6, dt * .75); lines.style.opacity = cl((b - .45) * 1.1, 0, .6);
      if (o.brake && way > 0 && q.s > o.brake) { b = 0; return { yaw, k: .06, turn: 1 }; }      /* the end of the road: she comes to rest there by herself */
      const zip = window.__zip > performance.now() && near > 9; if (zip) lines.style.opacity = .75;      /* a tap on the gold sign: a burst of speed */
      return { yaw, k: (1 + b * (max - 1)) * (zip ? 1.4 : 1), turn: 1 - b * .35 };
    } };
};
RUN.tap = () => window.__go > performance.now() || window.__tap();      // true once, just after a fresh tap
