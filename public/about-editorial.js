/* About content stays separate from the hero portrait. */
function renderAboutEditorial(data) {
 const config=data.about||{}, profile=data.profile||{};
 const people=(config.people||[]).filter(p=>p&&p.name&&p.enabled!==false);
 const lead=people[0];
 const byId=id=>document.getElementById(id);
 const make=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  if(cls)el.className=cls;
  return el;
 };
 byId('about-heading').replaceChildren(
  document.createTextNode((config.heading||'THE PERSON BEHIND')+' '),
  make('span',config.accent||'THE CREATIVE.')
 );
 byId('about-text').textContent=lead?.bio||(Array.isArray(config.people)?'':profile.about)||'';
 byId('philosophy').textContent=lead?.philosophy||(Array.isArray(config.people)?'':profile.philosophy)||'';
 const experience=byId('about-experience');
 experience.textContent=lead?.experience||'';experience.hidden=!experience.textContent;
 byId('profile-meta').textContent=[
  lead?.name,lead?.role,lead?.location||profile.location
 ].filter(Boolean).join(' · ');
 const art=byId('about-portrait'),img=art.querySelector('img');
 const defaultArt='assets/about-arch.svg';
 const customAboutArt=config.image&&config.image!==defaultArt?config.image:'';
 const source=customAboutArt||lead?.image||defaultArt;
 const isArch=source==='assets/about-arch.svg';
 art.classList.toggle('custom-art',!isArch);
 img.alt=isArch?'Charcoal and champagne architectural studio arch':('About portrait'+(lead?' of '+lead.name:''));
 img.onerror=()=>{
  img.onerror=null;img.src='assets/about-arch.svg';art.classList.remove('custom-art');
  img.alt='Charcoal and champagne architectural studio arch';
 };
 img.src=source;
 art.querySelector('.about-monogram').textContent=lead?.initials||lead?.name?.charAt(0).toUpperCase()||profile.initials||'N';
 art.querySelector('.about-art-label').textContent=config.imageCaption||'PERSONAL ARCHIVE';
 const mainSocial=byId('about-socials');
 socialLinks(mainSocial,lead?.socials||[]);
 const team=byId('about-team'),list=byId('about-team-list');
 list.replaceChildren();
 people.slice(1).forEach(person=>{
  const card=make('article','','about-person');
  const visual=make('div','','about-person-visual');
  if(person.image){
   const photo=make('img');photo.src=person.image;photo.alt='Portrait of '+person.name;
   photo.onerror=()=>{photo.remove();visual.textContent=person.name.charAt(0).toUpperCase()};
   visual.append(photo);
  }else visual.textContent=person.name.charAt(0).toUpperCase();
  const copy=make('div','','about-person-copy');
  copy.append(make('h4',person.name));
  if(person.role)copy.append(make('span',person.role,'about-person-role'));
  [person.bio,person.philosophy,person.experience].filter(Boolean).forEach(t=>copy.append(make('p',t)));
  const links=make('div','','socials');socialLinks(links,person.socials||[]);copy.append(links);
  card.append(visual,copy);list.append(card);
 });
 team.hidden=people.length<2;
 const stats=byId('about-stats');
 stats.replaceChildren();
 const symbols={
  play:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2zM16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v1h-4"/>',
  star:'<path d="m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>'
 };
 (config.stats||[]).filter(item=>item&&item.value&&item.label).forEach(item=>{
  const card=make('article','','about-stat');
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');
  icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.7');
  icon.setAttribute('stroke-linejoin','round');icon.setAttribute('aria-hidden','true');
  icon.innerHTML=symbols[item.icon]||symbols.star;
  const copy=make('div','','stat-copy');
  copy.append(make('strong',String(item.value)),make('span',item.label));
  card.append(icon,copy);stats.append(card);
 });
 const tools=byId('tool-list');
 tools.replaceChildren();
 const marks={'Premiere Pro':'Pr','After Effects':'Ae','DaVinci Resolve':'Dr','Photoshop':'Ps','CapCut':'Cc','Figma':'Fg','HTML':'HT','CSS':'Cs','JavaScript':'Js','React':'Re'};
 (data.tools||[]).filter(Boolean).forEach(tool=>{
  const tile=make('div','','tool-tile');
  tile.dataset.tool=tool;
  const mark=make('span',marks[tool]||tool.slice(0,2).toUpperCase(),'tool-mark');
  mark.setAttribute('aria-hidden','true');
  tile.append(mark,make('small',tool));tools.append(tile);
 });
 if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('about-in-view');observer.unobserve(entry.target)}
  }),{threshold:.08});
  document.querySelectorAll('.about-person, #skills .skill, .about-stat').forEach((el,i)=>{
   el.classList.add('about-motion');el.style.setProperty('--reveal-delay',((i%4)*65)+'ms');observer.observe(el);
  });
 }
}

