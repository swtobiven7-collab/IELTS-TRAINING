/* BẢN GỘP. Cách bật: thêm <script src="addon.js"></script> vào index.html, NGAY SAU dòng nạp app.js */
/* ===== Token thưởng + Cửa hàng + Phim song ngữ. File MỚI, không sửa app.js.
   Phần 1: token, cửa hàng, phim ===== */
(function () {
'use strict';
/* ---- Bảng thưởng và giá: chỉnh ở đây ---- */
const CFG = {
  pass: 70,                                       // % để nhận thưởng đạt
  ex:   { pass: 20, per10: 3, perfect: 40 },      // bài tập: trắc nghiệm, dictation, chép từ
  test: { pass: 40, per10: 5, perfect: 80 },      // bài practice (bài kiểm tra)
  gamePrice: 50,
};
const NAMES = { quiz: 'Trắc nghiệm từ vựng', dictation: 'Dictation', typing: 'Chép chính tả từ', test: 'Bài practice' };
const key = () => 'rw:' + (((typeof user === 'function' && user()) || {}).uid || 'khach');
const load = () => Object.assign({ tokens: 0, coins: 0, best: {}, got: {}, owned: {}, char: 'bo', hi: 0, log: [], mute: false }, lsGet(key(), {}));
const save = w => { lsSet(key(), w); badge(); };
const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---- Âm thanh tự tổng hợp: chuông nhỏ, êm ---- */
let AC = null;
function chime(kind) {
  if (load().mute) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const N = { coin: [[880, 0]], jump: [[392, 0]], power: [[523, 0], [784, .09]], buy: [[659, 0], [880, .12]], hit: [[262, 0], [196, .14]],
      reward: [[523, 0], [659, .12], [784, .24]], big: [[523, 0], [659, .14], [784, .28], [1047, .42], [784, .62], [1047, .76]] }[kind];
    const vol = kind === 'jump' || kind === 'coin' ? .025 : .07;
    N.forEach(([f, t]) => { const o = AC.createOscillator(), g = AC.createGain(), s = AC.currentTime + t;
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .02); g.gain.exponentialRampToValueAtTime(.001, s + .35);
      o.connect(g).connect(AC.destination); o.start(s); o.stop(s + .4); });
  } catch (e) {}
}

