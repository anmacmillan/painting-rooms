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

// the quiet rooms: a few breaths to look, then the light is there to be caught (common/glint.js), and the way on after it
{ const q = { 'monet/still': ['ripple', 'La Grenouill\u00e8re', 52], 'monet/giverny': ['lily', 'The Japanese Footbridge', 5], 'seurat/still': ['dot', 'A Sunday on La Grande Jatte', 5], 'vangogh/rhone': ['star', 'Starry Night over the Rh\u00f4ne', 5] }, k = Object.keys(q).find(n => location.pathname.includes(n + '.html'));
  if (k) { const go = () => import('./glint.js').then(m => m.glint(q[k][0], [q[k][1]])), door = document.querySelector('#door button'); if (door) door.addEventListener('click', () => { let done = 0; const once = () => { if (done++) return; b.remove(); go(); }, b = document.createElement('button'); b.type = 'button'; b.textContent = 'Play ➜'; b.style.cssText = 'position:fixed;right:22px;bottom:22px;z-index:19;padding:.55em 1.3em;border:0;border-radius:99px;background:linear-gradient(#ffe7a0,#dfa23c);color:#2b1a05;font:800 24px "Iowan Old Style",Palatino,Georgia,serif;box-shadow:0 5px 0 #7b4a10;cursor:pointer'; b.addEventListener('click', once); setTimeout(() => document.body.append(b), 1500); setTimeout(once, q[k][2] * 1000); }, { once: true }); else setTimeout(go, q[k][2] * 1000); } }
