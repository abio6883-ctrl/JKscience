const $=(s,r=document)=>[...r.querySelectorAll(s)];
function level(v){$('[data-level]').forEach(e=>{const l=e.dataset.level;e.hidden=!!l&&!l.split(' ').includes(v)})}
const pick=$('input[name=lv]');if(pick.length){pick.forEach(r=>r.addEventListener('change',()=>level(r.value)));level(pick.find(r=>r.checked).value)}
$('.copy').forEach(box=>{
  const tpl=box.querySelector('script').textContent,pre=box.querySelector('pre'),say=box.querySelector('.say'),F=$('[data-f]',box);
  const val=n=>{const f=F.find(x=>x.dataset.f===n);return f?f.value.trim():''};
  const text=()=>tpl.replace(/\{\{(.+?)\}\}/g,(m,n)=>val(n)||`[${n}]`);
  const draw=()=>{pre.textContent='';tpl.split(/(\{\{.+?\}\})/).forEach(p=>{const m=/^\{\{(.+?)\}\}$/.exec(p);if(!m)return pre.append(p);const s=document.createElement('span'),v=val(m[1]);s.className=v?'full':'hole';s.textContent=v||`[${m[1]}]`;pre.append(s)});say.textContent=''};
  F.forEach(f=>f.addEventListener('input',draw));draw();
  box.querySelector('.clear')?.addEventListener('click',()=>{F.forEach(f=>{if(f.tagName==='SELECT')f.selectedIndex=0;else f.value=''});draw()});
  box.querySelector('.go').addEventListener('click',async()=>{
    const t=text();let ok=false;
    try{await navigator.clipboard.writeText(t);ok=true}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}
    const left=new Set((tpl.match(/\{\{(.+?)\}\}/g)||[]).map(x=>x.slice(2,-2)).filter(n=>!val(n))).size;
    if(ok)say.textContent=left?`복사했습니다. 빈칸이 ${left}개 남았습니다.`:'복사했습니다.';
    else{const r=document.createRange();r.selectNodeContents(pre);getSelection().removeAllRanges();getSelection().addRange(r);say.textContent='글을 선택했습니다. Ctrl+C나 길게 누르기로 복사하세요.'}
  });
});
const q=document.getElementById('q');if(q){const run=()=>{const w=q.value.toLowerCase().split(/\s+/).filter(Boolean);let n=0;$('.list li').forEach(l=>{const k=l.dataset.k.replace(/\s+/g,'').toLowerCase(),on=w.every(x=>k.includes(x))&&(w.length>0||!('only' in l.dataset));l.hidden=!on;n+=on});$('.home .grp').forEach(g=>g.hidden=!$('.list li',g).some(l=>!l.hidden));document.querySelector('.none').hidden=n>0};q.addEventListener('input',run);run()}