/* ---- Tính thưởng ---- */
function award(kind, ok, total) {
  if (!L || !total) return;
  const w = load(), id = L.id + ':' + kind, pct = Math.round(ok / total * 100), R = kind === 'test' ? CFG.test : CFG.ex;
  const prev = w.best[id], got = w.got[id] || {}, lines = [];
  if (pct >= CFG.pass && !got.pass) { got.pass = 1; lines.push(['Lần đầu đạt từ ' + CFG.pass + '%', R.pass]); }
  if (prev != null && pct > prev) lines.push(['Tiến bộ ' + prev + '% → ' + pct + '%', Math.ceil((pct - prev) / 10) * R.per10]);
  if (ok === total && !got.perfect) { got.perfect = 1; lines.push(['Lần đầu đúng 100%', R.perfect]); }
  w.best[id] = Math.max(prev || 0, pct); w.got[id] = got;
  const sum = lines.reduce((a, x) => a + x[1], 0);
  if (sum) { w.tokens += sum; w.log.unshift({ t: Date.now(), text: NAMES[kind] + ' · ' + L.title, n: sum }); w.log = w.log.slice(0, 40); }
  save(w);
  if (sum) { celebrate(sum, lines, ok === total && lines.some(x => x[0].includes('100%'))); track('reward', { kind, pct, tokens: sum }); }
}
const frac = s => { const m = String(s).match(/(\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : null; };
let dict = { id: null, clips: {} };
function hook() {
  const orig = window.track;
  window.track = function (type, data) {
    orig.apply(this, arguments);
    try {
      const f = data && frac(data.score || data.result);
      if (type === 'quiz_done' && f) award('quiz', ...f);
      else if (type === 'vocab_typing' && f) award('typing', ...f);
      else if (type === 'ielts_submit' && f) award('test', ...f);
      else if (type === 'dictation_check' && f) {          // chỉ tính khi đã kiểm tra đủ mọi câu
        if (dict.id !== L.id) dict = { id: L.id, clips: {} };
        dict.clips[data.clip] = f;
        const need = hasCloze ? CL.length : C.length, all = Object.values(dict.clips);
        if (all.length === need) {
          clearTimeout(hook.t);
          hook.t = setTimeout(() => { const v = Object.values(dict.clips); award('dictation', v.reduce((a, x) => a + x[0], 0), v.reduce((a, x) => a + x[1], 0)); }, 50);
        }
      } else if (type === 'open_lesson') dict = { id: null, clips: {} };
    } catch (e) { console.warn('rewards', e); }
  };
}

/* ---- Giao diện ---- */
const CSS = `
#rwb{position:fixed;right:12px;bottom:84px;z-index:900;border:0;border-radius:999px;padding:10px 16px;background:#213b55;color:#fff;font:600 15px system-ui;box-shadow:0 4px 14px #0004;cursor:pointer}
#rwm,#rwc{position:fixed;inset:0;z-index:1000;background:#0b1722cc;display:flex;align-items:center;justify-content:center;padding:12px}
#rwc{z-index:1100}
.rwbox{background:#fff;color:#213b55;border-radius:18px;width:min(760px,100%);max-height:94vh;overflow:auto;padding:16px;font:15px system-ui}
.rwbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.rwbox button{border:1px solid #b9cbd8;background:#fff;color:#213b55;border-radius:10px;padding:8px 12px;font:600 14px system-ui;cursor:pointer}
.rwbox button.on,.rwbox button.p{background:#213b55;color:#fff}
.rwbox button:disabled{opacity:.45;cursor:default}
.rwgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
.rwit{border:1px solid #d5e2ea;border-radius:14px;padding:10px;text-align:center;display:flex;flex-direction:column;gap:6px;align-items:center}
.rwit canvas{image-rendering:pixelated;width:72px;height:72px}
.rwit small{opacity:.7}
.rwcf{position:fixed;top:-12px;width:9px;height:14px;border-radius:2px;z-index:1101;animation:rwfall linear forwards;pointer-events:none}
@keyframes rwfall{to{transform:translateY(110vh) rotate(720deg)}}
@media (prefers-reduced-motion:reduce){.rwcf{display:none}}
#rwv{position:relative;background:#000}#rwv video{width:100%;max-height:70vh;display:block}
#rwsub{position:absolute;left:4%;right:4%;bottom:52px;text-align:center;pointer-events:none;text-shadow:0 0 4px #000,0 1px 2px #000;white-space:pre-line}
#rwsub div:first-child{color:#fff;font-size:clamp(15px,2.6vw,26px)}#rwsub div:last-child{color:#ffe27a;font-size:clamp(14px,2.3vw,23px)}
#rwv:fullscreen video{height:100vh;max-height:100vh}`;
function badge() { const b = document.getElementById('rwb'); if (b) { const w = load(); b.textContent = '🪙 ' + w.tokens + ' · Cửa hàng'; } }
function celebrate(sum, lines, big) {
  document.getElementById('rwc')?.remove();
  const d = document.createElement('div'); d.id = 'rwc';
  d.innerHTML = '<div class="rwbox" style="width:min(380px,100%);text-align:center"><div style="font-size:' + (big ? 56 : 40) + 'px">' + (big ? '🏆' : '🎉') + '</div><h3 style="margin:4px 0">' + (big ? 'Xuất sắc! Đúng 100%' : 'Làm tốt lắm!') + '</h3>'
    + lines.map(l => '<div>' + h(l[0]) + ': <b>+' + l[1] + '</b></div>').join('') + '<p style="font-size:24px;font-weight:700">+' + sum + ' 🪙</p><button class="p">Nhận thưởng</button></div>';
  document.body.appendChild(d); d.querySelector('button').onclick = () => d.remove();
  for (let i = 0; i < (big ? 90 : 25); i++) { const c = document.createElement('i'); c.className = 'rwcf'; c.style.cssText = 'left:' + Math.random() * 100 + 'vw;background:hsl(' + Math.random() * 360 + ',80%,65%);animation-duration:' + (2 + Math.random() * 2) + 's;animation-delay:' + Math.random() * (big ? 1.2 : .4) + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 6000); }
  chime(big ? 'big' : 'reward');
}
let tab = 'shop', cleanup = null;
function close() { if (cleanup) cleanup(); cleanup = null; document.getElementById('rwm')?.remove(); }
function open(t) {
  close(); tab = t || 'shop'; if (window.stopAll) stopAll();
  const w = load(), d = document.createElement('div'); d.id = 'rwm';
  d.innerHTML = '<div class="rwbox" role="dialog" aria-label="Cửa hàng"><div class="rwbar">' + [['shop', '🛍 Cửa hàng'], ['game', '🎮 Game'], ['film', '🎬 Phim'], ['how', '🪙 Cách nhận']].map(x => '<button data-t="' + x[0] + '" class="' + (x[0] === tab ? 'on' : '') + '">' + x[1] + '</button>').join('')
    + '<span style="margin-left:auto;font-weight:700">🪙 <span id="rwtk">' + w.tokens + '</span> · 🟡 <span id="rwcn">' + w.coins + '</span></span><button data-a="mute">' + (w.mute ? '🔇' : '🔊') + '</button><button data-a="x">✕</button></div><div id="rwbody"></div></div>';
  document.body.appendChild(d);
  d.querySelectorAll('[data-t]').forEach(b => b.onclick = () => open(b.dataset.t));
  d.querySelector('[data-a=x]').onclick = close;
  d.querySelector('[data-a=mute]').onclick = () => { const x = load(); x.mute = !x.mute; save(x); open(tab); };
  ({ shop, game, film, how })[tab](d.querySelector('#rwbody'));
}
function refresh() { const w = load(), a = document.getElementById('rwtk'), b = document.getElementById('rwcn'); if (a) a.textContent = w.tokens; if (b) b.textContent = w.coins; badge(); }
function buy(id, price, cur, name) {
  const w = load(), unit = cur === 'coins' ? 'xu trong game' : 'token';
  if (w[cur] < price) { alert('Bạn còn thiếu ' + (price - w[cur]) + ' ' + unit + '.'); return false; }
  if (!confirm('Mua "' + name + '" với ' + price + ' ' + unit + '?')) return false;
  w[cur] -= price; w.owned[id] = 1; save(w); chime('buy'); track('shop_buy', { item: id, price, cur }); return true;
}
function card(box, title, note, buttons, canvas) {
  const e = document.createElement('div'); e.className = 'rwit';
  if (canvas) e.appendChild(canvas);
  e.insertAdjacentHTML('beforeend', '<b>' + h(title) + '</b><small>' + h(note) + '</small>');
  buttons.forEach(([label, fn, off]) => { const b = document.createElement('button'); b.textContent = label; b.disabled = !!off; b.onclick = fn; e.appendChild(b); });
  box.appendChild(e);
}
function shop(body) {
  const w = load(); body.innerHTML = '<h4>Mini game</h4><div class="rwgrid" id="g1"></div><h4>Nhân vật</h4><div class="rwgrid" id="g2"></div><p><small>Phim mua ở mục 🎬 Phim.</small></p>';
  const g1 = body.querySelector('#g1'), g2 = body.querySelector('#g2');
  card(g1, 'Đường đến trường', 'Game chạy vượt chướng ngại', w.owned.game ? [['▶ Chơi', () => open('game')]] : [['Mua · ' + CFG.gamePrice + ' 🪙', () => { if (buy('game', CFG.gamePrice, 'tokens', 'Đường đến trường')) open('shop'); }]]);
  (window.RunnerGame ? RunnerGame.chars : []).forEach(c => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; RunnerGame.preview(cv.getContext('2d'), c.id);
    const mine = !c.price || w.owned['char:' + c.id], use = () => { const x = load(); x.char = c.id; save(x); open('shop'); };
    card(g2, c.name, c.perk, mine ? [[w.char === c.id ? '✓ Đang dùng' : 'Dùng', use, w.char === c.id]]
      : [['Mua · ' + c.price + ' 🪙', () => { if (buy('char:' + c.id, c.price, 'tokens', c.name)) use(); }], ['Mua · ' + c.coinPrice + ' 🟡', () => { if (buy('char:' + c.id, c.coinPrice, 'coins', c.name)) use(); }]], cv);
  });
}
function game(body) {
  const w = load();
  if (!window.RunnerGame) { body.textContent = 'Chưa tải được game.js. Hãy kiểm tra file đã được tải lên.'; return; }
  if (!w.owned.game) { body.innerHTML = '<p>Bạn chưa mua game này. Giá: <b>' + CFG.gamePrice + ' token</b>.</p><button class="p">Đến cửa hàng</button>'; body.querySelector('button').onclick = () => open('shop'); return; }
  cleanup = RunnerGame.start(body, { char: w.char, hi: w.hi, sound: chime,
    end(score, coins) { const x = load(); x.coins += coins; x.hi = Math.max(x.hi, score); save(x); refresh(); track('game_over', { score, coins }); return x.hi; } });
}
function how(body) {
  const w = load(), r = (n, R) => '<tr><td><b>' + n + '</b></td><td>+' + R.pass + '</td><td>+' + R.per10 + ' mỗi 10%</td><td>+' + R.perfect + '</td></tr>';
  body.innerHTML = '<table style="width:100%;text-align:left"><tr><th></th><th>Lần đầu ≥' + CFG.pass + '%</th><th>Tốt hơn kỷ lục cũ</th><th>Lần đầu 100%</th></tr>' + r('Bài tập', CFG.ex) + r('Bài practice', CFG.test) + '</table>'
    + '<p><small>Dictation được tính sau khi bạn đã kiểm tra đủ mọi câu. Xu 🟡 nhặt trong game chỉ dùng mua nhân vật.</small></p><h4>Lịch sử</h4>'
    + (w.log.length ? w.log.map(x => '<div>' + new Date(x.t).toLocaleDateString('vi-VN') + ' · ' + h(x.text) + ' <b>+' + x.n + '</b></div>').join('') : '<p>Chưa có.</p>');
}

