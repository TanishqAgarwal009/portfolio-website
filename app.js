let concepts = [], skills = [], content;
const $ = s => document.querySelector(s);

function cover(p){const el=document.createElement('div');el.className='cover';el.style.background=p.bg;el.style.color=p.color;const icon=document.createElement('span');icon.textContent=p.symbol;el.append(icon);
 if(p.media?.length){
  const item=p.media[0], media=document.createElement(item.type==='video'?'video':'img');
  media.className='cover-media';
  if(item.type==='video'){media.muted=true;media.loop=true;media.playsInline=true;media.preload='metadata';
   el.addEventListener('pointerenter',()=>media.play().catch(()=>{}));el.addEventListener('pointerleave',()=>media.pause());
  }else{media.alt=item.alt||p.title;media.loading='lazy'}
  media.src=item.src;el.append(media);
 }
 return el}
function renderCollections(){
 $('.skills').replaceChildren();
 skills.forEach(([name,desc],i)=>{const card=document.createElement('article');card.className='skill';const num=document.createElement('b');num.textContent=String(i+1).padStart(2,'0');const h=document.createElement('h3');h.textContent=name;const p=document.createElement('p');p.textContent=desc;card.append(num,h,p);$('.skills').append(card)});
}
$('#close').onclick=()=>$('#detail').close();
$('#detail').addEventListener('click',e=>{if(e.target===$('#detail'))$('#detail').close()});
$('#menu').onclick=()=>{const open=$('#links').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open))};
document.querySelectorAll('#links a').forEach(a=>a.onclick=()=>{$('#links').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')});
if(window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 gsap.from('.personal-heading',{y:8,duration:.65,ease:'power2.out',clearProps:'transform'});
}

function socialLinks(target, socials){
 target.replaceChildren();
 socials.forEach(item=>{try{const url=new URL(item.url);if(!['https:','http:'].includes(url.protocol))return;const a=document.createElement('a');a.href=url.href;a.textContent=item.label;a.target='_blank';a.rel='noopener noreferrer';target.append(a)}catch{}});
}
function portraitImage(target,src,alt){
 const img=target.querySelector('.hero-portrait-image');
 const placeholder=target.querySelector('.portrait-placeholder');
 const fallback='assets/hero-portrait.png';
 img.alt=alt;
 img.onload=()=>{img.hidden=false;placeholder.hidden=true};
 img.onerror=()=>{
  if(img.getAttribute('src')!==fallback){img.src=fallback;return}
  img.hidden=true;placeholder.hidden=false;
 };
 const desired=src||fallback;
 if(img.getAttribute('src')!==desired||!img.complete||!img.naturalWidth)img.src=desired;
}
function populate(data){
 data.doors?.forEach(door=>{
  if(door.id==='web & automations'&&door.title==='Web Development & Creative Design')
   door.title='Web Development and Softwares';
 });
 content=data;const p=data.profile;concepts=data.projects;skills=data.skills;
 const portrait=$('#hero-portrait');
 portrait.classList.toggle('cutout',!!p.portraitCutout);
 portraitImage(portrait,p.portrait,'Portrait of '+p.name);
 configureContact(p,data.doors||[]);
 renderDoors((data.doors || []).filter(d=>d.enabled!==false));
 const doorsText=data.doorSection||{};
 if(typeof doorsText.eyebrow==='string')$('#services-eyebrow').textContent=doorsText.eyebrow;
 if(typeof doorsText.heading==='string')$('#services-heading').textContent=doorsText.heading;
 if(typeof doorsText.description==='string')$('#services-description').textContent=doorsText.description;
 $('#initials').textContent=p.initials;$('#brand-name').textContent=p.name;
 $('#owner-name').textContent=p.name;
 if(data.hero?.heading)$('.personal-heading').textContent=data.hero.heading;
 if(data.hero?.subtitle)$('.hero .iam').textContent=data.hero.subtitle;
 if(data.hero?.background)$('.hero').style.background=data.hero.background;
 const heroButtons=[...document.querySelectorAll('.hero .actions a')];
 ['primary','secondary'].forEach((key,i)=>{
  const button=heroButtons[i], settings=data.hero?.[key];
  if(!button||!settings)return;
  if(settings.text)button.textContent=settings.text;
  if(settings.link&&/^(#|https?:\/\/|mailto:)/i.test(settings.link))button.href=settings.link==='#work'?'#creative-world':settings.link;
 });
 $('#designation').textContent=p.title;$('#hero-intro').textContent=p.intro;
 
 document.title=p.name+' — Creative Portfolio';
 $('.portrait-initials').textContent=p.initials;
 if(!p.available)$('#availability').textContent='UNAVAILABLE FOR PROJECTS';
 socialLinks($('#hero-socials'),p.socials);
 setupShowcases();
 setupNotebook(data.notebook);setupSectionReveals();renderAboutEditorial(data);renderStudioJourney(data);
}
if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
 const portrait=$('#hero-portrait');
 portrait.addEventListener('pointermove',e=>{const r=portrait.getBoundingClientRect();portrait.style.setProperty('--px',((e.clientX-r.left)/r.width-.5)*10+'px');portrait.style.setProperty('--py',((e.clientY-r.top)/r.height-.5)*10+'px')});
 portrait.addEventListener('pointerleave',()=>{portrait.style.setProperty('--px','0px');portrait.style.setProperty('--py','0px')});
 document.querySelectorAll('.primary').forEach(el=>{el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.transform='translate('+((e.clientX-r.left-r.width/2)*.1)+'px,'+((e.clientY-r.top-r.height/2)*.15)+'px)'});el.addEventListener('pointerleave',()=>el.style.transform='')});
}

if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
 const cursor=document.createElement('div');cursor.className='view-cursor';cursor.textContent='VIEW PROJECT';cursor.setAttribute('aria-hidden','true');document.body.append(cursor);
 document.addEventListener('pointermove',e=>{
  const card=e.target.closest('.project');cursor.classList.toggle('visible',!!card);
  cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';
 },{passive:true});
 document.addEventListener('pointerleave',()=>cursor.classList.remove('visible'));
}

