/* Fixed platforms shared by Contact and its editor. */
const contactPlatforms=['Instagram','Facebook','LinkedIn','YouTube'];
function contactSocialEntries(profile={}) {
 const saved=Array.isArray(profile.contactSocials)?profile.contactSocials:(profile.socials||[]);
 return contactPlatforms.map(label=>{
  const entry=saved.find(s=>String(s.label||'').toLowerCase()===label.toLowerCase());
  return {label,url:entry?.url||'',enabled:entry?.enabled!==false};
 });
}
function contactSocialUrl(label,value) {
 let raw=String(value||'').trim();
 if(!raw)return '';
 // Instagram handles may be entered with an @ before or after the name.
 if(label==='Instagram'&&/^@?[a-zA-Z0-9._]+@?$/.test(raw)){
  raw='https://www.instagram.com/'+raw.replace(/^@|@$/g,'')+'/';
 }
 try{
  const url=new URL(raw);
  return ['https:','http:'].includes(url.protocol)?url.href:'';
 }catch{return ''}
}
if(typeof module!=='undefined'&&module.exports)module.exports={contactPlatforms,contactSocialEntries,contactSocialUrl};