/* ---- Phim phụ đề song ngữ ---- */
function parseSubs(txt) {
  const t = s => s.replace(',', '.').split(':').reduce((a, x) => a * 60 + parseFloat(x), 0);
  return String(txt).replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n\s*\n/).map(b => {
    const ls = b.split('\n'), i = ls.findIndex(l => l.includes('-->')); if (i < 0) return null;
    const [a, z] = ls[i].split('-->').map(s => t(s.trim().split(/\s+/)[0]));
    return { a, z, text: ls.slice(i + 1).join('\n').replace(/<[^>]+>/g, '') };
  }).filter(Boolean);
}
function film(body) {
  const list = window.VIDEOS || [], w = load();
  if (!list.length) { body.innerHTML = '<p>Chưa có phim nào. Giáo viên sẽ cập nhật sau.</p>'; return; }
  body.innerHTML = '<div class="rwgrid"></div>';
  list.forEach(v => { const mine = !v.price || w.owned['film:' + v.id];
    card(body.firstChild, v.title, v.note || 'Phụ đề Anh – Việt', mine ? [['▶ Xem', () => play(body, v)]] : [['Mua · ' + v.price + ' 🪙', () => { if (buy('film:' + v.id, v.price, 'tokens', v.title)) open('film'); }]]);
  });
}
function play(body, v) {
  body.innerHTML = '<div id="rwv"><video controls playsinline controlslist="nofullscreen nodownload"></video><div id="rwsub"><div></div><div></div></div></div><div class="rwbar" style="margin-top:8px"><button data-s="0" class="on">English</button><button data-s="1" class="on">Tiếng Việt</button><button data-s="f">⛶ Toàn màn hình</button><span id="rwerr"></span></div>';
  const vid = body.querySelector('video'), box = body.querySelector('#rwsub').children, subs = [[], []], on = [true, true], err = body.querySelector('#rwerr');
  const show = () => subs.forEach((s, i) => { const c = s.find(x => vid.currentTime >= x.a && vid.currentTime < x.z); box[i].textContent = on[i] && c ? c.text : ''; });
  [v.en, v.vi].forEach((u, i) => u && fetch(u).then(r => { if (!r.ok) throw 0; return r.text(); }).then(x => { subs[i] = parseSubs(x); }).catch(() => { err.textContent = 'Không tải được phụ đề.'; }));
  vid.onerror = () => { err.textContent = 'Không tải được video.'; };
  vid.src = v.src; vid.ontimeupdate = show;
  body.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
    if (b.dataset.s === 'f') { const f = body.querySelector('#rwv'); if (document.fullscreenElement) document.exitFullscreen(); else if (f.requestFullscreen) f.requestFullscreen(); return; }
    const i = +b.dataset.s; on[i] = !on[i]; b.classList.toggle('on', on[i]); show();
  });
  cleanup = () => { vid.pause(); vid.removeAttribute('src'); vid.load(); };
}

