// A way back to the map for rooms that do not use the shared score panel (which has its own house button).
import { push } from './player.js';
import './offline.js';
setTimeout(() => {
  if (document.getElementById('scHome')) return;
  const b = document.createElement('button'); b.id = 'scHome'; b.type = 'button'; b.textContent = '⌂'; b.title = 'Save and go back to the map';
  b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:40;width:44px;height:44px;border-radius:50%;border:1px solid rgba(242,200,101,.6);background:rgba(27,26,23,.78);color:#ffe9a0;font:400 24px/1 Georgia,serif;cursor:pointer;padding:0';
  let armed = 0; for (const ev of ['pointerdown', 'touchstart', 'mousedown']) b.addEventListener(ev, e => e.stopPropagation());
  b.addEventListener('click', async e => { e.stopPropagation(); if (Date.now() - armed > 3500) { armed = Date.now(); b.textContent = 'Map?'; b.style.width = '64px'; b.style.fontSize = '15px'; setTimeout(() => { if (Date.now() - armed >= 3400) { b.textContent = '⌂'; b.style.width = '44px'; b.style.fontSize = '24px'; } }, 3500); return; }
    b.textContent = '…'; await Promise.race([push(), new Promise(r => setTimeout(r, 1800))]); location.href = new URL('../index.html', import.meta.url).href; });
  document.body.appendChild(b);
}, 1500);

// rooms with their own "again" button get the way on to the next picture and the map beside it
import('./onward.js').then(({ row, quiz, hereKey }) => { const old = document.querySelector('button#again'); if (!old || document.querySelector('.onw')) return; const d = row(() => old.click()); d.querySelector('button').id = 'again2'; old.style.display = 'none'; old.after(quiz(hereKey), d); for (const a of old.parentElement.querySelectorAll('a')) if (!d.contains(a) && /back to the map/i.test(a.textContent)) a.style.display = 'none'; }).catch(() => { /* the old button stays */ });

// the quiet rooms have no ending of their own: after a while a way on slides in at the foot, and never insists
if (/\/(monet\/(still|giverny)|seurat\/still|vangogh\/rhone)\.html/.test(location.pathname)) setTimeout(() => import('./onward.js').then(({ row, quiz, hereKey }) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));z-index:30;text-align:center;pointer-events:none;opacity:0;transition:opacity 1.6s;transform:scale(.82);transform-origin:50% 100%;color:#fff3d8;font:600 20px "Iowan Old Style",Palatino,Georgia,serif;text-shadow:0 2px 8px #000'; const q = quiz(hereKey); q.style.pointerEvents = 'auto'; for (const ev of ['pointerdown', 'touchstart']) q.addEventListener(ev, e => e.stopPropagation()); d.append(q, row()); document.body.append(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = 1; })); }), /monet\/still/.test(location.pathname) ? 58000 : 35000);
