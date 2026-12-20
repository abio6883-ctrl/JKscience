// 태양의 활동 — 일반 영상·쇼츠가 함께 쓰는 그림 도구 (실험실 함수 + 직접 만든 모션그래픽)
'use strict';
const C_SUN = '#ffcc3d', C_SURF = '#ffcc3d', C_ATM = '#ff4d6d', C_CHR = '#ff2d55', C_WIND = '#ffd27a', C_AUR = '#5cff9d', C_OK = '#22c55e', C_NO = '#ef4444', C_GA = '#4b5cf0', C_NA = '#e8590c';
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (lt, a, b) => clamp((lt - a) / Math.max(1e-3, b - a), 0, 1);

// ───────── 실험실 준비 (iframe) ─────────
async function prepSunLab() {
  await prepLab();
  L(`visible=function(){return true}; afterView=function(){}; kick=function(){}; 'ok'`);
  // 안전 점검 체크
  L(`document.querySelectorAll('.t1s').forEach(c=>c.checked=true); 'ok'`);
  window.LG = { EFF: L('EFF'), SSN: L('SSN'), SPOTS: L('SPOTS') };
  // 실험실 캔버스 t1cv를 2배 해상도로
  const cv = LW.document.getElementById('t1cv'); cv.width = 1040; cv.height = 640; hiCtx(cv.getContext('2d'));
  await sunImg(); await sunImg(true);
}
// 실험실 캔버스 함수가 setTransform(1,…)으로 초기화해도 2배로 그리게 한다
function hiCtx(c) { if (c._hi) return c; const st = CanvasRenderingContext2D.prototype.setTransform; c.setTransform = function (a, b, cc, d, e, f) { return st.call(this, a * 2, b * 2, cc * 2, d * 2, e * 2, f * 2); }; c._hi = true; c.setTransform(1, 0, 0, 1, 0, 0); return c; }
// 실험실 SVG 문자열 → 이미지 (애니메이션 태그는 빼고)
const stripAnim = s => s.replace(/<animate(Motion|Transform)?\b[^>]*?(\/>|>\s*<\/animate(Motion|Transform)?>)/g, '');
function labSvg(key, code, w, h) { return keyedSvg(key, () => stripAnim(L(code)), w * 2, h * 2); }
// 태양 원판 하나 (sunDisk, 반지름 100 기준, 둘레 1.5배 여백)
function sunImg(spots = false, corona = 0) {
  const key = 'sun|' + spots + '|' + corona;
  return keyedSvg(key, () => `<svg viewBox="-150 -150 300 300">${stripAnim(LW.sunDisk(0, 0, 100, { spots: spots ? (spots === true ? LG.SPOTS : spots) : [], corona: corona || undefined }))}</svg>`, 600, 600);
}
async function sunAt(x, y, R, t = 0, spots = false, corona = 0) { const img = await sunImg(spots, corona), k = 1 + .012 * Math.sin(t * 2.5); C.drawImage(img, x - R * 1.5 * k, y - R * 1.5 * k, R * 3 * k, R * 3 * k); }

// 태양 활동 캔버스(drawActivity) — 2배 해상도 오프스크린
const ACV = {};
function activityCanvas(id, Lv, t, opt = {}) {
  let cv = ACV[id]; if (!cv) { cv = ACV[id] = document.createElement('canvas'); cv.width = 1040; cv.height = 640; hiCtx(cv.getContext('2d')); }
  LW.drawActivity(cv, Lv, t * 1000, opt); return cv;
}
function spotCount(Lv) { return Math.round(1 + Lv * .14); }
// 망원경·투영판 (drawT1) — 상태를 넣고 실험실 캔버스를 그대로 가져온다
function t1Canvas(st) {
  L(`T1.set=${!!st.set};T1.board=${!!st.board};T1.day=${st.day || 1};T1.marks=${JSON.stringify(st.marks || [])};$('t1x').value=${st.x ?? 0};$('t1y').value=${st.y ?? 0};$('t1f').value=${st.f ?? 58};$('t1ov').checked=${!!st.ov};
     document.querySelectorAll('.t1s').forEach(c=>c.checked=${st.safe !== false}); drawT1(); 'ok'`);
  return LW.document.getElementById('t1cv');
}
const t1spots = d => L(`t1spots(${d})`);

