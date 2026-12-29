function gateElement(tag, className, text) {
 const el=document.createElement(tag);
 if(className)el.className=className;
 if(text!=null)el.textContent=text;
 return el;
}
function gateLink(value) {
 try {const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:''}
 catch{return ''}
}
function gateReelEmbed(value) {
 try {
  const url=new URL(value);
  const id=url.pathname.match(/^\/(?:reel|reels)\/([\w-]+)/)?.[1];
  return /(^|\.)instagram\.com$/i.test(url.hostname)&&id?'https://www.instagram.com/reel/'+id+'/embed/':'';
 }catch{return ''}
}
function renderVideoCategories(body,categories,projects=[]) {
 const groups=categories||[],ratios=['9:16','1:1','16:9'];
 let rendered=false;
 groups.forEach(group=>{
  const entries=(group.videos||[]).map((item,index)=>{
   const source=videoSource(item.url)||videoSource(item.previewVideo)||(item.cover?{kind:'image',url:item.cover}:null);
   return source?{item,source,category:group.name||'Video category',number:index+1}:null;
  }).filter(Boolean);
  if(!entries.length)return;
  rendered=true;
  const section=gateElement('section','video-category');
  section.append(gateElement('h3','gate-work-heading',group.name||'Video category'));
  ratios.forEach(ratio=>{
   const items=entries.filter(entry=>(ratios.includes(entry.item.aspectRatio)?entry.item.aspectRatio:'9:16')===ratio);
   if(!items.length)return;
   const grid=gateElement('div','gate-work-grid video-ratio-grid');grid.dataset.aspectRatio=ratio;section.append(grid);
   items.forEach(({item,source,category,number})=>{
   const card=gateElement('article','gate-work-card');
   const media=gateElement('div','gate-work-media');media.dataset.aspectRatio=ratio;
   if(item.cover)media.classList.add('has-cover');
   const action=gateElement('button','video-play-trigger');
   action.type='button';action.setAttribute('aria-label',(source.kind==='image'?'View ':'Play ')+(item.title||'video'));
   action.append(gateElement('span','',source.kind==='image'?'↗':'▶'));
   action.onclick=()=>{
    stop();
    const detail=document.querySelector('#detail-body'),dialog=document.querySelector('#detail');
    detail.replaceChildren();
    dialog.dataset.aspectRatio=ratio;
    if(item.title)detail.append(gateElement('h2','',item.title));
    const native=video&&!video.error;
    if(source.kind==='image'){
     const image=gateElement('img','detail-media');image.src=source.url;image.alt=item.title||category;detail.append(image);
     dialog.showModal();
    }else if(source.kind==='instagram'){
     const player=gateElement('iframe','gate-reel-player');player.title=(item.title||'Instagram')+' reel preview';
     player.allow='autoplay; fullscreen';player.src=source.embed;detail.append(player);
     dialog.showModal();
    }else if(native){
     const player=gateElement('video','detail-media');player.src=video.currentSrc||video.src;
     player.controls=true;player.playsInline=true;detail.append(player);
     dialog.showModal();player.play().catch(()=>{});
    }else{
     detail.append(gateElement('p','','Video could not be loaded. Check the video URL or upload.'));
     dialog.showModal();
    }
    dialog.addEventListener('close',()=>detail.replaceChildren(),{once:true});
   };
   let instagramLink=null;
   if(source.kind==='instagram'){
    instagramLink=gateElement('a','video-instagram-link','View on Instagram ↗');
    instagramLink.href=source.url;instagramLink.target='_blank';instagramLink.rel='noopener noreferrer';
   }
   let video=null,frame=null;
   const fallback=()=>{if(!media.querySelector('.gate-work-placeholder'))media.prepend(gateElement('span','gate-work-placeholder','▶'))};
   if(item.cover){
    const img=gateElement('img');img.src=item.cover;img.alt=item.title||category;img.loading='lazy';
    img.onerror=()=>{img.remove();if(!video)fallback()};media.append(img);
   }
   const preview=videoPreviewForCard(item,projects)||(source.kind==='video'?source.url:'');
   let hovering=false;
   if(preview){
    video=gateElement('video','gate-native-preview');video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.preload='auto';video.src=preview;
    // Seeking during metadata loading can abort the pending play() request.
    video.addEventListener('canplay',()=>{if(hovering&&video&&video.paused)playPreview()});
    video.addEventListener('playing',()=>{
     if(hovering)media.classList.add('is-previewing');
     else video?.pause();
    });
    video.addEventListener('error',()=>{video.remove();video=null;if(!media.querySelector('img'))fallback()},{once:true});media.append(video);
   }else if(source.kind==='instagram'&&!item.cover){
    frame=gateElement('iframe','gate-reel-cover');frame.title='Instagram reel preview';
    frame.allow='autoplay; fullscreen';frame.loading='lazy';frame.tabIndex=-1;
    frame.setAttribute('scrolling','no');frame.src=source.embed;media.append(frame);
   }else if(!item.cover&&source.kind!=='image')fallback();
   media.append(action);if(instagramLink)media.append(instagramLink);
   function playPreview(){
    if(!video||!hovering)return;
    video.muted=true;
    const request=video.play();
    if(request)request.catch(()=>{ /* Retry on canplay if the file was still loading. */ });
   }
   const start=()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    hovering=true;
    if(video)playPreview();
   };
   const stop=()=>{
    hovering=false;
    media.classList.remove('is-previewing');
    if(video){video.pause();try{video.currentTime=0}catch{}}
   };
   card.addEventListener('mouseenter',start);
   card.addEventListener('mouseleave',stop);
   action.addEventListener('focus',start);action.addEventListener('blur',stop);
   card.append(media);
   if(item.title||item.description||number){
    const copy=gateElement('div','video-card-copy');
    copy.append(gateElement('small','',category+' · Video '+String(number).padStart(2,'0')));
    if(item.title)copy.append(gateElement('h4','',item.title));
    if(item.description){
     const description=gateElement('p','video-card-description',item.description);
     description.tabIndex=0;description.setAttribute('aria-label','Video description');copy.append(description);
    }
    card.append(copy);
   }
   grid.append(card);
   });
  });
  body.append(section);
 });
 if(!rendered)body.append(gateElement('p','gate-empty','No videos or photos have been added yet.'));
}
function renderGateGallery(body,door,projects,videoCategories) {
 const header=gateElement('div','gate-gallery-heading');
 const title=gateElement('h2','',door.heading||door.title);title.id='showcase-title';
 header.append(title);
 if(door.description)header.append(gateElement('p','',door.description));
 body.classList.add('gate-gallery');
 body.classList.toggle('gate-gallery--video',door.id==='video');
 body.append(header);
 if(door.id==='video'){
  renderVideoCategories(body,Array.isArray(videoCategories)?videoCategories:seedVideoCategories(projects,[door]),projects);return;
 }
 const matches=projects.filter(p=>p.status!=='draft'&&p.gatePublished===true&&(Array.isArray(p.doorIds)
  ?p.doorIds.includes(door.id):(door.categories||[]).includes(p.category)));
 if(!matches.length){body.append(gateElement('p','gate-empty','No published work in this collection yet.'));return}
 const groups=new Map();
 matches.forEach(p=>{const name=p.category||door.title;if(!groups.has(name))groups.set(name,[]);groups.get(name).push(p)});
 const grids=new Map();
 groups.forEach((items,name)=>{
  const work=gateElement('section','gate-work-section'),grid=gateElement('div','gate-work-grid');
  grid.classList.toggle('one-project',items.length===1);grid.classList.toggle('two-projects',items.length===2);
  work.append(gateElement('h3','gate-work-heading',name),grid);body.append(work);grids.set(name,grid);
 });
 function openDetail(p) {
  const detail=document.querySelector('#detail-body');detail.replaceChildren();
  detail.append(gateElement('h2','',p.title),gateElement('p','',p.description));
  (p.media||[]).forEach(m=>{
   if(!m.src)return;
   const el=gateElement(m.type==='video'?'video':'img','detail-media');
   el.src=m.src;if(m.type==='video'){el.controls=true;el.playsInline=true}else el.alt=m.alt||p.title;
   detail.append(el);
  });
  if(p.previewVideo&&!(p.media||[]).some(m=>m.src===p.previewVideo)){
   const video=gateElement('video','detail-media');video.src=p.previewVideo;
   video.controls=true;video.playsInline=true;detail.append(video);
  }
  [p.client,p.role,p.tools?.join(', '),p.date].filter(Boolean).forEach(t=>detail.append(gateElement('p','',t)));
  const url=gateLink(p.url);if(url){const a=gateElement('a','gate-work-link','Visit project ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';detail.append(a)}
  document.querySelector('#detail').showModal();
 }
 function openReelPreview(p,embed,reel) {
  const detail=document.querySelector('#detail-body'),dialog=document.querySelector('#detail');
  detail.replaceChildren(gateElement('h2','',p.title));
  const player=gateElement('iframe','gate-reel-player');
  player.title=p.title+' Instagram preview';player.allow='autoplay; fullscreen';
  player.src=embed;detail.append(player);
  const link=gateElement('a','gate-work-link','Open on Instagram ↗');
  link.href=reel;link.target='_blank';link.rel='noopener noreferrer';detail.append(link);
  dialog.addEventListener('close',()=>player.remove(),{once:true});
  dialog.showModal();
 }
 matches.forEach(p=>{
  const grid=grids.get(p.category||door.title);
  const card=gateElement('article','gate-work-card');
  const media=gateElement('div','gate-work-media');
  const items=p.media||[],poster=items.find(m=>m.type==='image'&&m.src);
  const reel=gateLink(p.reelUrl)|| (gateReelEmbed(p.previewVideo)?gateLink(p.previewVideo):'');
  const embed=gateReelEmbed(reel);
  const rawPreview=p.previewVideo||items.find(m=>m.type==='video'&&m.src)?.src;
  const preview=gateReelEmbed(rawPreview)?'':rawPreview;
  function placeholder(){media.prepend(gateElement('span','gate-work-placeholder',embed?'▶ Instagram reel':'Preview unavailable'))}
  function videoPoster(){
   if(!preview){placeholder();return}
   const v=gateElement('video');v.muted=true;v.playsInline=true;v.preload='metadata';
   v.addEventListener('error',()=>{v.remove();placeholder()},{once:true});
   v.src=preview;media.prepend(v);
  }
  if(poster){
   const img=gateElement('img');img.alt=poster.alt||p.title;img.loading='lazy';
   img.addEventListener('error',()=>{img.remove();videoPoster()},{once:true});
   img.src=poster.src;media.prepend(img);
  }else videoPoster();
  const action=gateElement(reel?'a':'button','gate-work-open');
  if(reel){action.href=reel;action.target='_blank';action.rel='noopener noreferrer'}
  else {action.type='button';action.onclick=()=>openDetail(p)}
  action.setAttribute('aria-label',(reel?'Open Instagram reel: ':'View project: ')+p.title);
  action.append(gateElement('span','',reel?'↗ Instagram reel':'View project ↗'));media.append(action);
  let playing=null;
  function start() {
   if(matchMedia('(prefers-reduced-motion: reduce)').matches||playing)return;
   if(preview){playing=gateElement('video','gate-hover-media');playing.src=preview;playing.muted=true;playing.loop=true;playing.playsInline=true;media.append(playing);
    const video=playing;
    video.addEventListener('error',()=>{if(playing===video&&embed){video.remove();playing=gateElement('iframe','gate-hover-media');playing.title='Instagram reel preview';playing.tabIndex=-1;playing.allow='autoplay; fullscreen';playing.src=embed;media.append(playing)}},{once:true});
    video.play().catch(()=>{});
   }
   else if(embed){playing=gateElement('iframe','gate-hover-media');playing.title='Instagram reel preview';playing.tabIndex=-1;playing.allow='autoplay; fullscreen';playing.src=embed;media.append(playing)}
  }
  function stop(){if(playing){if(playing.tagName==='VIDEO')playing.pause();playing.remove();playing=null}}
  card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')start()});
  card.addEventListener('pointerleave',stop);
  action.addEventListener('focus',start);action.addEventListener('blur',stop);
  const copy=gateElement('div','gate-work-copy');
  copy.append(gateElement('small','',p.category||door.title),gateElement('h3','',p.title),gateElement('p','',p.description));
  if(embed&&!preview){
   const play=gateElement('button','gate-work-link','Play reel preview');
   play.type='button';play.onclick=()=>{stop();openReelPreview(p,embed,reel)};copy.append(play);
  }
  if(!reel){const more=gateElement('button','gate-work-link','Project details ↗');more.type='button';more.onclick=()=>openDetail(p);copy.append(more)}
  card.append(media,copy);grid.append(card);
 });
}
