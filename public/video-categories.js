function seedVideoCategories(projects,doors) {
 const door=(doors||[]).find(d=>d.id==='video'),groups=new Map();
 if(!door)return [];
 (projects||[]).filter(p=>p.status!=='draft'&&p.gatePublished===true&&
  (Array.isArray(p.doorIds)?p.doorIds.includes(door.id):(door.categories||[]).includes(p.category)))
  .forEach(p=>{
   const name=p.category||door.title;
   if(!groups.has(name))groups.set(name,{name,videos:[]});
   const media=p.media||[];
   groups.get(name).videos.push({
    url:p.reelUrl||p.previewVideo||media.find(m=>m.type==='video')?.src||p.url||'',
    cover:media.find(m=>m.type==='image')?.src||'',title:p.title||'',description:p.description||'',aspectRatio:'9:16'
   });
  });
 return [...groups.values()];
}
function videoSource(value) {
 const raw=String(value||'').trim();
 if(!raw)return null;
 if(raw.startsWith('data:video/'))return {kind:'video',url:raw};
 try{
  const url=new URL(raw,location.origin);
  const reel=url.pathname.match(/^\/(?:reel|reels)\/([\w-]+)/);
  if(/(^|\.)instagram\.com$/i.test(url.hostname)&&reel)
   return {kind:'instagram',url:url.href,embed:'https://www.instagram.com/reel/'+reel[1]+'/embed/'};
  if(['http:','https:'].includes(url.protocol)&&!/(^|\.)instagram\.com$/i.test(url.hostname))
   return {kind:'video',url:raw};
 }catch{}
 return null;
}

function videoPreviewForCard(item,projects) {
 const direct=item.previewVideo||'';
 if(direct)return direct;
 const source=videoSource(item.url);
 if(!source||source.kind!=='instagram')return '';
 // Match the reel ID, ignoring tracking parameters and URL variations.
 const reelId=url=>{const s=videoSource(url);return s?.kind==='instagram'?s.embed:''};
 const project=(projects||[]).find(p=>p.status!=='draft'&&
  [p.reelUrl,p.url,p.previewVideo].some(url=>url&&reelId(url)===source.embed));
 if(!project)return '';
 return project.previewVideo&&videoSource(project.previewVideo)?.kind==='video'?project.previewVideo:
  (project.media||[]).find(m=>m.type==='video'&&m.src)?.src||'';
}