/* ---- Khởi động ---- */
const inject = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = res; document.head.appendChild(s); });
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
const btn = document.createElement('button'); btn.id = 'rwb'; btn.onclick = () => open('shop'); document.body.appendChild(btn);
hook(); badge(); setTimeout(badge, 1500);
document.addEventListener('submit', () => setTimeout(badge, 0));   // đổi người học => đổi ví
Promise.all([inject('game.js'), inject('videos.js')]);
window.Rewards = { open, load, parseSubs, CFG };
})();
;
/* ===== Đăng nhập Google / Facebook / SĐT + đồng bộ token và tiến độ. File MỚI.
   Phần 2: tài khoản ===== */
(function () {
'use strict';
const CFG = { google: true, facebook: true, phone: true, collection: 'learners' };   // đặt false để ẩn một cách đăng nhập
const VER = '10.12.2', BASE = 'https://www.gstatic.com/firebasejs/' + VER + '/';
const PHONE_DOMAIN = '@phone.example.com';   // SĐT được lưu như tên đăng nhập, KHÔNG gửi SMS. Đừng đổi sau khi đã có tài khoản.
let FB = null, me = null, busy = false, note = '', pendingName = '';

/* ---------- Dữ liệu trên máy ---------- */
const PRE = ['seen:', 'unl:', 'heard:'];
const uidNow = () => (user() || {}).uid || 'khach';
const keys = p => Object.keys(localStorage).filter(k => k.startsWith(p));
function snap() {
  const s = { w: lsGet('rw:' + uidNow(), null), scores: lsGet('scores', {}), saved: lsGet('saved', {}), flags: {} };
  PRE.forEach(p => keys(p).forEach(k => { s.flags[k] = lsGet(k, null); }));
  return s;
}
function apply(s) {
  if (s.w) lsSet('rw:' + uidNow(), s.w);
  lsSet('scores', s.scores); lsSet('saved', s.saved);
  Object.entries(s.flags).forEach(([k, v]) => lsSet(k, v));
  const b = document.getElementById('rwb'); if (b && s.w) b.textContent = '🪙 ' + s.w.tokens + ' · Cửa hàng';
}
function wipe() {
  localStorage.removeItem('rw:' + uidNow());
  ['scores', 'saved', 'user', 'auth:owner', 'auth:base'].forEach(k => localStorage.removeItem(k));
  [...PRE, 'draft:', 'pos:'].forEach(p => keys(p).forEach(k => localStorage.removeItem(k)));
}
const hasData = s => !!((s.w && (s.w.tokens || s.w.coins || Object.keys(s.w.best || {}).length)) || Object.keys(s.scores).length || Object.keys(s.saved).length || Object.keys(s.flags).length);

/* ---------- Gộp dữ liệu 3 chiều: cloud + phần máy này thay đổi so với lần đồng bộ trước (base) ---------- */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function pick(c = {}, l = {}, b) {                       // theo từng khoá, có xử lý xoá
  const out = {};
  new Set([...Object.keys(c), ...Object.keys(l)]).forEach(k => {
    if (b && k in b && (!(k in l) || !(k in c))) return;  // đã bị xoá ở một phía
    out[k] = k in l && (!(k in c) || (b && !same(l[k], b[k]))) ? l[k] : c[k];
  });
  return out;
}
function mergeWallet(c, l, b) {
  if (!c || !l) return c || l || null;
  const num = f => Math.max(0, b ? (c[f] || 0) + (l[f] || 0) - (b[f] || 0) : Math.max(c[f] || 0, l[f] || 0));
  const best = { ...c.best }; Object.entries(l.best || {}).forEach(([k, v]) => { best[k] = Math.max(v, best[k] || 0); });
  const got = { ...c.got }; Object.entries(l.got || {}).forEach(([k, v]) => { got[k] = { ...got[k], ...v }; });
  const seen = new Set(), log = [...(c.log || []), ...(l.log || [])].filter(x => { const id = x.t + x.text + x.n; if (seen.has(id)) return false; seen.add(id); return true; }).sort((x, y) => y.t - x.t).slice(0, 40);
  const mine = f => (b && l[f] !== b[f]) ? l[f] : c[f];
  return { tokens: num('tokens'), coins: num('coins'), best, got, owned: { ...c.owned, ...l.owned }, hi: Math.max(c.hi || 0, l.hi || 0), char: mine('char'), mute: mine('mute'), log };
}
function merge(c, l, b) {
  if (!c) return l;
  const flags = { ...c.flags };
  Object.entries(l.flags).forEach(([k, v]) => { flags[k] = Array.isArray(v) ? [...new Set([...(flags[k] || []), ...v])] : (v || flags[k]); });
  return { w: mergeWallet(c.w, l.w, b && (b.w || {})), scores: pick(c.scores, l.scores, b && b.scores), saved: pick(c.saved, l.saved, b && b.saved), flags };
}

/* ---------- Đám mây ---------- */
const ref = () => FB.f.doc(FB.db, CFG.collection, me.uid);
const timeout = p => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 10000))]);
async function readCloud() { const d = await timeout(FB.f.getDoc(ref())); if (!d.exists()) return null; const x = d.data(); return { appUid: x.appUid, name: x.name, data: JSON.parse(x.data) }; }
function giftNotice(w) {                                     // báo khi giáo viên tặng/điều chỉnh token
  const key = 'auth:gift:' + me.uid, last = lsGet(key, 0), fresh = ((w && w.log) || []).filter(x => x.g && x.t > last);
  if (!fresh.length) return;
  lsSet(key, Math.max(...fresh.map(x => x.t)));
  const d = document.createElement('div'); d.setAttribute('role', 'status');
  d.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;margin:auto;max-width:420px;z-index:10001;background:#213b55;color:#fff;border-radius:14px;padding:14px;font:600 15px system-ui;box-shadow:0 6px 20px #0006;cursor:pointer;white-space:pre-line';
  d.textContent = fresh.map(x => '🎁 ' + x.text + ' (' + (x.n > 0 ? '+' : '') + x.n + ' token)').join('\n'); d.onclick = () => d.remove();
  document.body.appendChild(d); setTimeout(() => d.remove(), 12000);
}
async function sync(base) {
  const before = snap(), u = user(); base = base === undefined ? lsGet('auth:base', null) : base;
  const result = await timeout(FB.f.runTransaction(FB.db, async t => {
    const d = await t.get(ref()), cloud = d.exists() ? JSON.parse(d.data().data) : null, m = merge(cloud, before, base);
    if (!cloud || !same(cloud, m) || !d.data().contact) t.set(ref(), { appUid: u.uid, name: u.name, contact: (me.email || '').replace(PHONE_DOMAIN, ''), data: JSON.stringify(m), updatedAt: FB.f.serverTimestamp() });
    return m;
  }));
  if (uidNow() !== u.uid) return;
  apply(merge(result, snap(), before));                  // giữ lại thay đổi phát sinh trong lúc đang gửi
  lsSet('auth:base', result); giftNotice(result.w); note = 'Đã đồng bộ lúc ' + new Date().toLocaleTimeString('vi-VN');
}
async function guard(fn) {
  if (busy) return false; busy = true; let ok = true;
  try { await fn(); } catch (e) { ok = false; note = 'Chưa đồng bộ được: ' + (e.code || e.message); console.warn('auth', e); }
  busy = false; render(); return ok;
}
const autoSync = () => { if (me && navigator.onLine && lsGet('auth:owner', null) === me.uid && user()) guard(() => sync()); };

