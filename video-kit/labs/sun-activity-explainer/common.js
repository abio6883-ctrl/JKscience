// 일반 영상·쇼츠 스튜디오가 함께 쓰는 도구 (그리기, 나침반, 소리, 자막, 내보내기)
'use strict';
const FONT = '"Noto Sans KR","Malgun Gothic","맑은 고딕",sans-serif';
const EMO = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const MONO = 'Consolas, "Noto Sans KR", monospace';
const C_Y = '#fde047';
const log = m => { const e = document.getElementById('log'); if (e) e.textContent = m; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = x => { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); };
const back = x => { x = clamp(x, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const angW = d => ((d % 360) + 540) % 360 - 180;
let LW = null; const L = code => LW.eval(code);
let C = null; function setCtx(c) { C = c; }

// ───────── 그리기 도우미 ─────────
function rr(x, y, w, h, r) { C.beginPath(); C.roundRect(x, y, w, h, r); }
function txt(s, x, y, size, color = '#fff', weight = 900, align = 'left', font = FONT) { C.font = `${weight} ${size}px ${font}`; C.fillStyle = color; C.textAlign = align; C.textBaseline = 'alphabetic'; C.fillText(s, x, y); }
function stroked(s, x, y, size, color, align = 'left', sw = 12) { C.font = `900 ${size}px ${FONT}`; C.textAlign = align; C.textBaseline = 'alphabetic'; C.lineJoin = 'round'; if (sw) { C.lineWidth = sw; C.strokeStyle = '#0b1020'; C.strokeText(s, x, y); } C.fillStyle = color; C.fillText(s, x, y); }
function emo(s, x, y, size) { C.font = `${size}px ${EMO}`; C.textAlign = 'center'; C.textBaseline = 'alphabetic'; C.fillStyle = '#fff'; C.fillText(s, x, y); }
function pop(lt, at, dur = .5) { return back((lt - at) / dur); }
function popAt(a, cx, cy, fn) { if (a <= 0) return; C.save(); C.globalAlpha = clamp(a, 0, 1); C.translate(cx, cy); const s = clamp(a, 0, 1.15); C.scale(s, s); fn(); C.restore(); }
function wrap(s, maxW) {
  const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (C.measureText(n).width > maxW && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur); return lines;
}
function panel(x, y, w, h, fill = 'rgba(16,20,52,.92)', stroke = '#2c3166') { rr(x, y, w, h, 24); C.fillStyle = fill; C.fill(); C.strokeStyle = stroke; C.lineWidth = 2; C.stroke(); }
function whitePanel(x, y, w, h) { C.save(); C.shadowColor = 'rgba(0,0,0,.5)'; C.shadowBlur = 30; rr(x - 8, y - 8, w + 16, h + 16, 30); C.fillStyle = '#0a0d24'; C.fill(); C.restore(); rr(x, y, w, h, 24); C.fillStyle = '#fffdf7'; C.fill(); }
function arrow(x1, y1, x2, y2, col, w = 8) { const a = Math.atan2(y2 - y1, x2 - x1), h = w * 3; C.strokeStyle = col; C.lineWidth = w; C.lineCap = 'round'; C.beginPath(); C.moveTo(x1, y1); C.lineTo(x2 - Math.cos(a) * h * .8, y2 - Math.sin(a) * h * .8); C.stroke(); C.fillStyle = col; C.beginPath(); C.moveTo(x2, y2); C.lineTo(x2 - Math.cos(a) * h - Math.sin(a) * h * .6, y2 - Math.sin(a) * h + Math.cos(a) * h * .6); C.lineTo(x2 - Math.cos(a) * h + Math.sin(a) * h * .6, y2 - Math.sin(a) * h - Math.cos(a) * h * .6); C.fill(); }
function hand(x, y, size = 64) { C.save(); C.font = `${size}px ${EMO}`; C.textAlign = 'left'; C.textBaseline = 'alphabetic'; C.shadowColor = 'rgba(0,0,0,.6)'; C.shadowBlur = 10; C.fillText('👆', x - size * .28, y + size * .9); C.restore(); }

// 자막 나누기
function splitChunks(s, max = 44) {
  const parts = s.replace(/(\d)\.(\d)/g, '$1․$2').match(/[^.!?…]+[.!?…]?/g).map(x => x.trim().replace(/․/g, '.')).filter(Boolean);
  const out = [];
  for (const p of parts) {
    if (p.length <= max) { out.push(p); continue; }
    const segs = p.split(/(?<=,)\s/); let cur = '';
    for (const sg of segs) { if ((cur + ' ' + sg).trim().length <= max) cur = (cur + ' ' + sg).trim(); else { if (cur) out.push(cur); cur = sg; } }
    if (cur) out.push(cur);
  }
  const res = [];
  for (const c of out) { if (res.length && (res[res.length - 1].length + c.length) <= 30) res[res.length - 1] += ' ' + c; else res.push(c); }
  return res;
}
function chunkAt(chunks, lt, vd) {
  const tot = chunks.reduce((a, c) => a + c.length, 0); let acc = 0;
  for (const c of chunks) { const end = (acc + c.length) / tot * vd; if (lt <= end) return c; acc += c.length; }
  return chunks[chunks.length - 1];
}

// ───────── 나침반 (실험실 compassG와 같은 모양을 캔버스로) ─────────
function compass(x, y, r, deg) {
  const big = r >= 40;
  C.save(); C.translate(x, y);
  C.beginPath(); C.arc(r * .05, r * .08, r + 2, 0, 7); C.fillStyle = 'rgba(0,0,0,.08)'; C.fill();
  C.beginPath(); C.arc(0, 0, r, 0, 7); C.fillStyle = '#fff'; C.fill(); C.lineWidth = Math.max(1.5, r * .09); C.strokeStyle = '#9aa6bb'; C.stroke();
  C.beginPath(); C.arc(0, 0, r * .87, 0, 7); C.fillStyle = '#f8fafc'; C.fill();
  C.strokeStyle = '#c3cad8';
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r0 = r * .87, r1 = k % 2 ? r * .74 : r * .68; C.lineWidth = Math.max(1, r * (k % 2 ? .045 : .07)); C.beginPath(); C.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); C.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1); C.stroke(); }
  C.rotate(deg * Math.PI / 180);
  const L0 = r * .8, wd = r * .21;
  C.beginPath(); C.moveTo(0, -L0); C.lineTo(wd, 0); C.lineTo(-wd, 0); C.closePath(); C.fillStyle = '#e03131'; C.fill();
  C.beginPath(); C.moveTo(0, L0); C.lineTo(wd, 0); C.lineTo(-wd, 0); C.closePath(); C.fillStyle = '#2f6fdb'; C.fill();
  if (big) { C.font = `900 ${Math.round(r * .3)}px ${FONT}`; C.fillStyle = '#fff'; C.textAlign = 'center'; C.textBaseline = 'alphabetic'; C.fillText('N', 0, -r * .36); }
  C.beginPath(); C.arc(0, 0, Math.max(2.5, r * .1), 0, 7); C.fillStyle = '#495057'; C.fill();
  C.restore();
}
function mkBoard() { return { st: { src: 'coil', on: false, dir: 1, lv: 4, earth: true }, comps: [], ns: [], r: 30, map: false }; }
function boardTarget(B, p) { return LW.degAt(B.st, p[0], p[1]); }
function spring(ns, tg, dt) {
  if (tg == null) return;
  const n = 4, h = dt / n;
  for (let k = 0; k < n; k++) { const d = angW(tg - ns.th); ns.w += (d * 55 - ns.w * 6.2) * h; ns.th += ns.w * h; }
}
function boardStep(B, dt) { B.comps.forEach((p, i) => spring(B.ns[i], boardTarget(B, p), dt)); }
function settle(B) { B.comps.forEach((p, i) => { const d = boardTarget(B, p); B.ns[i] = { th: d == null ? 0 : d, w: 0 }; }); }
function setMap(B) {
  const pts = [];
  for (let y = 44; y <= 416; y += 31) for (let x = 44; x <= 416; x += 31) {
    if (Math.abs(x - 230) < 30 && Math.abs(y - 230) < 108) continue;
    if (Math.hypot(x - 40, y - 40) < 34 || Math.hypot(x - 420, y - 420) < 34 || Math.hypot(x - 418, y - 64) < 40) continue;
    pts.push([x, y]);
  }
  pts.sort((a, b) => Math.hypot(a[0] - 230, a[1] - 230) - Math.hypot(b[0] - 230, b[1] - 230));
  B.comps = pts; B.r = 12.5; settle(B);
}