function renderStudioJourney(data) {
 const journey=data.studioJourney||{};
 const year=document.getElementById('journey-year');
 const intro=document.getElementById('journey-intro');
 const list=document.getElementById('journey-entries');
 year.textContent=journey.year||'2026';
 intro.textContent=journey.intro||'';
 list.replaceChildren();
 const entries=(journey.entries||[]).filter(entry=>entry&&entry.title&&entry.enabled!==false);
 entries.forEach(entry=>{
  const card=document.createElement('article');card.className='journey-entry';
  const copy=document.createElement('div');copy.className='journey-entry-copy';
  const title=document.createElement('h3');title.textContent=entry.title;
  const description=document.createElement('p');description.textContent=entry.description||'';
  copy.append(title,description);card.append(copy);list.append(card);
 });
 if(!entries.length){
  const empty=document.createElement('p');empty.textContent='Journey milestones will appear here when added.';
  list.append(empty);
 }
 const divider=list.parentElement?.querySelector('.journey-divider');
 const updateDivider=()=>{
  if(!divider)return;
  const distance=list.scrollHeight-list.clientHeight;
  const progress=distance>0?Math.min(1,Math.max(0,list.scrollTop/distance)):1;
  divider.style.setProperty('--journey-progress',String(progress));
  divider.setAttribute('aria-valuenow',String(Math.round(progress*100)));
 };
 list.onscroll=updateDivider;
 if(divider){
  const seek=clientY=>{
   const bounds=divider.getBoundingClientRect();
   const fraction=Math.min(1,Math.max(0,(clientY-bounds.top)/Math.max(1,bounds.height)));
   list.scrollTop=fraction*Math.max(0,list.scrollHeight-list.clientHeight);
   updateDivider();
  };
  divider.onpointerdown=event=>{
   event.preventDefault();divider.setPointerCapture(event.pointerId);seek(event.clientY);
  };
  divider.onpointermove=event=>{if(divider.hasPointerCapture(event.pointerId))seek(event.clientY)};
  divider.onkeydown=event=>{
   const step=event.key==='ArrowDown'?40:event.key==='ArrowUp'?-40:
    event.key==='PageDown'?list.clientHeight:event.key==='PageUp'?-list.clientHeight:null;
   if(step!==null)list.scrollTop+=step;
   else if(event.key==='Home')list.scrollTop=0;
   else if(event.key==='End')list.scrollTop=list.scrollHeight;
   else return;
   event.preventDefault();updateDivider();
  };
 }
 updateDivider();
 list._journeyResizeObserver?.disconnect();
 if('ResizeObserver' in window&&divider){
  list._journeyResizeObserver=new ResizeObserver(updateDivider);
  list._journeyResizeObserver.observe(list);
 }
 if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  list.classList.add('journey-motion-ready');
  const observer=new IntersectionObserver(records=>records.forEach(record=>{
   record.target.classList.toggle('journey-in-view',record.isIntersecting);
  }),{threshold:.12,rootMargin:'0px 0px -4% 0px'});
  list.querySelectorAll('.journey-entry').forEach(card=>observer.observe(card));
 }
}
