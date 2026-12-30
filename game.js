/* ===== Mini game "Đường đến trường": chạy vô tận, đồ hoạ pixel tự vẽ ===== */
(function () {
'use strict';
const W = 320, H = 160, GY = 132;
/* Mỗi nhân vật là lưới 16x16; mỗi ký tự là một màu */
const PAL = { k: '#2b2b3a', g: '#6fae4e', y: '#dbe98a', b: '#8a5a3b', r: '#e0564f', w: '#fffdf5', c: '#f3d9b1', n: '#35507a', o: '#f29b38', v: '#b9a7ee', p: '#f39ab0' };
const ART = {
  bo: ['................','......kkkk......','.....kggggk.....','....kgyyyygk....','....kgyyyygk....','...kgyykyykgk...','...kgypyyypgk...','..kgyyykkyyygk..','..kgyybbbbyygk..','..kgybbwbbbygk..','..kgybbbbbbygk..','..kgyybbbbyygk..','...kgyyyyyygk...','....kggggggk....','.....kkkkkk.....','................'],
  nam: ['................','.....kkkkkk.....','...kkrrwwrrkk...','..krrrrwwrrrrk..','.krwwrrrrrrwwrk.','.krwwrrrrrrwwrk.','krrrrrrwwrrrrrrk','kkkkkkkkkkkkkkkk','...kcccccccck...','...kcckcckcck...','...kcpcccccpk...','...kccckkccck...','...kcccccccck...','....kcccccck....','.....kkkkkk.....','................'],
  cut: ['................','.....kkkkkk.....','....knnnnnnk....','...knnnnnnnnk...','...knwwnnwwnk...','..knwkwwwwkwnk..','..knwwwoowwwnk..','..knwpwoowpwnk..','.knnwwwwwwwwnnk.','.knnwwwwwwwwnnk.','.kknwwwwwwwwnkk.','...knwwwwwwnk...','...knnwwwwnnk...','....kkkkkkkk....','...ooo....ooo...','................'],
  ma: ['................','.....kkkkkk.....','....kvvvvvvk....','...kvvvvvvvvk...','..kvvwvvvvvvvk..','..kvwvvvvvvvvk..','..kvvkkvvkkvvk..','..kvvkkvvkkvvk..','..kvpvvvvvvpvk..','..kvvvvkkvvvvk..','..kvvvvvvvvvvk..','..kvvvvvvvvvvk..','..kvvvvvvvvvvk..','..kvkvvkkvvkvk..','..kk.kk..kk.kk..','................'],
};
const chars = [
  { id: 'bo', name: 'Bé Bơ', price: 0, coinPrice: 0, perk: 'Nhân vật khởi đầu' },
  { id: 'nam', name: 'Nấm Lùn', price: 150, coinPrice: 800, perk: 'Nhảy được 2 lần' },
  { id: 'cut', name: 'Cánh Cụt', price: 250, coinPrice: 1500, perk: 'Vật phẩm lâu hơn 50%' },
  { id: 'ma', name: 'Ma Tím', price: 400, coinPrice: 2500, perk: 'Xuất phát có khiên' },
];
function sprite(g, id, x, y, squash) {
  const rows = ART[id] || ART.bo, sy = squash ? .5 : 1;
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = PAL[ch]; g.fillRect(Math.round(x + i), Math.round(y + j * sy + (squash ? 8 : 0)), 1, Math.ceil(sy)); } }));
}
const preview = (g, id) => sprite(g, id, 0, 0);

