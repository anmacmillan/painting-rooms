// The family score board, kept in the Firebase Realtime Database the other family games use (Wizard Chess, Owl Quest).
// One record per nickname per game, holding that player's best. Nicknames only: this site is public.
export const DB = 'https://wizard-chess-manon-default-rtdb.europe-west1.firebasedatabase.app/owlq/ARCADE2026';
const KEY = 'arcade.name';
export const getName = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
export const setName = n => { n = String(n).replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 16); try { localStorage.setItem(KEY, n); } catch (e) { /* private window */ } return n; };
const slug = n => n.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) || 'player';
const get = async path => (await fetch(`${DB}/${path}.json`, { cache: 'no-store' })).json();
async function send(game, points, secs, n = getName()) {
  if (!n) return null; const path = `scores/${game}/${slug(n)}`, was = await get(path); if (was && was.p >= points) return was;
  const rec = { n, p: points, s: secs, t: Date.now() }; await fetch(`${DB}/${path}.json`, { method: 'PUT', body: JSON.stringify(rec) }); return rec;
}
export async function topScores(game, k = 5) { const all = (await get(`scores/${game}`)) || {}; return Object.values(all).filter(r => r && typeof r.n === 'string' && typeof r.p === 'number').sort((a, b) => b.p - a.p).slice(0, k); }
export async function allScores() { return (await get('scores')) || {}; }
// the last board seen, so that the family race runs with no network
const SEEN = 'arcade.board', seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch (e) { return {}; } };
export async function rememberBoards() { const a = await allScores(); try { localStorage.setItem(SEEN, JSON.stringify(a)); } catch (e) { /* private window */ } }
export async function race(game) { const ok = l => Object.values(l || {}).filter(r => r && typeof r.n === 'string' && typeof r.p === 'number'); try { const l = await Promise.race([get(`scores/${game}`), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 2500))]), s = seen(); s[game] = l || {}; try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch (e) { /* private window */ } return ok(l); } catch (e) { return ok(seen()[game]); } }

// A score made with no network is kept on the device and sent the next time a page opens with one.
const PEND = 'arcade.pending';
const pend = () => { try { return JSON.parse(localStorage.getItem(PEND) || '[]'); } catch (e) { return []; } };
const keep = a => { try { localStorage.setItem(PEND, JSON.stringify(a.slice(-40))); } catch (e) { /* private window */ } };
export async function postScore(game, points, secs) {
  try { return await send(game, points, secs); } catch (e) { if (getName()) keep([...pend(), { game, points, secs, n: getName() }]); throw e; }
}
export async function flush() { const q = pend(); if (!q.length || !getName()) return; const left = []; for (const r of q) { try { await send(r.game, r.points, r.secs, r.n); } catch (e) { left.push(r); } } keep(left); }
if (typeof navigator !== 'undefined' && navigator.onLine !== false) flush().catch(() => {});
if (typeof window !== 'undefined') { window.addEventListener('online', () => flush().catch(() => {})); document.addEventListener('visibilitychange', () => { if (!document.hidden) flush().catch(() => {}); }); setTimeout(() => rememberBoards().catch(() => {}), 4000); }
