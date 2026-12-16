/* IELTS TRAINING: thư viện bài học (Listening / Reading), đồng bộ Firebase, offline, tự cập nhật.
   Cấu hình Firebase nằm ở firebase-config.js. Bài học nằm trong thư mục lessons/ (xem HUONG_DAN.md). */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], sh = a => [...a].sort(() => Math.random() - .5);
const nm = s => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !['the', 'of', 'a'].includes(w)).join(' ');
const tk = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, lsSet = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const firebaseConfig = window.FIREBASE_CONFIG || { apiKey: 'DÁN' }, FB_VER = '10.12.2', COLLECTION = 'events';
let APP_VER = '?', CAT = [], L = null, V = [], C = [], N = [], ci = 0, A = null, D = null, tm = null, hasD = false, flt = 'all';

/* ================= Người dùng + gửi dữ liệu (hàng đợi offline) ================= */
const user = () => lsGet('user', null);
function showUser() { const u = user(); $('#un').textContent = u ? '👤 ' + u.name : ''; }
function askName() { const u = user(); $('#ln').value = u ? u.name : ''; $('#login').classList.remove('hid'); $('#ln').focus(); }
function doLogin(e) {
  e.preventDefault(); const n = $('#ln').value.trim().slice(0, 60); if (!n) return false;
  const old = user(), uid = (old && old.uid) || (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
  lsSet('user', { uid, name: n }); $('#login').classList.add('hid'); showUser(); track('login'); return false;
}
const OB = 'outbox', getOB = () => lsGet(OB, []), setOB = a => lsSet(OB, a);
let flushing = false, fsP = null, lastErr = '';
const notConfigured = () => String(firebaseConfig.apiKey).startsWith('DÁN');
function syncStatus() {
  const n = getOB().length, s = $('#st'); s.className = 'st'; s.title = '';
  if (notConfigured()) { s.classList.add('warn'); s.textContent = '⚠ Chưa cấu hình Firebase'; }
  else if (!navigator.onLine) { s.classList.add('off'); s.textContent = '○ Offline' + (n ? ' · ' + n + ' chờ gửi' : ''); }
  else if (n && lastErr && !flushing) { s.classList.add('warn'); s.textContent = '⚠ Không gửi được (' + n + ')'; s.title = lastErr; }
  else s.textContent = n ? '↻ Đang đồng bộ (' + n + ')' : '● Đã đồng bộ';
}
function fbReady() {
  if (notConfigured()) return Promise.resolve(null);
  return fsP || (fsP = Promise.all([import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`), import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-firestore.js`)])
    .then(([a, f]) => ({ db: f.getFirestore(a.initializeApp(firebaseConfig)), doc: f.doc, setDoc: f.setDoc, ts: f.serverTimestamp }))
    .catch(e => { fsP = null; lastErr = String(e); return null; }));
}
function track(type, data = {}) {
  const u = user(); if (!u) return;
  const ev = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), uid: u.uid, name: u.name, type, data, ts: new Date().toISOString(), ver: APP_VER, lesson: L ? L.id : 'home' };
  const q = getOB(); q.push(ev); setOB(q); syncStatus(); flush();
}
async function flush() {
  if (flushing || !navigator.onLine) return; if (!getOB().length) { syncStatus(); return; }
  flushing = true; const F = await fbReady(); let ok = !!F;
  if (F) for (const ev of getOB()) {
    try {   // id cố định => gửi lại nhiều lần cũng không bị trùng
      await Promise.race([F.setDoc(F.doc(F.db, COLLECTION, ev.id), { ...ev, serverTs: F.ts() }), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 8000))]);
      setOB(getOB().filter(x => x.id !== ev.id)); lastErr = ''; syncStatus();
    } catch (e) { lastErr = String(e); ok = false; break; }
  }
  flushing = false; syncStatus(); if (ok && getOB().length) setTimeout(flush, 0);
}
addEventListener('online', flush); addEventListener('offline', syncStatus); setInterval(flush, 20000);

