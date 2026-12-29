const form=document.querySelector('#login-form');
const error=document.querySelector('#login-error');
const submit=form.querySelector('button[type="submit"]');
fetch('/api/admin/session',{cache:'no-store'}).then(r=>r.json()).then(session=>{
  if(session.authenticated)location.replace('/admin/dashboard/');
}).catch(()=>{});
form.addEventListener('submit',async event=>{
  event.preventDefault();error.textContent='';submit.disabled=true;
  try{
    const response=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({username:form.username.value.trim(),password:form.password.value})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'Sign in failed.');
    location.replace('/admin/dashboard/');
  }catch(reason){error.textContent=reason.message||'Could not sign in. Check that the studio server is running.'}
  finally{submit.disabled=false}
});
