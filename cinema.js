(() => {
  let queued = false;
  const hero=document.querySelector('#home');
  const world=document.querySelector('#creative-world');
  const header=document.querySelector('header');
  function measureOpening() {
    document.documentElement.style.setProperty('--header-height',header.offsetHeight+'px');
  }
  new ResizeObserver(measureOpening).observe(header);
  addEventListener('resize',measureOpening);
  measureOpening();
  function screenTop(element) {
    return Math.max(0,element.getBoundingClientRect().top+scrollY-header.offsetHeight);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const about=document.querySelector('#about');
  let landing=0, locked=false, lastWheel=-Infinity, accumulated=0, lastInput=0;
  function landAt(element) {
    const start=scrollY,begin=performance.now();
    cancelAnimationFrame(landing);
    function step(now) {
      const t=Math.min(1,(now-begin)/700),ease=t*t*(3-2*t);
      window.scrollTo({top:start+(screenTop(element)-start)*ease,behavior:'instant'});
      if(t<1)landing=requestAnimationFrame(step);
      else{landing=0;window.scrollTo({top:screenTop(element),behavior:'instant'})}
    }
    landing=requestAnimationFrame(step);
  }
  function nextScreen() {
    if(scrollY<=screenTop(hero)+12)return world;
    const servicesTop=screenTop(world),aboutTop=screenTop(about);
    const visible=innerHeight-header.offsetHeight;
    const fits=aboutTop-servicesTop<=visible+Math.max(80,visible*.1);
    const onServices=scrollY>=servicesTop-24&&scrollY<aboutTop-1;
    // Allow normal scrolling through a taller mobile gate grid before landing.
    if(onServices&&(fits||scrollY+visible>=aboutTop-24))return about;
    return null;
  }
  addEventListener('wheel',event=>{
    if(reduced.matches||event.ctrlKey||document.querySelector('dialog[open]')||
       Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
    const now=performance.now(),gap=now-lastWheel;
    lastWheel=now;
    if(locked){
      if(landing||(event.deltaY>0&&gap<220)){event.preventDefault();return}
      locked=false;
    }
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    const target=delta>0?nextScreen():null;
    if(!target){accumulated=0;return}
    event.preventDefault();
    if(now-lastInput>180)accumulated=0;
    lastInput=now;accumulated+=delta;
    if(accumulated>=30){accumulated=0;locked=true;landAt(target)}
  },{passive:false});
  addEventListener('keydown',()=>{
    if(landing){cancelAnimationFrame(landing);landing=0}
    locked=false;accumulated=0;
  });
  let touchTarget=null,touchStart=0,touchPending=false,touchSettle=0;
  function settleTouch() {
    if(!touchPending)return;
    clearTimeout(touchSettle);
    touchSettle=setTimeout(()=>{
      touchPending=false;
      if(touchTarget&&scrollY>touchStart+24&&scrollY<screenTop(touchTarget)+innerHeight*.55)
        landAt(touchTarget);
      touchTarget=null;
    },180);
  }
  addEventListener('touchstart',()=>{
    clearTimeout(touchSettle);touchPending=false;
    if(landing){cancelAnimationFrame(landing);landing=0}
    touchTarget=reduced.matches||document.querySelector('dialog[open]')?null:nextScreen();
    touchStart=scrollY;
  },{passive:true});
  addEventListener('touchend',()=>{
    if(!touchTarget)return;
    touchPending=true;settleTouch();
  },{passive:true});
  addEventListener('scroll',settleTouch,{passive:true});
  function updateProgress() {
    const worldTop=screenTop(world);
    const progress=Math.max(0,Math.min(1,scrollY/Math.max(1,worldTop)));
    hero.style.setProperty('--intro-progress',String(progress));
    world.style.setProperty('--world-progress',String(progress));
    const available = document.documentElement.scrollHeight - window.innerHeight;
    document.querySelector('header').style.setProperty('--progress',
      (available > 0 ? Math.min(1, Math.max(0, scrollY / available)) : 0).toString());
    const links=[...document.querySelectorAll('#links a')];
    let active='#home';
    ['#creative-world','#about','#studio-journey','#contact'].forEach(hash=>{
      const section=document.querySelector(hash);
      if(section&&section.getBoundingClientRect().top<120)active=hash;
    });
    links.forEach(link=>{
      const current=link.getAttribute('href')===active;
      link.classList.toggle('studio-active',current);
      if(current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
    });
    queued = false;
  }
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(updateProgress); }
  }, { passive: true });
  addEventListener('resize', updateProgress);
  updateProgress();
})();
