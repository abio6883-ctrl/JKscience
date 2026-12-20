// 태양계 구성 천체 — 일반 영상·쇼츠가 함께 쓰는 그림 도구 (실험실 함수 + 직접 만든 모션그래픽)
'use strict';
const C_SUN = '#ffcc3d', C_TER = '#4b8bf0', C_JOV = '#f08a24', C_OK = '#22c55e', C_NO = '#ef4444', C_TAIL = '#cdeeff';
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (lt, a, b) => clamp((lt - a) / Math.max(1e-3, b - a), 0, 1);
const PLN = ['수성', '금성', '지구', '화성', '목성', '토성', '천왕성', '해왕성'];
let PLCOL = {};

// ───────── 실험실 준비 (iframe) ─────────
async function prepSolarLab() {
  await prepLab();
  L(`visible=function(){return true}; afterView=function(){}; 'ok'`);
  PLCOL = L('PLC');
  window.LG = { PDATA: L('PDATA'), ORB: L('ORB'), TG: L('TG'), C5T: L('C5T') };
  // 행성 그림 미리 만들기
  for (const n of PLN) { await planetImg(n); await planetImg(n, { ring: 1 }); }
  await planetImg('화성', { cap: .15 }); await planetImg('화성', { cap: 1 }); await sunImg();
}
// 실험실 SVG 문자열 → 이미지 (애니메이션 태그와 터치 영역은 빼고 그린다)
function labSvg(key, code, w, h) {
  return keyedSvg(key, () => L(code).replace(/<animate(Motion)?\b[^>]*?(\/>|>\s*<\/animate(Motion)?>)/g, ''), w * 2, h * 2);
}
// planetG 하나를 이미지로 (반지름 50 기준, 둘레 2.4배 여백 — 토성 고리 포함)
function planetImg(n, o = {}) {
  const key = 'pl|' + n + '|' + JSON.stringify(o);
  return keyedSvg(key, () => `<svg viewBox="-120 -120 240 240">${LW.planetG(n, 0, 0, 50, o).replace(/<animate\b[^>]*?(\/>|>\s*<\/animate>)/g, '')}</svg>`, 480, 480);
}
function sunImg() { return keyedSvg('sun', () => `<svg viewBox="-120 -120 240 240">${LW.sunG(0, 0, 50).replace(/<animate\b[^>]*?(\/>|>\s*<\/animate>)/g, '')}</svg>`, 480, 480); }
async function planet(n, x, y, R, o = {}, alpha = 1) { const img = await planetImg(n, o); C.globalAlpha = alpha; C.drawImage(img, x - R * 2.4, y - R * 2.4, R * 4.8, R * 4.8); C.globalAlpha = 1; }
async function sunAt(x, y, R, t = 0) { const img = await sunImg(), k = 1 + .04 * Math.sin(t * 2.5); C.drawImage(img, x - R * 2.4 * k, y - R * 2.4 * k, R * 4.8 * k, R * 4.8 * k); }