/* ================= Thư viện bài + điều hướng ================= */
function home() {
  const f = $('#flt'); f.innerHTML = '';
  [['all', 'Tất cả'], ['listening', 'Listening'], ['reading', 'Reading']].forEach(([k, t]) => { const b = document.createElement('button'); b.textContent = t; b.className = flt === k ? 'on' : ''; b.onclick = () => { flt = k; home(); }; f.appendChild(b); });
  const sc = lsGet('scores', {}), box = $('#lib'); box.innerHTML = '';
  const list = CAT.filter(x => flt === 'all' || x.type === flt);
  if (!list.length) box.innerHTML = '<p class="pc">Chưa có bài nào.</p>';
  list.forEach(x => { const c = document.createElement('button'); c.className = 'lc'; c.innerHTML = '<span class="chip"></span><b></b><small></small><em></em>';
    c.children[0].textContent = x.type === 'reading' ? 'Reading' : 'Listening'; c.children[1].textContent = x.title; c.children[2].textContent = x.desc || '';
    c.children[3].textContent = sc[x.id] ? 'Điểm gần nhất: ' + sc[x.id] : 'Chưa làm'; c.onclick = () => { location.hash = x.id; }; box.appendChild(c); });
}
function goHome() { location.hash = ''; }
function showHome() { stopAll(); L = null; A = D = null; $('#lesson').classList.add('hid'); $('#nav').classList.add('hid'); $('#home').classList.remove('hid'); $('#sub').textContent = 'Thư viện bài học'; home(); }
async function route() { const id = decodeURIComponent(location.hash.slice(1)); if (!id) { showHome(); return; } await openLesson(id); }
async function openLesson(id) {
  const x = CAT.find(c => c.id === id); if (!x) { goHome(); return; }
  try { L = await (await fetch(x.file, { cache: 'no-cache' })).json(); } catch (e) { alert('Không tải được bài học. Hãy kiểm tra mạng rồi thử lại.'); goHome(); return; }
  stopAll(); V = L.vocab; ci = 0; C = (L.dictation || []).map(c => [c.start, c.end, c.text]); hasD = C.length > 0; N = Object.keys(L.test.answers).map(Number).sort((a, b) => a - b);
  $('#home').classList.add('hid'); $('#lesson').classList.remove('hid'); $('#nav').classList.remove('hid');
  $('#sub').textContent = L.title; $('#lt').textContent = L.title + (L.subtitle ? ' · ' + L.subtitle : '');
  const P = L.paraphrase || []; $('#pmw').classList.toggle('hid', !P.length); $('#pm').innerHTML = P.map(r => '<tr><td>Q' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('');
  $('#sq').value = ''; $('#tf').value = 'all'; card(); list();
  $('#b2').classList.toggle('hid', !hasD); $('#b3').textContent = (hasD ? '3' : '2') + ' · ' + (L.test.label || 'Bài kiểm tra');
  $('#db').innerHTML = C.map((c, i) => '<div class="dc"><div class="row"><b>Câu ' + (i + 1) + '</b><button class="btn sm" onclick="play(' + i + ',0)">▶ Nghe</button><button class="btn gh sm" onclick="play(' + i + ',1)">▶ Nghe chậm</button></div><textarea id="d' + i + '" placeholder="Gõ câu bạn nghe được..." spellcheck="false"></textarea><button class="btn gh sm" onclick="chk(' + i + ')">Kiểm tra</button><div class="dr" id="dr' + i + '"></div></div>').join('');
  buildTest(); newQuiz(); restoreDraft(); mode('vocab', 1); step(1, 1); scrollTo(0, 0); track('open_lesson', { title: L.title });
}
function mode(m, q) { ['vocab', 'ex'].forEach(x => { $('#' + x).classList.toggle('hid', x !== m); $('#t-' + x).classList.toggle('on', x === m); }); if (!q) { scrollTo({ top: 0, behavior: 'smooth' }); track('mode', { mode: m }); } }
function step(n, q) { stopAll(); [1, 2, 3].forEach(i => { $('#s' + i).classList.toggle('hid', i !== n); $('#b' + i).classList.toggle('on', i === n); }); if (!q) { scrollTo({ top: 0, behavior: 'smooth' }); track('step', { step: n }); } }

/* ================= Học từ vựng ================= */
function card() { const v = V[ci]; $('#cw').textContent = v[0]; $('#ct').textContent = v[1]; $('#cm').textContent = v[3]; $('#ce').textContent = v[4]; $('#cq').textContent = v[5] ? 'Giúp tìm câu ' + v[5] : ''; $('#cq').classList.toggle('hid', !v[5]); $('#cn').textContent = (ci + 1) + ' / ' + V.length; $('#fc').classList.remove('flip'); }
function flip() { $('#fc').classList.toggle('flip'); track('card_flip', { word: V[ci][0] }); } function mv(d) { ci = (ci + d + V.length) % V.length; card(); }
function list() {
  const q = $('#sq').value.trim().toLowerCase(), t = $('#tf').value, f = V.filter(v => (v[0].toLowerCase().includes(q) || v[3].toLowerCase().includes(q)) && (t == 'all' || v[2] == t)), b = $('#wl');
  $('#wc').textContent = f.length + ' / ' + V.length; b.innerHTML = '';
  f.forEach(v => { const r = document.createElement('div'); r.className = 'wi'; r.innerHTML = '<div><b></b><small></small></div><div class="t"></div>'; r.querySelector('b').textContent = v[0]; r.querySelector('small').textContent = v[1] + (v[5] ? ' · câu ' + v[5] : ''); r.querySelector('.t').textContent = v[3]; r.onclick = () => { ci = V.indexOf(v); card(); $('#fc').scrollIntoView({ behavior: 'smooth', block: 'center' }); }; b.appendChild(r); });
  if (!f.length) b.innerHTML = '<p class="pc">Không tìm thấy từ phù hợp.</p>';
}
let qa = 0, qs = 0;
function newQuiz() {
  qa = qs = 0; $('#qr').classList.add('hid'); const box = $('#qb'); box.innerHTML = '';
  sh(V).slice(0, 10).forEach((v, i) => {
    const w = i % 2 == 0, ans = w ? v[3] : v[0], opts = sh([v, ...sh(V.filter(x => x !== v)).slice(0, 3)]).map(x => w ? x[3] : x[0]), d = document.createElement('div'), p = document.createElement('p'), o = document.createElement('div');
    d.className = 'qc'; o.className = 'opts'; p.textContent = (i + 1) + '. ' + (w ? 'Nghĩa của “' + v[0] + '” là gì?' : 'Từ / cụm từ nào có nghĩa: “' + v[3] + '”?');
    opts.forEach(t => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => {
      if (d.dataset.done) return; d.dataset.done = 1; qa++; if (t == ans) qs++;
      [...o.children].forEach(x => { if (x.textContent == ans) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
      track('quiz_answer', { question: p.textContent, chosen: t, correct: t == ans });
      if (qa == Math.min(10, V.length)) { $('#qsc').textContent = qs + ' / ' + qa; $('#qr').classList.remove('hid'); track('quiz_done', { score: qs + ' / ' + qa }); }
    }; o.appendChild(b); });
    d.append(p, o); box.appendChild(d);
  });
}

/* ================= Audio + Dictation ================= */
function stopAll() { if (A) A.pause(); if (D) D.pause(); clearInterval(tm); }
function seek(t) { if (D) D.pause(); A.currentTime = t; A.play(); }
function loadAudio(src) {
  fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { A.src = URL.createObjectURL(b); }).catch(() => { A.src = src; });
  A.addEventListener('error', () => { $('#am').innerHTML = '<b class="no">Không tải được audio.</b> Hãy kiểm tra mạng rồi tải lại trang (lần đầu cần có mạng để lưu audio vào máy).'; });
  A.addEventListener('play', () => track('audio_play', { at: Math.round(A.currentTime) })); A.addEventListener('pause', () => track('audio_pause', { at: Math.round(A.currentTime) }));
}
function play(i, slow) {
  stopAll(); track('dictation_play', { clip: i + 1, slow: !!slow }); const [s, e] = C[i]; D = D || new Audio(A.src);
  const go = () => { D.currentTime = s; D.playbackRate = slow ? .75 : 1; D.play(); tm = setInterval(() => { if (D.currentTime >= e) { D.pause(); clearInterval(tm); } }, 40); };
  if (D.readyState < 1) D.addEventListener('loadedmetadata', go, { once: true }); else go();
}
function chk(i) {
  const rt = C[i][2].split(/\s+/), rn = rt.map(w => tk(w)[0] || ''), u = tk($('#d' + i).value), m = rn.length, n = u.length, T = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let a = m - 1; a >= 0; a--) for (let b = n - 1; b >= 0; b--) T[a][b] = rn[a] == u[b] ? T[a + 1][b + 1] + 1 : Math.max(T[a + 1][b], T[a][b + 1]);
  let a = 0, b = 0, h = ''; while (a < m) { if (b < n && rn[a] == u[b]) { h += '<span class="ok">' + rt[a] + '</span> '; a++; b++; } else if (b < n && T[a][b + 1] > T[a + 1][b]) b++; else { h += '<span class="no">' + rt[a] + '</span> '; a++; } }
  const res = 'Đúng ' + T[0][0] + ' / ' + m + ' từ'; $('#dr' + i).innerHTML = h + '<div class="pc">' + res + '</div>'; track('dictation_check', { clip: i + 1, text: $('#d' + i).value, result: res });
}

