const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const source=fs.readFileSync('app.js','utf8');
const data=JSON.parse(fs.readFileSync('content.json','utf8'));

test('the Services screen contains four visible fallback gates',()=>{
 const world=html.split('<section id="creative-world"')[1].split('</section>')[0];
 assert.equal((world.match(/class="door"/g)||[]).length,4);
 assert.equal((world.match(/class="door-frame"/g)||[]).length,4);
});

test('configured gates replace the fallback and retain click handlers',()=>{
 class El {
  constructor(){this.children=[];this.events={};this.style={setProperty(){}};this.classList={remove(){},add(){},toggle(){}}}
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=[...children]}
  setAttribute(){}
  addEventListener(type,fn){this.events[type]=fn}
  querySelectorAll(){return []}
 }
 const grid=new El(),world=new El();
 grid.children=[new El(),new El(),new El(),new El()];
 const document={createElement:()=>new El(),createElementNS:()=>new El()};
 const context=vm.createContext({document,$:s=>s==='.doors'?grid:world,addEventListener(){},matchMedia:()=>({matches:false}),performance});
 const start=source.indexOf('function renderDoors(');
 const end=source.indexOf('const motionAllowed=',start);
 vm.runInContext(source.slice(start,end),context);
 vm.runInContext('renderDoors',context)(data.doors.filter(d=>d.enabled!==false));
 assert.equal(grid.children.length,4);
 assert.ok(grid.children.every(g=>typeof g.events.click==='function'));
});