// 울퉁불퉁 소행성 (모양이 불규칙)
function asteroid(x, y, R, rot = 0, seed = 1) {
  C.save(); C.translate(x, y); C.rotate(rot); C.beginPath();
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, rr2 = R * (.72 + .28 * Math.sin(seed * 7.1 + i * 2.3) * Math.cos(seed * 3.3 + i)); i ? C.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2 * .78) : C.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2 * .78); }
  C.closePath(); const g = C.createRadialGradient(-R * .3, -R * .3, 0, 0, 0, R * 1.1); g.addColorStop(0, '#d8c8a8'); g.addColorStop(1, '#6b5d48'); C.fillStyle = g; C.fill();
  C.fillStyle = 'rgba(60,50,40,.45)'; [[.2, -.1, .18], [-.3, .2, .14], [.1, .35, .1]].forEach(([a, b, c]) => { C.beginPath(); C.arc(a * R, b * R, c * R, 0, 7); C.fill(); });
  C.restore();
}
// 혜성 (실험실 drawCF2와 같은 기하: 태양 (170,150), 궤도 중심 (330,150), a=200, b=120)
function cometGeo(deg) {
  const E = deg * Math.PI / 180, sun = [170, 150], a = 200, b = 120, x = 330 + a * Math.cos(E), y = 150 + b * Math.sin(E);
  const dx = x - sun[0], dy = y - sun[1], r = Math.hypot(dx, dy), L0 = r < 230 ? clamp((230 - r) / 190, 0, 1) * 170 : 0;
  const vx = -a * Math.sin(E), vy = b * Math.cos(E), vl = Math.hypot(vx, vy);
  return { x, y, r, L: L0, ux: dx / r, uy: dy / r, vx: vx / vl, vy: vy / vl };
}
// fig 좌표(520×300)를 화면으로 바꿔 그린다
async function drawComet(r, deg, t, o = {}) {
  const F = (x, y) => [r.x + x * r.s, r.y + y * r.s], s = r.s;
  C.save(); rr(r.x, r.y, 520 * s, 300 * s, 16 * s); C.fillStyle = '#0b1033'; C.fill(); C.clip();
  for (let i = 0; i < 60; i++) { C.fillStyle = `rgba(255,255,255,${.25 + (i % 4) * .12})`; C.fillRect(r.x + ((i * 97) % 520) * s, r.y + ((i * 53 + i * i) % 300) * s, 2, 2); }
  const [ox, oy] = F(330, 150); C.strokeStyle = '#6a74c8'; C.lineWidth = 2.5; C.setLineDash([10, 10]); C.beginPath(); C.ellipse(ox, oy, 200 * s, 120 * s, 0, 0, 7); C.stroke(); C.setLineDash([]);
  if (o.earth) { const [sx, sy] = F(170, 150); C.strokeStyle = 'rgba(80,140,255,.6)'; C.lineWidth = 2; C.beginPath(); C.arc(sx, sy, 42 * s, 0, 7); C.stroke(); await planet('지구', sx + 42 * s * Math.cos(t * .8), sy + 42 * s * Math.sin(t * .8), 6 * s); }
  const [sx, sy] = F(170, 150); await sunAt(sx, sy, 18 * s, t);
  const g = cometGeo(deg), [x, y] = F(g.x, g.y);
  if (g.L > 2) { const px = -g.uy, py = g.ux, w = (6 + g.L * .12) * s, L1 = g.L * s; const gr = C.createLinearGradient(x, y, x + g.ux * L1, y + g.uy * L1); gr.addColorStop(0, 'rgba(205,238,255,.95)'); gr.addColorStop(1, 'rgba(205,238,255,0)');
    C.fillStyle = gr; C.beginPath(); C.moveTo(x + px * 4 * s, y + py * 4 * s); C.lineTo(x + g.ux * L1 + px * w, y + g.uy * L1 + py * w); C.lineTo(x + g.ux * L1 - px * w, y + g.uy * L1 - py * w); C.lineTo(x - px * 4 * s, y - py * 4 * s); C.fill(); }
  const hg = C.createRadialGradient(x, y, 0, x, y, (10 + g.L * .06) * s); hg.addColorStop(0, '#ffffff'); hg.addColorStop(.4, 'rgba(191,230,255,.8)'); hg.addColorStop(1, 'rgba(191,230,255,0)'); C.fillStyle = hg; C.beginPath(); C.arc(x, y, (10 + g.L * .06) * s, 0, 7); C.fill();
  if (o.vel !== false) arrow(x, y, x + g.vx * 46 * s, y + g.vy * 46 * s, C_SUN, 5);
  if (o.tailArrow && g.L > 20) arrow(x + g.ux * 20 * s, y + g.uy * 20 * s, x + g.ux * (g.L * .8) * s, y + g.uy * (g.L * .8) * s, '#fde047', 6);
  C.restore();
  return { x, y, g };
}