// ───────── 겹쳐 그리기 (손가락 · 말풍선 · 점선 · 원) ─────────
const OVS = { callSize: 34, callH: 62, tapScale: 1, topLimit: 104 };
function drawOverlays(t) {
  for (const o of OV) {
    const lt = t - o.t0; if (lt < 0 || lt > o.d) continue; const k = lt / o.d;
    if (o.type === 'tap') {
      const s = OVS.tapScale, r = (20 + 60 * ease(k)) * s; C.strokeStyle = `rgba(253,224,71,${1 - k})`; C.lineWidth = 6 * s; C.beginPath(); C.arc(o.x, o.y, r, 0, 7); C.stroke();
      hand(o.x + 10 * s, o.y + (14 - 8 * Math.sin(Math.min(1, k * 2) * Math.PI)) * s, 64 * s);
    } else if (o.type === 'call') {
      const a = Math.min(back(lt / .35), lt > o.d - .3 ? (o.d - lt) / .3 : 1), fs = OVS.callSize, h = OVS.callH;
      C.font = `900 ${fs}px ${FONT}`; const w = C.measureText(o.text).width + fs * 1.3;
      let x = clamp(o.x - w / 2, 20, W - w - 20 - (OVS.rightPad || 0)), y = o.y - h - 30;
      if (y < OVS.topLimit) y = o.y + 34;
      C.save(); C.globalAlpha = clamp(a, 0, 1); C.translate(x + w / 2, y + h / 2); C.scale(clamp(a, 0, 1.2), clamp(a, 0, 1.2)); C.translate(-(x + w / 2), -(y + h / 2));
      C.shadowColor = 'rgba(0,0,0,.45)'; C.shadowBlur = 16; rr(x, y, w, h, 18); C.fillStyle = o.color; C.fill(); C.shadowBlur = 0;
      C.beginPath(); const tx = clamp(o.x, x + 24, x + w - 24); if (y < o.y) { C.moveTo(tx - 14, y + h - 1); C.lineTo(tx + 14, y + h - 1); C.lineTo(tx, y + h + 20); } else { C.moveTo(tx - 14, y + 1); C.lineTo(tx + 14, y + 1); C.lineTo(tx, y - 20); } C.fill();
      txt(o.text, x + w / 2, y + h * .7, fs, '#0b1020', 900, 'center');
      C.restore();
    } else if (o.type === 'spot') {
      const a = Math.min(ease(lt / .4), lt > o.d - .4 ? (o.d - lt) / .4 : 1); const [x, y, w, h] = o.rect;
      C.save(); C.globalAlpha = a; C.strokeStyle = '#fde047'; C.lineWidth = 6; C.setLineDash([18, 10]); C.lineDashOffset = -lt * 60; rr(x - 8, y - 8, w + 16, h + 16, 26); C.stroke(); C.restore(); C.setLineDash([]);
    } else if (o.type === 'ring') {
      const a = Math.min(back(lt / .4), lt > o.d - .3 ? (o.d - lt) / .3 : 1);
      C.save(); C.globalAlpha = clamp(a, 0, 1); C.strokeStyle = '#12b886'; C.lineWidth = 8; C.beginPath(); C.arc(o.x, o.y, o.rr * clamp(a, 0, 1.2), 0, 7); C.stroke();
      C.strokeStyle = 'rgba(18,184,134,.4)'; C.lineWidth = 4; C.beginPath(); C.arc(o.x, o.y, o.rr * (1.15 + .1 * Math.sin(lt * 8)), 0, 7); C.stroke(); C.restore();
    } else if (o.type === 'big') { const a = back(lt / .5); popAt(a, o.x, o.y + Math.sin(lt * 3) * 12, () => emo(o.s, 0, 0, 200)); }
  }
}

