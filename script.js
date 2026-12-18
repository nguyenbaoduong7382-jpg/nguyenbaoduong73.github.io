'use strict';
const $ = (q,root=document)=>root.querySelector(q);
const $$ = (q,root=document)=>Array.from(root.querySelectorAll(q));
const clamp = (min,v,max)=>Math.max(min,Math.min(max,v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const hero=$('.hero'), rig=$('.rig'), badge=$('.pass'), hook=$('.hook'), belt=$('.ribbon');
const shelf=$('.shelf'), works=$('#works'), modal=$('.viewer'), zoom=$('.lightbox');
const resume=$('.resume'), pullWord=$('.pull-state span');
const bundled={};
const pad=n=>String(n).padStart(2,'0');
const art=(p,name)=>bundled[p.slug+'/'+name]||'assets/work/'+p.slug+'/'+name+'.webp';
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
$('.total').textContent='('+projects.length+')';
$('.webbing-print').innerHTML=(icon('bloom')+'<b>PORTFOLIO</b>').repeat(9)+icon('bloom');
$('#sticker-path').setAttribute('d', Array.from({length:28},(_,k)=>{
  const a=(k*2*Math.PI/28)-Math.PI/2,r=k%2===0?47:38;
  return (k?'L':'M')+(50+r*Math.cos(a))+' '+(50+r*Math.sin(a));
}).join('')+'Z');
$('.preview').innerHTML=projects.map(p=>'<i style="background-color:'+p.color+';background-image:url('+art(p,'01')+');border-color:'+p.color+'"></i>').join('');

// Opt-in short synthesized notes. No network audio or autoplay.
let synth, audioOn=false;
const sound=$('.sound');
function tick(notes,level=.038,length=.13){
  if(!audioOn||!synth) return;
  if(synth.state==='suspended') synth.resume().catch(()=>{});
  notes.forEach((note,k)=>{
    const oscillator=synth.createOscillator(), gain=synth.createGain(), t=synth.currentTime+k*.055;
    oscillator.type='sine';oscillator.frequency.setValueAtTime(note,t);
    oscillator.frequency.exponentialRampToValueAtTime(note*.96,t+length);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    oscillator.connect(gain).connect(synth.destination);
    oscillator.start(t);oscillator.stop(t+length+.01);
  });
}
sound.addEventListener('click',()=>{
  try{
    synth ||= new (window.AudioContext||window.webkitAudioContext)();
    audioOn=!audioOn;
    sound.title=audioOn?'关闭音效':'开启音效';
    sound.setAttribute('aria-label',sound.title);sound.setAttribute('aria-pressed',String(audioOn));
    tick([480,720],.055,.21);
  }catch{ sound.title='此浏览器暂不支持音效';sound.setAttribute('aria-label',sound.title); }
});

// The webbing is fixed above the viewport. A spring at the clip moves the ID,
// with separate damping for its twist. Keep the hook locked to the punched slot.
let about=false, grabbing=null, onCover=true, frame=0, last=0;
let width=0, anchorY=0, centerY=0, halfView=0, fieldHeight=0;
let mx=0,my=0;
let swing={x:0,y:0,turn:reduce.matches?0:-16,u:0,v:0,w:0};
let aim={x:0,y:0,turn:0};
function measureRig(){
  const box=rig.getBoundingClientRect();
  fieldHeight=box.height;halfView=box.width/2;
  width=parseFloat(getComputedStyle(rig).fontSize);
  centerY=parseFloat(getComputedStyle(badge).top);
  anchorY=centerY-width*.629;
  drawRig(0);
}
function drawRig(t){
  const still=reduce.matches||grabbing||about;
  const easeIn=Math.min(1,t/1300);
  const wander=still?0:(Math.sin(t*.00145)*.009+mx*.015)*easeIn;
  const tilt=about?-.8:6.7;
  const pivot=(about?-.009:.072)*width;
  const x=swing.x+pivot+width*wander, y=anchorY+swing.y;
  const turn=tilt+swing.turn-wander*88+(still?0:my*.36);
  const strapAngle=-Math.atan2(x,y+width*.28);
  const endY=y-width*.292*Math.cos(strapAngle), endX=x+width*.292*Math.sin(strapAngle);
  const ribbonLength=Math.hypot(endX,endY+.24*width);
  badge.style.transform='translate3d('+x+'px,'+swing.y+'px,0) rotate('+turn+'deg)';
  hook.style.top=(anchorY-.346*width)+'px';
  hook.style.transform='translateX(calc(-50% + '+x+'px)) translateY('+swing.y+'px) rotate('+strapAngle+'rad)';
  belt.style.top=(-.24*width)+'px';
  belt.style.height=(Math.round((ribbonLength+.003*width)*4)/4)+'px';
  belt.style.transform='translateX(-50%) rotate('+(-Math.atan2(endX,endY+.24*width))+'rad)';
}
function motion(t){
  frame=0;
  if(!onCover||document.hidden||modal.open||resume.open)return;
  const dt=clamp(.001,(t-last)/1000,.06);last=t;
  const k=grabbing?690:85, drag=grabbing?42:8.25;
  function step(axis,speed,stiffness,damping){
    if(reduce.matches){swing[axis]=aim[axis];swing[speed]=0;return;}
    const n=Math.ceil(dt*120),h=dt/n;
    for(let j=0;j<n;j++){
      swing[speed]+=(stiffness*(aim[axis]-swing[axis])-damping*swing[speed])*h;
      swing[axis]+=swing[speed]*h;
    }
  }
  step('x','u',k,drag);
  step('y','v',k*1.22,drag*1.3);
  step('turn','w',grabbing?270:65,grabbing?25:7.8);
  drawRig(t);
  const settling=Math.abs(swing.x)+Math.abs(swing.y)+Math.abs(swing.turn)+Math.abs(swing.w)+Math.abs(swing.v)+Math.abs(swing.u)>.04;
  if(!reduce.matches && (!about||grabbing||settling))wake();
}
function wake(){if(!frame && onCover)frame=requestAnimationFrame(motion)}
function pose(e){
  if(!grabbing||grabbing.id!==e.pointerId)return;
  const dx=e.clientX-grabbing.x,dy=e.clientY-grabbing.y;
  grabbing.travel=Math.max(grabbing.travel,Math.hypot(dx,dy));
  const extent=Math.max(32,halfView-width*.64);
  aim.x=clamp(-extent,dx+grabbing.baseX,extent);
  aim.y=clamp(Math.min(-10,width*.31-anchorY),dy+grabbing.baseY,Math.max(36,fieldHeight-centerY-width*.81));
  aim.turn=clamp(-32,-aim.x*.087+my*1.3,29);
  const threshold=clamp(36,width*.24,72);
  const ready=dy>=threshold;
  hero.style.setProperty('--progress',clamp(0,dy/threshold,1));
  hero.classList.toggle('pulled',ready);
  pullWord.textContent=ready?'松开查看简历':'向下拉动';
  grabbing.side=!ready && Math.abs(dx)>threshold*1.2;
  if(ready&&!grabbing.ready)tick([840],.023,.09);
  grabbing.ready=ready;
  badge.classList.toggle('ready',ready);
  wake();
}
badge.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||grabbing)return;
  grabbing={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0,baseX:swing.x,baseY:swing.y,ready:false};
  badge.setPointerCapture(e.pointerId);
  pullWord.textContent='向下拉动';hero.style.setProperty('--progress',0);hero.classList.add('dragging');tick([360],.035,.12);
});
badge.addEventListener('pointermove',pose);
function release(e,canFlip){
  if(!grabbing||grabbing.id!==e.pointerId)return;
  if(canFlip)pose(e);
  const showCV=canFlip&&grabbing.ready;
  const flip=canFlip&&!showCV&&(grabbing.travel<7||grabbing.side);
  grabbing=null;hero.classList.remove('dragging','pulled');badge.classList.remove('ready');
  if(badge.hasPointerCapture(e.pointerId))badge.releasePointerCapture(e.pointerId);
  aim={x:0,y:0,turn:0};swing.u*=.35;swing.v*=.35;swing.w*=.4;
  if(showCV) navigate('resume');else if(flip) navigate(about?'home':'about');else tick([300,420],.018,.1);
  wake();
}
badge.addEventListener('pointerup',e=>release(e,true));
badge.addEventListener('pointercancel',e=>release(e,false));
badge.addEventListener('lostpointercapture',e=>release(e,false));
badge.addEventListener('click',e=>{if(e.detail===0)navigate(about?'home':'about')});
window.addEventListener('pointermove',e=>{
  if(!onCover||e.pointerType!=='mouse')return;
  mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;
},{passive:true});
function setAbout(next){
  if(next===about)return;
  about=next;
  hero.classList.toggle('about-open',about);
  badge.setAttribute('aria-pressed',String(about));
  $('.face.back').setAttribute('aria-hidden',String(!about));
  $('.face.front').setAttribute('aria-hidden',String(about));
  badge.setAttribute('aria-label',about?'下拉查看简历，点击翻回正面':'下拉工牌打开简历，点击翻面看个人介绍');
  $('.intro').setAttribute('aria-hidden',String(!about));$('.intro').inert=!about;
  $('.mast').setAttribute('aria-hidden',String(about));
  $('.about-link').textContent=about?'封面':'关于我';
  $('.about-link').setAttribute('href',about?'#home':'#about');
  $('.about-link').classList.toggle('active',about);
  swing.w+=about?-51:59;
  tick(about?[522,660,785]:[785,660,522],.045,.19);wake();
}

