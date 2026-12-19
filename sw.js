/* ===== TĂNG SỐ PHIÊN BẢN NÀY MỖI LẦN BẠN SỬA CODE (v1 -> v2 -> v3...) ===== */
const VERSION = 'v4';
const CACHE_NAME = 'ielts-listening-' + VERSION;   // bộ nhớ đệm của giao diện/mã (đổi theo phiên bản)
const KEEP = 'ielts-keep';                         // audio + thư viện Firebase: giữ lại, không tải lại mỗi lần cập nhật
const CORE = ['./', 'index.html', 'style.css', 'app.js', 'firebase-config.js', 'manifest.json', 'lessons/index.json', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_NAME);
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    try {   // tải sẵn mọi bài trong danh mục (và audio) để dùng được khi offline
      const cat = await (await fetch('lessons/index.json', { cache: 'reload' })).json(), k = await caches.open(KEEP);
      for (const l of cat.lessons) {
        await c.add(new Request(l.file, { cache: 'reload' }));
        if (l.audio && !(await k.match(l.audio))) await k.add(l.audio);
      }
    } catch (_) {}
    await self.skipWaiting();                      // kích hoạt bản mới ngay, không chờ đóng tab
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const key of await caches.keys())         // xóa mọi cache phiên bản cũ
      if (key.startsWith('ielts-listening-') && key !== CACHE_NAME) await caches.delete(key);
    await self.clients.claim();                    // điều khiển các tab đang mở ngay lập tức
  })());
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'GET_VERSION' && e.ports[0]) e.ports[0].postMessage(VERSION);
});

const save = (cacheName, req, res) => { if (res && res.ok) { const c = res.clone(); caches.open(cacheName).then(x => x.put(req, c)); } return res; };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), ms))]);

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('.mp3')) {             // audio: ưu tiên bộ nhớ đệm
      e.respondWith(caches.match(r, { ignoreSearch: true }).then(h => h || fetch(r).then(res => save(KEEP, r, res))));
      return;
    }
    // Mã nguồn: ưu tiên mạng (luôn lấy bản mới nhất, bỏ qua cache của hosting), mất mạng thì dùng bản đã lưu
    e.respondWith(withTimeout(fetch(r, { cache: 'no-cache' }), 5000).then(res => save(CACHE_NAME, r, res))
      .catch(() => caches.match(r, { ignoreSearch: true }).then(h => h || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
  } else if (u.hostname === 'www.gstatic.com') {   // thư viện Firebase: lưu lại để dùng khi offline
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => save(KEEP, r, res))));
  }                                                // các request khác (Firestore API...) không can thiệp
});
