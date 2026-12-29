// Unlocks the game's files on the phone and keeps them for offline play
import { getKey, open1 } from './box.js';
const C = 'ntd-files', root = new URL('./', self.location).pathname; let list = null;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C + '-shell').then(async c => { for (const f of ['', 'box.js', 'app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']) { const r = await fetch(root + f, { cache: 'no-store' }); if (r.ok) await c.put(root + f, r); } })); }); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const home = () => Response.redirect(root, 302);
async function getList(key, fresh) {
  if (list && !fresh) return list; const c = await caches.open(C), u = root + 'd/list.bin'; let r = null;
  try { r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(6000) }); if (r.ok) await c.put(u, r.clone()); else r = null; } catch { r = null; }
  r = r || await c.match(u); if (!r) throw new Error('no list'); list = JSON.parse(new TextDecoder().decode(await open1(key, await r.arrayBuffer())));
  const keep = new Set(Object.values(list).map(q => root + 'd/' + q.h + '.bin')); keep.add(u); for (const q of await c.keys()) if (!keep.has(new URL(q.url).pathname)) c.delete(q); return list;
}
async function file(key, q) { const c = await caches.open(C), u = root + 'd/' + q.h + '.bin'; let r = await c.match(u); if (!r) { r = await fetch(u); if (!r.ok) throw new Error('missing'); await c.put(u, r.clone()); } return open1(key, await r.arrayBuffer()); }
// The rest comes down one at a time once the game has opened, so it works with no signal
async function rest() { const c = await caches.open(C); for (const q of Object.values(list || {})) { const u = root + 'd/' + q.h + '.bin'; if (!await c.match(u)) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } }
async function play(req, name) {
  const nav = req.mode === 'navigate', key = await getKey(); if (!key) return nav ? home() : new Response('', { status: 403 });
  let l; try { l = await getList(key, nav); } catch { return nav ? home() : new Response('', { status: 503 }); }
  const q = l[name || 'index.html']; if (!q) return new Response('', { status: 404 }); return new Response(await file(key, q), { headers: { 'content-type': q.t, 'cache-control': 'no-store' } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== self.location.origin || e.request.method !== 'GET') return;
  if (u.pathname.startsWith(root + 'play/')) { const r = play(e.request, decodeURIComponent(u.pathname.slice((root + 'play/').length))); e.respondWith(r); if (e.request.mode === 'navigate') e.waitUntil(r.then(rest).catch(() => 0)); }
  else if (/\/(index\.html|box\.js|app\.webmanifest|icon-\d+\.png)?$/.test(u.pathname) && u.pathname.startsWith(root)) e.respondWith((async () => { const c = await caches.open(C + '-shell'); try { const r = await fetch(e.request); if (r.ok) c.put(u.pathname, r.clone()); return r; } catch { return await c.match(u.pathname) || Response.error(); } })());
});
