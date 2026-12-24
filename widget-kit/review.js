const sections=all('main section'),note=$('.note'),summary=$('#kr-all'),copy=$('.copy'),catalog=$('nav');
const titles=sections.map(s=>s.dataset.name),ids=sections.map(s=>s.dataset.id),nl=String.fromCharCode(10);
let index=0, reviews={},rev=0,debounce,serial=0;
function read(s){
  const v=s?.privateContent;
  if(!v || !v.reviews || (v.rev||0)<rev)return;
  rev=v.rev||0;reviews={};
  for(const key of ids){
    const r=v.reviews[key];
    if(r)reviews[key]={vote:['up','down'].includes(r.vote)?r.vote:'',comment:typeof r.comment==='string'?r.comment:''};
  }
  index=ids.includes(v.id)?ids.indexOf(v.id):Math.min(ids.length-1,Math.max(0,Number.isInteger(v.index)?v.index:0));
}
function save(){
  clearTimeout(debounce);
  const state={modelContent:null,privateContent:{id:ids[index],rev,reviews:JSON.parse(JSON.stringify(reviews))}};
  const status=$('.saveStatus');
  if(new TextEncoder().encode(JSON.stringify(state)).length>=16384){
    status.textContent='Большой черновик доступен до закрытия. Скопируйте отзывы.';return;
  }
  status.textContent='';
  try{window.openai?.setWidgetState?.(state)?.catch(()=>{status.textContent='Черновик доступен до закрытия. Скопируйте отзывы.'})}catch{}
}
const has=r=>!!(r?.vote||r?.comment?.trim());
const voteText=v=>v==='up'?'👍 Нравится':v==='down'?'👎 Не нравится':'Без оценки';
function feedback(){
  const lines=['Фидбэк по базовым компонентам'];
  ids.forEach((id,i)=>{
    const r=reviews[id];if(!has(r))return;
    lines.push('',titles[i]+' — '+voteText(r.vote));
    if(r.comment?.trim()) lines.push(r.comment.trim());
  });
  return lines.length===1?'':lines.join(nl);
}
const menu=sections.map((s,i)=>{
  const button=document.createElement('button');button.type='button';button.className='cursor-interaction';
  button.onclick=()=>{toggle(false);go(i);$('.catalogBtn').focus({preventScroll:true})};
  catalog.append(button);$('.steps').append(document.createElement('i'));return button;
});
function refresh(){
  const r=reviews[ids[index]];
  all('[data-vote]').forEach(b=>b.setAttribute('aria-pressed',String(r?.vote===b.dataset.vote)));
  let n=0;
  menu.forEach((b,i)=>{
    const item=reviews[ids[i]],done=has(item);
    n+=Number(done);b.textContent=titles[i]+(done?'  '+(item.vote==='up'?'👍':item.vote==='down'?'👎':'✎'):'');
    b.setAttribute('aria-current',String(i===index));
    $('.steps').children[i].className=i===index?'here':done?'done':'';
  });
  $('.reviewed').textContent='Отмечено '+n+' из '+ids.length;
  copy.disabled=!n;summary.value=feedback();summary.placeholder='Пока нет отзывов';
}
function paint(){
  sections.forEach((s,i)=>s.hidden=i!==index);
  $('#kr-pos').textContent=(index+1)+' / '+ids.length;
  $('h2').textContent=titles[index];
  $('.prev').disabled=!index;$('.next').disabled=index===ids.length-1;
  const comment=reviews[ids[index]]?.comment||'';
  if(note.value!==comment)note.value=comment;
  note.setAttribute('aria-label','Комментарий к компоненту «'+titles[index]+'»');
  refresh();
}
function edit(patch){
  const id=ids[index];reviews[id]={...reviews[id],...patch};if(!has(reviews[id])&&!reviews[id].comment)delete reviews[id];
  rev++;serial++;$('.copyStatus').textContent='';refresh();clearTimeout(debounce);
  if('vote' in patch)save();else debounce=setTimeout(save,180);
}
function go(i){
  if(i<0||i>=ids.length)return;
  const pass=$('.pass input');if(pass.type==='text')$('.pass button').click();
  if(index!==i&&$('.trigger').getAttribute('aria-expanded')==='true')$('.trigger').click();
  $('.copyStatus').textContent='';index=i;rev++;paint();save();
}
function toggle(open){catalog.hidden=!open;$('.catalogBtn').setAttribute('aria-expanded',String(open))}
$('.catalogBtn').onclick=()=>toggle(catalog.hidden);
$('.prev').onclick=()=>go(index-1);$('.next').onclick=()=>go(index+1);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!catalog.hidden){toggle(false);$('.catalogBtn').focus();return}
  if(e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.target.closest('input,textarea,select,.pick,.segments,[contenteditable]'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}
});
note.oninput=()=>edit({comment:note.value});note.onchange=save;
all('[data-vote]').forEach(b=>b.onclick=()=>edit({vote:reviews[ids[index]]?.vote===b.dataset.vote?'':b.dataset.vote}));
function preview(open){summary.hidden=!open;$('.summary').setAttribute('aria-expanded',String(open))}
$('.summary').onclick=()=>preview(summary.hidden);
copy.onclick=async()=>{
  const text=feedback(),id=++serial;if(!text)return;
  const msg=$('.copyStatus');
  try{await navigator.clipboard.writeText(text)}
  catch{
    if(id!==serial)return;
    const wasHidden=summary.hidden;preview(true);summary.focus();summary.select();
    let ok=false;try{ok=document.execCommand('copy')}catch{}
    if(!ok){msg.textContent='Отзывы выделены. Нажмите ⌘C или Ctrl+C для копирования.';return}
    if(wasHidden)preview(false);copy.focus({preventScroll:true});
  }
  if(id===serial)msg.textContent='Отзывы скопированы';
};
all('[data-try]').forEach(b=>{
  let timer;
  b.onclick=()=>{
    clearTimeout(timer);
    if(b.closest('[data-id=icon]')){
      $('.iconPreview').textContent=b.getAttribute('aria-label');
    }else{
      if(!b.old)b.old=Array.from(b.childNodes);
      b.textContent='✓ Готово';timer=setTimeout(()=>b.replaceChildren(...b.old),950);
    }
  };
});
const heart=$('.largeIcon[aria-pressed]');
heart.onclick=()=>{const on=heart.getAttribute('aria-pressed')!=='true';heart.setAttribute('aria-pressed',String(on));$('.iconPreview').textContent=on?'В избранном':'Убрано из избранного'};
read(window.openai?.widgetState);paint();
window.addEventListener('openai:set_globals',e=>{const s=e.detail?.globals?.widgetState;if(s?.privateContent && (s.privateContent.rev||0)>rev){read(s);paint()}});
window.addEventListener('pagehide',()=>{if(rev)save()});
import('https://cdn.jsdelivr.net/npm/d3@7.9.0/+esm').then(d3=>{
  const svg=(w,h)=>d3.create('svg').attr('viewBox','0 0 '+w+' '+h).attr('aria-hidden','true');
  const g=svg(76,32);
  g.append('path').attr('d',d3.line().x((d,i)=>2+i*9).y(d=>30-d)([4,10,7,17,14,20,16,24,27])).attr('fill','none').attr('stroke','#63de91').attr('stroke-linejoin','round');
  slot('trend',g.node());
  const ring=svg(40,40);
  ring.selectAll('path').data([1,.72]).join('path').attr('transform','translate(20 20)').attr('fill',(d,i)=>i?'#86b7ff':'#333946').attr('d',d=>d3.arc().innerRadius(14).outerRadius(19).startAngle(0).endAngle(Math.PI*2*d)());
  slot('goal',ring.node());
}).catch(()=>{$('[data-slot=goal]').textContent='72%'});