/* ================= Bài kiểm tra (Listening / Reading dùng chung) ================= */
function secHTML(s) {
  let h = '<div class="sec"><h3>' + s.title + '</h3>' + (s.note ? '<p class="sub">' + s.note + '</p>' : '');
  if (s.html) h += s.html.replace(/\{(\d+)\}/g, (m, n) => '<input class="in" id="a' + n + '" autocomplete="off" placeholder="' + n + '" aria-label="Question ' + n + '">');
  (s.items || []).forEach(it => { h += '<div class="qrow"><b>' + it.n + '.</b><span>' + it.text + '</span>' + (it.type === 'select'
    ? '<select class="in" id="a' + it.n + '"><option value="">Chọn</option>' + it.options.map(o => '<option>' + o + '</option>').join('') + '</select>'
    : '<div class="tf">' + it.options.map(o => '<label><input type="radio" name="a' + it.n + '" value="' + o + '"><span>' + o + '</span></label>').join('') + '</div>') + '</div>'; });
  return h + '</div>';
}
function buildTest() {
  const T = L.test, rd = !!T.passage; let f = '<div class="ins">' + (T.instructions || '') + '</div>' + T.sections.map(secHTML).join('')
    + '<div class="row" style="margin-top:16px"><button class="btn" id="sb" onclick="submitT()">Nộp bài</button><button class="btn gh" onclick="resetT()">Làm lại</button><span class="pc" id="pg"></span></div><div id="rs" class="hid" style="margin-top:16px"><div class="row"><h3 style="margin:0">Kết quả</h3><span class="score" id="sc"></span></div><div id="rv"></div></div>';
  let h = '';
  if (L.audio) h += '<div class="panel"><h3>Nghe bài</h3><audio id="aud" controls preload="auto"></audio><p class="pc" id="am"></p><div class="row">' + (T.chips || []).map(c => '<button class="btn gh sm" onclick="seek(' + c[1] + ')">' + c[0] + '</button>').join('') + '</div></div>';
  h += rd ? '<div class="grid"><div class="panel pp">' + T.passage + '</div><div class="panel" id="form">' + f + '</div></div>' : '<div class="panel" id="form">' + f + '</div>';
  $('#s3').innerHTML = h; A = L.audio ? $('#aud') : null; D = null; if (A) loadAudio(L.audio);
  $('#form').addEventListener('input', saveDraft); $('#form').addEventListener('change', e => { saveDraft(); const t = e.target, n = +(t.name || t.id).slice(1); if (n) track('answer_input', { question: n, value: t.value }); });
  $('#db').addEventListener('input', saveDraft); prog();
}
function val(n) { const e = $('#a' + n); if (e) return e.value; const r = document.querySelector('input[name=a' + n + ']:checked'); return r ? r.value : ''; }
function setVal(n, v) { const e = $('#a' + n); if (e) e.value = v; else $$('input[name=a' + n + ']').forEach(r => r.checked = r.value === v && v !== ''); }
function prog() { $('#pg').textContent = N.filter(n => val(n)).length + ' / ' + N.length + ' câu đã trả lời'; }
function saveDraft() { if (!L) return; lsSet('draft:' + L.id, { a: Object.fromEntries(N.map(n => [n, val(n)])), d: C.map((c, i) => ($('#d' + i) || {}).value || '') }); prog(); }
function restoreDraft() { const d = lsGet('draft:' + L.id, null); if (!d) return; N.forEach(n => setVal(n, (d.a || {})[n] || '')); (d.d || []).forEach((v, i) => { const e = $('#d' + i); if (e) e.value = v; }); prog(); }
function submitT() {
  let s = 0; $('#rv').innerHTML = '';
  N.forEach(n => {
    const a = L.test.answers[n], e = $('#a' + n), u = val(n).trim(), txt = e && e.tagName === 'INPUT', ok = txt ? a.accept.map(nm).includes(nm(u)) : a.accept.map(x => x.toUpperCase()).includes(u.toUpperCase());
    if (ok) s++; if (e) { e.classList.remove('ok', 'no'); e.classList.add(ok ? 'ok' : 'no'); }
    const d = document.createElement('div'); d.className = 'rv'; d.innerHTML = '<b class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✕') + ' Câu ' + n + '</b> · Bạn chọn/viết: <span></span> · Đáp án: <b>' + a.show + '</b>' + (a.t != null && A ? ' <button class="btn gh sm" onclick="seek(' + a.t + ')">▶ Nghe đoạn này</button>' : '') + '<div class="ev">' + (a.why || '') + '</div>';
    d.querySelector('span').textContent = u || '(trống)'; $('#rv').appendChild(d);
  });
  const t = s + ' / ' + N.length; $('#sc').textContent = t; $('#rs').classList.remove('hid'); $('#sb').disabled = true; $('#rs').scrollIntoView({ behavior: 'smooth' });
  const sc = lsGet('scores', {}); sc[L.id] = t; lsSet('scores', sc);
  track('ielts_submit', { score: t, answers: Object.fromEntries(N.map(n => [n, val(n)])) });
}
function resetT() { N.forEach(n => { setVal(n, ''); const e = $('#a' + n); if (e) e.classList.remove('ok', 'no'); }); $('#rs').classList.add('hid'); $('#sb').disabled = false; saveDraft(); track('ielts_reset'); }

