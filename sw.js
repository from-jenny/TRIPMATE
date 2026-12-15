/* 인터넷이 없어도 사이트가 열리게 해 주는 파일이에요. index.html과 같은 폴더에 있어야 해요. */
const APP = 'tripmate-app-1', LIB = 'tripmate-lib-1';
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const LIBS = [FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js'];
const isLib = u => u.startsWith(FB) || u.startsWith('https://fonts.googleapis.com/css2') || u.startsWith('https://fonts.gstatic.com/') || u.startsWith('https://cdn.jsdelivr.net/gh/orioncactus/pretendard');

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await (await caches.open(APP)).addAll(['./', 'manifest.webmanifest', 'icon.png']);
    await (await caches.open(LIB)).addAll(LIBS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('tripmate-') && k !== APP && k !== LIB) await caches.delete(k);
    await self.clients.claim();
  })());
});

/* 항상 새 버전을 먼저 찾고, 4초 안에 안 오면 저장해 둔 화면을 써요. */
async function fresh(req, key) {
  const cache = await caches.open(APP);
  const net = fetch(req).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });
  net.catch(() => {});
  const old = await cache.match(key);
  if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 4000))]);
}
async function saved(req) {
  const cache = await caches.open(LIB), old = await cache.match(req.url);
  if (old) return old;
  const r = await fetch(req);
  if (r.ok) cache.put(req.url, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET') return;
  const u = new URL(q.url);
  if (q.mode === 'navigate' && u.origin === location.origin) e.respondWith(fresh(q, './'));
  else if (u.origin === location.origin) e.respondWith(fresh(q, q.url));
  else if (isLib(q.url)) e.respondWith(saved(q));
});