// ───────── SVG 이미지 ─────────
const SVGC = new Map();
async function svgImg(markup, w, h) {
  if (SVGC.has(markup)) return SVGC.get(markup);
  let m = markup.replace(/^<svg /, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Noto Sans KR, Malgun Gothic, sans-serif" `);
  const url = URL.createObjectURL(new Blob([m], { type: 'image/svg+xml' }));
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  URL.revokeObjectURL(url);
  if (SVGC.size > 80) SVGC.delete(SVGC.keys().next().value);
  SVGC.set(markup, img); return img;
}
const KEYC = new Map();
async function keyedSvg(key, make, w, h) { let m = KEYC.get(key); if (!m) { m = make(); KEYC.set(key, m); } return svgImg(m, w, h); }

// 실험실 iframe 준비
async function prepLab() {
  const fr = document.getElementById('lab');
  await new Promise(r => { if (fr.contentWindow && fr.contentWindow.document.readyState === 'complete' && fr.contentWindow.location.pathname === '/index.html') r(); else fr.onload = r; });
  LW = fr.contentWindow;
  await new Promise(r => setTimeout(r, 400));
  LW.requestAnimationFrame = () => 0;
  L(`try{SND.on=false}catch(e){}; toast=function(){}; confetti=function(){}; fireworks=function(){}; floatAt=function(){}; burstAt=function(){}; floatText=function(){}; sfx=function(){};
     try{localStorage.clear()}catch(e){} 'ok'`);
  if (document.fonts) { await document.fonts.load(`900 40px "Noto Sans KR"`); await document.fonts.load(`800 40px "Noto Sans KR"`); await document.fonts.load(`40px "Noto Color Emoji"`); }
}

// ───────── 소리: 자체 합성 음악 + 효과음 + 내레이션, 덕킹 ─────────
const SR = 48000;
function scheduleMusic(oc, out, fxOut, a, b, END) {
  const sh = t => t - a, inWin = t0 => t0 >= a && t0 < b;
  const mtr = n => 440 * Math.pow(2, (n - 69) / 12);
  const rev = oc.createGain(); const dl = oc.createDelay(1); dl.delayTime.value = .27; const fb = oc.createGain(); fb.gain.value = .33; const lpR = oc.createBiquadFilter(); lpR.type = 'lowpass'; lpR.frequency.value = 2400;
  rev.connect(dl); dl.connect(lpR); lpR.connect(fb); fb.connect(dl); const revG = oc.createGain(); revG.gain.value = .4; lpR.connect(revG); revG.connect(out);
  function tone(type, f, t0, dur, vol, o2 = out, attack = .005, f1) { if (!inWin(t0)) return null; t0 = sh(t0); const o = oc.createOscillator(), g = oc.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g); g.connect(o2); o.start(t0); o.stop(t0 + dur + .05); return g; }
  function pad(f, t0, dur, vol) { if (!inWin(t0)) return; t0 = sh(t0); const o = oc.createOscillator(), o2 = oc.createOscillator(), g = oc.createGain(), lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 1.004;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 1); g.gain.setValueAtTime(vol, t0 + dur - .6); g.gain.linearRampToValueAtTime(0.0001, t0 + dur + .5);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); o.start(t0); o2.start(t0); o.stop(t0 + dur + .6); o2.stop(t0 + dur + .6); }
  const nb = oc.createBuffer(1, SR, SR), nd = nb.getChannelData(0); for (let i = 0; i < SR; i++) nd[i] = Math.random() * 2 - 1;
  function noise(t0, dur, vol, type, f0, f1, o2 = fxOut, q = 1) { if (!inWin(t0)) return; t0 = sh(t0); const s = oc.createBufferSource(); s.buffer = nb; const bq = oc.createBiquadFilter(); bq.type = type; bq.Q.value = q; bq.frequency.setValueAtTime(f0, t0); bq.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const g = oc.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(bq); bq.connect(g); g.connect(o2); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .05); }
  // 조용하고 잔잔한 마림바 아르페지오 + 낮은 패드 + 은은한 베이스
  const BEAT = 60 / MUSIC.bpm, CH = MUSIC.chords;
  const mar = (n, t0, v) => { const g1 = tone('sine', mtr(n), t0, .45, v, out, .003); if (g1) g1.connect(rev); tone('sine', mtr(n) * 4, t0, .07, v * .25, out, .002); };
  const ARP = [0, 2, 1, 3, 2, 1, 3, 2];
  for (let bar = 0; bar * BEAT * 4 < END; bar++) {
    const [bass, ch] = CH[bar % 4], t0 = bar * BEAT * 4;
    if (t0 > b) break;
    ch.forEach(n => pad(mtr(n - 12), t0, BEAT * 4, .009));
    tone('sine', mtr(bass), t0, BEAT * 3.2, .04, out, .05);
    for (let k = 0; k < 8; k++) { const tt = t0 + k * BEAT / 2 + (k % 2 ? .02 : 0); if (tt > END) break; mar(ch[ARP[k]], tt, k % 2 ? .014 : .02); }
    if (bar % 4 === 3) { const g1 = tone('sine', mtr(ch[3] + 12), t0 + BEAT * 3, 1.2, .01, out, .01); if (g1) g1.connect(rev); }
  }
  for (const e of EV) {
    const t0 = e.t; if (!inWin(t0)) continue; switch (e.sfx) {
      case 'whoosh': noise(t0, .55, .26, 'bandpass', 400, 3600, fxOut, 1.2); break;
      case 'pop': tone('sine', 420, t0, .12, .24, fxOut, .003, 1200); break;
      case 'ding': tone('triangle', 988, t0, .1, .16, fxOut); tone('triangle', 1319, t0 + .07, .18, .14, fxOut); break;
      case 'click': tone('square', 1800, t0, .03, .06, fxOut, .001); tone('sine', 660, t0 + .03, .2, .14, fxOut, .003, 990); break;
      case 'switch': tone('square', 2200, t0, .025, .07, fxOut, .001); noise(t0, .04, .1, 'highpass', 4000, 3000, fxOut); break;
      case 'thunk': tone('sine', 180, t0, .18, .3, fxOut, .002, 70); noise(t0, .08, .12, 'lowpass', 900, 300, fxOut); break;
      case 'boom': tone('sine', 120, t0, .6, .32, fxOut, .004, 40); noise(t0, .7, .22, 'lowpass', 1800, 120, fxOut); break;
      case 'warn': tone('triangle', 740, t0, .14, .1, fxOut, .005); tone('triangle', 554, t0 + .15, .18, .1, fxOut, .005); break;
      case 'sparkle': [0, .06, .12, .18].forEach((d, i) => tone('sine', 1568 + i * 260, t0 + d, .22, .06, fxOut, .002)); break;
      case 'stamp': tone('sine', 220, t0, .12, .28, fxOut, .002, 110); noise(t0, .06, .14, 'bandpass', 1200, 600, fxOut); break;
      case 'tick': tone('square', 2400, t0, .02, .035, fxOut, .001); break;
      case 'chime': tone('sine', 1047, t0, .5, .12, fxOut, .004); tone('sine', 1319, t0 + .1, .5, .1, fxOut, .004); tone('sine', 1568, t0 + .2, .6, .1, fxOut, .004); break;
    }
  }
}
async function buildAudio() {
  const N = Math.ceil(SR * TOTAL), END = TOTAL - 1.2, SEG = 20, TAIL = 4;
  const mus = [new Float32Array(N), new Float32Array(N)], fx = [new Float32Array(N), new Float32Array(N)];
  for (let a = 0; a < TOTAL; a += SEG) {
    const b = Math.min(TOTAL, a + SEG), len = Math.ceil(SR * (b - a + TAIL));
    const oc = new OfflineAudioContext(4, len, SR);
    const merger = oc.createChannelMerger(4); merger.connect(oc.destination);
    const out = oc.createGain(), fxOut = oc.createGain(); out.channelCount = 2; out.channelCountMode = 'explicit'; fxOut.channelCount = 2; fxOut.channelCountMode = 'explicit';
    const sm = oc.createChannelSplitter(2), sf = oc.createChannelSplitter(2); out.connect(sm); fxOut.connect(sf);
    sm.connect(merger, 0, 0); sm.connect(merger, 1, 1); sf.connect(merger, 0, 2); sf.connect(merger, 1, 3);
    scheduleMusic(oc, out, fxOut, a, b, END);
    const r = await oc.startRendering(), o0 = Math.round(a * SR);
    const srcs = [[mus, 0, 0], [mus, 1, 1], [fx, 0, 2], [fx, 1, 3]];
    for (const [dst, c, ch] of srcs) { const s = r.getChannelData(ch), d = dst[c]; for (let i = 0; i < s.length && o0 + i < N; i++) d[o0 + i] += s[i]; }
    log(`소리 합성 중… ${Math.round(b)}/${Math.round(TOTAL)}초`);
  }
  const voice = new Float32Array(N), duck = new Uint8Array(Math.ceil(N / 128) + 1);
  const MB = window.MUSIC_GAIN || 24, MV = 0.22 * MB, MD = 0.075 * MB;   // 배경음악: 약 -27 LUFS, 말할 때 더 작게(덕킹)
  for (const it of ITEMS) if (it.type !== 'card') {
    const buf = AUD[it.sc.key], s = buf.getChannelData(0), o0 = Math.round(it.vt * SR);
    for (let i = 0; i < s.length && o0 + i < N; i++) voice[o0 + i] += s[i];
    const k0 = Math.floor((it.vt - .15) * SR / 128), k1 = Math.ceil((it.vt + buf.duration + .05) * SR / 128);
    for (let k = Math.max(0, k0); k < Math.min(duck.length, k1); k++) duck[k] = 1;
  }
  const gk = new Float32Array(duck.length); let g = MV; const dn = 1 - Math.exp(-128 / (SR * .1)), up = 1 - Math.exp(-128 / (SR * .35));
  const fadeA = (END - 1.5) * SR / 128, fadeB = TOTAL * SR / 128;
  for (let k = 0; k < duck.length; k++) { const tgt = duck[k] ? MD : MV; g += (tgt - g) * (tgt < g ? dn : up); let f = 1; if (k > fadeA) f = Math.max(0, 1 - (k - fadeA) / (fadeB - fadeA)); gk[k] = g * f; }
  const outBuf = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: SR });
  let peak = 0; const L0 = outBuf.getChannelData(0), R0 = outBuf.getChannelData(1);
  for (let i = 0; i < N; i++) { const gm = gk[i >> 7] * (window.STEM === 'voice' ? 0 : 1), v = voice[i] * (window.STEM === 'music' ? 0 : 1.0), fxk = window.STEM ? 0 : .42; const l = mus[0][i] * gm + fx[0][i] * fxk + v, r = mus[1][i] * gm + fx[1][i] * fxk + v; L0[i] = l; R0[i] = r; const m = Math.max(Math.abs(l), Math.abs(r)); if (m > peak) peak = m; }
  const sc = window.STEM ? 1 : (peak > .97 ? .97 / peak : 1); if (sc < 1) for (let i = 0; i < N; i++) { L0[i] *= sc; R0[i] *= sc; }
  log('소리 합성 완료 · 최대 ' + peak.toFixed(2));
  return outBuf;
}

