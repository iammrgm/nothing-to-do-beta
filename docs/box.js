// The key stays on this phone and cannot be read back out
const db = () => new Promise((y, n) => { const r = indexedDB.open('ntd-box', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });
const run = async (mode, f) => { const d = await db(); try { return await new Promise((y, n) => { const t = d.transaction('k', mode), r = f(t.objectStore('k')); t.oncomplete = () => y(r.result); t.onerror = t.onabort = () => n(t.error); }); } finally { d.close(); } };
export const getKey = () => run('readonly', s => s.get('key'));
export const setKey = k => run('readwrite', s => s.put(k, 'key'));
export const open1 = (k, buf) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, k, new Uint8Array(buf, 12));
