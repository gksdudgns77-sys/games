// 인터넷이 되면 새 버전을 받고, 안 되면 저장해 둔 게임을 엽니다.
const BOX = 'seven-poker';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  const key = page ? './' : e.request;
  const net = fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) { const c = await caches.open(BOX); await c.put(key, r.clone()); }
    return r;
  });
  const saved = () => caches.open(BOX).then(c => c.match(key));
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const old = await saved();
    if (!old) return net;
    // 3초 안에 새 버전이 안 오면 저장본으로 바로 시작
    const slow = new Promise(r => setTimeout(() => r(old.clone()), 3000));
    try {
      const r = await Promise.race([net, slow]);
      return r.ok ? r : old;
    } catch (err) { return old; }
  })());
});
