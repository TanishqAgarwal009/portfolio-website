const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function setup(reduced=false) {
 let time=0,frame=0;
 const events={},frames=new Map();
 const style={setProperty(){}};
 const header={offsetHeight:72,style};
 const context={
  scrollY:0,innerHeight:768,performance:{now:()=>time},
  matchMedia:()=>({matches:reduced}),
  ResizeObserver:class {observe(){}},
  requestAnimationFrame:fn=>{frames.set(++frame,fn);return frame},
  cancelAnimationFrame:id=>frames.delete(id),
  addEventListener:(name,fn)=>{(events[name]||=[]).push(fn)},
  scrollTo:({top})=>{context.scrollY=top},
  document:{
   documentElement:{style,scrollHeight:4000},
   querySelector:selector=>selector==='header'?header:
    ({'#home':72,'#creative-world':768,'#about':1464,'#studio-journey':2160,'#contact':3300}[selector]!==undefined
     ? {style,getBoundingClientRect:()=>({top:({'#home':72,'#creative-world':768,'#about':1464,'#studio-journey':2160,'#contact':3300}[selector])-context.scrollY})}
     : null),
   querySelectorAll:()=>[],body:{classList:{contains:()=>false}}
  }
 };
 context.window=context;
 vm.runInNewContext(fs.readFileSync('cinema.js','utf8'),context);
 return {
  context,
  wheel(delta=100){
   let prevented=false;
   events.wheel.forEach(fn=>fn({deltaY:delta,deltaX:0,deltaMode:0,preventDefault:()=>{prevented=true}}));
   return prevented;
  },
  advance(ms){
   time+=ms;
   const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));
  }
 };
}
test('scroll lands on Services then About and leaves later scrolling free',()=>{
 const app=setup();
 assert.equal(app.wheel(),true);
 app.advance(750);assert.equal(app.context.scrollY,696);
 app.advance(250);assert.equal(app.wheel(),true);
 app.advance(750);assert.equal(app.context.scrollY,1392);
 app.advance(250);assert.equal(app.wheel(),false);
});
test('reduced motion leaves scrolling under visitor control',()=>{
 const app=setup(true);
 assert.equal(app.wheel(),false);
});
test('About still lands when the Services screen is slightly offset',()=>{
 const app=setup();
 app.context.scrollY=740;
 assert.equal(app.wheel(),true);
 app.advance(750);
 assert.equal(app.context.scrollY,1392);
});