/* ================= Service Worker + tự cập nhật ================= */
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const check = () => reg.update().catch(() => {});
    setInterval(check, 5 * 60 * 1000);                          // kiểm tra bản mới mỗi 5 phút khi đang mở
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); addEventListener('online', check);
  });
  navigator.serviceWorker.ready.then(r => { const ch = new MessageChannel(); ch.port1.onmessage = e => { APP_VER = e.data; $('#ver').textContent = 'Phiên bản ' + APP_VER; }; r.active.postMessage({ type: 'GET_VERSION' }, [ch.port2]); });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || reloading) return;                              // lần cài đầu tiên: không cần tải lại
    if (!A || A.paused) { reloading = true; location.reload(); } // bản mới: tải lại ngay (nháp đã được lưu)
    else $('#upd').classList.remove('hid');                     // đang nghe audio: hỏi trước khi tải lại
  });
}
(async function init() {
  showUser(); syncStatus(); if (!user()) askName(); flush();
  try { CAT = (await (await fetch('lessons/index.json', { cache: 'no-cache' })).json()).lessons; } catch (e) { $('#lib').innerHTML = '<p class="pc">Không tải được danh sách bài. Hãy kiểm tra mạng rồi tải lại trang.</p>'; }
  addEventListener('hashchange', route); route();
})();
