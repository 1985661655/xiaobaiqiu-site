'use strict';
(() => {
  const openInstall=()=>{if(location.hash==='#install')document.getElementById('install').open=true};
  window.addEventListener('hashchange',openInstall);openInstall();
  const $ = (selector, scope=document) => scope.querySelector(selector);
  const all = (selector, scope=document) => [...scope.querySelectorAll(selector)];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  // Only animate explicit navigation. Tab focus must always be in view immediately.
  const root = document.documentElement;
  for (const a of all('a[href^="#"]')) a.addEventListener('click', e=>{
    if(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if(a.hash==='#install')document.getElementById('install').open=true;
    if(!motion.matches||!e.detail)return;
    root.classList.add('jump');
    requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.remove('jump')));
  });
  document.addEventListener('keydown',e=>{if(e.key==='Tab')root.classList.remove('jump')});
  const point = $('#rally'), start = $('#playRally'), film = $('#trailer');
  const reel = $('video',film), lightbox = $('#lightbox'), full = $('#fullimage');
  const zoom = $('.magnify'), scroll = $('.fullsize');
  let origin = null;
  const copy=$('#copy');
  if(navigator.clipboard?.writeText){
    copy.hidden=false;
    let reset;
    copy.addEventListener('click',async()=>{
      try {
        await navigator.clipboard.writeText($('#checksum').textContent.trim());
        copy.textContent='已复制';
      }catch{
        const range=document.createRange();range.selectNodeContents($('#checksum'));
        getSelection().removeAllRanges();getSelection().addRange(range);
        copy.textContent='请手动复制';
      }
      clearTimeout(reset);reset=setTimeout(()=>copy.textContent='复制',3000);
    })
  }
  const failure=$('.play-error',film);
  reel.addEventListener('error',()=>{failure.hidden=false});
  reel.addEventListener('playing',()=>{failure.hidden=true});
  $('button',failure).addEventListener('click',()=>{
    failure.hidden=true;reel.load();reel.play().catch(()=>reel.focus());
  });
  const shots = {
    workbench:['全场精修','右侧是回合列表，下方可拖动起点和终点','点开右侧回合，拖动时间条两端。想再准一点，直接输入落地时间。'],
    edit:['调整起止','原片时间设为 05:17.10，左端保留准备动作'],
    rank:['一键成片','按照净时长排序，第 28 回合位列第一，下方是五个入选回合','选「长回合」和「5 回合」，再拖动下方片段，排出你喜欢的顺序。'],
    marks:['逐板复盘','手记总板数与触球标记分开显示','手记这一分打了几板。点开触球标记看慢放，按 B 收藏想练的动作。'],
    deliver:['导出视频','选择导出范围、画幅、清晰度、速度、配乐和比分','只发这一分，或把全部回合合成一支视频。原声与配乐可以分开调。'],
    sound:['剪辑设置','可分别选择是否用击球声辅助切分回合和数板']
  };
  const url = (id, size=2000) => 'assets/'+id+'-'+size+'.webp';
  function renderShot(target, id){
    target.dataset.frame = id;
    const image = $('img',target), seen=target.id==='inspect';
    image.alt = shots[id][0]+'，'+shots[id][1];
    const width = (target.clientWidth*devicePixelRatio>1080) ? 2000 : 1000;
    if(seen)$('#desc').textContent=shots[id][2];
    const pre = new Image();
    pre.src=url(id,width);
    target.setAttribute('aria-busy','true');
    const swap=()=>{
      if(target.dataset.frame!==id)return;
      target.removeAttribute('aria-busy');
      image.src=pre.src;image.removeAttribute('srcset');
      if(motion.matches&&image.animate)image.animate([{opacity:.79},{opacity:1}],{duration:240,easing:'ease-out'});
    };
    pre.decode().then(swap,()=>{
      if(pre.complete&&pre.naturalWidth)swap();
      else if(target.dataset.frame===id){target.removeAttribute('aria-busy');image.src=url(id,1000);image.removeAttribute('srcset')}
    });
  }
  const inspect=$('#inspect'), detail=$('#detail');
  inspect.dataset.frame='workbench';detail.dataset.frame='sound';
  function group(selector,action){
    const controls=all(selector);
    for(const [i,button] of controls.entries()){
      button.addEventListener('click',()=>{
        for(const other of controls)other.setAttribute('aria-pressed',String(other===button));
        action(button);
      });
      button.addEventListener('keydown',e=>{
        if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
        e.preventDefault();
        const delta=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;
        const next=controls[e.key==='Home'?0:e.key==='End'?controls.length-1:(i+delta+controls.length)%controls.length];
        next.focus();next.click()
      });
    }
  }
  group('[data-shot]',btn=>renderShot(inspect,btn.dataset.shot));
  group('[data-feature]',btn=>renderShot(detail,btn.dataset.feature));
  group('[data-rate]',btn=>{point.playbackRate=Number(btn.dataset.rate)});
  function openModal(sheet,from,button){
    if(sheet.open)return;
    point.pause();origin=from;sheet.showModal();button.focus({preventScroll:true})
  }
  for(const sheet of [lightbox,film]){
    sheet.addEventListener('click',e=>{
      if(e.target!==sheet)return;
      const b=sheet.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)sheet.close()
    });
    sheet.addEventListener('close',()=>{
      if(sheet===film){reel.pause();if(reel.readyState>0)reel.currentTime=0}
      origin?.focus({preventScroll:true});origin=null
    });
  }
  for(const el of all('[data-trailer-open]'))el.addEventListener('click',event=>{
    if(event.defaultPrevented||event.metaKey||event.altKey||event.ctrlKey||event.shiftKey||event.button||!film.showModal)return;
    event.preventDefault();
    openModal(film,el,$('[data-trailer-close]'));
    if(reel.error||!failure.hidden){failure.hidden=true;reel.load()}
    reel.play().catch(()=>{if(film.open)reel.focus()})
  });
  $('[data-trailer-close]').addEventListener('click',()=>film.close());
  const imageFailure=$('.image-error');
  const gallery=['workbench','edit','rank','marks','deliver','sound'];
  let current='workbench',request=0,visual='';
  const title=$('strong',lightbox);
  function setScale(toggle,where=null){
    const previous=full.getBoundingClientRect();
    const rel=where&&previous.width&&previous.height ? [(where.clientX-previous.left)/previous.width,(where.clientY-previous.top)/previous.height] : null;
    zoom.setAttribute('aria-pressed',String(toggle));
    zoom.textContent=toggle?'适应屏幕':'放大细节';
    scroll.classList.toggle('zoom',toggle);
    const mode=current;
    const frame=()=>{
      if(mode!==current || !lightbox.open || scroll.classList.contains('zoom')!==toggle)return;
      if(!toggle){scroll.scrollLeft=scroll.scrollTop=0;return}
      const xMax=scroll.scrollWidth-scroll.clientWidth,yMax=scroll.scrollHeight-scroll.clientHeight;
      let x=xMax*(mode==='marks'||mode==='rank' ? .96 : .5),y=yMax*(mode==='edit' ? .99 : .34);
      if(rel){x=rel[0]*scroll.scrollWidth-scroll.clientWidth/2;y=rel[1]*scroll.scrollHeight-scroll.clientHeight/2}
      scroll.scrollLeft=Math.max(0,x);scroll.scrollTop=Math.max(0,y);
    };
    frame();requestAnimationFrame(frame);
  }
  function showShot(id,source=null){
    const task=++request;
    current=id;
    const valid=()=>task===request&&lightbox.open;
    function reveal(src){
      if(!valid())return;
      full.alt=shots[id][1];
      title.textContent=shots[id][0];
      visual=id;
      full.src=src;
      full.style.visibility='visible';
      scroll.removeAttribute('aria-busy');
      imageFailure.hidden=true;
    }
    imageFailure.hidden=true;
    setScale(false);
    const preview=source?.currentSrc||source?.src;
    const used=preview&&preview.includes('/'+id+'-')&&source.complete&&source.naturalWidth;
    if(used)reveal(preview);
    else{
      scroll.setAttribute('aria-busy','true');
      if(!visual){full.style.visibility='hidden';title.textContent=shots[id][0]}
    }
    if(used&&preview.endsWith('-2000.webp'))return;
    const load=size=>{
      const pic=new Image();pic.src=url(id,size);
      pic.decode().then(()=>reveal(pic.src),()=>{
        if(!valid())return;
        if(pic.complete&&pic.naturalWidth)return reveal(pic.src);
        if(size===2000&&!used)return load(1000);
        scroll.removeAttribute('aria-busy');
        if(!used){title.textContent=shots[id][0];imageFailure.hidden=false;full.style.visibility='hidden';visual=''}
      });
    };
    load(2000);
  }
  function step(delta){showShot(gallery[(gallery.indexOf(current)+gallery.length+delta)%gallery.length])}
  for(const el of [inspect,detail])el.addEventListener('click',()=>{
    visual='';
    openModal(lightbox,el,$('.close',lightbox));
    showShot(el.dataset.frame,$('img',el));
  });
  $('button',imageFailure).addEventListener('click',()=>showShot(current));
  $('.slide-next',lightbox).addEventListener('click',()=>step(1));
  $('.slide-prev',lightbox).addEventListener('click',()=>step(-1));
  lightbox.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||scroll.classList.contains('zoom'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  });
  let finger=null,swiped=false;
  scroll.addEventListener('touchstart',event=>{
    swiped=false;
    finger=event.touches.length===1&&!scroll.classList.contains('zoom')?event.touches[0]:null
  },{passive:true});
  scroll.addEventListener('touchmove',e=>{if(e.touches.length>1)finger=null},{passive:true});
  scroll.addEventListener('touchend',event=>{
    if(!finger)return;
    const t=event.changedTouches[0],x=t.clientX-finger.clientX,y=t.clientY-finger.clientY;
    finger=null;
    if(Math.abs(x)>48&&Math.abs(x)>Math.abs(y)*1.7){swiped=true;step(x<0?1:-1)}
  },{passive:true});
  scroll.addEventListener('touchcancel',()=>{finger=null},{passive:true});
  $('.close',lightbox).addEventListener('click',()=>lightbox.close());
  zoom.addEventListener('click',()=>setScale(!scroll.classList.contains('zoom')));
  full.addEventListener('click',ev=>{if(swiped){swiped=false;return}setScale(!scroll.classList.contains('zoom'),ev)});
  start.hidden=false;
  const pointFailure=$('.point-error');
  function showPointError(){pointFailure.hidden=false;start.hidden=true}
  function listenVideo(video,onFail){
    const sources=all('source',video);
    sources[sources.length-1]?.addEventListener('error',()=>{if(!video.readyState)onFail()});
  }
  listenVideo(reel,()=>{failure.hidden=false});
  listenVideo(point,showPointError);
  point.addEventListener('error',showPointError);
  point.addEventListener('playing',()=>{pointFailure.hidden=true});
  function playPoint(){start.hidden=true;point.play().catch(()=>{start.hidden=!pointFailure.hidden;point.focus()})}
  start.addEventListener('click',playPoint);
  point.addEventListener('play',()=>{start.hidden=true;reel.pause()});
  point.addEventListener('ended',()=>{start.hidden=false});
  point.addEventListener('ratechange',()=>all('[data-rate]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.rate)===point.playbackRate))));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){point.pause();reel.pause()}});
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)point.pause()});
    io.observe(point)
  }
  let id=0,at=0;
  inspect.addEventListener('pointermove',event=>{
    if(!motion.matches||event.pointerType!=='mouse')return;
    at=event.clientX;
    if(!id)id=requestAnimationFrame(()=>{
      const b=inspect.getBoundingClientRect();
      inspect.style.setProperty('--pointer',Math.round((at-b.left)/b.width*100)+'%');id=0
    })
  },{passive:true});
})();
