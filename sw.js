/* ===== TĂNG SỐ PHIÊN BẢN NÀY MỖI LẦN BẠN SỬA CODE (v1 -> v2 -> v3...) ===== */
const VERSION = 'v8';
const CACHE_NAME = 'ielts-listening-' + VERSION;   // bộ nhớ đệm của giao diện/mã (đổi theo phiên bản)
const KEEP = 'ielts-keep';                         // audio + thư viện Firebase: giữ lại, không tải lại mỗi lần cập nhật
const CORE = ['./', 'index.html', 'style.css', 'app.js', 'firebase-config.js', 'manifest.json', 'lessons/index.json', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_NAME), k = await caches.open(KEEP);
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    const soft = async (cache, u) => { try { if (cache === k && await k.match(u)) return; await cache.add(new Request(u, { cache: 'reload' })); } catch (_) {} };
    await soft(c, 'lessons-l2.js'); await soft(c, 'ipa-gb.json'); await soft(k, 'L-P1-L2.mp3');      // bài bổ sung (nếu có)
    for (const f of ["a-range-of","a-whole-new-way","accommodation","accurate","advanced","astounding","at-an-early-stage","at-present","bacteria-ridden","be-diagnosed-with","be-familiar-with","be-late","be-trained-to","bodily-odours","cancerous","catch-a-train","check","clinical-test","collect","come-back","complete","course","details","detect","diagnose","diagnosis","diagnostic-test","disease","drink","electronic-machine","electronic-nose","eligible","enroll-in","family-name","far-reaching","fewer-than","first-name","four-legged","give-off","give-rise-to","give-up","gp-general-practitioner","handball","hobby","homestay","housing-officer","humble","id-rather","imperceptible","join-a-team","length-duration","main-objective","meat","mixed-results","molecule","much-faster","mucus","nationality","non-smoker","odour","older-people","olfactory-receptors","on-campus","on-the-weekend","own-age","passport-number","personal-details","pets","pick-out","plan-to-stay","potential","preference","prostate-cancer","public-transport","records","reveal","screening-programme","seafood","sense-of-smell","sense-of-taste","sensitive","similar","smoker","sniff-out","special-food-requirements","spell","suggest","symptom","tennis","the-more-the-better","this-afternoon","tumour","unlock","urine-sample","vegetarian","veterinarian","volatile-molecules","young-children"]) await soft(k, 'tts/' + f + '.mp3');   // phát âm từ vựng
    try {   // tải sẵn mọi bài trong danh mục (và audio) để dùng được khi offline
      const cat = await (await fetch('lessons/index.json', { cache: 'reload' })).json();
      for (const l of cat.lessons) { if (l.file) await soft(c, l.file); if (l.audio) await soft(k, l.audio); }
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