// 쌀알 무늬 (실험실 granTask와 같은 모양, 시간으로 결정되게)
const GRC = (() => { let s = 777; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const a = []; for (let i = 0; i < 90; i++) a.push({ x: R() * 360, y: R() * 360, ph: R() * 6, life: 3 + R() * 4, s: 18 + R() * 14, j: R() }); return a; })();
function granulation(x, y, w, h, t) {
  C.save(); C.beginPath(); C.rect(x, y, w, h); C.clip(); C.fillStyle = '#7a2a0a'; C.fillRect(x, y, w, h); const s = w / 360;
  for (const g of GRC) { const age = ((t * .8 + g.ph * g.life / 6) % g.life), k = Math.sin(Math.PI * age / g.life), r = g.s * (.6 + .4 * k) * s;
    const cyc = Math.floor((t * .8 + g.ph * g.life / 6) / g.life), gx = x + ((g.x + cyc * 137 * g.j) % 360) * s, gy = y + ((g.y + cyc * 89 * g.j) % 360) * (h / 360);
    const gr = C.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, `rgba(255,236,150,${.95 * k})`); gr.addColorStop(.75, `rgba(255,160,50,${.8 * k})`); gr.addColorStop(1, 'rgba(255,120,30,0)'); C.fillStyle = gr; C.beginPath(); C.arc(gx, gy, r, 0, 7); C.fill(); }
  C.restore();
}

// ───────── 배경: 별 + 금빛·보랏빛 번짐 ─────────
const BGS = (() => { let s = 12345; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const a = []; for (let i = 0; i < 220; i++) a.push([R(), R(), R(), R() * 6.28]); return a; })();
function starBg(t, w = W, h = H, glow = true) {
  const g = C.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b1033'); g.addColorStop(1, '#1a1240'); C.fillStyle = g; C.fillRect(0, 0, w, h);
  if (glow) {
    const r = C.createRadialGradient(w * .85, -h * .08, 40, w * .85, -h * .08, w * .6); r.addColorStop(0, 'rgba(255,150,50,.28)'); r.addColorStop(1, 'rgba(255,150,50,0)'); C.fillStyle = r; C.fillRect(0, 0, w, h);
    const r2 = C.createRadialGradient(-w * .05, h * 1.05, 40, -w * .05, h * 1.05, w * .55); r2.addColorStop(0, 'rgba(160,60,200,.28)'); r2.addColorStop(1, 'rgba(160,60,200,0)'); C.fillStyle = r2; C.fillRect(0, 0, w, h);
  }
  for (const [x, y, m, ph] of BGS) { const a = .25 + .45 * m * (.6 + .4 * Math.sin(t * (1 + m * 2) + ph)); C.globalAlpha = a; C.fillStyle = m > .85 ? '#fff6d8' : '#dfe6ff'; const s = m > .9 ? 2.6 : 1.5; C.fillRect(((x * w + t * 6 * m) % w), y * h, s, s); }
  C.globalAlpha = 1;
}
function spacePanel(x, y, w, h, light = false) {
  C.save(); C.shadowColor = 'rgba(0,0,0,.55)'; C.shadowBlur = 30; rr(x - 6, y - 6, w + 12, h + 12, 30); C.fillStyle = '#05071a'; C.fill(); C.restore();
  rr(x, y, w, h, 24); C.fillStyle = light ? '#f6f7fd' : '#1a0b24'; C.fill(); C.strokeStyle = light ? '#cdd3ee' : '#4a2a5a'; C.lineWidth = 2; C.stroke();
}
// 태양풍 입자 (x1,y1 → x2,y2 방향 흐름)
function windDots(x1, y1, x2, y2, spread, t, n = 40, speed = .5, col = C_WIND) {
  for (let i = 0; i < n; i++) { const k = ((t * speed * (.7 + (i * 37 % 10) / 20) + i / n) % 1), off = (((i * 53) % 100) / 50 - 1) * spread * (1 - k * .4);
    const dx = x2 - x1, dy = y2 - y1, L0 = Math.hypot(dx, dy), nx = -dy / L0, ny = dx / L0;
    C.globalAlpha = .3 + .6 * (1 - k); C.fillStyle = col; C.fillRect(x1 + dx * k + nx * off - 2, y1 + dy * k + ny * off - 2, 5, 4); }
  C.globalAlpha = 1;
}
function earthAt(x, y, R, aur = 0, t = 0) {
  C.fillStyle = '#2f7de1'; C.beginPath(); C.arc(x, y, R, 0, 7); C.fill(); C.fillStyle = '#3fae5a'; C.beginPath(); C.ellipse(x - R * .25, y - R * .1, R * .35, R * .26, 0, 0, 7); C.fill(); C.beginPath(); C.ellipse(x + R * .35, y + R * .3, R * .24, R * .17, 0, 0, 7); C.fill();
  C.fillStyle = '#fff'; C.beginPath(); C.ellipse(x, y - R * .9, R * .4, R * .12, 0, 0, 7); C.fill();
  if (aur > 0) { const al = .45 + .4 * Math.abs(Math.sin(t * 3)); C.strokeStyle = `rgba(92,255,157,${al})`; C.lineWidth = 3 + aur * 8; C.beginPath(); C.ellipse(x, y - R * .82 + aur * R * .12, R * (.3 + aur * .5), R * (.08 + aur * .08), 0, 0, 7); C.stroke(); }
}
