/* The start button tells the truth: while the level is still arriving it shows how far it has got and cannot be pressed; the moment the level listens for the tap, it lights up.
   Plain script, placed straight after the button, before any module. */
(() => {
  const b = document.getElementById('start') || document.getElementById('go'); if (!b || b.disabled) return;
  const label = b.textContent, t0 = performance.now(), add = b.addEventListener.bind(b); let ready = false, need = 40, shown = 0;
  const key = location.pathname.split('/').filter(Boolean).slice(-2).find(p => !p.includes('.')) || '';
  const css = document.createElement('style'); css.textContent = `.srWait{position:relative;overflow:hidden;filter:saturate(.35) brightness(.8);cursor:progress!important;animation:none!important}.srWait::after{content:"";position:absolute;left:0;bottom:0;height:6px;width:var(--p,4%);background:#ffe08a;transition:width .4s}.srGo{animation:srGo .9s ease-in-out 3}@keyframes srGo{50%{transform:scale(1.09)}}`; css.textContent += '.screen.hidden,.screen.hidden *{pointer-events:none!important}';      /* an end card waiting unseen must never catch a tap meant for the button */ document.head.append(css);
  b.style.minWidth = b.offsetWidth + 'px'; b.classList.add('srWait'); b.setAttribute('aria-busy', 'true'); b.textContent = 'Loading';
  fetch(new URL('../offline.json', location.href)).then(r => r.json()).then(o => { if (o.levels[key]) need = o.levels[key].length; }).catch(() => {});
  const tick = setInterval(() => { shown = Math.max(shown, Math.min(.96, performance.getEntriesByType('resource').length / (need + 12))); b.style.setProperty('--p', Math.round(shown * 100) + '%'); if (performance.now() - t0 > 45000) fail(); }, 300);
  const go = () => { if (ready) return; ready = true; clearInterval(tick); b.classList.remove('srWait'); b.classList.add('srGo'); b.removeAttribute('aria-busy'); b.textContent = label; };
  const fail = () => { if (ready) return; ready = true; clearInterval(tick); b.classList.remove('srWait'); b.textContent = 'Try again'; add('click', () => location.reload()); };
  b.addEventListener = (type, fn, o) => { add(type, fn, o); if (type === 'click') setTimeout(go, 0); };
  // a finger anywhere on the title is as good as one on the button
  const box = b.closest('.screen, #title, #card') || b.parentElement; let down = null, sent = 0;
  const plain = e => ready && b.isConnected && box.contains(e.target) && !e.target.closest('button, a, input, summary, details, label, select') && !b.closest('.hidden') && +getComputedStyle(box).opacity > .6 && b.offsetParent !== null;
  addEventListener('pointerdown', e => { down = plain(e) ? [e.clientX, e.clientY] : null; }, true);
  addEventListener('pointerup', e => { if (down && plain(e) && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 24 && performance.now() - sent > 1500) { sent = performance.now(); b.click(); } down = null; }, true);
  let oc = null; Object.defineProperty(b, 'onclick', { configurable: true, get: () => oc, set: f => { if (oc) b.removeEventListener('click', oc); oc = f; if (f) { add('click', f); setTimeout(go, 0); } } });
  addEventListener('error', e => { if (e.target && e.target.tagName === 'SCRIPT') fail(); }, true);
})();

// The street rooms play as a runner does: she runs by herself, a thumb steers, a quick tap leaps, a pull down stops her, and a push up or a tap on the gold prompt sets her off again.
// Where standing still is the point, the prompt says so and she stops by herself.
{ let on = false, d = null, was = null, mine = false, held = false; const send = (k, c) => dispatchEvent(new KeyboardEvent(k, { code: c, key: c, bubbles: true })), set = v => { if (v === on) return; on = v; window.__auto = v; send(v ? 'keydown' : 'keyup', 'ArrowUp'); document.getElementById('goal')?.classList.toggle('going', v); };
  const road = () => window.__road && window.RUNS ? window.__road.state : null, still = () => { const g = document.getElementById('goal'); return !!g && getComputedStyle(g).display !== 'none' && /stand\b.*still|keep still|stop a little/i.test(g.textContent); };
  const s = document.createElement('style'); s.textContent = '#goal{pointer-events:auto!important;cursor:pointer;touch-action:none}#goal.going{box-shadow:0 0 0 4px rgba(255,214,110,.6)!important}'; document.head.append(s);
  setInterval(() => { const st = road(); if (st === null) return; if (st === 'play' && was !== 'play' && !mine && window.RUNS !== 'tap') set(true); if (st === 'title' || st === 'done') { set(false); mine = false; } if (st === 'play') { if (still()) { if (on) { set(false); held = true; } } else if (held) { held = false; set(true); } } was = st; }, 150);
  addEventListener('pointerdown', e => { d = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), goal: !!e.target.closest?.('#goal'), ui: !!e.target.closest?.('button,a,input,summary,#scHud,.homeB') }; }, true);
  addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const dy = e.clientY - d.y; if (on && dy > 46) { set(false); mine = true; } else if (!on && dy < -46 && road() === 'play' && window.RUNS !== 'tap' && !still()) { set(true); mine = false; } }, true);
  addEventListener('pointerup', e => { if (d && e.pointerId === d.id && performance.now() - d.t < 260 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 16) { if (d.goal && !on) { set(true); mine = false; } else if (!d.ui && road() === 'play') { send('keydown', 'Space'); setTimeout(() => send('keyup', 'Space'), 140); } } d = null; }, true);
  addEventListener('blur', () => set(false)); addEventListener('focus', () => { if (road() === 'play' && !mine && window.RUNS !== 'tap') set(true); }); }

// The finished picture at the end of a street room: it moves on by itself, and a tap hurries it. In the room:  endT += dt * HURRY();
{ let seen = -1e9, first = 0, till = 0, tip = null; window.HURRY = () => { const n = performance.now(); if (n - seen > 500) { first = n; till = 0; } seen = n; if (!tip) { tip = document.createElement('div'); tip.textContent = 'Tap to go on ➜'; tip.style.cssText = 'position:fixed;right:22px;bottom:22px;z-index:40;pointer-events:none;padding:.5em 1.1em;border-radius:99px;background:rgba(20,16,12,.78);color:#ffe9a8;font:700 21px "Iowan Old Style",Palatino,Georgia,serif;transition:opacity .4s;opacity:0'; document.body.append(tip); setInterval(() => { tip.style.opacity = performance.now() - seen < 400 && performance.now() - first > 1800 ? 1 : 0; }, 200); } return n < till ? 26 : 1.35; };
  addEventListener('pointerdown', () => { const n = performance.now(); if (n - seen < 300 && n - first > 700) till = n + 420; }, true); }