/* Lần đầu tài khoản được dùng trên máy này: hỏi có đưa dữ liệu đang có lên tài khoản không */
async function link() {
  let owner = lsGet('auth:owner', null);
  if (owner === me.uid && user()) return sync();
  const cloud = await readCloud();                        // đọc trước; mất mạng thì dừng, không đụng dữ liệu máy
  if (owner && owner !== me.uid) { lsSet('auth:backup', { owner, at: Date.now(), data: snap() }); wipe(); }
  const old = user();
  let local = snap(), keep = hasData(local);
  if (keep) {
    keep = confirm('Đồng bộ dữ liệu đang có trên máy này' + (old ? ' (học viên "' + old.name + '", ' + ((local.w || {}).tokens || 0) + ' token)' : '') + ' vào tài khoản?\n\nOK: đưa lên tài khoản.\nHuỷ: không dùng dữ liệu này (chọn Huỷ nếu đây là dữ liệu của người khác).');
    if (!keep) { lsSet('auth:backup', { at: Date.now(), user: old, data: local }); wipe(); }
  }
  if (!keep) local = null;
  const appUid = cloud ? cloud.appUid : (keep && old ? old.uid : me.uid);
  const name = (cloud && cloud.name) || pendingName || (keep && old && old.name) || me.displayName || 'Học viên';
  if (old && old.uid !== appUid) localStorage.removeItem('rw:' + old.uid);
  lsSet('user', { uid: appUid, name });
  if (local) apply(local);
  await sync(null);
  lsSet('auth:owner', me.uid);
  document.getElementById('login')?.classList.add('hid'); showUser(); track('account_link', { kept: !!keep });
  if (window.route) route();
}
async function logout() {
  if (!navigator.onLine || !(await guard(() => sync()))) { alert('Cần có mạng để lưu dữ liệu lên tài khoản trước khi đăng xuất. Bạn thử lại sau nhé.'); return; }
  await FB.a.signOut(FB.auth); wipe(); location.reload();
}

