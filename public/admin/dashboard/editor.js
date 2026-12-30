const $=s=>document.querySelector(s);
const clone=v=>structuredClone(v);
const field=(key,type='text',label)=>({key,type,label:label||key.split('.').at(-1).replace(/([A-Z])/g,' $1')});
const fields=(...keys)=>keys.map(k=>field(k));
const paragraph=k=>field(k,'area');
const image=k=>field(k,'image');
const list=k=>field(k,'lines');
const bool=k=>field(k,'bool');
const color=k=>field(k,'color');
const number=k=>field(k,'number');
const sections=[
  {name:'Dashboard'},
  {name:'Messages'},
  {name:'Profile',path:'profile',fields:[...fields('name','initials','title','location','experience'),image('portrait'),bool('portraitCutout'),bool('available')]},
  {name:'Hero Section',path:'hero',fields:[field('heading','text','Main heading (optional)'),field('subtitle'),field('profileIntro','area','Hero introduction'),color('background'),field('primary.text'),field('primary.link'),field('secondary.text'),field('secondary.link')]},
  {name:'Calendar',path:'notebook',kind:'calendar'},
  {name:'Doors Management',path:'doors',kind:'list',fields:[...fields('id','title','caption','heading'),paragraph('description'),color('gateColor'),image('image'),list('categories')]},
  {name:'Projects',path:'projects',kind:'projects-manager'},
  {name:'About Design',path:'about',fields:[field('heading','text','Heading first line'),field('accent','text','Highlighted heading'),field('image','about-image','Main About photo'),field('imageCaption','text','Artwork caption')]},
  {name:'About People',path:'about.people',kind:'list',fields:[...fields('name','role','location'),field('image','about-image','Person photo'),paragraph('bio'),paragraph('philosophy'),paragraph('experience'),field('socials','links','Social links'),bool('enabled')]},
  {name:'About Numbers',path:'about.stats',kind:'list',fields:[field('value','text','Number or value'),field('label','text','Description'),field('icon','text','Icon (play, people, star, bolt)')]},
  {name:'Journey Settings',path:'studioJourney',fields:[field('year','text','Year'),paragraph('intro')]},
  {name:'Journey Milestones',path:'studioJourney.entries',kind:'list',fields:[...fields('period','title'),paragraph('description'),bool('enabled')]},
  {name:'Creative Skills',path:'skills',kind:'skills'},
  {name:'Software & Tools',path:'tools',kind:'strings'},
  {name:'Social Links',path:'profile.socials',kind:'list',fields:[...fields('label','url'),field('enabled','bool','Visible on Contact')]},
  {name:'Contact Settings',path:'profile',fields:[...fields('email','phone'),field('whatsappNumber','text','WhatsApp number with country code'),field('contactLocation','text','Office location (optional)'),field('contactSocials','contact-links','Contact social links'),field('whatsappGreeting','area','WhatsApp greeting (optional)'),bool('available')]},
  {name:'Contact Social URLs',path:'profile',fields:[field('contactSocials','contact-urls','Contact social URLs')]},
  {name:'Website Settings',path:'profile',fields:fields('name','initials','title')},
];
let data, current=0, csrfToken='';
const get=(obj,path)=>path.split('.').reduce((v,k)=>v?.[k],obj);
function set(obj,path,value) {
  const keys=path.split('.');const last=keys.pop();
  keys.forEach(k=>{if(!obj[k]||typeof obj[k]!=='object')obj[k]={};obj=obj[k]});
  obj[last]=value;
}
function el(tag,text,cls) {const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
function status(message) {$('#status').textContent=message}
function button(text,action,cls) {const b=el('button',text,cls);b.type='button';b.onclick=action;return b}
async function refreshMessageBadge() {
  try {
    const response=await fetch('/api/admin/messages',{cache:'no-store'});
    if(!response.ok)return;
    const {messages}=await response.json();
    const badge=$('#message-badge');
    if(badge){const count=messages.filter(m=>!m.read&&!m.archived).length;badge.textContent=count;badge.hidden=!count}
  }catch{}
}
async function renderMessages(root) {
  root.append(el('p','Loading messages…'));
  try {
    const response=await fetch('/api/admin/messages',{cache:'no-store'});
    if(!response.ok)throw Error();
    const {messages}=await response.json();
    root.replaceChildren();
    const filter=el('select');
    ['Inbox','Archived','All'].forEach(v=>filter.append(new Option(v,v)));
    const list=el('div');root.append(filter,list);
    function draw(){
      list.replaceChildren();
      const visible=messages.filter(m=>filter.value==='All'||(filter.value==='Archived'?m.archived:!m.archived));
      if(!visible.length)list.append(el('p','No messages in this view.'));
      visible.forEach(m=>{
        const card=el('article',null,'card message-card');
        const head=el('div',null,'card-head');
        head.append(el('h3',m.subject),el('small',new Date(m.created_at).toLocaleString()));
        const flags=[m.read?'Read':'Unread',m.replied?'Replied':'',m.archived?'Archived':''].filter(Boolean).join(' · ');
        card.append(head,el('small',flags),el('p',m.name+' · '+m.email+(m.phone?' · '+m.phone:'')),
          el('p','Service: '+m.service),el('p',m.message,'message-body'));
        async function update(changes,remove=false){
          try{
            const result=await fetch('/api/admin/messages/'+m.id,{method:remove?'DELETE':'PATCH',
              headers:{'Content-Type':'application/json','X-Admin-CSRF':csrfToken},body:remove?undefined:JSON.stringify(changes)});
            if(!result.ok)throw Error();
            if(remove)messages.splice(messages.indexOf(m),1);else Object.assign(m,changes);
            draw();refreshMessageBadge();status('Message updated.');
          }catch{status('Could not update the message.')}
        }
        const actions=el('div',null,'actions');
        actions.append(button(m.read?'Mark unread':'Mark read',()=>update({read:!m.read})),
          button(m.replied?'Mark not replied':'Mark replied',()=>update({replied:!m.replied})),
          button(m.archived?'Restore':'Archive',()=>update({archived:!m.archived})),
          button('Delete',()=>{if(confirm('Permanently delete this message?'))update({},true)},'danger'));
        card.append(actions);list.append(card);
      });
    }
    filter.onchange=draw;draw();refreshMessageBadge();
  }catch{root.replaceChildren(el('p','Messages are unavailable. Start the local studio server described in the README.'))}
}
function readFile(file) {
  return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file)});
}
async function uploadMedia(file) {
  const response=await fetch('/api/admin/media',{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream','X-Admin-CSRF':csrfToken},body:file});
  if(!response.ok)throw Error('Upload failed');
  return (await response.json()).src;
}
async function detectMediaRatio(file) {
  let width=0,height=0;
  try {
    if(file.type.startsWith('image/')){
      const bitmap=await createImageBitmap(file);width=bitmap.width;height=bitmap.height;bitmap.close();
    }else if(file.type.startsWith('video/')){
      const url=URL.createObjectURL(file),video=document.createElement('video');
      try {
        await new Promise(resolve=>{
          video.preload='metadata';video.onloadedmetadata=resolve;video.onerror=resolve;video.src=url;
        });
        width=video.videoWidth;height=video.videoHeight;
      } finally {URL.revokeObjectURL(url)}
    }
  } catch {}
  if(!width||!height)return '';
  const value=width/height,choices=[['9:16',9/16],['1:1',1],['16:9',16/9]];
  return choices.reduce((best,current)=>Math.abs(Math.log(value/current[1]))<Math.abs(Math.log(value/best[1]))?current:best)[0];
}
function fieldControl(parent,desc,value,change) {
  const label=el('label',desc.label);parent.append(label);
  if(desc.type==='reel-url'){
    const input=el('input');input.type='url';input.value=value||'';
    input.placeholder='https://www.instagram.com/reel/…/';
    input.oninput=()=>change(input.value.trim());
    label.append(input,el('small','Add a reel link for this project. Instagram controls embedded playback. Upload a hover preview video for consistent playback.'));
    return;
  }
  if(desc.type==='gates'){
    label.remove();const box=el('div',null,'wide');parent.append(box);box.append(el('h3',desc.label));
    const ids=new Set(Array.isArray(value)?value:[]);
    (data.doors||[]).forEach(door=>{
      const row=el('label',null,'media-row'),check=el('input');check.type='checkbox';check.checked=ids.has(door.id);
      check.onchange=()=>{if(check.checked)ids.add(door.id);else ids.delete(door.id);change([...ids])};
      row.append(check,el('span',door.title));box.append(row);
    });
    return;
  }
  if(desc.type==='video-file'){
    const input=el('input');input.value=value||'';input.placeholder='https://example.com/video.mp4';input.oninput=()=>change(input.value.trim());
    const upload=el('input');upload.type='file';upload.accept='video/*';
    upload.onchange=async()=>{try{if(upload.files[0]){status('Uploading video…');input.value=await uploadMedia(upload.files[0]);change(input.value);status('Video uploaded. Save changes to publish.')}}catch{status('Video upload failed.')}};
    label.append(input,upload,el('small','Upload a video or paste a direct video file URL for muted hover playback. Instagram page links belong in Instagram reel URL.'),button('Remove preview',()=>{input.value='';upload.value='';change('')}));return;
  }
  if(['area','lines'].includes(desc.type))label.className='wide';
  if(desc.type==='about-image'){
    label.remove();
    const box=el('div',null,'wide about-image-control');parent.append(box);
    const pathLabel=el('label',desc.label+' · image path or URL');
    const path=el('input');path.value=value||'';path.placeholder='Image path or URL';pathLabel.append(path);
    const uploadLabel=el('label','Upload '+desc.label.toLowerCase());
    const upload=el('input');upload.type='file';upload.accept='image/*';uploadLabel.append(upload);
    const preview=el('img');preview.alt=desc.label+' preview';
    function updatePreview(){
      preview.hidden=!path.value;
      if(path.value)preview.src=path.value;else preview.removeAttribute('src');
    }
    path.oninput=()=>{change(path.value);updatePreview()};
    upload.onchange=async()=>{
      try{if(upload.files[0]){path.value=await readFile(upload.files[0]);change(path.value);updatePreview();status('Photo added. Save changes to publish it.')}}
      catch{status('Could not read the photo.')}
    };
    preview.onerror=()=>{preview.hidden=true};
    box.append(pathLabel,uploadLabel,preview,button('Remove photo',()=>{
      path.value='';upload.value='';change('');updatePreview();
    }));
    updatePreview();return;
  }
  if(desc.type==='contact-links'||desc.type==='contact-urls'){
    label.remove();const box=el('div',null,'wide');parent.append(box);
    const links=contactSocialEntries({contactSocials:Array.isArray(value)?value:[]});
    const toggles=desc.type==='contact-links';
    box.append(el('h3',toggles?'Show social links on Contact':'Contact social profile URLs'),
      el('p',toggles?'Choose which platforms appear below Phone. Set destinations in Contact Social URLs.':'Enter the profile URL for each platform, then save changes.'));
    links.forEach(link=>{
      const row=el('label',null,'media-row');
      if(toggles){
        const enabled=el('input');enabled.type='checkbox';enabled.checked=link.enabled;
        enabled.onchange=()=>{link.enabled=enabled.checked;change(links)};
        row.append(enabled,el('span','Show '+link.label+' on Contact'));
      }else{
        const url=el('input');url.value=link.url;url.placeholder='Profile URL';url.setAttribute('aria-label',link.label+' profile URL');
        url.oninput=()=>{link.url=url.value;change(links)};
        row.append(el('span',link.label),url);
      }
      box.append(row);
    });
    return;
  }
  if(desc.type==='links'){
    label.remove();const box=el('div',null,'wide');parent.append(box);
    const links=Array.isArray(value)?value:[];
    function draw(){
      box.replaceChildren(el('h3','Social links'));
      links.forEach((link,i)=>{
        const row=el('div',null,'media-row');
        const name=el('input');name.placeholder='Platform';name.value=link.label||'';name.setAttribute('aria-label','Platform');
        const url=el('input');url.placeholder='https://';url.value=link.url||'';url.setAttribute('aria-label','Social URL');
        name.oninput=()=>{link.label=name.value;change(links)};
        url.oninput=()=>{link.url=url.value;change(links)};
        row.append(name,url,button('Remove',()=>{links.splice(i,1);change(links);draw()}));box.append(row);
      });
      box.append(button('Add social link',()=>{links.push({label:'',url:''});change(links);draw()}));
    }
    draw();return;
  }
  if(desc.type==='media'||desc.type==='project-photos'){
    const photosOnly=desc.type==='project-photos';
    label.remove();const box=el('div',null,'wide');box.append(el('h3',photosOnly?'Project photos':'Project media · first item is the cover'));parent.append(box);
    const items=Array.isArray(value)?value:[];
    function draw(){
      box.replaceChildren(el('h3',photosOnly?'Project photos':'Project media · first item is the cover'));
      items.forEach((item,i)=>{
        const row=el('div',null,'media-row');
        if(item.src){const img=el(item.type==='video'?'video':'img');img.src=item.src;if(item.type==='video')img.controls=true;row.append(img)}
        const src=el('input');src.value=item.src||'';src.placeholder=photosOnly?'Image path or URL':'Image or video path';src.onchange=()=>{item.src=src.value;change(items)};
        const alt=el('input');alt.value=item.alt||'';alt.placeholder='Alt text';alt.onchange=()=>{item.alt=alt.value;change(items)};
        const type=el('select');[...new Set(photosOnly?['image',...(item.type==='video'?['video']:[])]:['image','video'])].forEach(t=>type.append(new Option(t,t)));type.value=item.type||'image';type.onchange=()=>{item.type=type.value;change(items);draw()};
        row.append(src,alt,type,button('Move up',()=>{if(i){[items[i-1],items[i]]=[items[i],items[i-1]];change(items);draw()}}),button('Remove media',()=>{items.splice(i,1);change(items);draw()}));box.append(row);
      });
      const upload=el('input');upload.type='file';upload.accept=photosOnly?'image/*':'image/*,video/*';upload.multiple=true;
      upload.onchange=async()=>{try{status('Uploading media…');for(const f of upload.files){items.push({type:f.type.startsWith('video/')?'video':'image',src:await uploadMedia(f),alt:f.name});change(items)}draw();status('Media uploaded. Save changes to publish.')}catch{draw();status('Media upload failed.')}};
      upload.setAttribute('aria-label',photosOnly?'Upload project photos':'Upload project media');
      box.append(upload,button(photosOnly?'Add photo path':'Add media path',()=>{items.push({type:'image',src:'',alt:''});change(items);draw()}));
    }draw();return;
  }
  let input;
  if(desc.type==='status'){input=el('select');['published','draft'].forEach(t=>input.append(new Option(t,t)));input.value=value||'published'}
  else if(['area','lines'].includes(desc.type)){input=el('textarea');input.value=desc.type==='lines'?(value||[]).join('\n'):(value||'')}
  else {input=el('input');input.type=({bool:'checkbox',number:'number',color:'color'})[desc.type]||'text';if(desc.type==='bool')input.checked=!!value;else input.value=value??(desc.type==='color'?'#222222':'')}
  const update=()=>change(desc.type==='bool'?input.checked:desc.type==='number'?Number(input.value):desc.type==='lines'?input.value.split('\n').map(s=>s.trim()).filter(Boolean):input.value);
  input.addEventListener('input',update);label.append(input);
  if(desc.type==='image'){
    const upload=el('input');upload.type='file';upload.accept='image/*';
    upload.onchange=async()=>{try{if(upload.files[0]){input.value=await readFile(upload.files[0]);update();status('Image added to the local draft.')}}catch{status('Could not read image.')}};
    label.append(upload);
  }
}
function render() {
  const section=sections[current], root=$('#editor');root.replaceChildren();$('#title').textContent=section.name;
  document.querySelectorAll('#sections button').forEach((b,i)=>b.classList.toggle('active',i===current));
  document.querySelector('.toolbar .actions').hidden=section.name==='Messages';
  if(section.name==='Messages'){renderMessages(root);return}
  if(!current){
    const stats=el('div',null,'stats');
    const media=(data.projects||[]).reduce((n,p)=>n+(p.media||[]).length,0);
    [['Total projects',data.projects.length],['Calendar skills',data.notebook.skills.length],['Project media',media],['Published projects',data.projects.filter(p=>p.status!=='draft').length],['Portfolio status','Local editor']].forEach(([label,n])=>{const s=el('div',null,'stat');s.append(el('small',label),el('strong',n));stats.append(s)});
    root.append(stats,el('p','Choose a section to edit, then save changes to the project content.json file.'));return;
  }
  const value=get(data,section.path);
  if(section.kind==='calendar'){renderCalendarEditor(root,data.notebook);return}
  if(section.kind==='projects-manager'){
    if(!Array.isArray(data.videoCategories))data.videoCategories=seedVideoCategories(data.projects,data.doors);
    renderProjectsManager(root,data.projects,data.videoCategories,data.doors||[]);return;
  }
  if(!section.kind){
    const card=el('div',null,'card'), grid=el('div',null,'fields');card.append(grid);root.append(card);
    if(section.name==='About Design')root.prepend(el('p','Upload a main About photo to replace the N archive artwork. This is independent of the hero portrait.','notice'));
    section.fields.forEach(f=>{
      const heroIntro=section.path==='hero'&&f.key==='profileIntro';
      const currentValue=heroIntro?data.profile?.intro:
        ['contact-links','contact-urls'].includes(f.type)?(value?.contactSocials??value?.socials):get(value||{},f.key);
      fieldControl(grid,f,currentValue,v=>heroIntro?data.profile.intro=v:set(data,section.path+'.'+f.key,v));
    });return;
  }
  if(!Array.isArray(value))set(data,section.path,[]);
  const items=get(data,section.path);
  if(section.path==='doors'){
    const doorsText=data.doorSection||(data.doorSection={});
    const intro=el('section',null,'card'),introHead=el('div',null,'card-head');
    introHead.append(el('h3','Doors section text'));intro.append(introHead);
    const introFields=el('div',null,'fields');intro.append(introFields);
    fieldControl(introFields,field('eyebrow','text','Small heading'),doorsText.eyebrow??'OUR SERVICES',v=>doorsText.eyebrow=v);
    fieldControl(introFields,field('heading','text','Main heading'),doorsText.heading??'Magic happens behind the doors',v=>doorsText.heading=v);
    fieldControl(introFields,field('description','area','Description'),doorsText.description??'Step inside and explore what we create for you',v=>doorsText.description=v);
    root.append(intro);
  }
  if(section.path==='about.people')root.append(el('p','Add team members here. The first enabled person supplies the main biography; additional enabled people appear in Meet the team.','notice'));
  if(section.path==='projects')root.append(el('p','To display a project, select its gates, enable Show in gate gallery, set its status to published, and save changes. Existing projects are hidden from galleries until enabled.','notice'));
  const move=(a,b)=>{if(b<0||b>=items.length)return;items.splice(b,0,items.splice(a,1)[0]);render()};
  root.append(button(section.path==='about.people'?'Add person':'Add item',()=>{
    items.push(section.kind==='strings'?'New item':section.kind==='skills'?['New skill','']:section.path==='projects'?{title:'New project',category:'',doorIds:[],gatePublished:true,status:'draft',media:[],tools:[]}:section.path==='about.people'?{name:'',role:'',bio:'',image:'',socials:[],enabled:true}:{});render();
    $('#editor').lastElementChild?.scrollIntoView({block:'nearest'});
  },'primary'));
  items.forEach((item,i)=>{
    const card=el('article',null,'card');card.draggable=true;
    card.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(i));card.classList.add('dragging')};
    card.ondragend=()=>card.classList.remove('dragging');card.ondragover=e=>e.preventDefault();
    card.ondrop=e=>{e.preventDefault();const n=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(n))move(n,i)};
    const head=el('div',null,'card-head');head.append(el('h3',String(i+1).padStart(2,'0')+' / '+(typeof item==='string'?item:item?.title||item?.name||item?.position||item?.[0]||'Item')));
    const actions=el('div',null,'actions');actions.append(button('↑',()=>move(i,i-1)),button('↓',()=>move(i,i+1)),button('Delete',()=>{if(confirm('Delete this item?')){items.splice(i,1);render()}},'danger'));head.append(actions);card.append(head);
    const grid=el('div',null,'fields');card.append(grid);
    if(section.kind==='strings'){
      fieldControl(grid,field('value','text','Name'),item,v=>items[i]=v);
      if(section.path==='notebook.skills'){
        fieldControl(grid,field('enabled','bool','Enabled'),!(data.notebook.disabledSkills||[]).includes(item),enabled=>{
          const set=new Set(data.notebook.disabledSkills||[]);set.delete(items[i]);if(!enabled)set.add(items[i]);data.notebook.disabledSkills=[...set];
        });
      }
    }else if(section.kind==='skills'){
      [field('0','text','Name'),field('1','area','Description')].forEach(f=>fieldControl(grid,f,item[f.key],v=>item[f.key]=v));
    }else{
      if(!item||typeof item!=='object'){items[i]={};render();return}
      section.fields.forEach(f=>fieldControl(grid,f,
        f.type==='gates'&&!Array.isArray(item.doorIds)?(data.doors||[]).filter(d=>(d.categories||[]).includes(item.category)).map(d=>d.id):
        section.path==='profile.socials'&&f.key==='enabled'?item.enabled!==false:get(item,f.key),v=>set(item,f.key,v)));
      if(section.path==='doors')fieldControl(grid,field('enabled','bool','Enabled'),item.enabled!==false,v=>item.enabled=v);
    }
    root.append(card);
  });
}
function renderCalendarEditor(root,notebook) {
  if(!Array.isArray(notebook.skills))notebook.skills=[];
  if(!Array.isArray(notebook.disabledSkills))notebook.disabledSkills=[];
  root.append(el('p','Edit the skills shown in the calendar and configure how the calendar looks and moves.','notice'));
  const settings=el('section',null,'card');settings.append(el('h3','Calendar settings'));
  const fieldsGrid=el('div',null,'fields');settings.append(fieldsGrid);
  [bool('auto'),number('interval'),number('fontSize'),color('front'),color('reverse'),color('frontText'),color('reverseText')]
    .forEach(f=>fieldControl(fieldsGrid,f,notebook[f.key],v=>notebook[f.key]=v));
  root.append(settings);
  const skills=el('section',null,'card');
  const head=el('div',null,'card-head');head.append(el('h3','Calendar skills'));
  head.append(button('Add skill',()=>{notebook.skills.push('New skill');render()},'primary'));skills.append(head);
  notebook.skills.forEach((skill,index)=>{
    const row=el('div',null,'media-row'),name=el('input');name.type='text';name.value=skill;name.setAttribute('aria-label','Skill name');
    name.oninput=()=>notebook.skills[index]=name.value;
    const active=el('label',null,'calendar-skill-enabled'),toggle=el('input');toggle.type='checkbox';toggle.checked=!notebook.disabledSkills.includes(skill);
    toggle.onchange=()=>{const disabled=new Set(notebook.disabledSkills);if(toggle.checked)disabled.delete(notebook.skills[index]);else disabled.add(notebook.skills[index]);notebook.disabledSkills=[...disabled]};
    active.append(toggle,el('span','Enabled'));
    const actions=el('div',null,'actions');
    actions.append(button('↑',()=>{if(index>0){[notebook.skills[index-1],notebook.skills[index]]=[notebook.skills[index],notebook.skills[index-1]];render()} }),
      button('↓',()=>{if(index<notebook.skills.length-1){[notebook.skills[index+1],notebook.skills[index]]=[notebook.skills[index],notebook.skills[index+1]];render()} }),
      button('Delete',()=>{notebook.disabledSkills=notebook.disabledSkills.filter(name=>name!==notebook.skills[index]);notebook.skills.splice(index,1);render()},'danger'));
    row.append(name,active,actions);skills.append(row);
  });
  root.append(skills);
}
function renderProjectsManager(root,projects,videoCategories,doors) {
  root.append(el('p','Choose a gate to manage projects assigned to that area. Video Editing keeps its category and aspect-ratio controls.','notice'));
  doors.forEach(door=>{
    if(door.id==='video'){renderVideoEditor(root,videoCategories,[door],true);return}
    const gate=el('details',null,'editor-accordion editor-gate');
    const gateProjects=projects.filter(p=>Array.isArray(p.doorIds)?p.doorIds.includes(door.id):(door.categories||[]).includes(p.category));
    const summary=el('summary',null,'accordion-summary');
    const count=door.id==='video'?videoCategories.reduce((n,g)=>n+(g.videos||[]).length,0):gateProjects.length;
    summary.append(el('strong',door.title||door.id),el('small',count+(door.id==='video'?' videos':' projects')));gate.append(summary);
    gate.append(button('Add project',()=>{
      projects.push({title:'New project',category:door.categories?.[0]||door.title,doorIds:[door.id],gatePublished:true,status:'draft',media:[],tools:[]});
      render();
    },'primary'));
    gateProjects.forEach(project=>{
      const index=projects.indexOf(project),card=el('details',null,'editor-accordion editor-category');
      const cardSummary=el('summary',null,'accordion-summary');
      cardSummary.append(el('strong',String(index+1).padStart(2,'0')+' / '+(project.title||'Untitled project')),el('small',project.status||'published'));card.append(cardSummary);
      const grid=el('div',null,'fields');card.append(grid);
      const isDesign=door.id==='design',isWeb=door.id==='web & automations';
      const projectFields=[
        ...fields('title','category','client','role','date','url'),
        field('description','area',isWeb?'How the project works':'Description'),
        bool('gatePublished'),
        ...(isWeb?[
          field('tools','lines','Software used'),
          field('previewVideo','video-file','Demo video URL or upload from PC'),
          field('media','media','Project images (optional)')
        ]:[
          field('reelUrl','reel-url','Instagram reel URL'),
          field('previewVideo','video-file','Video file or direct video URL'),
          list('tools'),
          field('media',isDesign?'project-photos':'media',isDesign?'Project photos':'Project media')
        ]),
        field('status','status'),color('color'),color('bg')
      ];
      projectFields.forEach(f=>fieldControl(grid,f,get(project,f.key),v=>{
        set(project,f.key,v);
        if(f.key==='title')cardSummary.querySelector('strong').textContent=String(index+1).padStart(2,'0')+' / '+(v||'Untitled project');
      }));
      const actions=el('div',null,'actions');
      actions.append(button('↑',()=>{if(index>0){[projects[index-1],projects[index]]=[projects[index],projects[index-1]];render()} }),
        button('↓',()=>{if(index<projects.length-1){[projects[index+1],projects[index]]=[projects[index],projects[index+1]];render()} }),
        button('Delete project',()=>{if(confirm('Delete this project?')){projects.splice(index,1);render()}},'danger'));
      card.append(actions);gate.append(card);
    });
    root.append(gate);
  });
}
function validate(d) {
  return d&&typeof d.profile==='object'&&Array.isArray(d.projects)&&Array.isArray(d.skills)&&Array.isArray(d.doors)&&d.notebook&&Array.isArray(d.notebook.skills);
}
function renderVideoEditor(root,groups,doors=[],hideIntro=false) {
  const videoDoor=doors.find(d=>d.id==='video')||doors.find(d=>/video/i.test(d.title||''));
  const videoDoorId=videoDoor?.id||'video';
  if(!hideIntro)root.append(el('p','Open a gate, then open a category to manage its numbered media. Each category is shown on the website in portrait, square, then landscape order.','notice'));
  const gateList=doors.length?doors:[{id:videoDoorId,title:'Video Editing'}];
  gateList.forEach(door=>{
    const gate=el('details',null,'editor-accordion editor-gate');gate.open=door.id===videoDoorId;
    const summary=el('summary',null,'accordion-summary');summary.append(el('strong',door.title||door.id),el('small',(groups||[]).filter(g=>(g.doorId||videoDoorId)===door.id).length+' categories'));gate.append(summary);
    if(door.id!==videoDoorId){gate.append(el('p','Manage this gate’s projects in the Projects section. Video Categories are stored under Video Editing.','notice'));root.append(gate);return}
    gate.append(button('Add category',()=>{groups.push({doorId:videoDoorId,name:'',videos:[]});render()},'primary'));
    groups.forEach((group,i)=>{
      if((group.doorId||videoDoorId)!==door.id)return;
      if(!Array.isArray(group.videos))group.videos=[];
      const category=el('details',null,'editor-accordion editor-category');
      const categorySummary=el('summary',null,'accordion-summary');
      categorySummary.append(el('strong',group.name||'Untitled category'),el('small',group.videos.length+' videos'));
      category.append(categorySummary);
      const head=el('div',null,'card-head');
      head.append(button('Delete category',()=>{
        if(confirm('Remove this category and its video links?')){groups.splice(i,1);render()}
      },'danger'));category.append(head);
      fieldControl(category,field('name','text','Category name'),group.name,v=>{group.name=v;categorySummary.querySelector('strong').textContent=v||'Untitled category'});
      group.videos.forEach((video,j)=>{
      const row=el('div',null,'media-row'),rowHead=el('div',null,'video-admin-row-head');
      rowHead.append(el('strong','Video '+String(j+1).padStart(2,'0')));row.append(rowHead);
      const label=el('label','Video or Instagram reel URL (optional for photo cards)'),input=el('input');
      input.type='text';input.placeholder='Instagram reel or direct video URL';input.value=video.url||'';
      const previewNote=el('small','');
      function updatePreviewNote(){
       previewNote.textContent=/instagram\.com\//i.test(video.url||'')&&!video.previewVideo
        ?'Instagram links open the reel on click. Upload the matching video below to enable hover playback.'
        :'Paste a direct video URL or upload a video from this PC. An uploaded file can be the video even when the URL field is blank.';
      }
      input.oninput=()=>{video.url=input.value.trim();updatePreviewNote()};label.append(input);updatePreviewNote();
      row.append(label);
      fieldControl(row,field('title','text','Caption (optional)'),video.title,v=>video.title=v);
      fieldControl(row,field('description','area','Description (optional)'),video.description,v=>video.description=v);
      const ratioLabel=el('label','Display ratio'),ratio=el('select');
      [['9:16 · Portrait','9:16'],['1:1 · Square','1:1'],['16:9 · Landscape','16:9']].forEach(([name,value])=>ratio.append(new Option(name,value)));
      ratio.value=['9:16','1:1','16:9'].includes(video.aspectRatio)?video.aspectRatio:'9:16';
      ratio.onchange=()=>{video.aspectRatio=ratio.value};ratioLabel.append(ratio);row.append(ratioLabel);
      const coverLabel=el('label','Cover photo (optional)'),cover=el('input');
      cover.type='text';cover.placeholder='Image path or URL';cover.value=video.cover||'';
      cover.oninput=()=>{video.cover=cover.value.trim()};coverLabel.append(cover);
      const coverUpload=el('input');coverUpload.type='file';coverUpload.accept='image/*';
      coverUpload.onchange=async()=>{
       try{if(coverUpload.files[0]){
        const file=coverUpload.files[0],detected=await detectMediaRatio(file);
        status('Uploading cover photo…');video.cover=await uploadMedia(file);
        if(detected){video.aspectRatio=detected;ratio.value=detected}
        status('Cover photo uploaded. Save changes to publish.');render();
       }}catch{status('Cover photo upload failed.')}
      };
      coverLabel.append(coverUpload);row.append(coverLabel);
      const uploadLabel=el('label','Video file from this PC (optional)'),upload=el('input');
      upload.type='file';upload.accept='video/*';
      upload.onchange=async()=>{
       try{if(upload.files[0]){
        const file=upload.files[0],detected=await detectMediaRatio(file);
        status('Uploading preview…');video.previewVideo=await uploadMedia(file);
        if(detected){video.aspectRatio=detected;ratio.value=detected}
        status('Preview uploaded. Save changes to publish.');render();
       }}
       catch{status('Preview upload failed.')}
      };
      uploadLabel.append(upload,previewNote);row.append(uploadLabel);
      if(video.cover)row.append(button('Remove cover photo',()=>{video.cover='';render()}));
      if(video.previewVideo)row.append(button('Remove preview file',()=>{video.previewVideo='';render()}));
      row.append(button('Remove video',()=>{group.videos.splice(j,1);render()},'danger'));category.append(row);
      });
      category.append(button('Add video',()=>{group.videos.push({url:'',aspectRatio:'9:16'});render()},'primary'));
      gate.append(category);
    });
    root.append(gate);
  });
}
async function save() {
  await PortfolioDraft.write(data);status('Draft saved in this browser.');
}
function publishedContent(source=data) {
  const published=clone(source);
  published.projects=published.projects.filter(p=>p.status!=='draft');
  published.doors=published.doors.filter(d=>d.enabled!==false);
  return published;
}
$('#connect').hidden=true;
$('#connection').textContent='Changes are saved to the local studio database. Run the studio server to publish.';
$('#save').onclick=async()=>{
  try{
    status('Saving changes…');
    const response=await fetch('/api/admin/portfolio',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-CSRF':csrfToken},body:JSON.stringify({published:publishedContent(),draft:data})});
    if(!response.ok)throw Error();
    try{await PortfolioDraft.write(data)}catch{}
    if('BroadcastChannel' in window){const channel=new BroadcastChannel('portfolio-content');channel.postMessage('updated');channel.close()}
    status('Changes published to the studio database.');
  }catch{status('Could not save. Start or restart the local studio server and try again.')}
};
$('#logout').onclick=async()=>{
  try{await fetch('/api/admin/logout',{method:'POST',headers:{'X-Admin-CSRF':csrfToken}})}catch{}
  location.replace('/admin/login.html');
};
$('#preview').onclick=async()=>{
  const tab=window.open('about:blank','_blank');
  try{await save();if(tab)tab.location.href='../../?preview=draft';else status('Allow pop-ups to open the preview.')}
  catch{tab?.close();status('Could not save the preview.')}
};
$('#export').onclick=()=>{
  const published=publishedContent();
  const blob=new Blob([JSON.stringify(published,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='content.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status('Exported content.json. Replace the site file to publish.');
};
$('#import').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  try{const file=e.target.files[0];if(!file)return;const imported=JSON.parse(await file.text());if(!validate(imported))throw Error();
    if(confirm('Replace the current editor content?')){data=imported;current=0;render();status('JSON imported. Save changes to update the project file.')}
  }catch{status('This file does not match the portfolio content format.')}finally{e.target.value=''}
};
$('#menu').onclick=()=>{const open=$('#sidebar').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open))};
sections.forEach((s,i)=>$('#sections').append(button(s.name,()=>{current=i;render();$('#sidebar').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')})));
const messageBadge=el('span','', 'message-badge');messageBadge.id='message-badge';messageBadge.hidden=true;
$('#sections button:nth-child(2)').append(messageBadge);
refreshMessageBadge();setInterval(refreshMessageBadge,30000);
(async()=>{
  const sessionResponse=await fetch('/api/admin/session',{cache:'no-store'});
  const session=await sessionResponse.json();
  if(!session.authenticated){location.replace('/admin/login.html');return}
  csrfToken=session.csrfToken;
  const r=await fetch('/api/admin/portfolio',{cache:'no-store'}).then(r=>r.ok?r:fetch('/api/portfolio',{cache:'no-store'})).then(r=>r.ok?r:fetch('../../content.json',{cache:'no-store'})).catch(()=>fetch('../../content.json',{cache:'no-store'}));if(!r.ok)throw Error();data=await r.json();
  data.doors?.forEach(door=>{
    if(door.id==='web & automations'&&door.title==='Web Development & Creative Design')
      door.title='Web Development and Softwares';
  });
  if(!validate(data))throw Error();
  try{
    const local=await PortfolioDraft.read();
    if(validate(local)&&JSON.stringify(publishedContent(local))===JSON.stringify(data))data=local;
  }catch{}
  render();
})().catch(()=>status('Could not load content.json. Run the site over HTTP.'));
