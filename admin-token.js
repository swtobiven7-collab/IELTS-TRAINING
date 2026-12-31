/* ===== Quản lý token trên trang giáo viên. File MỚI.
   Cách bật: thêm vào admin.html, ngay TRƯỚC </body>:  <script type="module" src="admin-token.js"></script> ===== */
import {getApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,collection,doc,getDocs,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const auth = getAuth(getApp()), db = getFirestore(getApp());     // dùng chung đăng nhập giáo viên của admin.html
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let list = [];
const parse = s => { try { return JSON.parse(s) || {}; } catch (e) { return {}; } };
const row = (id, x) => ({ id, name: x.name || '(chưa có tên)', contact: x.contact || '', w: parse(x.data).w || {}, at: x.updatedAt && x.updatedAt.toDate ? x.updatedAt.toDate() : null });

const style = document.createElement('style');
style.textContent = '#tkm{position:fixed;inset:0;z-index:1000;background:#0b1722cc;display:flex;align-items:center;justify-content:center;padding:12px}#tkm>div{background:#fff;border-radius:16px;padding:16px;width:min(900px,100%);max-height:92vh;overflow:auto}#tkm input{padding:8px;border:1px solid #cdd9d6;border-radius:8px}#tkm .amt{width:90px}#tkm .why{width:180px;max-width:100%}';
document.head.appendChild(style);
const open = document.createElement('button'); open.className = 'btn sm hid'; open.id = 'tkb'; open.textContent = '🪙 Quản lý token';
(document.querySelector('#dash .tool') || document.body).appendChild(open);
onAuthStateChanged(auth, u => { open.classList.toggle('hid', !u); if (!u) document.getElementById('tkm')?.remove(); });

open.onclick = async () => {
  document.getElementById('tkm')?.remove();
  const m = document.createElement('div'); m.id = 'tkm';
  m.innerHTML = '<div role="dialog" aria-label="Quản lý token"><div class="tool"><h3 style="margin:0;flex:1">🪙 Quản lý token</h3><input id="tkq" placeholder="Tìm tên hoặc SĐT"><button class="btn gh sm" id="tkr">Tải lại</button><button class="btn gh sm" id="tkx">Đóng</button></div><p class="pc" id="tks" role="status"></p><div id="tkl"></div></div>';
  document.body.appendChild(m);
  m.querySelector('#tkx').onclick = () => m.remove(); m.querySelector('#tkr').onclick = load; m.querySelector('#tkq').oninput = draw;
  load();
};
const status = t => { const e = document.getElementById('tks'); if (e) e.textContent = t; };
async function load() {
  status('Đang tải...');
  try {
    list = (await getDocs(collection(db, 'learners'))).docs.map(d => row(d.id, d.data())).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    status(list.length + ' học viên có tài khoản. Học viên chưa đăng nhập không xuất hiện ở đây.'); draw();
  } catch (e) { status('Không đọc được (' + (e.code || e.message) + '). Kiểm tra Firestore Rules cho collection learners.'); }
}
function draw() {
  const box = document.getElementById('tkl'); if (!box) return;
  const q = (document.getElementById('tkq').value || '').trim().toLowerCase();
  const rows = list.filter(s => (s.name + ' ' + s.contact).toLowerCase().includes(q));
  box.innerHTML = rows.length ? '<table class="t"><tr><th>Học viên</th><th>Token</th><th>Tặng thêm</th></tr>' + rows.map(s => '<tr data-id="' + esc(s.id) + '"><td><b>' + esc(s.name) + '</b><br><small>' + esc(s.contact || s.id.slice(0, 8)) + (s.at ? ' · ' + s.at.toLocaleDateString('vi-VN') : '') + '</small></td><td class="bal"><b>' + (s.w.tokens || 0) + '</b></td><td><input class="amt" type="number" step="1" placeholder="Số token"> <input class="why" maxlength="80" placeholder="Lý do (không bắt buộc)"> <button class="btn sm add">Tặng</button></td></tr>').join('') + '</table>' : '<p class="empty">Không có học viên nào.</p>';
  box.querySelectorAll('tr[data-id]').forEach(tr => {
    tr.querySelector('.add').onclick = () => give(tr);
    tr.querySelector('.amt').onkeydown = e => { if (e.key === 'Enter') give(tr); };
  });
}
async function give(tr) {
  const s = list.find(x => x.id === tr.dataset.id), n = Number(tr.querySelector('.amt').value), why = tr.querySelector('.why').value.trim(), btn = tr.querySelector('.add');
  if (btn.disabled) return;
  if (!Number.isInteger(n) || n === 0 || Math.abs(n) > 1e6) { status('Nhập số nguyên khác 0 (số âm để trừ, khi tặng nhầm).'); return; }
  if (!confirm((n > 0 ? 'Tặng ' + n : 'Trừ ' + -n) + ' token cho "' + s.name + '"?')) return;
  btn.disabled = true; status('Đang lưu...');
  try {
    const ref = doc(db, 'learners', s.id);
    const w = await runTransaction(db, async t => {
      const d = await t.get(ref); if (!d.exists()) throw new Error('Tài khoản không còn tồn tại');
      const data = parse(d.data().data);
      const w = data.w || { tokens: 0, coins: 0, best: {}, got: {}, owned: {}, char: 'bo', hi: 0, log: [], mute: false };
      const change = Math.max(n, -(w.tokens || 0));            // không để số dư âm
      w.tokens = (w.tokens || 0) + change;
      w.log = [{ t: Date.now(), text: (change < 0 ? 'Giáo viên điều chỉnh' : 'Giáo viên tặng') + (why ? ': ' + why : ''), n: change, g: 1 }, ...(w.log || [])].slice(0, 40);
      data.w = w;
      t.update(ref, { data: JSON.stringify(data), updatedAt: serverTimestamp() });
      return w;
    });
    s.w = w; tr.querySelector('.bal b').textContent = w.tokens; tr.querySelector('.amt').value = ''; tr.querySelector('.why').value = '';
    status('Đã lưu. ' + s.name + ' hiện có ' + w.tokens + ' token.');
  } catch (e) { status('Chưa lưu được (' + (e.code || e.message) + ').'); }
  btn.disabled = false;
}