// ───────── 자막(srt) · 목차 · 확인 도구 ─────────
const ts = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, se = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(se).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
function makeSrt() {
  let n = 0, out = '';
  for (const it of ITEMS) if (it.type !== 'card') {
    const ch = splitChunks(it.sc.text), tot = ch.reduce((a, c) => a + c.length, 0); let acc = 0;
    for (const c of ch) { const a = it.vt + acc / tot * it.vd, b = it.vt + (acc + c.length) / tot * it.vd; acc += c.length; out += `${++n}\n${ts(a)} --> ${ts(b)}\n${c}\n\n`; }
  }
  return out;
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function makeChapters() {
  const out = [['0:00', '시작 · 생각 열기']];
  for (const it of ITEMS) if (it.type === 'card') out.push([mmss(it.t), `${it.chap.num} ${it.chap.title}`]);
  return out.map(x => x.join(' ')).join('\n');
}
async function saveBlob(name, body) { return (await fetch('/save?name=' + encodeURIComponent(name), { method: 'POST', body })).text(); }
async function saveText(name, text) { return saveBlob(name, new Blob([text], { type: 'text/plain;charset=utf-8' })); }
window.saveMeta = async (prefix = '') => { await window.ready; await saveText(prefix + 'subs.srt', makeSrt()); await saveText(prefix + 'chapters.txt', makeChapters()); return 'ok ' + TOTAL.toFixed(1) + 's\n' + makeChapters(); };
window.timeline = async () => { await window.ready; return ITEMS.map(i => `${i.t.toFixed(1)} ${i.type === 'card' ? 'CARD ' + i.chap.num : i.sc.key} ${i.dur.toFixed(1)}`).join('\n') + `\nTOTAL ${TOTAL.toFixed(1)}`; };
window.snap = async (t, name) => { await snapTo(t); return saveBlob(name, await new Promise(r => cv.toBlob(r, 'image/jpeg', .85))); };
window.sheet = async (times, name) => {
  const land = W > H, cw = land ? 480 : 270, ch = land ? 270 : 480, cols = land ? 4 : 6;
  const sc = document.createElement('canvas'), rows = Math.ceil(times.length / cols); sc.width = cw * cols; sc.height = ch * rows; const g = sc.getContext('2d');
  for (let i = 0; i < times.length; i++) { await snapTo(times[i]); const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; g.drawImage(cv, x, y, cw, ch); g.fillStyle = '#000'; g.fillRect(x, y, 70, 26); g.fillStyle = '#ff0'; g.font = '18px sans-serif'; g.fillText(times[i].toFixed(1), x + 4, y + 19); }
  return saveBlob(name, await new Promise(r => sc.toBlob(r, 'image/jpeg', .82)));
};

// ───────── 내보내기 ① 브라우저 WebCodecs (선생님 PC의 Chrome) ─────────
const yieldNow = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
window.exportMp4 = async (name = 'video.mp4') => {
  await window.ready;
  const audioBuf = await buildAudio();
  const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: W, height: H, frameRate: FPS }, audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 } });
  let err = null; const fail = e => { err = e; console.error(e); };
  const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: fail });
  venc.configure({ codec: W > H ? 'avc1.640028' : 'avc1.640032', width: W, height: H, bitrate: 7e6, framerate: FPS });
  const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: fail });
  aenc.configure({ codec: 'mp4a.40.2', numberOfChannels: 2, sampleRate: 48000, bitrate: 160e3 });
  const Lc = audioBuf.getChannelData(0), Rc = audioBuf.getChannelData(1);
  for (let s = 0; s < Lc.length; s += 1024) { const n = Math.min(1024, Lc.length - s), d = new Float32Array(n * 2); d.set(Lc.subarray(s, s + n), 0); d.set(Rc.subarray(s, s + n), n);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(s / 48000 * 1e6), data: d }); aenc.encode(ad); ad.close(); }
  lastT = -1; resetLab();
  const N = Math.round(TOTAL * FPS), t0 = performance.now();
  for (let i = 0; i < N; i++) {
    if (err) throw err;
    await render(i / FPS);
    const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
    venc.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close();
    while (venc.encodeQueueSize > 6) await yieldNow();
    if (i % 30 === 0) { const el = (performance.now() - t0) / 1000; log(`인코딩 ${i}/${N} · ${el.toFixed(0)}초 경과 · 남은 약 ${((N - i) * el / Math.max(1, i)).toFixed(0)}초`); window.PROG = i / N; }
  }
  await venc.flush(); await aenc.flush(); muxer.finalize();
  const buf = muxer.target.buffer;
  const res = await saveBlob(name, buf);
  window.PROG = 1; log('저장 완료: ' + name);
  return res + ' / ' + (buf.byteLength / 1e6).toFixed(1) + 'MB / ' + TOTAL.toFixed(1) + 's';
};

