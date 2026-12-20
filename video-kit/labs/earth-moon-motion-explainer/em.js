// 지구와 달의 운동 — 일반 영상·쇼츠가 함께 쓰는 그림 도구 (실험실 함수 + 직접 만든 모션그래픽)
'use strict';
const C_ROT = '#ffcc3d', C_REV = '#7ae0d0', C_MOON = '#9fd0ff', C_RED = '#b8452f', C_OK = '#22c55e', C_NO = '#ef4444', C_DIR = '#ffe08a';
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (lt, a, b) => clamp((lt - a) / Math.max(1e-3, b - a), 0, 1);

// ───────── 실험실 준비 (iframe) ─────────
let POL = [260, 60], ZODN = [], T2ANS = {};
async function prepEmLab() {
  await prepLab();
  L(`visible=function(){return true}; afterView=function(){}; kick=function(){}; fitCheck=function(){}; fitNow=function(){}; 'ok'`);
  ZODN = L('ZOD'); T2ANS = L('T2ANS');
  POL = L(`(()=>{ const P=viewOf(0,37.5,520,340,120); const [al,az]=altaz(2.53,89.26,lstAt(20)); return P(al,az); })()`);
}
// 실험실 캔버스 함수가 setTransform(1,…)으로 초기화해도 2배로 그리게 한다
function hiCtx(c) { if (c._hi) return c; const st = CanvasRenderingContext2D.prototype.setTransform; c.setTransform = function (a, b, cc, d, e, f) { return st.call(this, a * 2, b * 2, cc * 2, d * 2, e * 2, f * 2); }; c._hi = true; c.setTransform(1, 0, 0, 1, 0, 0); return c; }
// 실험실 SVG 문자열 → 이미지 (애니메이션 태그는 빼고)
const stripAnim = s => s.replace(/<animate(Motion|Transform)?\b[^>]*?(\/>|>\s*<\/animate(Motion|Transform)?>)/g, '');
function labSvg(key, code, w, h) { return keyedSvg(key, () => stripAnim(L(code)), w * 2, h * 2); }

// 밤하늘 (renderSky) — 실험실 좌표 w×h 를 2배 해상도 오프스크린에
const SKYC = {};
function skyCanvas(id, dir, h, o = {}, w = 520, hh = 340) {
  let cv = SKYC[id]; if (!cv) { cv = SKYC[id] = document.createElement('canvas'); cv.width = w * 2; cv.height = hh * 2; hiCtx(cv.getContext('2d')); }
  const proxy = { width: w, height: hh, getContext: () => cv.getContext('2d') };
  LW.renderSky(proxy, dir, h, o); return cv;
}

// ───────── 직접 그리는 천체 ─────────
function moonAt(x, y, r, phi, lit = '#f4efd8', dark = '#2b3150', ring = false) {
  phi = ((phi % 360) + 360) % 360;
  C.save(); C.beginPath(); C.arc(x, y, r, 0, 7); C.fillStyle = dark; C.fill();
  if (ring) { C.strokeStyle = '#5a6390'; C.lineWidth = 2; C.setLineDash([5, 5]); C.stroke(); C.setLineDash([]); }
  if (phi > 1 && phi < 359) {
    C.clip(); const k = Math.cos(phi * Math.PI / 180), wax = phi <= 180, rx = Math.abs(k) * r;
    C.fillStyle = lit; if (wax) C.fillRect(x, y - r, r + 1, 2 * r); else C.fillRect(x - r - 1, y - r, r + 1, 2 * r);
    C.beginPath(); C.ellipse(x, y, Math.max(.01, rx), r, 0, 0, 7); C.fillStyle = k > 0 ? dark : lit; C.fill();
  }
  C.restore();
}
function earthAt(x, y, r, rot = 0, sunDir = 'L') {
  C.save(); C.translate(x, y); C.rotate(rot);
  C.beginPath(); C.arc(0, 0, r, 0, 7); C.fillStyle = '#2f7de1'; C.fill();
  C.fillStyle = '#3fae5a'; C.beginPath(); C.ellipse(-r * .3, -r * .35, r * .35, r * .22, .4, 0, 7); C.fill(); C.beginPath(); C.ellipse(r * .35, r * .3, r * .28, r * .2, -.3, 0, 7); C.fill();
  C.restore();
  if (sunDir) { C.save(); C.beginPath(); C.arc(x, y, r, sunDir === 'L' ? -Math.PI / 2 : Math.PI / 2, sunDir === 'L' ? Math.PI / 2 : Math.PI * 1.5); C.closePath(); C.fillStyle = 'rgba(0,0,0,.55)'; C.fill(); C.restore(); }
}
function sunAt(x, y, r, t = 0) {
  const k = 1 + .015 * Math.sin(t * 2.5);
  const g = C.createRadialGradient(x, y, 0, x, y, r * 1.6 * k); g.addColorStop(0, 'rgba(255,204,61,.45)'); g.addColorStop(1, 'rgba(255,204,61,0)'); C.fillStyle = g; C.beginPath(); C.arc(x, y, r * 1.6 * k, 0, 7); C.fill();
  const g2 = C.createRadialGradient(x - r * .2, y - r * .2, 0, x, y, r); g2.addColorStop(0, '#fff6c2'); g2.addColorStop(.6, '#ffcc3d'); g2.addColorStop(1, '#ff9a24'); C.fillStyle = g2; C.beginPath(); C.arc(x, y, r, 0, 7); C.fill();
}

// ───────── 배경 ─────────
const BGS = Array.from({ length: 160 }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 997) / 997, ((i * 31) % 100) / 100, i]);
function starBg(t, w = W, h = H, glow = true) {
  const g = C.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#081233'); g.addColorStop(1, '#0d1a40'); C.fillStyle = g; C.fillRect(0, 0, w, h);
  if (glow) {
    const r = C.createRadialGradient(w * .85, -h * .08, 40, w * .85, -h * .08, w * .6); r.addColorStop(0, 'rgba(70,140,255,.26)'); r.addColorStop(1, 'rgba(70,140,255,0)'); C.fillStyle = r; C.fillRect(0, 0, w, h);
    const r2 = C.createRadialGradient(-w * .05, h * 1.05, 40, -w * .05, h * 1.05, w * .55); r2.addColorStop(0, 'rgba(200,210,240,.18)'); r2.addColorStop(1, 'rgba(200,210,240,0)'); C.fillStyle = r2; C.fillRect(0, 0, w, h);
  }
  for (const [x, y, m, ph] of BGS) { const a = .25 + .45 * m * (.6 + .4 * Math.sin(t * (1 + m * 2) + ph)); C.globalAlpha = a; C.fillStyle = m > .85 ? '#fff6d8' : '#dfe6ff'; const s = m > .9 ? 2.6 : 1.5; C.fillRect(((x * w + t * 6 * m) % w), y * h, s, s); }
  C.globalAlpha = 1;
}
function spacePanel(x, y, w, h, light = false) {
  C.save(); C.shadowColor = 'rgba(0,0,0,.55)'; C.shadowBlur = 30; rr(x - 6, y - 6, w + 12, h + 12, 30); C.fillStyle = '#05071a'; C.fill(); C.restore();
  rr(x, y, w, h, 24); C.fillStyle = light === true ? '#f6f7fd' : light || '#071530'; C.fill(); C.strokeStyle = light === true ? '#cdd3ee' : '#2b4a7a'; C.lineWidth = 2; C.stroke();
}
