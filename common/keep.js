// The short one-finger rooms keep their best score here: under the player's name, with the other rooms, on this device and in the family database (sent later if there is no network).
export function keepScore(key, score, secs, found = [key]) {
  let best = score, old = 0;
  try { const s = JSON.parse(localStorage.getItem('paintingRooms.v1') || '{}'), w = s[key] || {}; old = w.best || 0; best = Math.max(old, score);
    s[key] = { best, time: Math.min(w.time || 1e9, secs), paintings: found.length, of: found.length, found, coins: w.coins || 0, runs: (w.runs || 0) + 1, done: (w.done || 0) + 1 }; localStorage.setItem('paintingRooms.v1', JSON.stringify(s)); } catch (e) { /* private window */ }
  const who = Promise.all([import('./player.js'), import('./board.js')]).then(([P, B]) => { P.push(); B.postScore(key, score, secs).catch(() => {}); return B.getName(); }).catch(() => '');
  return { best, fresh: score >= best && score > old, who };
}