// ───────── 배경: 반짝이는 별 + 금빛 번짐 ─────────
const BGS = (() => { let s = 12345; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const a = []; for (let i = 0; i < 260; i++) a.push([R(), R(), R(), R() * 6.28]); return a; })();
function starBg(t, w = W, h = H, glow = true) {
  const g = C.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b1033'); g.addColorStop(1, '#141a4d'); C.fillStyle = g; C.fillRect(0, 0, w, h);
  if (glow) {
    const r = C.createRadialGradient(w * .85, -h * .08, 40, w * .85, -h * .08, w * .6); r.addColorStop(0, 'rgba(255,190,70,.22)'); r.addColorStop(1, 'rgba(255,190,70,0)'); C.fillStyle = r; C.fillRect(0, 0, w, h);
    const r2 = C.createRadialGradient(-w * .05, h * 1.05, 40, -w * .05, h * 1.05, w * .55); r2.addColorStop(0, 'rgba(90,70,220,.3)'); r2.addColorStop(1, 'rgba(90,70,220,0)'); C.fillStyle = r2; C.fillRect(0, 0, w, h);
  }
  for (const [x, y, m, ph] of BGS) { const a = .25 + .45 * m * (.6 + .4 * Math.sin(t * (1 + m * 2) + ph)); C.globalAlpha = a; C.fillStyle = m > .85 ? '#fff6d8' : '#dfe6ff'; const s = m > .9 ? 2.6 : 1.5; C.fillRect(((x * w + t * 6 * m) % w), y * h, s, s); }
  C.globalAlpha = 1;
}
function spacePanel(x, y, w, h, light = false) {
  C.save(); C.shadowColor = 'rgba(0,0,0,.55)'; C.shadowBlur = 30; rr(x - 6, y - 6, w + 12, h + 12, 30); C.fillStyle = '#05071a'; C.fill(); C.restore();
  rr(x, y, w, h, 24); C.fillStyle = light ? '#f6f7fd' : '#070a24'; C.fill(); C.strokeStyle = light ? '#cdd3ee' : '#2c3474'; C.lineWidth = 2; C.stroke();
}
// 태양계 궤도 그림 (위에서 비스듬히) — 실험실 ORB 데이터 사용
async function orbitSystem(cx, cy, sc, t, o = {}) {
  const ORB = LG.ORB, tilt = o.tilt || .42;
  C.lineWidth = 2; for (const ob of ORB) { C.strokeStyle = 'rgba(110,120,210,.55)'; C.beginPath(); C.ellipse(cx, cy, ob[1] * sc, ob[1] * tilt * sc, 0, 0, 7); C.stroke(); }
  if (o.belt !== false) for (let i = 0; i < 90; i++) { const a = i * .9 + Math.sin(i) * .3 + t * .03, rr2 = (118 + (i * 7 % 14)) * sc; C.fillStyle = 'rgba(185,166,138,.85)'; C.fillRect(cx + rr2 * Math.cos(a) - 1.5, cy + rr2 * tilt * Math.sin(a) - 1.5, 3, 3); }
  const pts = {};
  const items = ORB.map((ob, i) => { const a = -((t * (o.speed || 1)) / ob[3]) * 6.283 + i * 2.1; return [ob, a, Math.sin(a)]; });
  items.sort((p, q) => p[2] - q[2]);
  let sunDrawn = false;
  for (const [ob, a, sa] of items) {
    if (!sunDrawn && sa > 0) { await sunAt(cx, cy, 22 * sc, t); sunDrawn = true; }
    const x = cx + ob[1] * sc * Math.cos(a), y = cy + ob[1] * tilt * sc * sa; pts[ob[0]] = [x, y];
    await planet(ob[0], x, y, ob[4] * sc * (o.pscale || 1), {}, o.dim && o.dim !== ob[0] ? .35 : 1);
  }
  if (!sunDrawn) await sunAt(cx, cy, 22 * sc, t);
  return pts;
}
// 탐사선 그리기
function lander(x, y, s = 1, flame = false, t = 0) {
  C.save(); C.translate(x, y); C.scale(s, s); C.fillStyle = '#dfe6ff'; C.fillRect(-16, -14, 32, 22); C.fillStyle = '#ffcc3d'; C.fillRect(-10, -22, 20, 8);
  C.strokeStyle = '#dfe6ff'; C.lineWidth = 3; C.beginPath(); C.moveTo(-14, 8); C.lineTo(-22, 22); C.moveTo(14, 8); C.lineTo(22, 22); C.stroke();
  C.fillStyle = '#4b5cf0'; C.fillRect(-30, -10, 12, 6); C.fillRect(18, -10, 12, 6);
  if (flame) { C.fillStyle = 'rgba(255,140,60,.9)'; C.beginPath(); C.moveTo(-6, 8); C.lineTo(0, 26 + 8 * Math.abs(Math.sin(t * 30))); C.lineTo(6, 8); C.fill(); }
  C.restore();
}
// 착륙 장면 (실험실 drawT4 방식을 영상용으로): p 0→1 하강 진행
function landScene(x, y, w, h, n, p, t) {
  const gas = PLN.indexOf(n) >= 4; C.save(); rr(x, y, w, h, 18); C.clip();
  const g = C.createLinearGradient(0, y, 0, y + h); if (gas) { g.addColorStop(0, '#0b1033'); g.addColorStop(.25, PLCOL[n]); g.addColorStop(1, '#2a1a10'); } else { g.addColorStop(0, '#050822'); g.addColorStop(1, '#1b2160'); }
  C.fillStyle = g; C.fillRect(x, y, w, h);
  if (gas) { const drift = p * h * .5; for (let i = 0; i < 9; i++) { C.fillStyle = `rgba(255,255,255,${.07 + .04 * (i % 3)})`; const yy = y + ((i * h / 8 - drift) % (h + 40) + h + 40) % (h + 40) - 20 + Math.sin(t * 1.5 + i) * 6; C.fillRect(x, yy, w, h * .045); } }
  else { const gy = y + h * .8; C.fillStyle = n === '화성' ? '#b4472f' : '#7d7975'; C.beginPath(); C.moveTo(x, gy); for (let xx = 0; xx <= w; xx += 20) C.lineTo(x + xx, gy - 10 * Math.sin(xx * .03)); C.lineTo(x + w, y + h); C.lineTo(x, y + h); C.fill();
    C.fillStyle = 'rgba(0,0,0,.25)'; [[.15, .9, .07], [.6, .93, .05], [.85, .88, .06]].forEach(k => { C.beginPath(); C.ellipse(x + k[0] * w, y + k[1] * h, k[2] * w, k[2] * w * .3, 0, 0, 7); C.fill(); }); }
  const sc = Math.min(w, h) / 220; let ly, shake = 0;
  if (gas) { ly = y + 50 * sc + p * (h + 80 * sc); if (p > .45) shake = Math.sin(t * 40) * 3; }
  else { const land = y + h * .8 - 24 * sc; ly = lerp(y + 50 * sc, land, ease(Math.min(1, p * 1.15))); }
  lander(x + w / 2 + shake, ly, sc, p > 0 && (gas || p < .87), t);
  C.restore();
}
