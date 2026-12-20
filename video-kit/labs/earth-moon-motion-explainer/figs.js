// 실험실 그림 함수 → 이미지 (상태가 바뀔 때만 다시 만든다)
'use strict';
const noStyle = s => s.replace(/^(<svg[^>]*?) style="[^"]*"/, '$1');
function lab(key, code, w, h) { return keyedSvg(key, () => noStyle(stripAnim(L(code)).trim()), w * 2, h * 2); }
const CF1 = h => lab('cf1|' + h, `$('cf1s').value=${h};drawCF1();$('cf1').innerHTML`, 520, 320);
const ZOD = m => lab('z|' + m, `zodiacSVG(${m})`, 520, 340);
const ORB = (p, all) => lab('o|' + p + '|' + all, `moonOrbitSVG(${p},{all:${!!all}})`, 520, 340);
const T2F = pos => lab('t2|' + pos, `T2.pos=${pos == null ? 'null' : pos};drawT2();$('t2fig').innerHTML`, 520, 340);
const T3F = pos => lab('t3|' + pos, `T3.pos=${pos};drawT3();$('t3fig').innerHTML`, 520, 340);
const T3CAM = pos => lab('t3c|' + pos, `T3.pos=${pos};drawT3cam();$('t3cam').innerHTML`, 300, 120);
const T4F = (a, loc) => lab('t4|' + a + '|' + loc, `$('t4s').value=${a};T4.loc=${loc};drawT4();$('t4fig').innerHTML`, 520, 300);
const T4V = (a, loc) => lab('t4v|' + a + '|' + loc, `$('t4s').value=${a};T4.loc=${loc};drawT4();$('t4view').innerHTML`, 300, 130);
const ECL = k => lab('e|' + k, `eclipseSVG('${k}')`, 520, 300);
const CLOCK = h => lab('clk|' + h, `$('tcS').value=${h};$('tcS').dispatchEvent(new Event('input'));$('thinkClock').innerHTML`, 420, 160);
const SEASON = m => lab('ss|' + m, `document.querySelector('[data-ts="${m}"]').click();$('thinkSeason').innerHTML`, 420, 130);
// 히어로: 달(움직이는 그룹)은 빼고 직접 그린다
const HERO = () => keyedSvg('hero', () => stripAnim(L(`$('heroBox').innerHTML`)).replace(/<g class="hot" data-h="달">[\s\S]*?<\/g><\/g>/, '').replace(/<svg id="heroSvg"/, '<svg'), 1200, 800);
