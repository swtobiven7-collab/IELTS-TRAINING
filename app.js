/* IELTS TRAINING: thư viện bài học (Listening / Reading), đồng bộ Firebase, offline, tự cập nhật.
   Cấu hình Firebase nằm ở firebase-config.js. Bài học nằm trong thư mục lessons/ (xem HUONG_DAN.md). */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], sh = a => [...a].sort(() => Math.random() - .5);
const nm = s => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !['the', 'of', 'a'].includes(w)).join(' ');
const tk = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, lsSet = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const firebaseConfig = window.FIREBASE_CONFIG || { apiKey: 'DÁN' }, FB_VER = '10.12.2', COLLECTION = 'events';
let APP_VER = '?', CAT = [], L = null, V = [], C = [], N = [], ci = 0, A = null, D = null, tm = null, hasD = false, flt = 'all', CL = [], hasCloze = false, hasT = false, hasS2 = false;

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
  const sb = document.createElement('button'); sb.textContent = '★ Từ vựng đã lưu (' + Object.keys(savedAll()).length + ')'; sb.onclick = () => { location.hash = 'saved'; }; f.appendChild(sb);
  const sc = lsGet('scores', {}), box = $('#lib'); box.innerHTML = '';
  const list = CAT.filter(x => flt === 'all' || x.type === flt);
  if (!list.length) box.innerHTML = '<p class="pc">Chưa có bài nào.</p>';
  list.forEach(x => { const c = document.createElement('button'); c.className = 'lc'; c.innerHTML = '<span class="chip"></span><b></b><small></small><em></em>';
    c.children[0].textContent = x.type === 'reading' ? 'Reading' : 'Listening'; c.children[1].textContent = x.title; c.children[2].textContent = x.desc || '';
    c.children[3].textContent = sc[x.id] ? 'Điểm gần nhất: ' + sc[x.id] : 'Chưa làm'; c.onclick = () => { location.hash = x.id; }; box.appendChild(c); });
}
function goHome() { location.hash = ''; }
function showHome() { stopAll(); L = null; A = D = null; $('#savedv').classList.add('hid'); $('#lesson').classList.add('hid'); $('#nav').classList.add('hid'); $('#home').classList.remove('hid'); $('#sub').textContent = 'Thư viện bài học'; home(); }
async function route() { const id = decodeURIComponent(location.hash.slice(1)); if (!id) { showHome(); return; } if (id === 'saved') { showSaved(); return; } $('#savedv').classList.add('hid'); await openLesson(id); }
async function openLesson(id) {
  const x = CAT.find(c => c.id === id); if (!x) { goHome(); return; }
  try { L = x.file ? await (await fetch(x.file, { cache: 'no-cache' })).json() : EX[id]; if (!L) throw 0; } catch (e) { alert('Không tải được bài học. Hãy kiểm tra mạng rồi thử lại.'); goHome(); return; }
  stopAll(); V = L.vocab; ci = 0; seen = new Set(lsGet('seen:' + L.id, [])); const dc = L.dictation; hasCloze = !!dc && !Array.isArray(dc);
  C = Array.isArray(dc) ? dc.map(c => [c.start, c.end, c.text]) : []; hasD = C.length > 0; hasT = !hasD && !hasCloze && (L.type === 'reading' || !!L.typing); hasS2 = hasD || hasCloze || hasT; N = Object.keys(L.test.answers).map(Number).sort((a, b) => a - b);
  $('#home').classList.add('hid'); $('#lesson').classList.remove('hid'); $('#nav').classList.remove('hid');
  $('#sub').textContent = L.title; $('#lt').textContent = L.title + (L.subtitle ? ' · ' + L.subtitle : '');
  const P = L.paraphrase || [], hd = L.ppHead; $('#pmw').classList.toggle('hid', !P.length); $('#pmt').textContent = L.ppTitle || 'Bản đồ paraphrase: đề bài → bài nghe'; $('#pm').className = 'pm' + (hd ? ' wide' : '');
  $('#pm').innerHTML = (hd ? '<tr>' + hd.map(h => '<th>' + h + '</th>').join('') + '</tr>' : '') + P.map(r => '<tr><td>' + (hd ? '' : 'Q') + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('');
  $('#sq').value = ''; $('#tf').value = 'all'; $('#wlw').classList.add('hid'); card(); preloadPron();
  $('#b2').classList.toggle('hid', !hasS2); $('#b2').textContent = '2 · ' + (hasT ? 'Chép chính tả từ vựng' : 'Dictation'); $('#b3').textContent = (hasS2 ? '3' : '2') + ' · ' + (L.test.label || 'Bài kiểm tra');
  $('#dictp').classList.toggle('hid', !(hasD || hasCloze)); $('#typp').classList.toggle('hid', !hasT);
  if (hasCloze) $('#dictp').innerHTML = buildCloze(); else if (hasD) $('#dictp').innerHTML = '<h3>Nghe và chép lại</h3><p class="sub">Bấm nghe (có thể nghe lại và nghe chậm), gõ lại câu bạn nghe được rồi bấm Kiểm tra. Từ đỏ là từ bạn bỏ sót hoặc sai.</p>' + C.map((c, i) => '<div class="dc"><div class="row"><b>Câu ' + (i + 1) + '</b><button class="btn sm" onclick="play(' + i + ',0)">▶ Nghe</button><button class="btn gh sm" onclick="play(' + i + ',1)">▶ Nghe chậm</button></div><textarea id="d' + i + '" placeholder="Gõ câu bạn nghe được..." spellcheck="false"></textarea><button class="btn gh sm" onclick="chk(' + i + ')">Kiểm tra</button><div class="dr" id="dr' + i + '"></div></div>').join('');
  $('#dictp').oninput = saveDraft; if (hasT) newTyping();
  buildTest(); newQuiz(); restoreDraft(); mode('vocab', 1); step(1, 1); scrollTo(0, 0); track('open_lesson', { title: L.title });
}
function mode(m, q) { ['vocab', 'ex'].forEach(x => { $('#' + x).classList.toggle('hid', x !== m); $('#t-' + x).classList.toggle('on', x === m); }); if (!q) { scrollTo({ top: 0, behavior: 'smooth' }); track('mode', { mode: m }); } }
function step(n, q) { stopAll(); [1, 2, 3].forEach(i => { $('#s' + i).classList.toggle('hid', i !== n); $('#b' + i).classList.toggle('on', i === n); }); if (!q) { scrollTo({ top: 0, behavior: 'smooth' }); track('step', { step: n }); } }

/* ================= Học từ vựng: flashcard → mở khóa danh sách, lưu từ ================= */
let seen = new Set();
const savedAll = () => lsGet('saved', {}), skey = v => L.id + '|' + v[0], isSaved = v => !!savedAll()[skey(v)];
function saveWord(v) {
  const s = savedAll(), k = skey(v);
  if (s[k]) { delete s[k]; track('vocab_unsave', { word: v[0] }); }
  else { s[k] = { word: v[0], type: v[1], meaning: v[3], example: v[4] || '', lesson: L.id, title: L.title, ts: Date.now() }; track('vocab_save', { word: v[0] }); }
  lsSet('saved', s); starUI(); if (!$('#wlw').classList.contains('hid')) list();
}
function starUI() { const b = $('#svb'), on = isSaved(V[ci]); b.classList.toggle('on', on); b.textContent = on ? '★ Đã lưu' : '☆ Lưu từ'; }
function progUI() {
  const n = seen.size, T = V.length, done = n >= T, b = $('#lkb');
  $('#vp').textContent = 'Đã xem ' + n + ' / ' + T + ' thẻ'; $('#vpb').style.width = (n / T * 100) + '%';
  b.disabled = !done; b.textContent = done ? ($('#wlw').classList.contains('hid') ? '📋 Xem danh sách từ vựng' : '🔼 Ẩn danh sách từ vựng') : '🔒 Danh sách từ vựng (lật hết ' + T + ' thẻ để mở khóa)';
  $('#lkt').textContent = done ? '🎉 Bạn đã xem hết thẻ, danh sách từ vựng đã được mở khóa.' : 'Lật từng thẻ để xem nghĩa. Xem hết tất cả thẻ sẽ mở khóa danh sách từ vựng.';
}
function toggleList() { $('#wlw').classList.toggle('hid'); progUI(); if (!$('#wlw').classList.contains('hid')) { list(); $('#wlw').scrollIntoView({ behavior: 'smooth' }); } }
function card() { const v = V[ci]; $('#cw').textContent = v[0]; $('#ct').textContent = v[1]; $('#cm').textContent = v[3]; $('#ce').textContent = v[4] || ''; $('#cq').textContent = v[5] ? 'Giúp tìm câu ' + v[5] : ''; $('#cq').classList.toggle('hid', !v[5]); $('#cn').textContent = (ci + 1) + ' / ' + V.length; $('#fc').classList.remove('flip'); pronUI(v[0]); starUI(); progUI(); }
function flip() {
  const f = $('#fc'); f.classList.toggle('flip'); track('card_flip', { word: V[ci][0] });
  if (f.classList.contains('flip') && !seen.has(ci)) { seen.add(ci); lsSet('seen:' + L.id, [...seen]); if (seen.size === V.length) track('vocab_cards_done', { total: V.length }); progUI(); }
}
function mv(d) { ci = (ci + d + V.length) % V.length; card(); }
function list() {
  const q = $('#sq').value.trim().toLowerCase(), t = $('#tf').value, sv = savedAll(), b = $('#wl');
  const f = V.filter(v => (v[0].toLowerCase().includes(q) || v[3].toLowerCase().includes(q)) && (t == 'all' || (t == 'saved' ? !!sv[skey(v)] : v[2] == t)));
  $('#wc').textContent = f.length + ' / ' + V.length; b.innerHTML = '';
  f.forEach(v => { const r = document.createElement('div'); r.className = 'wi'; r.innerHTML = '<div><b></b><small></small></div><div class="t"></div><button class="stb" title="Lưu / bỏ lưu từ"></button>';
    r.querySelector('b').textContent = v[0]; r.querySelector('small').textContent = v[1] + (v[5] ? ' · câu ' + v[5] : '') + (ipaOf(v[0]) ? ' · ' + ipaOf(v[0]) : ''); r.querySelector('.t').textContent = v[3]; sayBtn(r.firstChild, v[0]);
    const sb = r.querySelector('.stb'); sb.textContent = sv[skey(v)] ? '★' : '☆'; sb.onclick = e => { e.stopPropagation(); saveWord(v); };
    r.onclick = () => { ci = V.indexOf(v); card(); $('#fc').scrollIntoView({ behavior: 'smooth', block: 'center' }); }; b.appendChild(r); });
  if (!f.length) b.innerHTML = '<p class="pc">Không có từ nào phù hợp.</p>';
}
function showSaved() { stopAll(); L = null; A = D = null; ['home', 'lesson'].forEach(x => $('#' + x).classList.add('hid')); $('#nav').classList.add('hid'); $('#savedv').classList.remove('hid'); $('#sub').textContent = 'Từ vựng đã lưu'; savedList(); }
function savedList() {
  const q = $('#svq').value.trim().toLowerCase(), s = Object.entries(savedAll()).filter(([k, x]) => !q || x.word.toLowerCase().includes(q) || x.meaning.toLowerCase().includes(q)).sort((a, b) => b[1].ts - a[1].ts), b = $('#svl'); b.innerHTML = '';
  if (!s.length) { b.innerHTML = '<p class="pc">Chưa có từ nào được lưu. Bấm “☆ Lưu từ” trên flashcard để lưu.</p>'; return; }
  s.forEach(([k, x]) => { const r = document.createElement('div'); r.className = 'wi sv'; r.innerHTML = '<div><b></b><small></small><div class="ex"></div></div><div class="t"></div><button class="stb">★</button>';
    r.querySelector('b').textContent = x.word; r.querySelector('small').textContent = x.type + ' · ' + x.title + (ipaOf(x.word) ? ' · ' + ipaOf(x.word) : ''); sayBtn(r.firstChild, x.word); r.querySelector('.ex').textContent = x.example; r.querySelector('.t').textContent = x.meaning;
    r.querySelector('.stb').onclick = () => { const a = savedAll(); delete a[k]; lsSet('saved', a); track('vocab_unsave', { word: x.word, lesson: x.lesson }); savedList(); }; b.appendChild(r); });
}
/* ================= Phát âm từ vựng (IPA + giọng Anh-Anh) ================= */
const pron = w => (window.PRON || {})[w.toLowerCase()];
let DICT = null;          // từ điển phát âm Anh-Anh (ipa-gb.json) cho các từ chưa có trong PRON
fetch('ipa-gb.json').then(r => r.json()).then(j => { DICT = j; if (L && V[ci]) ipaUI(V[ci][0]); }).catch(() => {});
function ipaOf(word) {
  const p = pron(word); if (p) return p[0];
  if (!DICT) return '';
  const ws = plain(word).toLowerCase().replace(/’/g, "'").split(/[^a-z']+/).filter(Boolean), out = ws.map(w => DICT[w]);
  return ws.length && out.every(Boolean) ? '/' + out.join(' ') + '/' : '';     // thiếu một từ thì không hiện, tránh phiên âm cụt
}
function ipaUI(word) {
  let e = $('#cipa');
  if (!e) { $('#cw').insertAdjacentHTML('afterend', '<div id="cipa" style="font-size:1.35rem;font-weight:400;margin-top:6px;opacity:.75"></div>'); e = $('#cipa'); }
  e.textContent = ipaOf(word);
}
const PB = {};            // file âm thanh đã tải sẵn (blob), để bấm là phát ngay, kể cả khi offline
let WA = null;
function preloadPron() { V.forEach(v => { const p = pron(v[0]); if (p && !PB[p[1]]) fetch('tts/' + p[1] + '.mp3').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { PB[p[1]] = URL.createObjectURL(b); }).catch(() => {}); }); }
function speak(word, slow) {
  stopAll(); track('word_play', { word, slow: !!slow });
  const p = pron(word);
  const tts = () => {     // dự phòng cho từ chưa có file: giọng đọc Anh-Anh của trình duyệt
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(plain(word)); u.lang = 'en-GB'; u.rate = slow ? .7 : .9;
    const vc = speechSynthesis.getVoices().find(x => /en[-_]GB/i.test(x.lang)); if (vc) u.voice = vc;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  };
  if (!p) { tts(); return; }
  WA = new Audio(PB[p[1]] || 'tts/' + p[1] + '.mp3'); WA.defaultPlaybackRate = WA.playbackRate = slow ? .7 : 1;
  WA.play().catch(e => { if (e.name !== 'AbortError') tts(); });
}
const camUrl = w => 'https://dictionary.cambridge.org/search/english/direct/?q=' + encodeURIComponent(plain(w));
function pronUI(word) {
  let b = $('#prn');
  if (!b) { $('#fc').insertAdjacentHTML('afterend', '<div id="prn" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin:10px 0"><button class="btn sm" id="psay">🔊 Nghe (UK)</button><button class="btn gh sm" id="pslow">Chậm</button><a id="pcam" target="_blank" rel="noopener">Cambridge ↗</a></div>'); b = $('#prn'); }
  ipaUI(word); $('#psay').onclick = () => speak(word); $('#pslow').onclick = () => speak(word, true); $('#pcam').href = camUrl(word);
}
function sayBtn(box, word) {
  const b = document.createElement('button'); b.className = 'btn gh sm'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Nghe phát âm ' + word); b.style.marginTop = '4px';
  b.onclick = e => { e.stopPropagation(); speak(word); }; box.appendChild(b);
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

/* ================= Chép chính tả từ vựng (Reading): đọc nghĩa tiếng Việt, gõ từ tiếng Anh ================= */
let TYQ = [];
const plain = w => w.replace(/\s*\(.*?\)\s*/g, ' ').trim();
function newTyping() {
  TYQ = sh(V).slice(0, 10); $('#tsc').textContent = ''; $('#tbtn').disabled = false; const b = $('#tb'); b.innerHTML = '';
  TYQ.forEach((v, i) => { const r = document.createElement('div'); r.className = 'qrow'; r.innerHTML = '<b>' + (i + 1) + '.</b><span></span><span><input class="in tin" id="t' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false"></span>';
    r.children[1].textContent = v[3] + ' · ' + v[1]; r.querySelector('input').placeholder = plain(v[0]).split(/\s+/).map(w => w.length).join(' · ') + ' chữ cái'; b.appendChild(r); });
}
function submitTyping() {
  let s = 0; const wrong = []; $('#tbtn').disabled = true;
  TYQ.forEach((v, i) => { const e = $('#t' + i), ans = plain(v[0]), ok = nm(e.value) === nm(ans); e.classList.add(ok ? 'ok' : 'no'); e.disabled = true;
    if (ok) s++; else { wrong.push({ word: ans, typed: e.value }); e.parentNode.insertAdjacentHTML('beforeend', '<small class="ans"> → ' + esc(ans) + '</small>'); } });
  $('#tsc').textContent = s + ' / ' + TYQ.length; track('vocab_typing', { score: s + ' / ' + TYQ.length, wrong });
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= Audio + Dictation ================= */
function stopAll() { if (A) A.pause(); if (WA) WA.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); if (D) { D.onplaying = D.onloadedmetadata = null; D.pause(); } clearInterval(tm); }
function seek(t) { if (D) D.pause(); A.currentTime = t; A.play(); }
function playClip(s, e, slow) {
  stopAll();
  const src = A && A.getAttribute('src');   // chỉ có sau khi loadAudio() tải xong
  if (!src) { alert('Audio đang tải, bạn đợi vài giây rồi bấm lại nhé.'); return; }
  if (!D || D.getAttribute('src') !== src) D = new Audio(src);
  const d = D;
  const stopAtEnd = () => { clearInterval(tm); tm = setInterval(() => { if (d.currentTime >= e || d.ended) { d.pause(); clearInterval(tm); } }, 40); };
  const go = () => { d.currentTime = s; d.defaultPlaybackRate = d.playbackRate = slow ? .75 : 1; d.onplaying = stopAtEnd; const p = d.play(); if (p) p.catch(() => {}); };
  if (d.readyState < 1) { d.onloadedmetadata = () => { d.onloadedmetadata = null; go(); }; d.load(); } else go();
}
function play(i, slow) { track('dictation_play', { clip: i + 1, slow: !!slow }); playClip(C[i][0], C[i][1], slow); }
function chk(i) {
  const rt = C[i][2].split(/\s+/), rn = rt.map(w => tk(w)[0] || ''), u = tk($('#d' + i).value), m = rn.length, n = u.length, T = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let a = m - 1; a >= 0; a--) for (let b = n - 1; b >= 0; b--) T[a][b] = rn[a] == u[b] ? T[a + 1][b + 1] + 1 : Math.max(T[a + 1][b], T[a][b + 1]);
  let a = 0, b = 0, h = ''; while (a < m) { if (b < n && rn[a] == u[b]) { h += '<span class="ok">' + rt[a] + '</span> '; a++; b++; } else if (b < n && T[a][b + 1] > T[a + 1][b]) b++; else { h += '<span class="no">' + rt[a] + '</span> '; a++; } }
  const res = 'Đúng ' + T[0][0] + ' / ' + m + ' từ'; $('#dr' + i).innerHTML = h + '<div class="pc">' + res + '</div>'; track('dictation_check', { clip: i + 1, text: $('#d' + i).value, result: res });
}
/* Dictation dạng đục lỗ (cloze) */
function buildCloze() {
  const d = L.dictation; CL = d.parts.flatMap(p => p.lines.map(l => ({ s: l.start, e: l.end, ks: [...l.text.matchAll(/\{(\d+)\}/g)].map(m => m[1]) }))); let n = 0;
  let h = '<h3>Dictation: nghe và điền từ còn thiếu</h3><p class="sub">' + d.instructions + '</p>';
  d.parts.forEach(p => { h += '<h4 class="sct">' + p.title + '</h4>'; p.lines.forEach(l => { const i = n++;
    h += '<div class="cl"><div class="row"><button class="btn sm" onclick="playL(' + i + ',0)">▶ Nghe</button><button class="btn gh sm" onclick="playL(' + i + ',1)">Chậm</button></div><p>' + l.text.replace(/\{(\d+)\}/g, (m, k) => '<input class="in ci" id="c' + k + '" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:' + Math.max(84, d.answers[k].show.length * 9 + 34) + 'px" placeholder="' + k + '">') + '</p><button class="btn gh sm" onclick="chkL(' + i + ')">Kiểm tra</button></div>'; }); });
  return h + '<div class="row" style="margin-top:16px"><button class="btn" onclick="chkAllC()">Chấm toàn bài và xem đáp án</button><span class="score" id="csc"></span></div>';
}
function playL(i, slow) { track('dictation_play', { clip: i + 1, slow: !!slow }); playClip(CL[i].s, CL[i].e, slow); }
function chkL(i, reveal) {
  let ok = 0; CL[i].ks.forEach(k => { const e = $('#c' + k), a = L.dictation.answers[k], good = a.accept.map(nm).includes(nm(e.value)); if (good) ok++;
    e.classList.remove('ok', 'no'); e.classList.add(good ? 'ok' : 'no'); const nx = e.nextElementSibling; if (nx && nx.classList.contains('ans')) nx.remove();
    if (reveal && !good) e.insertAdjacentHTML('afterend', '<small class="ans"> → ' + esc(a.show) + '</small>'); });
  track('dictation_check', { clip: i + 1, blanks: Object.fromEntries(CL[i].ks.map(k => [k, $('#c' + k).value])), result: 'Đúng ' + ok + ' / ' + CL[i].ks.length + ' ô' }); return ok;
}
function chkAllC() { let ok = 0, t = 0; CL.forEach((l, i) => { ok += chkL(i, true); t += l.ks.length; }); $('#csc').textContent = ok + ' / ' + t; saveDraft(); }

/* ================= Bài kiểm tra (Listening / Reading dùng chung) ================= */
function secHTML(s) {
  let h = '<div class="sec"><h3>' + s.title + '</h3>' + (s.note ? '<p class="sub">' + s.note + '</p>' : '');
  if (s.html) h += s.html.replace(/\{(\d+)\}/g, (m, n) => '<input class="in" id="a' + n + '" autocomplete="off" placeholder="' + n + '" aria-label="Question ' + n + '">');
  (s.items || []).forEach(it => {
    if (it.type === 'mc' || it.type === 'multi') { h += '<div class="qm"><p><b>' + it.n + '.</b> ' + it.text + '</p>' + it.options.map(o => '<label class="op"><input type="' + (it.type === 'multi' ? 'checkbox' : 'radio') + '" name="a' + it.n + '" value="' + o.k + '"><span><b>' + o.k + '</b> ' + o.t + '</span></label>').join('') + '</div>'; return; }
    h += '<div class="qrow"><b>' + it.n + '.</b><span>' + it.text + '</span>' + (it.type === 'select'
      ? '<select class="in" id="a' + it.n + '"><option value="">Chọn</option>' + it.options.map(o => '<option>' + o + '</option>').join('') + '</select>'
      : '<div class="tf">' + it.options.map(o => '<label><input type="radio" name="a' + it.n + '" value="' + o + '"><span>' + o + '</span></label>').join('') + '</div>') + '</div>'; });
  return h + '</div>';
}
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), isUnl = () => !!(lsGet('scores', {})[L.id] || lsGet('unl:' + L.id, false));
function lockUI() {
  const u = isUnl(); A.controls = u; $('#cp').classList.toggle('hid', u); $('#chips').classList.toggle('hid', !u);
  $('#lkin').innerHTML = u ? '🔓 <b>Đã mở khóa:</b> bạn có thể nghe lại, tua tự do và dùng các nút nhảy nhanh bên dưới.' : '🔒 <b>Lần làm đầu tiên:</b> bài nghe chỉ phát <b>một lần</b> và không tua lại được (có thể tạm dừng). Nộp bài xong sẽ mở khóa để nghe lại.';
}
function lockEvents() {
  const pb = $('#pb'), done = () => lsGet('heard:' + L.id, false);
  const upd = () => { if (isUnl()) return; const t = A.currentTime, d = A.duration || 0; $('#pf').style.width = (d ? t / d * 100 : 0) + '%'; $('#pt').textContent = mmss(t) + (d ? ' / ' + mmss(d) : ''); if (t > 0) lsSet('pos:' + L.id, Math.floor(t)); };
  const state = () => { if (isUnl()) return; if (done()) { pb.disabled = true; pb.textContent = '🔒 Đã nghe xong (chỉ nghe 1 lần)'; return; } pb.textContent = A.paused ? (A.currentTime > 1 ? '▶ Tiếp tục nghe' : '▶ Bắt đầu nghe (chỉ 1 lần)') : '⏸ Tạm dừng'; };
  A.addEventListener('timeupdate', upd); A.addEventListener('play', state); A.addEventListener('pause', state);
  A.addEventListener('loadedmetadata', () => { const p = lsGet('pos:' + L.id, 0); if (!isUnl() && p > 2 && !done()) { A.currentTime = p; $('#am').textContent = 'Tiếp tục từ ' + mmss(p) + ' (không thể tua lại).'; } upd(); state(); });
  A.addEventListener('ended', () => { if (!isUnl()) { lsSet('heard:' + L.id, true); state(); } });
  pb.onclick = () => { if (A.paused) A.play(); else A.pause(); }; state();
}
function buildTest() {
  const T = L.test, rd = !!T.passage; let f = '<div class="ins">' + (T.instructions || '') + '</div>' + T.sections.map(secHTML).join('')
    + '<div class="row" style="margin-top:16px"><button class="btn" id="sb" onclick="submitT()">Nộp bài</button><button class="btn gh" onclick="resetT()">Làm lại</button><span class="pc" id="pg"></span></div><div id="rs" class="hid" style="margin-top:16px"><div class="row"><h3 style="margin:0">Kết quả</h3><span class="score" id="sc"></span><button class="btn gh sm" onclick="toggleXp()">Mở / đóng tất cả giải thích</button></div><div id="rv"></div></div>';
  let h = '';
  if (L.audio) h += '<div class="panel"><h3>Nghe bài</h3><div class="ins" id="lkin"></div><audio id="aud" preload="auto"></audio><div class="cp" id="cp"><button class="btn" id="pb">▶ Bắt đầu nghe</button><div class="pbar"><div id="pf"></div></div><span class="pc" id="pt">0:00</span></div><p class="pc" id="am"></p><div class="row" id="chips">' + (T.chips || []).map(c => '<button class="btn gh sm" onclick="seek(' + c[1] + ')">' + c[0] + '</button>').join('') + '</div></div>';
  h += rd ? '<div class="grid"><div class="panel pp">' + T.passage + '</div><div class="panel" id="form">' + f + '</div></div>' : '<div class="panel" id="form">' + f + '</div>';
  $('#s3').innerHTML = h; A = L.audio ? $('#aud') : null; D = null; if (A) { loadAudio(L.audio); lockUI(); lockEvents(); }
  $('#form').addEventListener('input', saveDraft); $('#form').addEventListener('change', e => { saveDraft(); const t = e.target, id = t.name || t.id, n = /^a\d+$/.test(id) ? +id.slice(1) : 0; if (n) track('answer_input', { question: n, value: val(n) }); }); prog();
}
function loadAudio(src) {
  fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { A.src = URL.createObjectURL(b); }).catch(() => { A.src = src; });
  A.addEventListener('error', () => { $('#am').innerHTML = '<b class="no">Không tải được audio.</b> Hãy kiểm tra mạng rồi tải lại trang (lần đầu cần có mạng để lưu audio vào máy).'; });
  A.addEventListener('play', () => track('audio_play', { at: Math.round(A.currentTime) })); A.addEventListener('pause', () => track('audio_pause', { at: Math.round(A.currentTime) }));
}
function val(n) { const e = $('#a' + n); if (e) return e.value; return $$('input[name=a' + n + ']:checked').map(x => x.value).sort().join(','); }
function setVal(n, v) { const e = $('#a' + n); if (e) e.value = v; else { const vs = v ? v.split(',') : []; $$('input[name=a' + n + ']').forEach(r => r.checked = vs.includes(r.value)); } }
function prog() { $('#pg').textContent = N.filter(n => val(n)).length + ' / ' + N.length + ' câu đã trả lời'; }
const dvals = () => { const o = {}; $$('#dictp textarea,#dictp input').forEach(e => { if (e.id) o[e.id] = e.value; }); return o; };
function saveDraft() { if (!L) return; lsSet('draft:' + L.id, { a: Object.fromEntries(N.map(n => [n, val(n)])), d: dvals() }); prog(); }
function restoreDraft() {
  const d = lsGet('draft:' + L.id, null); if (!d) return; N.forEach(n => setVal(n, (d.a || {})[n] || ''));
  if (Array.isArray(d.d)) d.d.forEach((v, i) => { const e = $('#d' + i); if (e) e.value = v; }); else Object.entries(d.d || {}).forEach(([id, v]) => { const e = document.getElementById(id); if (e) e.value = v; }); prog();
}
function toggleXp() { const d = $$('#rv details.xp'), o = d.some(x => !x.open); d.forEach(x => x.open = o); }
function submitT() {
  let s = 0; $('#rv').innerHTML = ''; if (A) A.pause();
  N.forEach(n => {
    const a = L.test.answers[n], e = $('#a' + n), u = val(n).trim(), txt = e && e.tagName === 'INPUT', ok = txt ? a.accept.map(nm).includes(nm(u)) : a.accept.map(x => x.toUpperCase()).includes(u.toUpperCase());
    if (ok) s++; if (e) { e.classList.remove('ok', 'no'); e.classList.add(ok ? 'ok' : 'no'); }
    const d = document.createElement('div'); d.className = 'rv'; d.innerHTML = '<b class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✕') + ' Câu ' + n + '</b> · Bạn chọn/viết: <span></span> · Đáp án: <b>' + a.show + '</b>' + (a.t != null && A ? ' <button class="btn gh sm" onclick="seek(' + a.t + ')">▶ Nghe đoạn này</button>' : '')
      + (a.exp ? '<details class="xp"' + (ok ? '' : ' open') + '><summary>📖 Giải thích chi tiết</summary>' + a.exp + '</details>' : '<div class="ev">' + (a.why || '') + '</div>');
    d.querySelector('span').textContent = u || '(trống)'; $('#rv').appendChild(d);
  });
  const t = s + ' / ' + N.length; $('#sc').textContent = t; $('#rs').classList.remove('hid'); $('#sb').disabled = true; $('#rs').scrollIntoView({ behavior: 'smooth' });
  const sc = lsGet('scores', {}); sc[L.id] = t; lsSet('scores', sc); if (A) { lsSet('unl:' + L.id, true); lockUI(); }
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
document.addEventListener('keydown', e => { if ($('#lesson').classList.contains('hid') || $('#vocab').classList.contains('hid') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowRight') mv(1); else if (e.key === 'ArrowLeft') mv(-1); });
const EX = {};
const loadJS = src => new Promise(r => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = r; document.head.appendChild(s); });
(async function init() {
  showUser(); syncStatus(); if (!user()) askName(); flush();
  try { CAT = (await (await fetch('lessons/index.json', { cache: 'no-cache' })).json()).lessons; } catch (e) { $('#lib').innerHTML = '<p class="pc">Không tải được danh sách bài. Hãy kiểm tra mạng rồi tải lại trang.</p>'; }
  await loadJS('lessons-l2.js');   // bài bổ sung (nếu có): chỉ thêm, không ghi đè bài đã có
  (window.EXTRA_LESSONS || []).forEach(e => { if (!CAT.some(c => c.id === e.meta.id)) { CAT.push(e.meta); EX[e.meta.id] = e.data; } });
  CAT.sort((p, q) => p.type.localeCompare(q.type) || p.id.localeCompare(q.id));
  addEventListener('hashchange', route); route();
})();
