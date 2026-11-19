// 缓存 App 本身，保证没网（比如在飞机上）也能打开。书的内容由页面自己缓存。
// 策略：先用缓存秒开，同时在后台联网更新；下次打开就是新版本。
const SHELL = 'ab-shell-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ab-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // 打开 App（页面导航）时一律对应到首页
  const key = req.mode === 'navigate' ? new URL('./', self.registration.scope).href : req;
  e.respondWith(caches.open(SHELL).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: true });
    const update = fetch(req).then(res => { if (res.ok) cache.put(key, res.clone()); return res; });
    if (hit) { e.waitUntil(update.catch(() => {})); return hit; }
    return update.catch(() => cache.match('index.html'));
  }));
});
