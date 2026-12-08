const $$=s=>[...document.querySelectorAll(s)],lq=document.getElementById('lq'),lu=document.getElementById('lu'),box=document.querySelector('.now1');
function run(){const w=lq.value.toLowerCase().split(/\s+/).filter(Boolean),u=lu.value;let n=0;
  $$('.docs li').forEach(l=>{const k=l.dataset.k.replace(/\s+/g,'').toLowerCase(),on=w.every(x=>k.includes(x))&&(!u||l.dataset.u.split(' ').includes(u));l.hidden=!on;n+=on});
  $$('.grp').forEach(g=>g.hidden=![...g.querySelectorAll('li')].some(l=>!l.hidden));
  document.querySelector('.none').hidden=n>0;box.hidden=!u;if(u)box.querySelector('h2').textContent=`${lu.selectedOptions[0].textContent}의 원문 ${n}개`}
function fromHash(){const h=decodeURIComponent(location.hash.slice(1));lu.value=[...lu.options].some(o=>o.value===h)?h:'';run()}
lq.addEventListener('input',run);
lu.addEventListener('change',()=>{history.replaceState(null,'',lu.value?'#'+lu.value:location.pathname);run()});
box.querySelector('button').addEventListener('click',()=>{lu.value='';lq.value='';history.replaceState(null,'',location.pathname);run()});
addEventListener('hashchange',fromHash);fromHash();
