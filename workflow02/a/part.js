{
const $=s=>[...document.querySelectorAll(s)],us=$('.unit'),home=document.getElementById('home');

const copy=async t=>{try{await navigator.clipboard.writeText(t);return true}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;top:0;opacity:0';document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();return ok}};
const mkb=(c,t)=>{const b=document.createElement('button');b.type='button';b.className=c;b.textContent=t;return b};
const toast=t=>{let e=document.querySelector('.toast');if(!e){e=document.createElement('p');e.className='toast';e.setAttribute('role','status');document.body.append(e)}e.textContent=t;e.hidden=false;clearTimeout(e.t);e.t=setTimeout(()=>e.hidden=true,6000)};
const send=async t=>{if(navigator.share){try{await navigator.share({text:t});return}catch(e){if(e.name==='AbortError')return}}const ok=await copy(t);toast(ok?'글을 복사했습니다. 카카오톡 "나와의 채팅"이나 내 메일에 붙여 넣어 컴퓨터로 보내세요.':'이 화면에서는 보내기가 막혀 있습니다. 글을 길게 눌러 복사해 주세요.')};
const flash=(b,ok)=>{const o=b.dataset.o||(b.dataset.o=b.textContent);b.textContent=ok?'복사했습니다':'다시 눌러 주세요';setTimeout(()=>b.textContent=o,1800)};
const guide=document.querySelector('#home .send');
us.forEach(u=>{const ps=[...u.querySelectorAll('.prompt')],td=[...u.querySelectorAll('td.say')];
 ps.forEach((p,i)=>{p.id=u.id+'_p'+(i+1);const b=mkb('sd','내 컴퓨터로 보내기');b.onclick=()=>send(p.querySelector('.ptx').dataset.copy);p.append(b)});
 td.forEach(c=>{const t=c.textContent.trim().replace(/^["“]|["”]$/g,'');const b=mkb('sc2','복사');b.onclick=async()=>flash(b,await copy(t));c.append(b)});
 if(!ps.length)return;const x=document.createElement('section');x.className='box';const h=document.createElement('h2');h.textContent='이 단원에서 복사할 글 '+ps.length+'개';const s=document.createElement('p');s.textContent='[복사]를 누르면 그대로 담깁니다. 제목을 누르면 그 자리로 갑니다.';const o=document.createElement('ol');
 ps.forEach(p=>{const li=document.createElement('li'),a=document.createElement('a'),m=document.createElement('small'),t=p.querySelector('.ptx').dataset.copy;a.href='#';a.textContent=p.querySelector('.pl').textContent;m.textContent=t.replace(/\s+/g,' ').slice(0,34)+(t.length>34?'…':'');a.append(m);a.onclick=e=>{e.preventDefault();p.scrollIntoView({block:'start'});scrollBy(0,-70)};const b=mkb('c2','복사');b.onclick=async()=>flash(b,await copy(t));li.append(a,b);o.append(li)});
 const ab=mkb('sd','이 주소 복사');ab.style.cssText='width:100%;margin:10px 0 8px';ab.onclick=async()=>{const ok=await copy(location.href.split('#')[0]+'#'+u.id);toast(ok?'이 단원의 주소를 복사했습니다. 나와의 채팅으로 보내고 컴퓨터에서 엽니다.':'주소를 복사하지 못했습니다.')};x.append(h,s,o,ab);const d=document.createElement('details');d.className='how';const y=document.createElement('summary');y.textContent='컴퓨터로 보내서 만드는 방법';d.append(y,guide.cloneNode(true));
 const at=u.querySelector(':scope>.trs')||u.querySelector(':scope>.ans')||u.querySelector(':scope>.uh');at.after(x,d)});
us.forEach((u,i)=>{const n=document.createElement('nav');n.className='pn';const mk=(v,l)=>{if(!v)return;const a=document.createElement('a'),s=document.createElement('small');a.href='#'+v.id;s.textContent=l;a.append(s,(v.querySelector('h1 span:last-child')||v.querySelector('h1')).textContent);n.append(a)};mk(us[i-1],'앞 단원');mk(us[i+1],'다음 단원');u.append(n)});
const go=()=>{let id=location.hash.slice(1);if(id==='e2')id='e1';const t=us.find(u=>u.id===id);us.forEach(u=>u.classList.toggle('on',u===t));home.classList.toggle('on',!t);scrollTo(0,0);if(location.hash==='#e2')document.getElementById('e2_').scrollIntoView()};
addEventListener('hashchange',go);go();
document.addEventListener('click',async e=>{const b=e.target.closest('.cp');if(b){const p=b.closest('.prompt').querySelector('.ptx'),t=p.dataset.copy;let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}
if(!ok){const r=document.createRange();r.selectNodeContents(p);getSelection().removeAllRanges();getSelection().addRange(r)}b.textContent=ok?'복사했습니다':'글을 선택했습니다';setTimeout(()=>b.textContent='복사',1800);return}
const l=e.target.closest('.ck li');if(l)l.classList.toggle('on')});
}