function start(box, opt) {
  box.innerHTML = '<canvas width="' + W + '" height="' + H + '" style="width:100%;image-rendering:pixelated;border-radius:12px;touch-action:none;display:block"></canvas>'
    + '<div class="rwbar" style="margin-top:8px;justify-content:center"><button data-k="j" style="flex:1;padding:14px">⬆ Nhảy</button><button data-k="d" style="flex:1;padding:14px">⬇ Cúi (giữ)</button><button data-k="p">⏸</button></div>';
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), perk = opt.char;
  let S, raf = 0, last = 0, acc = 0, hi = opt.hi, state = 'ready', duck = false;
  const reset = () => { S = { y: 0, vy: 0, jumps: 0, dist: 0, bonus: 0, coins: 0, speed: 2.2, obs: [], items: [], nextO: 260, nextI: 140, magnet: 0, double: 0, shield: perk === 'ma' ? 1 : 0, safe: 0, t: 0, over: 0 }; };
  reset();
  const score = () => Math.floor(S.dist / 10) + S.bonus;
  const jump = () => {
    if (state === 'over' && S.over < 30) return;
    if (state !== 'run') { if (state !== 'pause') reset(); state = 'run'; return; }
    if (S.y === 0 || (perk === 'nam' && S.jumps < 2)) { S.vy = 5.6; S.jumps++; opt.sound('jump'); }
  };
  const pause = () => { if (state === 'run') state = 'pause'; else if (state === 'pause') state = 'run'; };
  function step() {
    if (state === 'over') S.over++;
    if (state !== 'run') return;
    S.t++; S.speed = Math.min(5.5, 2.2 + S.dist / 6000); S.dist += S.speed;
    if (S.double) S.bonus += S.t % 5 === 0 ? 1 : 0;
    if (S.magnet) S.magnet--; if (S.double) S.double--; if (S.safe) S.safe--;
    if (S.y > 0 || S.vy > 0) { S.vy -= duck ? .7 : .28; S.y += S.vy; if (S.y <= 0) { S.y = 0; S.vy = 0; S.jumps = 0; } }
    if ((S.nextO -= S.speed) <= 0) {          // khoảng cách tính theo tốc độ để luôn né được
      const r = Math.random();
      if (r < .45) S.obs.push({ x: W, y: GY - 12, w: 14, h: 12, k: 'book' });
      else if (r < .72) S.obs.push({ x: W, y: GY - 22, w: 10, h: 22, k: 'pencil' });
      else S.obs.push({ x: W, y: GY - 24, w: 18, h: 12, k: 'plane' });   // phải cúi
      S.nextO = S.speed * 55 + Math.random() * 110;
    }
    if ((S.nextI -= S.speed) <= 0) {
      if (Math.random() < .14) S.items.push({ x: W, y: GY - 34, k: ['magnet', 'shield', 'double'][Math.random() * 3 | 0] });
      else for (let i = 0; i < 4; i++) S.items.push({ x: W + i * 14, y: GY - 14 - Math.sin(i / 3 * Math.PI) * 26, k: 'coin' });
      S.nextI = 130 + Math.random() * 120;
    }
    const px = 40, top = GY - 15 - S.y + (duck && !S.y ? 7 : 0), bot = GY - 1 - S.y;
    S.obs.forEach(o => { o.x -= S.speed;
      if (!o.done && px + 12 > o.x && px + 3 < o.x + o.w && bot > o.y + 1 && top < o.y + o.h - 1 && !S.safe) {
        o.done = 1; opt.sound('hit');
        if (S.shield) { S.shield = 0; S.safe = 50; } else { state = 'over'; S.over = 0; hi = opt.end(score(), S.coins); }
      }
    });
    S.items.forEach(it => { it.x -= S.speed;
      if (S.magnet && it.k === 'coin' && it.x - px < 80) { it.x += (px + 4 - it.x) * .15; it.y += (top + 4 - it.y) * .15; }
      if (it.x < px + 14 && it.x + 8 > px && it.y < bot && it.y + 8 > top) {
        it.done = 1; const dur = perk === 'cut' ? 1.5 : 1;
        if (it.k === 'coin') { S.coins++; S.bonus += S.double ? 10 : 5; opt.sound('coin'); }
        else { if (it.k === 'shield') S.shield = 1; else S[it.k] = Math.round((it.k === 'magnet' ? 480 : 600) * dur); opt.sound('power'); }
      }
    });
    S.obs = S.obs.filter(o => o.x > -30); S.items = S.items.filter(i => !i.done && i.x > -10);
  }
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const txt = (s, x, y, c, al, size) => { g.fillStyle = c; g.textAlign = al || 'left'; g.font = 'bold ' + (size || 10) + 'px monospace'; g.fillText(s, x, y); };
  function draw() {
    const phase = Math.floor(score() / 400) % 3, sky = [['#bfe6f5', '#a8d5a0', '#86c08a'], ['#f9d3b4', '#c9a3b8', '#9d86a8'], ['#2c3a5e', '#3d5075', '#2f4266']][phase], d = S.dist;
    R(0, 0, W, H, sky[0]);
    R(260, 18, 18, 18, phase === 2 ? '#f4f1d0' : '#ffe38a');
    if (phase === 2) for (let i = 0; i < 30; i++) R((i * 73) % W, (i * 37) % 60, 1, 1, '#fff'); else for (let i = 0; i < 4; i++) { const x = ((i * 107 - d * .08) % 400 + 400) % 400 - 40; R(x, 22 + i * 9, 26, 6, '#ffffffcc'); R(x + 6, 18 + i * 9, 12, 4, '#ffffffcc'); }
    for (let x = 0; x < W; x += 2) R(x, 92 + Math.sin((x + d * .2) / 38) * 12, 2, 50, sky[1]);
    for (let i = 0; i < 6; i++) { const x = ((i * 71 - d * .5) % 420 + 420) % 420 - 40; R(x + 7, 112, 4, 20, '#7a5a45'); R(x, 98, 18, 16, sky[2]); R(x + 3, 93, 12, 5, sky[2]); }
    R(0, GY, W, H - GY, '#d8b48a'); R(0, GY, W, 3, '#8bbf6a'); for (let i = 0; i < 12; i++) R(((i * 31 - d) % 372 + 372) % 372 - 20, 142 + (i % 3) * 5, 6, 2, '#b8936c');
    S.obs.forEach(o => {
      if (o.k === 'book') { ['#e0564f', '#4f86c6', '#f2b134'].forEach((c, i) => { R(o.x, o.y + i * 4, o.w, 4, c); R(o.x + 2, o.y + i * 4 + 1, o.w - 4, 1, '#fff8'); }); }
      else if (o.k === 'pencil') { R(o.x, o.y + 7, 10, 15, '#f2b134'); R(o.x + 3, o.y + 7, 4, 15, '#ffd66b'); R(o.x + 2, o.y + 3, 6, 4, '#f3d9b1'); R(o.x + 4, o.y, 2, 3, '#2b2b3a'); }
      else { for (let i = 0; i < 9; i++) R(o.x + i * 2, o.y + 6 - i / 2, 2, i + 2, '#fffdf5'); R(o.x, o.y + 6, 18, 1, '#8aa0b8'); }
    });
    S.items.forEach(it => {
      if (it.k === 'coin') { R(it.x + 2, it.y, 4, 8, '#f6c431'); R(it.x, it.y + 2, 8, 4, '#f6c431'); R(it.x + 3, it.y + 2, 2, 4, '#fff1a8'); }
      else { R(it.x - 1, it.y - 1, 12, 12, '#fff'); txt({ magnet: 'U', shield: '♥', double: 'x2' }[it.k], it.x + 5, it.y + 8, { magnet: '#d0453c', shield: '#e86a8a', double: '#5a54c4' }[it.k], 'center', 9); }
    });
    const run = state === 'run' && !S.y && (S.t >> 3) % 2;
    if (!(S.safe && (S.safe >> 2) % 2)) sprite(g, perk, 40, GY - 15 - S.y - (run ? 1 : 0), duck && !S.y);
    if (S.shield) { g.strokeStyle = '#ff8fb0'; g.beginPath(); g.arc(48, GY - 8 - S.y, 12, 0, 7); g.stroke(); }
    const ink = phase === 2 ? '#fff' : '#213b55';
    txt('Điểm ' + score(), 8, 14, ink); txt('Xu ' + S.coins, 8, 26, ink); txt('Kỷ lục ' + Math.max(hi, score()), W - 8, 14, ink, 'right');
    const fx = [S.magnet && 'Nam châm ' + Math.ceil(S.magnet / 60), S.double && 'x2 ' + Math.ceil(S.double / 60), S.shield && 'Khiên'].filter(Boolean).join('  '); txt(fx, W / 2, 14, ink, 'center');
    if (state !== 'run') { R(40, 46, 240, 52, '#000a'); txt(state === 'over' ? 'Kết thúc: ' + score() + ' điểm, +' + S.coins + ' xu' : state === 'pause' ? 'Tạm dừng' : 'Đường đến trường', W / 2, 66, '#fff', 'center', 12); txt('Chạm / Space để ' + (state === 'pause' ? 'tiếp tục' : 'chạy'), W / 2, 84, '#ffe27a', 'center'); }
  }
  function loop(ts) {
    if (!cv.isConnected) return;
    acc += Math.min(100, ts - (last || ts)); last = ts;      // bước cố định 60 lần/giây trên mọi máy
    while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; }
    draw(); raf = requestAnimationFrame(loop);
  }
  const kd = e => { if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) { e.preventDefault(); if (e.code === 'ArrowDown') duck = true; else if (!e.repeat) jump(); } };
  const ku = e => { if (e.code === 'ArrowDown') duck = false; };
  const hide = () => { if (document.hidden && state === 'run') state = 'pause'; };
  document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); document.addEventListener('visibilitychange', hide);
  cv.onpointerdown = e => { e.preventDefault(); jump(); };
  box.querySelector('[data-k=j]').onpointerdown = e => { e.preventDefault(); jump(); };
  const db = box.querySelector('[data-k=d]'); db.onpointerdown = () => { duck = true; }; db.onpointerup = db.onpointerleave = db.onpointercancel = () => { duck = false; };
  box.querySelector('[data-k=p]').onclick = e => { e.target.blur(); pause(); };
  raf = requestAnimationFrame(loop);
  cv._debug = () => ({ state, score: score(), coins: S.coins });
  return () => { if (state === 'run' || state === 'pause') opt.end(score(), S.coins); cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', hide); };
}
window.RunnerGame = { start, chars, preview };
})();