// ───────── 내보내기 ② 프레임 + WAV (ffmpeg가 있는 환경) ─────────
window.saveWav = async (name = 'mix.wav') => {
  await window.ready; const b = await buildAudio(), n = b.length, Lc = b.getChannelData(0), Rc = b.getChannelData(1);
  const buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf); let p = 0; const s4 = s => { for (const ch of s) v.setUint8(p++, ch.charCodeAt(0)); };
  s4('RIFF'); v.setUint32(p, 36 + n * 4, true); p += 4; s4('WAVE'); s4('fmt '); v.setUint32(p, 16, true); p += 4; v.setUint16(p, 1, true); p += 2; v.setUint16(p, 2, true); p += 2; v.setUint32(p, SR, true); p += 4; v.setUint32(p, SR * 4, true); p += 4; v.setUint16(p, 4, true); p += 2; v.setUint16(p, 16, true); p += 2; s4('data'); v.setUint32(p, n * 4, true); p += 4;
  for (let i = 0; i < n; i++) { v.setInt16(p, clamp(Lc[i], -1, 1) * 32767, true); p += 2; v.setInt16(p, clamp(Rc[i], -1, 1) * 32767, true); p += 2; }
  return saveBlob(name, buf);
};
window.beginFrames = async () => { await window.ready; lastT = -1; resetLab(); return Math.round(TOTAL * FPS); };
window.frames = async (i0, n, q = .92) => { const out = []; for (let i = i0; i < i0 + n; i++) { await render(i / FPS); out.push(cv.toDataURL('image/jpeg', q).slice(23)); } return out; };