$('.intro').inert=true;
new ResizeObserver(()=>{measureRig();wake()}).observe(rig);
new IntersectionObserver(([entry])=>{onCover=entry.isIntersecting;wake()}).observe(hero);
document.addEventListener('visibilitychange',wake);reduce.addEventListener('change',wake);
measureRig();wake();



// Print both project views on the same set of links.
projects.forEach((p,i)=>{
  const link=document.createElement('a');
  link.className='case-link '+p.slug;
  link.href='#project/'+p.slug;
  link.setAttribute('aria-label','打开'+p.name+'，'+p.type+'，共'+dimensions[p.slug].length+'页');
  link.style.setProperty('--tag',p.color);link.style.setProperty('--sheet',p.paper);
  const cover='<img decoding="async" fetchpriority="low" src="'+art(p,'01')+'" draggable="false" alt="">';
  link.innerHTML='<div class="case-picture" aria-hidden="true">'+
    '<div class="swing-tag"><i class="hanger"></i><div class="tab"><i></i></div>'+
    '<div class="tag-body"><div class="tag-art">'+cover+'</div><span class="cut-print">'+p.key+'<small>'+pad(dimensions[p.slug].length)+' PAGES</small></span>'+
    '<span class="number-patch"><b>'+(i+1)+'</b></span>'+
    '<strong class="case-sticker"><span>['+p.label+'_]</span><i class="barcode"></i></strong></div></div>'+
    '<div class="fold-panel"><div class="inset">'+cover+'</div>'+
    '<span class="fold-number">0'+(i+1)+'</span></div></div>'+
    '<div class="case-name"><div><h3>'+p.name+'</h3><span>'+p.type+'</span></div><i>'+icon('arrow')+'</i></div>';
  link.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduce.matches)return;
    const rect=link.getBoundingClientRect();
    link.style.setProperty('--angle',((e.clientX-rect.left)/rect.width-.5)*11+'deg');
  });
  link.addEventListener('pointerleave',()=>link.style.removeProperty('--angle'));
  shelf.appendChild(link);
});
function revealRack(){
  if(!reduce.matches)$$('.case-picture',shelf).forEach((el,i)=>{
    el.animate([{opacity:0,transform:'translateY(18px) rotate('+(i-1)*8+'deg) scale(.89)'},{opacity:1,transform:'none'}],{duration:440,delay:i*68,fill:'backwards',easing:'cubic-bezier(.16,.79,.28,1.04)'});
  });
}
const entrance=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){revealRack();entrance.disconnect()}},{threshold:.1});
entrance.observe(shelf);
$$('[data-layout]').forEach(button=>button.onclick=()=>{
  if(button.dataset.layout===shelf.dataset.view)return;
  shelf.dataset.view=button.dataset.layout;
  $$('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  revealRack();tick([660],.027);
});

// Reserve the real artboard heights before loading. Only decode pages near the viewport.
const sheets=$('.sheets'),chapters=$('.contents'),mobileIndex=$('.mobile-contents select');
const dots=$('.project-dots'),paging=$$('.counter');
let active=-1,current=0,readerFrame=0,positions=[],loader;
dots.innerHTML=projects.map((p,i)=>'<a title="'+p.name+'" aria-label="'+p.name+'" href="#project/'+p.slug+'"><em style="background:'+p.color+'">'+pad(i+1)+'</em><span>'+p.name+'</span></a>').join('');
function loadPage(n){
  const frame=sheets.children[n-1];
  if(!frame||$('img',frame))return;
  const p=projects[active],img=new Image();
  img.alt=p.name+' · 第 '+n+' 页';img.decoding='async';
  img.onload=()=>frame.classList.add('loaded');
  img.onerror=()=>{frame.classList.add('failed');img.remove()};
  frame.classList.remove('failed');frame.appendChild(img);img.src=art(p,pad(n));
}
function loadNearby(){
  loader?.disconnect();
  loader=new IntersectionObserver(entries=>{
    for(const {isIntersecting,target} of entries){
      if(!target.isConnected)continue;
      if(isIntersecting)loadPage(+target.dataset.n);
      else if(!zoom.open && Math.abs(+target.dataset.n-current)>2){
        $('img',target)?.remove();target.classList.remove('loaded');
      }
    }
  },{root:modal,rootMargin:'150% 0px'});
  for(const page of sheets.children)loader.observe(page);
}
function readPositions(){
  if(!modal.open)return;
  const start=sheets.getBoundingClientRect().top-modal.getBoundingClientRect().top+modal.scrollTop;
  positions=Array.from(sheets.children,el=>start+el.offsetTop);
  highlight();
}
new ResizeObserver(readPositions).observe(sheets);
function headroom(){return $('.view-head',modal).offsetHeight+$('.mobile-contents').offsetHeight}
function highlight(){
  readerFrame=0;
  if(!modal.open||active<0||!positions.length)return;
  const pos=modal.scrollTop+headroom()+Math.min(95,modal.clientHeight*.12);
  let index=0;
  while(index+1<positions.length&&positions[index+1]<=pos)index++;
  const progress=modal.scrollTop/Math.max(1,modal.scrollHeight-modal.clientHeight);
  $('.read-progress').style.transform='scaleX('+progress+')';
  if(current===index+1)return;
  current=index+1;loadPage(current);
  const count=positions.length;
  paging.forEach(text=>text.textContent=pad(current)+' / '+pad(count));
  $('.page-prev').disabled=current===1;$('.page-next').disabled=current===count;
  const section=projects[active].chapters.filter(([n])=>n<=current).at(-1)[0];
  $$('.contents button').forEach(btn=>btn.setAttribute('aria-current',+btn.dataset.page===section?'true':'false'));
  mobileIndex.value=String(section);
}
modal.addEventListener('scroll',()=>{if(!readerFrame)readerFrame=requestAnimationFrame(highlight)},{passive:true});
function goPage(n){
  if(!positions[n-1])return;
  loadPage(n);
  const top=positions[n-1]-headroom();
  modal.scrollTo({top,behavior:reduce.matches||Math.abs(modal.scrollTop-top)>modal.clientHeight*2?'instant':'smooth'});
  tick([585],.022);
}
mobileIndex.onchange=()=>goPage(+mobileIndex.value);
chapters.onclick=e=>{const b=e.target.closest('[data-page]');if(b)goPage(+b.dataset.page)};
$('.page-prev').onclick=()=>goPage(current-1);
$('.page-next').onclick=()=>goPage(current+1);
$('.first-page').onclick=()=>modal.scrollTo({top:0,behavior:'instant'});
$('.mobile-zoom').onclick=()=>openZoom(current);
sheets.onclick=e=>{
  const sheet=e.target.closest('.sheet');if(!sheet)return;
  const n=+sheet.dataset.n;
  if(sheet.classList.contains('failed')){loadPage(n);return}
  const r=sheet.getBoundingClientRect();
  openZoom(n,e.detail===0?0:clamp(0,(e.clientY-r.top)/r.height,1));
};
function showProject(index){
  const p=projects[index],next=projects[(index+1)%projects.length],sizes=dimensions[p.slug];
  active=index;current=0;positions=[];
  modal.style.setProperty('--current',p.color);
  $('.project-type').textContent=p.en;
  $('#project-heading').textContent=p.name;
  $('.caption').textContent=p.caption;
  $('.lead').textContent=p.intro;
  chapters.innerHTML=p.chapters.map(([n,title])=>'<button data-page="'+n+'"><small>'+pad(n)+'</small>'+title+icon('arrow')+'</button>').join('');
  mobileIndex.innerHTML=p.chapters.map(([n,title])=>'<option value="'+n+'">'+pad(n)+'　'+title+'</option>').join('');
  $$('.project-dots a').forEach((a,i)=>a.setAttribute('aria-current',i===index?'page':'false'));
  $('.next-project').href='#project/'+next.slug;
  $('.next-project span').textContent=next.name;
  sheets.innerHTML=sizes.map(([w,h],i)=>'<button class="sheet" data-n="'+(i+1)+'" data-index="'+pad(i+1)+'" style="aspect-ratio:'+w+'/'+h+'" aria-label="放大'+p.name+'第'+(i+1)+'页"><span class="expand" aria-hidden="true">'+icon('expand')+'</span></button>').join('');
  loadPage(1);
  if(!modal.open)modal.showModal();
  else $('.exit-view').focus({preventScroll:true});
  modal.scrollTop=0;$('.info').scrollTop=0;readPositions();loadNearby();tick([520,780],.024,.21);
}
function leaveProject(){
  if(!modal.open)return;
  loader?.disconnect();modal.close();sheets.replaceChildren();active=-1;positions=[];current=0;
}

const zoomCanvas=$('.zoom-canvas');
let magnify=1,pan;
function sizeArt(scale=1,x=.5,y=.5){
  const art=$('.asset',zoomCanvas);if(!art)return;
  const img=$('img',art),w=zoomCanvas.clientWidth,h=zoomCanvas.clientHeight;
  
  const ratio=Number(img.getAttribute('width'))/Number(img.getAttribute('height'));
  const xp=(zoomCanvas.scrollLeft+x*w)/Math.max(1,zoomCanvas.scrollWidth);
  const yp=(zoomCanvas.scrollTop+y*h)/Math.max(1,zoomCanvas.scrollHeight);
  magnify=clamp(1,scale,4);
  const fit=Math.min(w,1760);
  art.style.width=Math.round(fit*magnify)+'px';
  art.style.height=Math.round(fit*magnify/ratio)+'px';
  zoomCanvas.scrollLeft=xp*zoomCanvas.scrollWidth-x*w;zoomCanvas.scrollTop=yp*zoomCanvas.scrollHeight-y*h;
  $('[data-zoom=fit]').textContent=Math.round(magnify*100)+'%';
  $('[data-zoom=out]').disabled=magnify===1;$('[data-zoom=in]').disabled=magnify===4;
  zoomCanvas.classList.toggle('magnified',magnify>1);
}
function openZoom(n,at=0){
  const p=projects[active],[w,h]=dimensions[p.slug][n-1];
  zoomCanvas.innerHTML='<div class="asset"><img src="'+art(p,pad(n))+'" width="'+w+'" height="'+h+'" alt="'+p.name+'第'+n+'页"></div>';
  zoom.showModal();zoomCanvas.focus({preventScroll:true});sizeArt(1);
  zoomCanvas.scrollTo(0,Math.max(0,zoomCanvas.scrollHeight*at-zoomCanvas.clientHeight*.45));tick([695]);
}
function closeZoom(){zoom.close();zoomCanvas.replaceChildren();pan=null}
zoom.addEventListener('cancel',e=>{e.preventDefault();closeZoom()});
$('.zoom-exit').onclick=closeZoom;
zoomCanvas.addEventListener('click',e=>{
  if(pan?.moved){pan=null;return}
  if(e.target===zoomCanvas)closeZoom();
  else sizeArt(magnify===1?2:1,e.clientX/innerWidth,e.clientY/innerHeight);
});
zoomCanvas.addEventListener('pointerdown',e=>{
  pan=null;
  if(e.pointerType==='touch')return;
  pan={x:e.clientX,y:e.clientY,l:zoomCanvas.scrollLeft,t:zoomCanvas.scrollTop};
});
zoomCanvas.addEventListener('pointermove',e=>{
  if(pan&&e.buttons){
    if(Math.hypot(e.clientX-pan.x,e.clientY-pan.y)>4)pan.moved=true;
    zoomCanvas.scrollTo(pan.l-e.clientX+pan.x,pan.t-e.clientY+pan.y);
  }
});
$$('[data-zoom]').forEach(b=>b.onclick=()=>sizeArt(b.dataset.zoom==='fit'?1:magnify+(b.dataset.zoom==='in'?.5:-.5)));
window.addEventListener('resize',()=>{if(zoom.open)sizeArt(magnify);if(modal.open)readPositions()});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(zoom.open){
    if(e.key==='+'||e.key==='=')sizeArt(magnify+.5);
    if(e.key==='-')sizeArt(magnify-.5);
    return;
  }
  if(modal.open&&e.target!==mobileIndex){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();goPage(current+(e.key==='ArrowLeft'?-1:1))}
  }else if(!resume.open && e.key==='Escape' && about && onCover)navigate('home');
});