/* ---------- Giao diện ---------- */
const ERR = { 'auth/email-already-in-use': 'Số này đã đăng ký. Hãy bấm Đăng nhập.', 'auth/invalid-credential': 'Sai số điện thoại hoặc mật khẩu.', 'auth/wrong-password': 'Sai mật khẩu.', 'auth/user-not-found': 'Số này chưa đăng ký.',
  'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.', 'auth/operation-not-allowed': 'Cách đăng nhập này chưa được bật. Hãy báo giáo viên.', 'auth/unauthorized-domain': 'Trang web chưa được cấp phép đăng nhập. Hãy báo giáo viên.',
  'auth/popup-blocked': 'Trình duyệt chặn cửa sổ đăng nhập. Hãy mở bằng Chrome hoặc Safari.', 'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '',
  'auth/account-exists-with-different-credential': 'Email này đã đăng nhập bằng cách khác. Hãy dùng lại cách cũ (ví dụ Google).' };
const say = e => { const m = document.getElementById('aum'); if (m) m.textContent = e.code in ERR ? ERR[e.code] : 'Không đăng nhập được (' + (e.code || e.message) + ')'; };
const normPhone = s => { let p = String(s).replace(/[\s.\-()]/g, '').replace(/^\+?84/, '0'); return /^0\d{9}$/.test(p) ? p : null; };
function popup(kind) {
  if (!FB) return say({ code: 'chưa tải xong, thử lại sau vài giây' });
  const P = kind === 'google' ? new FB.a.GoogleAuthProvider() : new FB.a.FacebookAuthProvider();
  FB.a.signInWithPopup(FB.auth, P).catch(say);
}
async function phone(create) {
  const q = s => document.querySelector(s), p = normPhone(q('#aup').value), pw = q('#auw').value, n = q('#aun').value.trim().slice(0, 60);
  if (!FB) return say({ code: 'chưa tải xong, thử lại sau vài giây' });
  if (!p) { q('#aum').textContent = 'Số điện thoại gồm 10 số, bắt đầu bằng 0.'; return; }
  if (create && !n && !user()) { q('#aum').textContent = 'Nhập họ tên để tạo tài khoản.'; return; }
  pendingName = create ? n : '';
  try { await FB.a[create ? 'createUserWithEmailAndPassword' : 'signInWithEmailAndPassword'](FB.auth, p + PHONE_DOMAIN, pw); } catch (e) { say(e); }
}
function render() {
  const box = document.getElementById('aubody'); if (!box) return;
  if (me) {
    const id = (me.email || '').endsWith(PHONE_DOMAIN) ? me.email.split('@')[0] : (me.email || me.displayName || '');
    const linked = lsGet('auth:owner', null) === me.uid;
    box.innerHTML = '<p><b></b><br><small></small></p><p id="aum"></p><button class="p" id="aus">' + (linked ? '↻ Đồng bộ ngay' : '↻ Thử đồng bộ lại') + '</button> <button id="auo">Đăng xuất</button>';
    box.querySelector('b').textContent = (user() || {}).name || ''; box.querySelector('small').textContent = id; box.querySelector('#aum').textContent = busy ? 'Đang đồng bộ…' : note;
    box.querySelector('#aus').onclick = () => guard(link); box.querySelector('#auo').onclick = logout;
    return;
  }
  if (box.dataset.form) return; box.dataset.form = 1;
  box.innerHTML = '<p>Đăng nhập để giữ token và tiến độ khi đổi máy.</p>' + (CFG.google ? '<button class="aw" data-p="google">Tiếp tục với Google</button>' : '') + (CFG.facebook ? '<button class="aw" data-p="facebook">Tiếp tục với Facebook</button>' : '')
    + (CFG.phone ? '<hr><input id="aun" placeholder="Họ tên (khi tạo tài khoản)" autocomplete="name"><input id="aup" type="tel" placeholder="Số điện thoại" autocomplete="username"><input id="auw" type="password" placeholder="Mật khẩu (từ 6 ký tự)" autocomplete="current-password"><button class="aw p" id="aui">Đăng nhập</button><button class="aw" id="auc">Tạo tài khoản mới</button>' : '') + '<p id="aum" role="alert"></p>';
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => popup(b.dataset.p));
  if (CFG.phone) { box.querySelector('#aui').onclick = () => phone(false); box.querySelector('#auc').onclick = () => phone(true); }
}
function open() {
  document.getElementById('aux')?.remove();
  const d = document.createElement('div'); d.id = 'aux';
  d.innerHTML = '<div class="aubox" role="dialog" aria-label="Tài khoản"><div style="display:flex;justify-content:space-between;align-items:center"><b>👤 Tài khoản</b><button id="auq" aria-label="Đóng">✕</button></div><div id="aubody"></div></div>';
  document.body.appendChild(d); d.querySelector('#auq').onclick = () => d.remove(); render();
}
const st = document.createElement('style');
st.textContent = '#aubtn{position:fixed;right:12px;bottom:136px;z-index:900;border:1px solid #b9cbd8;border-radius:999px;padding:9px 14px;background:#fff;color:#213b55;font:600 14px system-ui;box-shadow:0 4px 14px #0003;cursor:pointer}'
  + '#aux{position:fixed;inset:0;z-index:10000;background:#0b1722cc;display:flex;align-items:center;justify-content:center;padding:12px}.aubox{background:#fff;color:#213b55;border-radius:18px;padding:16px;width:min(360px,100%);max-height:94vh;overflow:auto;font:15px system-ui;text-align:center}'
  + '.aubox button{border:1px solid #b9cbd8;background:#fff;color:#213b55;border-radius:10px;padding:9px 12px;font:600 14px system-ui;cursor:pointer}.aubox button.p{background:#213b55;color:#fff}.aubox .aw{display:block;width:100%;margin:8px 0}.aubox input{box-sizing:border-box;width:100%;margin:5px 0;padding:11px;border:1px solid #b9cbd8;border-radius:10px;font-size:16px}';
