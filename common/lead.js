/* The lead, for levels with open rooms rather than a road. Hold the thumb up and she turns towards the next thing that matters and runs to it;
   steer and she is the player's own again. A gold marker hangs over the thing, or points to it from the edge of the screen.
   let L = LEAD();  each frame: const ld = L.step(me, target, turn, go, dt);  me.yaw += ld.yaw;  top speed * ld.k;   after the camera moves: L.mark(camera, V3 or null)  */
window.LEAD = () => {
  const m = document.createElement('div'); m.style.cssText = 'position:fixed;left:0;top:0;z-index:4;width:0;height:0;pointer-events:none;display:none'; m.innerHTML = '<svg width="54" height="54" viewBox="-27 -27 54 54" style="position:absolute;left:-27px;top:-27px;overflow:visible"><path d="M0 20 L-17 -9 Q0 -1 17 -9 Z" fill="#ffc93c" stroke="#3a2205" stroke-width="3.5" stroke-linejoin="round"/></svg>'; document.body.appendChild(m);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v)); let hold = 0, last = null, stuck = 0, side = 1, clk = 0;
  return {
    step(me, t, turn, go, dt) {
      if (Math.abs(turn) > .8) hold = .35; else hold -= dt;      /* a moment's grace after she steers, so a glance aside is not snatched back */
      if (!t || go < .3 || hold > 0) { last = null; stuck = 0; } if (!t || go < .3 || hold > 0) return { yaw: 0, k: 1 };
      const dx = t.x - me.x, dz = t.z - me.z, d = Math.hypot(dx, dz); if (d < .15) return { yaw: 0, k: 1 };
      clk += dt; if (!last || clk - last[2] > .7) { if (last) stuck = Math.hypot(me.x - last[0], me.z - last[1]) < 1.1 && !me.air ? stuck + 1 : 0; if (stuck === 1) side = -side; last = [me.x, me.z, clk]; }      /* against a wall she feels her way round it, one side and then the other; wedged for good, she is lifted a little towards the thing itself */
      if (stuck > 3) { me.x += dx / d * dt * 5; me.z += dz / d * dt * 5; }
      const w = 1 - Math.max(0, Math.abs(turn) - .12) * .75, a = (stuck > 0 && stuck < 4 ? (stuck % 2 ? side : -side) * 1.3 : 0) + wrap(Math.atan2(dx, -dz) - me.yaw); return { yaw: cl(a * Math.min(1, dt * 7), -4.6 * dt, 4.6 * dt) * w, k: Math.abs(a) > 1.1 ? .25 : Math.abs(a) > .5 && d < 5 ? .5 : 1 };
    },
    mark(cam, v) {
      if (!v) { m.style.display = 'none'; return; } const p = v.clone().project(cam), W = innerWidth, H = innerHeight, back = p.z > 1; let x = p.x * (back ? -1 : 1), y = p.y * (back ? -1 : 1); const off = back || Math.abs(x) > .9 || Math.abs(y) > .8; let r = 0;
      if (off) { const k = Math.max(Math.abs(x) / .88, Math.abs(y) / .62, back ? .001 : 0) || 1; x /= k; y /= k; r = Math.atan2(-y * H, x * W) * 57.3 - 90; }
      m.style.display = 'block'; const b = Math.sin(performance.now() / 180) * 6; m.style.transform = `translate(${(x * .5 + .5) * W}px,${(-y * .5 + .5) * H + (off ? 0 : b)}px) rotate(${r}deg)`;
    } };
};