// Preserve the entry page when closing a project opened from the CV.
if('scrollRestoration' in history)history.scrollRestoration='manual';
let returnTo='works',lastCvScroll=0,lastShelfScroll=0;
function navigate(route,replace=false){
  const isProject=route.startsWith('project/');
  const origin=isProject?(resume.open?'resume':modal.open?returnTo:'works'):null;
  if(location.hash!=='#'+route){
    try{history[replace||(isProject&&modal.open)?'replaceState':'pushState']({origin},'','#'+route)}
    catch{location.hash=route;return}
  }
  applyRoute(false);
}
function applyRoute(instant){
  const dest=location.hash.slice(1);
  const next=projects.findIndex(p=>dest==='project/'+p.slug);
  if(zoom.open)closeZoom();
  const hadProject=modal.open,hadCV=resume.open;
  if(hadCV){lastCvScroll=resume.scrollTop;resume.close()}
  if(next===-1)leaveProject();
  document.documentElement.classList.toggle('modal-open',next!==-1||dest==='resume');
  if(next!==-1){
    if(!hadProject&&!hadCV)lastShelfScroll=scrollY;
    returnTo=history.state?.origin||(hadCV?'resume':'works');
    showProject(next);return;
  }
  if(dest==='resume'){
    resume.showModal();resume.scrollTop=hadProject?lastCvScroll:0;
    tick([440,590,880],.036,.17);return;
  }
  if(dest!=='works')setAbout(dest==='about');
  let top=dest==='works'?works.offsetTop:0;
  if(hadProject&&dest==='works'&&returnTo==='works'&&lastShelfScroll>hero.offsetHeight*.65)top=lastShelfScroll;
  window.scrollTo({top,behavior:instant||reduce.matches||hadProject||hadCV?'instant':'smooth'});wake();
}
function exitProject(){navigate(returnTo,true)}
$('.exit-view').onclick=exitProject;
modal.addEventListener('cancel',e=>{e.preventDefault();exitProject()});
resume.addEventListener('cancel',e=>{e.preventDefault();navigate('home',true)});
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();tick([530],.023);navigate(a.hash.slice(1),a.matches('.return-cover,.close-view'));
});
function scrollState(){
  const away=scrollY>hero.offsetHeight*.59;
  document.body.classList.toggle('away',away);
  $('.work-link').classList.toggle('active',away);
  const aboutNav=$('.about-link');
  if(aboutNav.getAttribute('href')===(about&&!away?'#home':'#about'))return;
  aboutNav.textContent=about&&!away?'封面':'关于我';
  $('.about-link').setAttribute('href',about&&!away?'#home':'#about');
  $('.about-link').classList.toggle('active',about&&!away);
}
window.addEventListener('scroll',scrollState,{passive:true});
window.addEventListener('hashchange',()=>applyRoute(false));
if(location.hash)applyRoute(true);
scrollState();


