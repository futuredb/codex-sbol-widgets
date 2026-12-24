const $=(s,p=root)=>p.querySelector(s), all=(s,p=root)=>Array.from(p.querySelectorAll(s));
function slot(name,node){
  const host=all('[data-slot]').find(n=>n.dataset.slot===name);
  if(host && node instanceof Node)host.replaceChildren(node);
}
function initKit(){
  all('button').forEach(b=>{b.type='button';b.classList.add('cursor-interaction')});
  all('[data-lucide]').forEach(i=>i.setAttribute('aria-hidden','true'));
  all('.pass').forEach(p=>{
    const i=$('input',p),b=$('button',p);
    b.onclick=()=>{
      const visible=i.type==='password';
      i.type=visible?'text':'password';
      b.setAttribute('aria-pressed',String(visible));
      b.setAttribute('aria-label',visible?'Скрыть пароль':'Показать пароль');
      b.firstElementChild.hidden=visible;b.lastElementChild.hidden=!visible;
    };
  });
  all('.pick').forEach(p=>{
    const b=$('.trigger',p),m=$('[role=listbox]',p),os=all('[role=option]',m);
    const open=on=>{
      m.hidden=!on;b.setAttribute('aria-expanded',String(on));
      if(on)os.find(x=>x.getAttribute('aria-selected')==='true')?.focus({preventScroll:true});
    };
    b.onclick=()=>open(m.hidden);
    os.forEach(o=>o.onclick=()=>{
      os.forEach(x=>x.setAttribute('aria-selected',String(x===o)));
      $('span',b).textContent=o.textContent;open(false);b.focus({preventScroll:true});
    });
    p.onkeydown=e=>{
      const i=os.indexOf(e.target),k=e.key;
      if(k==='Escape'){open(false);b.focus()}
      else if(['ArrowDown','ArrowUp','Home','End'].includes(k)){
        e.preventDefault();
        if(m.hidden)return open(true);
        os[k==='Home'?0:k==='End'?os.length-1:(i+(k==='ArrowDown'?1:-1)+os.length)%os.length].focus({preventScroll:true});
      }
    };
    p.onfocusout=e=>{if(e.relatedTarget&&!p.contains(e.relatedTarget))open(false)};
    document.addEventListener('pointerdown',e=>{if(!p.contains(e.target))open(false)});
  });
  all('input[type=range]').forEach(r=>{
    const plural=new Intl.PluralRules('ru');
    r.oninput=()=>{
      const n=r.valueAsNumber, share=(n-r.min)/(r.max-r.min);
      const value=n+' '+({one:'месяц',few:'месяца'}[plural.select(n)]||'месяцев');
      $('output',r.parentElement).textContent=value;r.setAttribute('aria-valuetext',value);
      r.style.setProperty('--p','calc('+100*share+'% + '+(18-36*share)+'px)');
    };r.oninput();
  });
  all('.segments').forEach(s=>{
    const bs=all('button',s);s.style.setProperty('--n',bs.length);
    bs.forEach((b,i)=>{
      b.onclick=()=>{bs.forEach(x=>x.setAttribute('aria-pressed',String(b===x)));s.style.setProperty('--i',i)};
      b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();const next=bs[(i+(e.key==='ArrowRight'?1:-1)+bs.length)%bs.length];next.focus();next.click()
      }};
    });
  });
  all('.legends').forEach(l=>all('button',l).forEach((b,i,bs)=>{
    b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';bs.forEach((x,j)=>{if(j%2===i%2)x.setAttribute('aria-pressed',String(on))})};
  }));
  all('.codebox').forEach(box=>{
    const input=$('input',box),strip=$('div',box),wrap=box.parentElement,len=$('.counter input',wrap),[minus,plus]=all('.counter button',wrap);
    let count=6,first=0;
    function draw(){
      if(!box.clientWidth)return;
      const a=input.selectionStart,b=input.selectionEnd,pos=Math.min(count-1,a);
      const cols=Math.min(count,Math.max(1,Math.floor((box.clientWidth+6)/30)));
      first=Math.max(0,Math.min(count-cols,Math.max(0,pos-Math.floor(cols/2))));
      strip.replaceChildren();
      for(let j=first;j<first+cols;j++){
        const c=document.createElement('span');c.textContent=input.value[j]||'';
        if(a!==b&&j>=a&&j<b)c.className='marked';
        if(j===pos&&a===b){c.className='caret';if(c.textContent)c.style.setProperty('--caret',a===count?'78%':'22%')}
        strip.append(c);
      }
      $('output',wrap).textContent=input.value.length+' из '+count;
    }
    function resize(n){
      count=Number.isSafeInteger(n)?Math.max(4,n):count;len.value=count;minus.disabled=count===4;
      input.value=input.value.slice(0,count);input.setAttribute('aria-label','Тестовый код из '+count+' цифр');draw();
    }
    minus.onclick=()=>resize(count-1);plus.onclick=()=>resize(count+1);
    len.onchange=()=>resize(Number(len.value));len.onkeydown=e=>{if(e.key==='Enter')len.blur()};
    input.oninput=()=>{
      const pos=input.value.slice(0,input.selectionStart).replace(/\D/g,'').length;
      input.value=input.value.replace(/\D/g,'').slice(0,count);
      input.setSelectionRange(pos,pos);draw();
    };
    input.onpointerdown=e=>{
      const cells=Array.from(strip.children), i=cells.findIndex(c=>e.clientX<c.getBoundingClientRect().right+3);
      const pos=Math.min(input.value.length,first+(i===-1?cells.length:i));
      e.preventDefault();input.focus();input.setSelectionRange(pos,pos);draw();
    };
    input.onfocus=draw;input.onkeyup=draw;input.onselect=draw;
    input.onkeydown=e=>{
      if(input.selectionStart===input.selectionEnd&&input.value.length===count&&/^\d$/.test(e.key)&&input.selectionStart<count&&!e.ctrlKey&&!e.metaKey)
        input.setSelectionRange(input.selectionStart,input.selectionStart+1);
    };
    document.addEventListener('selectionchange',()=>{if(document.activeElement===input)draw()});
    new ResizeObserver(draw).observe(box);resize(count);
  });
}
initKit();
