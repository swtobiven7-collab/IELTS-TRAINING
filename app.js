
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],sh=a=>[...a].sort(()=>Math.random()-.5);
const V=[
['historical interest','phrase','p','có giá trị / sức hấp dẫn về lịch sử','“...places of historical interest...”','1'],
['a variety of','phrase','p','nhiều loại, đa dạng','“...which offer a variety of shopping...”','1'],
['offer','verb (v)','v','cung cấp; có sẵn (dịch vụ, tiện ích)','“...places which offer a variety of shopping...”','1'],
['vary','verb (v)','v','thay đổi, khác nhau tùy trường hợp','“Well, obviously it varies...”','1'],
['guided tour','noun (n)','n','chuyến tham quan có hướng dẫn viên','“...ones where we know there are guided tours...”','2'],
['focus','noun (n)','n','trọng tâm, điểm nhấn','“...this gives a good focus for the visit.”','2'],
['arrange','verb (v)','v','sắp xếp, tổ chức (= organise)','“...we do offer to arrange special trips...”','3'],
['more than','phrase','p','nhiều hơn (một con số)','“...if you know there are more than 12 people.”','3'],
['a head','phrase','p','mỗi người (= per person)','“...5 and 15 pounds a head...”','3'],
['depending on','phrase','p','tùy thuộc vào','“...depending on distance.”','3'],
['fixed','adjective (adj)','adj','cố định, ít thay đổi','“We try to keep it pretty fixed...”','4'],
['reserve a place','phrase','p','đặt chỗ (= book a seat)','“...how do we reserve a place?”','4'],
['notice board','noun (n)','n','bảng thông báo','“You sign your name on the notice board.”','4'],
['in advance','phrase','p','trước (một khoảng thời gian)','“...sign up three days in advance...”','4'],
['cancel','verb (v)','v','hủy bỏ','“And we can cancel if necessary.”','4'],
['refund','noun (n)','n','khoản tiền được hoàn lại','“With full refund, of course.”','4'],
['schedule','noun (n)','n','lịch trình, thời gian biểu','“...the schedule hasn’t been printed out yet...”','5'],
['confirm','verb (v)','v','xác nhận','“...we have confirmed the dates...”','5'],
['places available','phrase','p','số chỗ còn trống (= seats)','“...only 16 places available...”','5'],
['minibus','noun (n)','n','xe buýt nhỏ (16–18 chỗ)','“...we’re going by minibus...”','5'],
['coach','noun (n)','n','xe khách lớn đường dài','“...a medium sized coach, so there’ll be 45 places...”','6'],
['optional extra','phrase','p','hoạt động thêm, không bắt buộc','“...the optional extra is the Tower of London.”','6, 8'],
['well worth a visit','phrase','p','rất đáng để ghé thăm','“It’s to the American Museum. Well worth a visit.”','8'],
['further information','noun phrase','p','thông tin thêm (= more information)','“...if you want more information about any of the trips...”','9'],
['have a word with','phrase','p','nói chuyện, hỏi ai đó','“Or have a word with my assistant.”','10']];
const P=[['1','good ___','“...which offer a variety of shopping...”'],['2','___','“...there are guided tours...”'],['3','groups of ___ people','“...arrange special trips if ... more than 12 people.”'],['4','sign name on the ___','“You sign your name on the notice board.” (reserve = book)'],['5','St Ives · Date','“...the first one is St. Ives, that’s on the 13th of February...” (16 places = seats)'],['6','London · Optional extra','“...the optional extra is the Tower of London.” Bẫy: “I’ve already been there”'],['7','___ · 3rd March · 18','“Bristol on the 3rd of March... B R I S T O L” (nghe đánh vần)'],['8','Bath · Optional extra','“...Bath on the 23rd of March...” → “It’s to the American Museum.”'],['9','Read the ___','“...more information... have a look in the student newspaper.”'],['10','Social Assistant: Jane ___','“Have a word with my assistant. Her name is Jane Yentaub. That’s Y, E N...” (đánh vần)']];
$('#pm').innerHTML=P.map(r=>'<tr><td>Q'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('');
let ci=0;
function mode(m){['vocab','ex'].forEach(x=>{$('#'+x).classList.toggle('hid',x!==m);$('#t-'+x).classList.toggle('on',x===m)});scrollTo({top:0,behavior:'smooth'})}
function step(n){stopAll();[1,2,3].forEach(i=>{$('#s'+i).classList.toggle('hid',i!==n);$('#b'+i).classList.toggle('on',i===n)});scrollTo({top:0,behavior:'smooth'})}
function card(){const v=V[ci];$('#cw').textContent=v[0];$('#ct').textContent=v[1];$('#cm').textContent=v[3];$('#ce').textContent=v[4];$('#cq').textContent='Giúp tìm câu '+v[5];$('#cn').textContent=(ci+1)+' / '+V.length;$('#fc').classList.remove('flip')}
function flip(){$('#fc').classList.toggle('flip')}function mv(d){ci=(ci+d+V.length)%V.length;card()}
function list(){const q=$('#sq').value.trim().toLowerCase(),t=$('#tf').value,f=V.filter(v=>(v[0].toLowerCase().includes(q)||v[3].toLowerCase().includes(q))&&(t=='all'||v[2]==t)),b=$('#wl');$('#wc').textContent=f.length+' / '+V.length;b.innerHTML='';
f.forEach(v=>{const r=document.createElement('div');r.className='wi';r.innerHTML='<div><b></b><small></small></div><div class="t"></div>';r.querySelector('b').textContent=v[0];r.querySelector('small').textContent=v[1]+' · câu '+v[5];r.querySelector('.t').textContent=v[3];r.onclick=()=>{ci=V.indexOf(v);card();$('#fc').scrollIntoView({behavior:'smooth',block:'center'})};b.appendChild(r)});if(!f.length)b.innerHTML='<p class="pc">Không tìm thấy từ phù hợp.</p>'}
let qa=0,qs=0;
function newQuiz(){qa=qs=0;$('#qr').classList.add('hid');const box=$('#qb');box.innerHTML='';
sh(V).slice(0,10).forEach((v,i)=>{const w=i%2==0,ans=w?v[3]:v[0],opts=sh([v,...sh(V.filter(x=>x!==v)).slice(0,3)]).map(x=>w?x[3]:x[0]),d=document.createElement('div'),p=document.createElement('p'),o=document.createElement('div');
d.className='qc';o.className='opts';p.textContent=(i+1)+'. '+(w?'Nghĩa của “'+v[0]+'” là gì?':'Từ / cụm từ nào có nghĩa: “'+v[3]+'”?');
opts.forEach(t=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{if(d.dataset.done)return;d.dataset.done=1;qa++;if(t==ans)qs++;[...o.children].forEach(x=>{if(x.textContent==ans)x.classList.add('ok');else if(x===b)x.classList.add('no')});if(qa==10){$('#qsc').textContent=qs+' / 10';$('#qr').classList.remove('hid')}};o.appendChild(b)});
d.append(p,o);box.appendChild(d)})}
const A=$('#aud');let D=null,tm=null;
function stopAll(){A.pause();if(D)D.pause();clearInterval(tm)}
function seek(t){if(D)D.pause();A.currentTime=t;A.play()}
const C=[[134,144,`Well, obviously it varies, but always places of historical interest and also which offer a variety of shopping, because our students always ask about that.`],
[144,150,`And then we go for ones where we know there are guided tours because this gives a good focus for the visit.`],
[167,173,`Oh, and we do offer to arrange special trips if you know there are more than 12 people.`],
[199,206,`And we do ask that you sign up three days in advance so we know we've got enough people interested to run it.`],
[273,290,`Well, the first one is St. Ives, that's on the 13th of February and we'll have only 16 places available because we're going by minibus and that's a day in town with the optional extra of visiting the Hepworth Museum.`],
[366,372,`By the way, if you want more information about any of the trips, have a look in the student newspaper.`]];
$('#db').innerHTML=C.map((c,i)=>'<div class="dc"><div class="row"><b>Câu '+(i+1)+'</b><button class="btn sm" onclick="play('+i+',0)">▶ Nghe</button><button class="btn gh sm" onclick="play('+i+',1)">▶ Nghe chậm</button></div><textarea id="d'+i+'" placeholder="Gõ câu bạn nghe được..." spellcheck="false"></textarea><button class="btn gh sm" onclick="chk('+i+')">Kiểm tra</button><div class="dr" id="dr'+i+'"></div></div>').join('');
function play(i,slow){stopAll();const[s,e]=C[i];D=D||new Audio(A.src);const go=()=>{D.currentTime=s;D.playbackRate=slow?.75:1;D.play();tm=setInterval(()=>{if(D.currentTime>=e){D.pause();clearInterval(tm)}},40)};if(D.readyState<1)D.addEventListener('loadedmetadata',go,{once:true});else go()}
const tk=s=>s.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g,' ').split(/\s+/).filter(Boolean);
function chk(i){const rt=C[i][2].split(/\s+/),rn=rt.map(w=>tk(w)[0]||''),u=tk($('#d'+i).value),m=rn.length,n=u.length,L=Array.from({length:m+1},()=>Array(n+1).fill(0));
for(let a=m-1;a>=0;a--)for(let b=n-1;b>=0;b--)L[a][b]=rn[a]==u[b]?L[a+1][b+1]+1:Math.max(L[a+1][b],L[a][b+1]);
let a=0,b=0,h='';while(a<m){if(b<n&&rn[a]==u[b]){h+='<span class="ok">'+rt[a]+'</span> ';a++;b++}else if(b<n&&L[a][b+1]>L[a+1][b])b++;else{h+='<span class="no">'+rt[a]+'</span> ';a++}}
$('#dr'+i).innerHTML=h+'<div class="pc">Đúng '+L[0][0]+' / '+m+' từ</div>'}
const Q=[[['shopping'],'shopping',134,'“...which offer a variety of shopping...” (đề: good ___)'],
[['guided tours','guided tour'],'guided tours',144,'“...we know there are guided tours...”'],
[['more than 12','more than twelve','over 12','over twelve'],'more than 12',167,'“...arrange special trips if ... more than 12 people.”'],
[['notice board','noticeboard'],'notice board',194,'“You sign your name on the notice board.”'],
[['13th february','13 february','february 13th','february 13','13th feb','13 feb'],'13th February',273,'“...St. Ives, that’s on the 13th of February...”'],
[['tower of london'],'Tower of London',303,'“...the optional extra is the Tower of London.” Bẫy: “I’ve already been there” nhưng đáp án không đổi.'],
[['bristol'],'Bristol',311,'“Bristol on the 3rd of March” rồi đánh vần “B R I S T O L”.'],
[['american museum'],'American Museum',358,'“It’s to the American Museum. Well worth a visit.”'],
[['student newspaper','students newspaper'],'student newspaper',366,'“...have a look in the student newspaper.”'],
[['yentob','yentaub'],'Yentob',375,'“Her name is Jane Yentaub. That’s Y, E N...” (đánh vần từng chữ)']];
$('#form').innerHTML=$('#form').innerHTML.replace(/\{(\d+)\}/g,(m,n)=>'<input class="in" id="a'+n+'" autocomplete="off" placeholder="'+n+'" aria-label="Question '+n+'" oninput="prog()">');
const nm=s=>s.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>w&&!['the','of','a'].includes(w)).join(' ');
function prog(){$('#pg').textContent=Q.filter((q,i)=>$('#a'+(i+1)).value.trim()).length+' / 10 câu đã trả lời'}
function submitT(){let s=0;$('#rv').innerHTML='';Q.forEach((q,i)=>{const n=i+1,inp=$('#a'+n),u=inp.value.trim(),ok=q[0].map(nm).includes(nm(u));if(ok)s++;inp.classList.remove('ok','no');inp.classList.add(ok?'ok':'no');
const d=document.createElement('div');d.className='rv';d.innerHTML='<b class="'+(ok?'ok':'no')+'">'+(ok?'✓':'✕')+' Câu '+n+'</b> · Bạn viết: <span></span> · Đáp án: <b>'+q[1]+'</b> <button class="btn gh sm" onclick="seek('+q[2]+')">▶ Nghe đoạn này</button><div class="ev">'+q[3]+'</div>';d.querySelector('span').textContent=u||'(trống)';$('#rv').appendChild(d)});
$('#sc').textContent=s+' / 10';$('#rs').classList.remove('hid');$('#sb').disabled=true;$('#rs').scrollIntoView({behavior:'smooth'})}
function resetT(){$$('#form .in').forEach(e=>{e.value='';e.classList.remove('ok','no')});$('#rs').classList.add('hid');$('#sb').disabled=false;prog()}

