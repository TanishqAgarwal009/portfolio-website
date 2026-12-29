/* Contact form and configured contact methods. */
function normalizeWhatsAppNumber(value) {
 const raw=String(value||'').trim();
 if(!raw||!/^\+?[\d\s().-]+$/.test(raw))return '';
 let digits=raw.replace(/\D/g,'');
 if(digits.startsWith('00'))digits=digits.slice(2);
 return /^[1-9]\d{7,14}$/.test(digits)?digits:'';
}
function buildContactMessage(values,greeting='') {
 const lines=[];
 if(String(greeting||'').trim())lines.push(String(greeting).trim());
 if(String(values.name||'').trim())lines.push('Name: '+String(values.name).trim());
 if(String(values.type||'').trim())lines.push('Project: '+String(values.type).trim());
 return [lines.join('\n'),String(values.message||'').trim()].filter(Boolean).join('\n\n');
}
function whatsappChatUrl(number,message='') {
 const digits=normalizeWhatsAppNumber(number);
 return digits?'https://wa.me/'+digits+(message?'?text='+encodeURIComponent(message):''):'';
}
function configureContact(profile,doors=[]) {
 const p=profile||{};
 const methods=document.getElementById('contact-methods');
 const service=document.getElementById('contact-service');
 if(!methods||!service)return;
 methods.replaceChildren();
 const number=normalizeWhatsAppNumber(p.whatsappNumber);
 const items=[
  ['Official email',p.email,p.email?'mailto:'+p.email:''],
  ['Phone',p.phone,p.phone?'tel:'+p.phone.replace(/[^+\d]/g,''):'']
 ];
 contactSocialEntries(p).filter(s=>s.enabled).forEach(s=>{
  items.push([s.label,s.label+' profile',contactSocialUrl(s.label,s.url)]);
 });
 items.push(['WhatsApp',number?'+'+number:'',whatsappChatUrl(number)],['Office location',p.contactLocation,'']);
 items.forEach(([label,value,href])=>{
  if(!value)return;
  const row=document.createElement('div');row.className='contact-method';
  const title=document.createElement('span');title.textContent=label;
  const detail=document.createElement(href?'a':'span');
  const platform=contactPlatforms.includes(label);
  detail.textContent=platform?(href?'View profile ↗':'Profile link not configured'):value;
  if(href)detail.href=href;
  if((label==='WhatsApp'||platform)&&href){detail.target='_blank';detail.rel='noopener noreferrer'}
  if(platform)row.classList.add('contact-platform');
  row.append(title,detail);methods.append(row);
 });
 service.replaceChildren(new Option('Select a service',''));
 doors.filter(d=>d.enabled!==false&&d.title).forEach(d=>service.append(new Option(d.title,d.title)));
}
if(typeof document!=='undefined'){
 const form=document.getElementById('contact-form');
 const notification=document.getElementById('contact-notification');
 let notificationTimer;
 function notify(message,state){
  if(!notification)return;
  clearTimeout(notificationTimer);
  notification.textContent=message;notification.dataset.state=state;notification.hidden=false;
  notificationTimer=setTimeout(()=>{notification.hidden=true;notification.textContent=''},5000);
 }
 if(form)form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  const button=form.querySelector('button[type=submit]');
  const values=Object.fromEntries(new FormData(form).entries());
  const minimumLoading=new Promise(resolve=>setTimeout(resolve,1200));
  button.disabled=true;button.classList.add('is-loading');button.setAttribute('aria-busy','true');
  button.querySelector('.button-label').textContent='Sending…';
  if(notification)notification.hidden=true;
  let message,state;
  try{
   const response=await fetch('/api/contact/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
   if(!response.ok)throw Error('Message could not be saved');
   form.reset();message='Your message has been sent. Thank you.';state='success';
  }catch{
   message='Your message could not be sent. Please try again.';state='error';
  }finally{
   await minimumLoading;
   button.disabled=false;button.classList.remove('is-loading');button.removeAttribute('aria-busy');
   button.querySelector('.button-label').textContent='Send message';
   notify(message,state);
  }
 });
}
if(typeof module!=='undefined'&&module.exports){
 module.exports={normalizeWhatsAppNumber,buildContactMessage,whatsappChatUrl};
}