function renderDoors(doors){
 const grid=$('.doors');
 grid.replaceChildren();
 const icons={
  social:'<path d="M4 11v5l12 4V7L4 11Zm12-4 3-3v19l-3-3M7 17l2 6h4l-2-5M22 10l2-2M22 16l2 2"/>',
  video:'<rect x="3" y="8" width="19" height="15" rx="2"/><path d="M3 8l17-5 2 5M8 6l3 3m4-5 3 3M10 13l6 3-6 4z"/>',
  design:'<path d="M13 3a10 10 0 1 0 0 20h2c2 0 3-2 2-4l-1-2c-1-2 1-3 3-3h1c3 0 4-2 3-5-2-4-6-6-10-6Z"/><circle cx="8" cy="11" r="1.5"/><circle cx="12" cy="7" r="1.5"/><circle cx="17" cy="9" r="1.5"/>',
  web:'<circle cx="13" cy="13" r="10"/><ellipse cx="13" cy="13" rx="4" ry="10"/><path d="M3 13h20M5 7h16M5 19h16"/>'
 };
 const world=$('.world');
 const preview=document.createElement('aside');preview.className='gate-preview';preview.setAttribute('aria-live','polite');
 const previewTitle=document.createElement('h3'),previewDescription=document.createElement('p');
 preview.append(previewTitle,previewDescription);world.append(preview);
 let previewIndex=-1;
 let lastScroll=-Infinity;
 function positionPreview(){
  const selected=grid.querySelectorAll('.door')[previewIndex];if(!selected)return;
  const wall=world.getBoundingClientRect(),gate=selected.querySelector('.door-frame').getBoundingClientRect();
  const width=preview.getBoundingClientRect().width;
  const margin=wall.width*.1;
  const center=previewIndex>=2?(wall.left+margin+gate.left)/2:(gate.right+wall.right-margin)/2;
  const left=Math.max(margin,Math.min(wall.width-margin-width,center-wall.left-width/2));
  world.style.setProperty('--preview-x',left+'px');
 }
 addEventListener('resize',positionPreview);
 function clearPreview(){
  previewIndex=-1;
  world.classList.remove('is-previewing','preview-left');
  grid.querySelectorAll('.door').forEach(d=>d.classList.remove('is-selected'));
 }
 addEventListener('scroll',()=>{
  lastScroll=performance.now();
  if(!document.activeElement?.matches(':focus-visible'))clearPreview();
 },{passive:true});
 function showPreview(link,item,i){
  previewIndex=i;positionPreview();
  grid.querySelectorAll('.door').forEach(d=>d.classList.toggle('is-selected',d===link));
  world.classList.toggle('preview-left',i>=2);world.classList.add('is-previewing');
  previewTitle.textContent=item.title;previewDescription.textContent=item.description;
 }
 doors.forEach((item,i)=>{
  const link=document.createElement('a');link.className='door';link.href='#showcase-'+item.id;
  link.style.setProperty('--door-color',item.color || '#ffd600');
  if(item.gateColor)link.style.setProperty('--custom-gate-color',item.gateColor);
  const frame=document.createElement('div');frame.className='door-frame';
  const panel=document.createElement('div');panel.className='door-panel';
   const plaque=document.createElement('span');plaque.className='door-plaque';
   const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
   icon.setAttribute('viewBox','0 0 26 26');icon.setAttribute('aria-hidden','true');
   icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.6');
   icon.setAttribute('stroke-linecap','round');icon.setAttribute('stroke-linejoin','round');icon.innerHTML=icons[item.id]||icons.web;
   const name=document.createElement('span');name.textContent=item.title;plaque.append(icon,name);
   link.setAttribute('aria-label',item.title+' — '+item.caption);
   frame.setAttribute('aria-hidden','true');
  const inset=document.createElement('span');inset.className='door-inset';
  const handle=document.createElement('span');handle.className='door-handle';
  const edge=document.createElement('span');edge.className='door-edge';
   panel.append(plaque,inset,handle,edge);frame.append(panel);
   link.append(frame);grid.append(link);
   link.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&matchMedia('(min-width: 901px)').matches&&
       performance.now()-lastScroll>180&&Math.hypot(e.movementX,e.movementY)>2&&previewIndex!==i)
      showPreview(link,item,i);
   });
   link.addEventListener('pointerleave',()=>{if(link.classList.contains('is-selected'))clearPreview()});
   link.addEventListener('focus',()=>{if(link.matches(':focus-visible')&&matchMedia('(min-width: 901px)').matches)showPreview(link,item,i)});
   link.addEventListener('blur',clearPreview);
  link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
    enterDoor(link,item.id,clearPreview);
  });
 });
}