fetch('audio/L-P1-L1.mp3').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{A.src=URL.createObjectURL(b)}).catch(()=>{A.src='audio/L-P1-L1.mp3'});
A.addEventListener('error',()=>{$('#am').innerHTML='<b class="no">Không tải được audio.</b> Hãy kiểm tra mạng rồi tải lại trang (lần đầu cần có mạng để lưu audio vào máy).'});
card();list();newQuiz();

/* =====================================================================
   PHẦN PWA: đăng nhập, đồng bộ Firebase, hàng đợi offline, tự cập nhật
   ===================================================================== */
/* >>>>>> DÁN firebaseConfig CỦA BẠN VÀO ĐÂY (xem HUONG_DAN.md, Phần 1) <<<<<< */
const firebaseConfig = {
  apiKey: "AIzaSyCiAxXwrkHZVIwHkjB32muiqfcPssoazJQ",
  authDomain: "ielts-training-app.firebaseapp.com",
  projectId: "ielts-training-app",
  storageBucket: "ielts-training-app.firebasestorage.app",
  messagingSenderId: "116786834781",
  appId: "1:116786834781:web:5498e30d2b057c772c4cb4",
  measurementId: "G-C38LKHWRMF"
};
const FB_VER = '10.12.2', COLLECTION = 'events', LESSON = 'listening-p1-l1';
let APP_VER = '?';
const wrap = (n, f) => { const o = window[n]; window[n] = function (...a) { const r = o.apply(this, a); try { f(...a); } catch (_) {} return r; }; };