document.head.appendChild(st);
const btn = document.createElement('button'); btn.id = 'aubtn'; btn.textContent = '👤 Đăng nhập'; btn.onclick = open; document.body.appendChild(btn);

/* ---------- Khởi động (dùng app Firebase riêng tên "account", không ảnh hưởng việc gửi kết quả của app.js) ---------- */
const cfg = window.FIREBASE_CONFIG;
if (!cfg || String(cfg.apiKey).startsWith('DÁN')) { btn.style.display = 'none'; return; }
Promise.all(['app', 'auth', 'firestore'].map(n => import(BASE + 'firebase-' + n + '.js'))).then(([ap, a, f]) => {
  const app = ap.initializeApp(cfg, 'account');
  FB = { a, f, auth: a.getAuth(app), db: f.getFirestore(app) };
  a.onAuthStateChanged(FB.auth, async u => {
    me = u; btn.textContent = u ? '👤 Tài khoản' : '👤 Đăng nhập';
    const box = document.getElementById('aubody'); if (box) delete box.dataset.form;
    render(); if (u) { await new Promise(r => setTimeout(r, 300)); await guard(link); }
  });
  setInterval(() => { if (!same(snap(), lsGet('auth:base', null))) autoSync(); }, 15000);
  setInterval(() => { if (!document.hidden) autoSync(); }, 60000);      // nhận token giáo viên tặng
  addEventListener('online', autoSync); document.addEventListener('visibilitychange', autoSync);
}).catch(e => console.warn('auth: không tải được Firebase', e));
window.Account = { open, sync: autoSync, merge };
})();