const motionAllowed=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
let gateEntering=false;
function enterDoor(link,id,clearPreview){
 if(gateEntering)return;
 const finish=()=>{gateEntering=false;clearPreview();history.pushState({showcase:true},'',link.href);openShowcase(id)};
 if(!window.gsap||!motionAllowed()){finish();return}
 const source=link.querySelector('.door-frame'),r=source.getBoundingClientRect();
 if(r.width<1||r.height<1){finish();return}
 gateEntering=true;
 const overlay=document.createElement('div');overlay.className='gate-flight';overlay.setAttribute('aria-hidden','true');
 const frame=source.cloneNode(true);frame.classList.add('flight-frame');
 const color=getComputedStyle(source.querySelector('.door-panel')).backgroundColor;
 frame.style.setProperty('--gate-color',color);
 Object.assign(frame.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 overlay.append(frame);document.body.append(overlay);
 const panel=frame.querySelector('.door-panel');
 const zoom=Math.max(innerWidth/r.width,innerHeight/r.height)*1.25;
 gsap.timeline({onComplete:()=>{finish();overlay.remove()}})
  .to(overlay,{backgroundColor:'rgba(16,25,28,.75)',duration:.35},0)
  .to(panel,{rotationY:105,duration:.8,ease:'power2.inOut'},0)
  .to(frame,{scale:zoom,x:innerWidth/2-r.left-r.width/2,y:innerHeight/2-r.top-r.height/2,duration:1,ease:'power2.inOut'},.1)
  .to(overlay,{backgroundColor:'#172226',duration:.4},.65);
}

function setupNotebook(settings){
 if(!settings)return;
 const book=$('.skill-badge'),rotor=$('.badge-rotor'),front=$('#skill-front'),back=$('#skill-back'),toggle=$('#notebook-toggle');
 const skills=(settings.skills||[]).filter(s=>s&&!(settings.disabledSkills||[]).includes(s));
 if(!skills.length){book.hidden=true;toggle.hidden=true;return}
 const vars={'--page-front':settings.front,'--page-back':settings.reverse,'--front-ink':settings.frontText,'--back-ink':settings.reverseText};
 Object.entries(vars).forEach(([key,value])=>{if(value)book.style.setProperty(key,value)});
 book.style.setProperty('--notebook-font',Math.max(16,Math.min(42,Number(settings.fontSize)||30))+'px');
 let index=0,timer,flipping=false,playing=!!settings.auto&&motionAllowed();
 const interval=Math.max(1500,Math.min(15000,Number(settings.interval)||3800));
 front.textContent=skills[0];back.textContent=skills[1%skills.length];
 function schedule(){clearTimeout(timer);if(playing&&skills.length>1&&!flipping)timer=setTimeout(flip,interval)}
 function flip(){
  if(flipping)return;flipping=true;index=(index+1)%skills.length;
  const done=()=>{flipping=false;schedule()};
  if(!motionAllowed()){front.textContent=skills[index];done();return}
  if(window.gsap){
   const tl=gsap.timeline({onComplete:done});
   tl.to(rotor,{rotationX:-65,scale:1.025,duration:.42,ease:'power2.in'})
    .add(()=>{const old=front.textContent;front.textContent=skills[index];back.textContent=old;rotor.classList.toggle('dark');})
    .fromTo(rotor,{rotationX:65,scale:1.025},{rotationX:0,scale:1,duration:.55,ease:'power2.out'});
  }else{
   rotor.style.transition='transform .42s ease-in';rotor.style.transform='rotateX(-65deg) scale(1.025)';
   setTimeout(()=>{front.textContent=skills[index];rotor.classList.toggle('dark');rotor.style.transition='none';rotor.style.transform='rotateX(65deg) scale(1.025)';void rotor.offsetWidth;rotor.style.transition='transform .55s ease-out';rotor.style.transform='rotateX(0deg) scale(1)';setTimeout(done,550)},420);
  }
 }
 function label(){toggle.textContent=playing?'Ⅱ':'▶';toggle.setAttribute('aria-label',playing?'Pause skill rotation':'Play skill rotation')}
   const next=$('#skill-next');
   if(next){next.hidden=skills.length<2;next.onclick=()=>{if(!flipping){clearTimeout(timer);flip()}}}
 toggle.hidden=skills.length<2;toggle.onclick=()=>{playing=!playing;label();schedule()};
 label();schedule();
}

function setupSectionReveals(){
 if(!('IntersectionObserver' in window)||!motionAllowed())return;
 const elements=[...document.querySelectorAll('.world-heading, .doors, .section > h2, .section > .about-grid, .section > .projects, .section > .services, .section > .cases, .section > .gallery, .section > .skills, .section > .experience-layout, .section > .contact-grid, .section > .muted')];
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.remove('await-reveal');observer.unobserve(entry.target)}
 }),{rootMargin:'0px 0px -4% 0px',threshold:0});
 elements.forEach(el=>{
  if(el.getBoundingClientRect().top>innerHeight){el.classList.add('await-reveal');observer.observe(el)}
 });
}
let activeShowcase=null,showcaseOrigin=0;
function openShowcase(id){
 const door=content?.doors.find(d=>d.id===id);if(!door)return;
 const dialog=$('#showcase'),body=$('#showcase-content');
 if(!dialog.open)showcaseOrigin=window.scrollY;
 if(closingShowcase){clearTimeout(showcaseCloseTimer);closingShowcase=false;dialog.classList.remove('leaving')}
 activeShowcase=id;body.replaceChildren();
 renderGateGallery(body,door,concepts,content.videoCategories);
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;document.body.classList.add('showcase-open');
}
let closingShowcase=false,showcaseCloseTimer=0;
function returnThroughDoor(id){
 const link=[...document.querySelectorAll('.door')].find(el=>el.getAttribute('href')==='#showcase-'+id);
 const source=link?.querySelector('.door-frame');
 if(!source||!motionAllowed())return;
 if(!window.gsap){
  source.querySelector('.door-panel')?.animate(
   [{transform:'rotateY(85deg)',opacity:.5},{transform:'rotateY(0deg)',opacity:1}],
   {duration:1150,easing:'cubic-bezier(.2,.7,.2,1)'}
  );
  return;
 }
 const r=source.getBoundingClientRect();
 if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight)return;
 const overlay=document.createElement('div');overlay.className='gate-flight';overlay.setAttribute('aria-hidden','true');
 const frame=source.cloneNode(true);frame.classList.add('flight-frame');
 frame.style.setProperty('--gate-color',getComputedStyle(source.querySelector('.door-panel')).backgroundColor);
 Object.assign(frame.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 overlay.append(frame);document.body.append(overlay);
 const panel=frame.querySelector('.door-panel');
 const zoom=Math.max(innerWidth/r.width,innerHeight/r.height)*1.25;
 gsap.set(overlay,{backgroundColor:'#172226'});
 gsap.set(frame,{scale:zoom,x:innerWidth/2-r.left-r.width/2,y:innerHeight/2-r.top-r.height/2});
 gsap.set(panel,{rotationY:105});
 gsap.timeline({onComplete:()=>overlay.remove()})
  .to(overlay,{backgroundColor:'rgba(16,25,28,.75)',duration:.45},0)
  .to(frame,{scale:1,x:0,y:0,duration:1.35,ease:'power2.inOut'},0)
  .to(panel,{rotationY:0,duration:1.1,ease:'power2.inOut'},.25)
  .to(overlay,{backgroundColor:'rgba(16,25,28,0)',duration:.55},.8);
}
function closeShowcase(returnToDoors=false){
 const dialog=$('#showcase');if(closingShowcase)return;
 closingShowcase=true;dialog.classList.add('leaving');
 const returningId=activeShowcase;
 const finish=()=>{
  if(dialog.open)dialog.close();
  dialog.classList.remove('leaving');activeShowcase=null;closingShowcase=false;
  document.body.classList.remove('showcase-open');
  if(returnToDoors){$('#creative-world').scrollIntoView({behavior:'instant'});}
  else window.scrollTo({top:showcaseOrigin,behavior:'instant'});
  returnThroughDoor(returningId);
 };
 showcaseCloseTimer=setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?0:300);
}
function setupShowcases(){
 const dialog=$('#showcase');
 function sync(){
  const raw=location.hash.match(/^#showcase-(.+)$/)?.[1];
  let id=raw;try{if(raw)id=decodeURIComponent(raw)}catch{}
  if(id && content.doors.some(d=>d.id===id)){if(activeShowcase!==id)openShowcase(id)}
  else if(activeShowcase)closeShowcase();
 }
 $('#back-doors').onclick=()=>{
  history.replaceState(null,'','#creative-world');closeShowcase(true);
 };
 dialog.addEventListener('cancel',e=>{e.preventDefault();$('#back-doors').click()});
 addEventListener('popstate',sync);addEventListener('hashchange',sync);sync();
}

const draftPreview=new URLSearchParams(location.search).get('preview')==='draft';
const loadContent=draftPreview
 ? PortfolioDraft.read().then(data=>{if(!data)throw Error('No local draft');return data})
 : fetch('/api/portfolio',{cache:'no-store'}).then(r=>r.ok?r:fetch('content.json',{cache:'no-store'})).catch(()=>fetch('content.json',{cache:'no-store'})).then(r=>{if(!r.ok)throw Error('Content unavailable');return r.json()});
loadContent.then(populate).catch(()=>{
 $('#hero-intro').textContent=draftPreview?'No local draft is available. Save a draft in the editor first.':'Content could not be loaded. Serve this folder using a local HTTP server.';
});
if(!draftPreview&&'BroadcastChannel' in window){
 const channel=new BroadcastChannel('portfolio-content');
 channel.onmessage=event=>{if(event.data==='updated')location.reload()};
}