/* ---- Người dùng ---- */
const user = () => { try { return JSON.parse(localStorage.getItem('user')); } catch (e) { return null; } };
function showUser() { const u = user(); $('#un').textContent = u ? '👤 ' + u.name : ''; }
function askName() { const u = user(); $('#ln').value = u ? u.name : ''; $('#login').classList.remove('hid'); $('#ln').focus(); }
function doLogin(e) {
  e.preventDefault(); const n = $('#ln').value.trim().slice(0, 60); if (!n) return false;
  const old = user(), uid = (old && old.uid) || (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
  localStorage.setItem('user', JSON.stringify({ uid, name: n }));
  $('#login').classList.add('hid'); showUser(); track('login'); return false;
}

/* ---- Hàng đợi gửi dữ liệu (lưu trên máy, gửi lại khi có mạng) ---- */
const OB = 'outbox', getOB = () => { try { return JSON.parse(localStorage.getItem(OB) || '[]'); } catch (e) { return []; } }, setOB = a => localStorage.setItem(OB, JSON.stringify(a));
let flushing = false, fsP = null, lastErr = '';
const notConfigured = () => firebaseConfig.apiKey.startsWith('DÁN');
function syncStatus() {
  const n = getOB().length, s = $('#st'); s.className = 'st';
  if (notConfigured()) { s.classList.add('warn'); s.textContent = '⚠ Chưa cấu hình Firebase'; }
  else if (!navigator.onLine) { s.classList.add('off'); s.textContent = '○ Offline' + (n ? ' · ' + n + ' chờ gửi' : ''); }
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
  const ev = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), uid: u.uid, name: u.name, type, data, ts: new Date().toISOString(), ver: APP_VER, lesson: LESSON };
  const q = getOB(); q.push(ev); setOB(q); syncStatus(); flush();
}
async function flush() {
  if (flushing || !navigator.onLine) return; if (!getOB().length) { syncStatus(); return; }
  flushing = true; const F = await fbReady(); let ok = !!F;
  if (F) for (const ev of getOB()) {
    try {   // id cố định => gửi lại nhiều lần cũng không bị trùng dữ liệu
      await Promise.race([F.setDoc(F.doc(F.db, COLLECTION, ev.id), { ...ev, serverTs: F.ts() }), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 8000))]);
      setOB(getOB().filter(x => x.id !== ev.id)); syncStatus();
    } catch (e) { lastErr = String(e); ok = false; break; }
  }
  flushing = false; syncStatus(); if (ok && getOB().length) setTimeout(flush, 0);
}
addEventListener('online', flush); addEventListener("offline", syncStatus); setInterval(flush, 20000);

