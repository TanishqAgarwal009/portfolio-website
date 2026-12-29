const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function setup(){
 class Element {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.events={};const classes=new Set();this.classList={add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)}}
  append(...nodes){this.children.push(...nodes)}
  prepend(...nodes){this.children.unshift(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(){}
  addEventListener(name,fn){this.events[name]=fn}
  querySelector(){return null}
  play(){this.played=true;return Promise.resolve()}
  pause(){this.paused=true}
  showModal(){this.open=true}
  remove(){}
 }
 const detail=new Element('div'),dialog=new Element('dialog');
 const context=vm.createContext({URL,location:{origin:'http://localhost:8000'},
  matchMedia:()=>({matches:false}),document:{createElement:t=>new Element(t),
   querySelector:s=>s==='#detail-body'?detail:dialog}});
 for(const file of ['video-categories.js','gate-gallery.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
 const body=new Element('div');context.renderVideoCategories(body,[{name:'Test',videos:[
  {url:'https://instagram.com/reel/abc/',previewVideo:'/clip.mp4',title:'Clip'},
  {url:'https://instagram.com/reel/xyz/',title:'Reel'}]}]);
 return {cards:body.children[0].children[1].children,detail,dialog};
}
test('native preview plays on hover and opens a player on click',()=>{
 const {cards,detail,dialog}=setup(),card=cards[0],media=card.children[0];
 const video=media.children.find(n=>n.tagName==='VIDEO');
 card.events.mouseenter();assert.equal(video.played,true);
 card.events.mouseleave();assert.equal(video.paused,true);
 media.children.find(n=>n.tagName==='BUTTON').onclick();
 assert.equal(dialog.open,true);assert.ok(detail.children.some(n=>n.tagName==='VIDEO'));
});
test('Instagram-only cards open an interactive embed on click',()=>{
 const {cards,detail,dialog}=setup(),media=cards[1].children[0];
 media.children.find(n=>n.tagName==='BUTTON').onclick();
 assert.equal(dialog.open,true);
 assert.equal(detail.children.find(n=>n.tagName==='IFRAME').src,'https://www.instagram.com/reel/xyz/embed/');
});
