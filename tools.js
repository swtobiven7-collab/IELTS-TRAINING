/* IELTS TRAINING: toolbar ghi chú từ vựng và highlight (file bổ sung, không sửa code cũ).
   Dùng được ở mọi chế độ: flashcard, trắc nghiệm, dictation, đề đọc, giải thích, từ vựng đã lưu. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const LS = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COLORS = { y: '#fff1a0', g: '#c9f0c8', p: '#ffd2e2', b: '#cfe6ff' };
  const EXC = 'button,input,textarea,select,option,script,style,audio,summary,.tl-ui';
  const cfg = Object.assign({ tool: null, c: 'y', min: false, vis: true, pos: null }, LS.get('tl:cfg', {})); cfg.tool = null;
  const saveCfg = () => LS.set('tl:cfg', cfg);
  const lesson = () => { try { return typeof L !== 'undefined' && L ? L : null; } catch (e) { return null; } };
  const ROOTS = () => [['saved', $('#savedv')], ['lesson', $('#lesson')]].filter(r => r[1] && !r[1].classList.contains('hid'));
  const scopeOf = k => k === 'saved' ? 'saved' : (lesson() ? lesson().id : null);
  const hlGet = sc => LS.get('tl:hl:' + sc, []), hlSet = (sc, a) => LS.set('tl:hl:' + sc, a);
  const notesGet = () => LS.get('tl:notes', []), notesSet = a => LS.set('tl:notes', a);
  const inRoot = n => ROOTS().find(([k, r]) => r.contains(n));
  const okNode = n => n.nodeType === 3 && n.data.trim() && n.parentElement && !n.parentElement.closest(EXC) && inRoot(n);
  const zoneOf = n => { const z = n.parentElement && n.parentElement.closest('[id]'); return z ? z.id : ''; };
  const ev = (t, d) => { try { if (typeof track === 'function') track(t, d); } catch (e) {} };

  /* ---------- đánh dấu trong DOM ---------- */
  let obs = null;
  const quiet = fn => { if (obs) obs.disconnect(); try { fn(); } finally { if (obs) { obs.takeRecords(); watch(); } } };
  function wrapSeg(n, s, e, rec) {
    const r = document.createRange(); r.setStart(n, s); r.setEnd(n, e);
    const m = document.createElement('mark'); m.dataset.tl = rec.id; m.dataset.gid = rec.gid; m.className = rec.k === 'nt' ? 'tl-nt' : 'tl-' + rec.c;
    try { r.surroundContents(m); } catch (_) { return null; } return m;
  }
  function textNodes(root) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => okNode(n) ? 1 : 2 }), a = []; while (w.nextNode()) a.push(w.currentNode); return a; }
  function place(rec, nodes) {
    for (const strict of [true, false]) for (const n of nodes) {
      if (!n.parentNode || (strict && zoneOf(n) !== rec.z)) continue;
      const d = n.data; let i = d.indexOf(rec.t);
      while (i >= 0) {
        const b = d.slice(Math.max(0, i - rec.p.length), i), a = d.slice(i + rec.t.length, i + rec.t.length + rec.s.length);
        if (rec.p.endsWith(b) && rec.s.startsWith(a)) { const m = wrapSeg(n, i, i + rec.t.length, rec); if (m) { if (m.nextSibling && m.nextSibling.nodeType === 3) nodes.push(m.nextSibling); if (m.firstChild) nodes.push(m.firstChild); return m; } }
        i = d.indexOf(rec.t, i + 1);
      }
    }
    return null;
  }
  function render() {
    quiet(() => {
      ROOTS().forEach(([k, root]) => {
        root.querySelectorAll('mark[data-tl]').forEach(m => m.replaceWith(...m.childNodes)); root.normalize();
        const sc = scopeOf(k); if (!sc) return; const recs = hlGet(sc); if (!recs.length) return; const nodes = textNodes(root);
        recs.forEach(rec => { const m = place(rec, nodes); if (m && rec.last && rec.k === 'nt') m.classList.add('tl-last'); });
      });
      document.body.classList.toggle('tl-hide', !cfg.vis);
    });
  }
  let rt = 0; const later = () => { clearTimeout(rt); rt = setTimeout(render, 140); };
  function watch() { const m = $('main'); if (m) obs.observe(m, { childList: true, subtree: true }); }
  obs = new MutationObserver(ms => { if (ms.some(x => !(x.target.closest && x.target.closest('.tl-ui')))) later(); });

  function rangeSegs(range) {
    const c = range.commonAncestorContainer, base = c.nodeType === 1 ? c : c.parentNode, out = [];
    const w = document.createTreeWalker(base, NodeFilter.SHOW_TEXT, { acceptNode: n => okNode(n) && range.intersectsNode(n) ? 1 : 2 });
    while (w.nextNode()) { const n = w.currentNode; let s = 0, e = n.data.length; if (n === range.startContainer) s = range.startOffset; if (n === range.endContainer) e = range.endOffset; if (e > s && n.data.slice(s, e).trim()) out.push([n, s, e]); }
    return out;
  }
  const sentenceAt = (d, o) => { const T = ch => '.!?\n'.includes(ch); let s = o, e = o; while (s > 0 && !T(d[s - 1])) s--; while (e < d.length && !T(d[e])) e++; if (e < d.length) e++; while (s < e && /\s/.test(d[s])) s++; while (e > s && /\s/.test(d[e - 1])) e--; return [s, e]; };
  function sentenceRange(n, off) {
    const blk = n.parentElement.closest('p,li,td,th,h1,h2,h3,h4,h5,h6,.face,label,div') || n.parentElement, list = [];
    const w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, { acceptNode: x => okNode(x) ? 1 : 2 }); let str = '', pos = 0;
    while (w.nextNode()) { const x = w.currentNode; list.push([x, str.length]); if (x === n) pos = str.length + off; str += x.data; }
    const [s, e] = sentenceAt(str, pos); if (e - s < 2) return null;
    const at = i => { for (let k = list.length - 1; k >= 0; k--) if (i >= list[k][1]) return [list[k][0], i - list[k][1]]; };
    const a = at(s), z = at(e - 1); if (!a || !z) return null; const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(z[0], z[1] + 1); return r;
  }
  function addFromRange(range, kind, c) {
    const sg = rangeSegs(range); if (!sg.length) return null;
    const hit = inRoot(sg[0][0]), sc = scopeOf(hit[0]); if (!sc) return null;
    const gid = uid(), recs = [], d0 = sg[0][0].data, [ss, se] = sentenceAt(d0, sg[0][1]), text = sg.map(x => x[0].data.slice(x[1], x[2])).join(' ').replace(/\s+/g, ' ').trim();
    quiet(() => sg.forEach(([n, s, e]) => { const d = n.data, r = { id: uid(), gid, k: kind, c, t: d.slice(s, e), p: d.slice(Math.max(0, s - 24), s), s: d.slice(e, e + 24), z: zoneOf(n) }; if (wrapSeg(n, s, e, r)) recs.push(r); }));
    if (!recs.length) return null; recs[recs.length - 1].last = 1; hlSet(sc, hlGet(sc).concat(recs));
    const ms = $$('mark[data-gid="' + gid + '"]'); if (kind === 'nt' && ms.length) ms[ms.length - 1].classList.add('tl-last');
    return { gid, sc, text, ctx: d0.slice(ss, se).slice(0, 180) };
  }
  function eraseGroup(gid) {
    ['saved'].concat(lesson() ? [lesson().id] : []).forEach(sc => { const a = hlGet(sc); if (a.some(r => r.gid === gid)) hlSet(sc, a.filter(r => r.gid !== gid)); });
    const ns = notesGet(), n = ns.find(x => x.gid === gid);
    if (n) { if (n.sv) { const sv = LS.get('saved', {}); if (sv[n.sv] && sv[n.sv].type === 'ghi chú') { delete sv[n.sv]; LS.set('saved', sv); } } notesSet(ns.filter(x => x.gid !== gid)); ev('note_delete', { text: n.text }); }
    render(); renderNB();
  }

  /* ---------- popover ghi chú ---------- */
  let pending = null, popGid = null;
  const pop = document.createElement('div'); pop.id = 'tl-pop'; pop.className = 'tl-ui tl-hid';
  pop.innerHTML = '<div class="tl-pw"></div><textarea placeholder="Nghĩa tiếng Việt / ghi chú của bạn..."></textarea><label class="tl-ck"><input type="checkbox" checked> Thêm vào “★ Từ vựng đã lưu”</label><div class="tl-pb"><button class="tl-s">Lưu</button><button class="tl-x">Đóng</button><button class="tl-d tl-hid">Xóa</button></div>';
  function showPop(rect, title, note, isNew) {
    pop.querySelector('.tl-pw').textContent = title; const ta = pop.querySelector('textarea'); ta.value = note;
    pop.querySelector('.tl-ck').classList.toggle('tl-hid', !isNew); pop.querySelector('.tl-d').classList.toggle('tl-hid', isNew); pop.classList.remove('tl-hid');
    const w = pop.offsetWidth, h = pop.offsetHeight; let x = Math.min(Math.max(8, rect.left), innerWidth - w - 8), y = rect.bottom + 8; if (y + h > innerHeight - 8) y = Math.max(8, rect.top - h - 8);
    pop.style.left = x + 'px'; pop.style.top = y + 'px'; setTimeout(() => ta.focus(), 30);
  }
  const closePop = () => { pop.classList.add('tl-hid'); pending = null; popGid = null; };
  function openNew(range) { pending = range.cloneRange(); popGid = null; showPop(range.getBoundingClientRect(), range.toString().replace(/\s+/g, ' ').trim().slice(0, 120), '', true); }
  function openExisting(mk) { const n = notesGet().find(x => x.gid === mk.dataset.gid); if (!n) return; pending = null; popGid = n.gid; showPop(mk.getBoundingClientRect(), n.text, n.note, false); }
  pop.querySelector('.tl-x').onclick = closePop;
  pop.querySelector('.tl-d').onclick = () => { if (popGid) eraseGroup(popGid); closePop(); };
  pop.querySelector('.tl-s').onclick = () => {
    const note = pop.querySelector('textarea').value.trim();
    if (popGid) { const ns = notesGet(), n = ns.find(x => x.gid === popGid); if (n) { n.note = note; notesSet(ns); if (n.sv) { const sv = LS.get('saved', {}); if (sv[n.sv] && sv[n.sv].type === 'ghi chú') { sv[n.sv].meaning = note; LS.set('saved', sv); } } ev('note_edit', { text: n.text, note }); } closePop(); renderNB(); return; }
    if (!pending) return; const r = addFromRange(pending, 'nt', 'n'); if (!r) { closePop(); return; }
    const l = lesson(), n = { gid: r.gid, sc: r.sc, lesson: l ? l.id : 'saved', title: l ? l.title : 'Từ vựng đã lưu', text: r.text, note, ctx: r.ctx, ts: Date.now() };
    if (pop.querySelector('input').checked && l) { const sv = LS.get('saved', {}), key = l.id + '|' + r.text; if (!sv[key]) { sv[key] = { word: r.text, type: 'ghi chú', meaning: note, example: r.ctx, lesson: l.id, title: l.title, ts: n.ts }; LS.set('saved', sv); n.sv = key; } }
    notesSet(notesGet().concat(n)); ev('note_add', { text: r.text, note, lesson: n.lesson }); getSelection().removeAllRanges(); closePop(); renderNB();
  };

  /* ---------- sổ ghi chú ---------- */
  let nbScope = 'this';
  const nb = document.createElement('aside'); nb.id = 'tl-nb'; nb.className = 'tl-ui tl-hid';
  nb.innerHTML = '<header><span>📒 Sổ ghi chú từ vựng</span><button class="g b" data-a="close">✕</button></header><div class="tl-nt-tools"><input type="search" placeholder="Tìm trong sổ..."><button class="g b" data-a="scope"></button></div><div class="tl-list"></div><footer><button class="g b" data-a="csv">⬇ Xuất CSV</button><button class="r b" data-a="clr">Xóa highlight bài này</button></footer>';
  function renderNB() {
    if (nb.classList.contains('tl-hid')) return; const l = lesson(), q = nb.querySelector('input').value.trim().toLowerCase(); nb.querySelector('[data-a=scope]').textContent = nbScope === 'this' ? 'Đang xem: bài này' : 'Đang xem: tất cả bài';
    const list = notesGet().filter(n => (nbScope === 'all' || (l ? n.lesson === l.id : n.lesson === 'saved')) && (!q || n.text.toLowerCase().includes(q) || (n.note || '').toLowerCase().includes(q))).sort((a, b) => b.ts - a.ts), box = nb.querySelector('.tl-list'); box.innerHTML = '';
    if (!list.length) { box.innerHTML = '<p style="color:#7a8b84">Chưa có ghi chú. Bật công cụ <b>📝 Note</b>, bôi đen một từ hoặc cụm từ rồi nhập nghĩa.</p>'; return; }
    list.forEach(n => { const d = document.createElement('div'); d.className = 'tl-item'; d.innerHTML = '<b></b><span class="tl-lc"></span><p></p><small></small><div class="tl-ia"><button class="g b" data-e>Sửa</button><button class="r b" data-d>Xóa</button></div>';
      d.querySelector('b').textContent = n.text; d.querySelector('.tl-lc').textContent = n.title; d.querySelector('p').textContent = n.note || '(chưa có nghĩa)'; d.querySelector('small').textContent = n.ctx || '';
      d.querySelector('[data-d]').onclick = () => eraseGroup(n.gid);
      d.querySelector('[data-e]').onclick = () => { const v = prompt('Sửa ghi chú cho “' + n.text + '”:', n.note || ''); if (v === null) return; const ns = notesGet(), x = ns.find(y => y.gid === n.gid); x.note = v.trim(); notesSet(ns); if (x.sv) { const sv = LS.get('saved', {}); if (sv[x.sv]) { sv[x.sv].meaning = x.note; LS.set('saved', sv); } } renderNB(); };
      box.appendChild(d); });
  }
  nb.addEventListener('input', renderNB);
  nb.addEventListener('click', e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'close') nb.classList.add('tl-hid'); else if (a === 'scope') { nbScope = nbScope === 'this' ? 'all' : 'this'; renderNB(); }
    else if (a === 'clr') { const l = lesson(), sc = l ? l.id : 'saved'; if (confirm('Xóa toàn bộ highlight và ghi chú của bài này?')) { notesGet().filter(n => n.sc === sc).forEach(n => eraseGroup(n.gid)); hlSet(sc, []); render(); renderNB(); } }
    else if (a === 'csv') { const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', rows = [['Bài', 'Từ / cụm từ', 'Nghĩa / ghi chú', 'Câu chứa từ', 'Ngày']].concat(notesGet().map(n => [n.title, n.text, n.note, n.ctx, new Date(n.ts).toLocaleString('vi-VN')])), x = document.createElement('a');
      x.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })); x.download = 'so-ghi-chu-tu-vung.csv'; x.click(); } });

  /* ---------- toolbar ---------- */
  const HINT = { hl: 'Bôi đen chữ để tô màu (Esc để tắt)', sent: 'Bấm vào một câu để tô cả câu (Esc để tắt)', nt: 'Bôi đen từ / cụm từ để ghi chú nghĩa (Esc để tắt)', er: 'Bấm vào chữ đã tô hoặc đã ghi chú để xóa (Esc để tắt)' };
  const bar = document.createElement('div'); bar.id = 'tl-bar'; bar.className = 'tl-ui';
  bar.innerHTML = '<span class="tl-grip" title="Kéo để di chuyển">⋮⋮</span><button data-t="hl" title="Highlight chữ">🖍 <span class="l">Tô chữ</span></button><span class="tl-cols">' + Object.keys(COLORS).map(k => '<i data-c="' + k + '" style="background:' + COLORS[k] + '" title="Đổi màu"></i>').join('') + '</span><button data-t="sent" title="Highlight cả câu">▭ <span class="l">Tô câu</span></button><button data-t="nt" title="Ghi chú từ vựng">📝 <span class="l">Note</span></button><button data-t="er" title="Xóa highlight / ghi chú">🧽 <span class="l">Xóa</span></button><span class="tl-sep"></span><button data-a="nb" title="Sổ ghi chú">📒 <span class="l">Sổ</span></button><button data-a="vis" title="Ẩn / hiện highlight" aria-pressed="true">👁</button><button data-a="min" title="Thu gọn thanh công cụ">▾</button><div id="tl-hint" class="tl-hid"><span></span></div>';
  const fab = document.createElement('button'); fab.id = 'tl-fab'; fab.className = 'tl-ui tl-hid'; fab.title = 'Mở thanh công cụ ghi chú / highlight'; fab.textContent = '🛠';
  function setTool(t) {
    cfg.tool = cfg.tool === t ? null : t; $$('#tl-bar [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === cfg.tool));
    ['hl', 'sent', 'nt', 'er'].forEach(k => document.body.classList.toggle('tl-t-' + k, cfg.tool === k)); const h = bar.querySelector('#tl-hint');
    if (cfg.tool) { h.firstChild.textContent = HINT[cfg.tool]; h.classList.remove('tl-hid'); } else h.classList.add('tl-hid'); if (cfg.tool !== 'nt') closePop();
  }
  function paintBar() { $$('#tl-bar .tl-cols i').forEach(i => i.classList.toggle('on', i.dataset.c === cfg.c)); bar.querySelector('[data-a=vis]').setAttribute('aria-pressed', cfg.vis); document.body.classList.toggle('tl-hide', !cfg.vis); }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'), c = e.target.closest('i[data-c]');
    if (c) { cfg.c = c.dataset.c; saveCfg(); paintBar(); if (cfg.tool !== 'hl' && cfg.tool !== 'sent') setTool('hl'); return; }
    if (!b) return; if (b.dataset.t) { setTool(b.dataset.t); return; }
    if (b.dataset.a === 'nb') { nb.classList.toggle('tl-hid'); renderNB(); }
    else if (b.dataset.a === 'vis') { cfg.vis = !cfg.vis; saveCfg(); paintBar(); }
    else if (b.dataset.a === 'min') { cfg.min = true; saveCfg(); setTool(null); sync(); }
  });
  fab.onclick = () => { cfg.min = false; saveCfg(); sync(); };
  (function drag() { const g = bar.querySelector('.tl-grip'); let sx, sy, ox, oy, on = false;
    g.addEventListener('pointerdown', e => { const r = bar.getBoundingClientRect(); on = true; sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; g.setPointerCapture(e.pointerId); bar.classList.add('moved'); bar.style.left = ox + 'px'; bar.style.top = oy + 'px'; e.preventDefault(); });
    g.addEventListener('pointermove', e => { if (!on) return; const x = Math.min(Math.max(0, ox + e.clientX - sx), innerWidth - 60), y = Math.min(Math.max(0, oy + e.clientY - sy), innerHeight - 40); bar.style.left = x + 'px'; bar.style.top = y + 'px'; });
    g.addEventListener('pointerup', () => { if (!on) return; on = false; cfg.pos = { x: parseFloat(bar.style.left), y: parseFloat(bar.style.top) }; saveCfg(); }); })();
  function sync() {
    const show = ROOTS().length > 0 && !(($('#login') || {}).classList && !$('#login').classList.contains('hid'));
    bar.classList.toggle('tl-hid', !show || cfg.min); fab.classList.toggle('tl-hid', !show || !cfg.min); if (!show) { closePop(); }
    if (cfg.pos && !bar.classList.contains('moved')) { bar.classList.add('moved'); bar.style.left = Math.min(cfg.pos.x, innerWidth - 60) + 'px'; bar.style.top = Math.min(cfg.pos.y, innerHeight - 40) + 'px'; }
  }

  /* ---------- xử lý thao tác trên bài học ---------- */
  let pressed = false, lastPT = 'mouse', selT = 0;
  const underTools = t => t && t.closest && t.closest('.tl-ui');
  function checkSel() {
    if (cfg.tool !== 'hl' && cfg.tool !== 'nt') return; const sel = getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return; const r = sel.getRangeAt(0);
    if (underTools(r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode) || !rangeSegs(r).length) return;
    if (cfg.tool === 'hl') { addFromRange(r, 'hl', cfg.c); sel.removeAllRanges(); } else openNew(r);
  }
  document.addEventListener('pointerdown', e => { pressed = true; lastPT = e.pointerType; if (!underTools(e.target) && !pop.classList.contains('tl-hid') && !(e.target.closest && e.target.closest('mark.tl-nt'))) closePop(); }, true);
  document.addEventListener('pointerup', e => { pressed = false; if (!underTools(e.target)) setTimeout(checkSel, 40); }, true);
  document.addEventListener('selectionchange', () => { clearTimeout(selT); if (lastPT === 'touch') selT = setTimeout(() => { if (!pressed) checkSel(); }, 700); });
  function caretAt(x, y) { if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y); if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); if (p) { const r = document.createRange(); r.setStart(p.offsetNode, p.offset); r.collapse(true); return r; } } return null; }
  document.addEventListener('click', e => {
    if (underTools(e.target) || !e.target.closest) return; const stop = () => { e.stopPropagation(); e.preventDefault(); }, mk = e.target.closest('mark[data-tl]');
    if (cfg.tool === 'er') { if (mk) { eraseGroup(mk.dataset.gid); stop(); } return; }
    if (mk && mk.classList.contains('tl-nt') && cfg.vis) { openExisting(mk); stop(); return; }
    if (cfg.tool === 'sent') { const r = caretAt(e.clientX, e.clientY); if (!r || r.startContainer.nodeType !== 3 || !okNode(r.startContainer)) return; const rg = sentenceRange(r.startContainer, r.startOffset); if (!rg) return; addFromRange(rg, 'hl', cfg.c); stop(); return; }
    if ((cfg.tool === 'hl' || cfg.tool === 'nt') && e.target.closest('#fc') && String(getSelection()).trim()) stop();   // đang bôi đen trên flashcard: không lật thẻ
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!pop.classList.contains('tl-hid')) closePop(); else if (!nb.classList.contains('tl-hid')) nb.classList.add('tl-hid'); else if (cfg.tool) setTool(cfg.tool); } });

  /* ---------- khởi động ---------- */
  document.body.append(bar, fab, pop, nb); paintBar(); watch(); sync(); render();
  setInterval(sync, 400); addEventListener('hashchange', later); addEventListener('resize', sync);
  window.IeltsTools = { render, setTool };
})();