/* ---- Ghi nhận thao tác ---- */
wrap('mode', m => track('mode', { mode: m }));
wrap('step', n => track('step', { step: n }));
wrap('flip', () => track('card_flip', { word: V[ci][0] }));
wrap('play', (i, slow) => track('dictation_play', { clip: i + 1, slow: !!slow }));
wrap('chk', i => track('dictation_check', { clip: i + 1, text: $('#d' + i).value, result: ($('#dr' + i + ' .pc') || {}).textContent }));
wrap('submitT', () => track('ielts_submit', { score: $('#sc').textContent, answers: Object.fromEntries(Q.map((q, i) => [i + 1, $('#a' + (i + 1)).value])) }));
wrap('resetT', () => { const d = draft(); Object.keys(d).forEach(k => /^a\d/.test(k) && delete d[k]); localStorage.setItem(DK, JSON.stringify(d)); track('ielts_reset'); });
let qDone = 0; wrap('newQuiz', () => { qDone = 0; });
document.addEventListener('click', e => {
  const b = e.target.closest('.opts button'); if (!b) return; const d = b.closest('.qc'); if (d.dataset.tr) return; d.dataset.tr = 1;
  track('quiz_answer', { question: d.querySelector('p').textContent, chosen: b.textContent, correct: b.classList.contains('ok') });
  if (!$('#qr').classList.contains('hid') && !qDone) { qDone = 1; track('quiz_done', { score: $('#qsc').textContent }); }
});
document.addEventListener('change', e => { const t = e.target;
  if (t.matches('.in')) track('answer_input', { question: +t.id.slice(1), value: t.value });
  else if (t.matches('.dc textarea')) track('dictation_input', { clip: +t.id.slice(1) + 1, text: t.value }); });
A.addEventListener('play', () => track('audio_play', { at: Math.round(A.currentTime) }));
A.addEventListener('pause', () => track('audio_pause', { at: Math.round(A.currentTime) }));

/* ---- Lưu nháp để không mất bài khi tải lại / cập nhật ---- */
const DK = 'draft', draft = () => { try { return JSON.parse(localStorage.getItem(DK) || '{}'); } catch (e) { return {}; } };
document.addEventListener('input', e => { const t = e.target; if (t.matches('.in,.dc textarea')) { const d = draft(); d[t.id] = t.value; localStorage.setItem(DK, JSON.stringify(d)); } });
Object.entries(draft()).forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v; }); prog();

/* ---- Service Worker + tự cập nhật ---- */
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const check = () => reg.update().catch(() => {});
    setInterval(check, 5 * 60 * 1000);                         // kiểm tra bản mới mỗi 5 phút khi đang mở
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    addEventListener('online', check);
  });
  navigator.serviceWorker.ready.then(r => { const ch = new MessageChannel(); ch.port1.onmessage = e => { APP_VER = e.data; $('#ver').textContent = 'Phiên bản ' + APP_VER; }; r.active.postMessage({ type: 'GET_VERSION' }, [ch.port2]); });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || reloading) return;                             // lần cài đầu tiên: không cần tải lại
    if (A.paused) { reloading = true; location.reload(); }     // bản mới: tải lại ngay (nháp đã được lưu)
    else $('#upd').classList.remove('hid');                    // đang nghe audio: hỏi trước khi tải lại
  });
}
showUser(); syncStatus(); if (!user()) askName(); flush();
