const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
 constructor(tag) {
  this.tag=tag;this.children=[];this.dataset={};this.style={setProperty(){}};
  const classes=new Set();
  this.classList={
   add:(...names)=>names.forEach(n=>classes.add(n)),
   remove:(...names)=>names.forEach(n=>classes.delete(n)),
   toggle:(n,on)=>on?classes.add(n):classes.delete(n),
   contains:n=>classes.has(n)
  };
 }
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 setAttribute(name,value){this[name]=value}
 querySelector(selector){
  if(selector==='img')return this.parts.img;
  return this.parts[selector];
 }
}
function fixture() {
 const ids=Object.fromEntries(['about-heading','about-text','philosophy','about-experience',
  'profile-meta','about-portrait','about-socials','about-team','about-team-list','about-stats','tool-list',
  'journey-year','journey-intro','journey-entries'].map(id=>[id,new Element('div')]));
 ids['about-portrait'].parts={img:new Element('img'),'.about-monogram':new Element('span'),'.about-art-label':new Element('span')};
 const document={
  getElementById:id=>ids[id],createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),
  createTextNode:text=>({textContent:text}),querySelectorAll:()=>[]
 };
 const context=vm.createContext({document,window:{},socialLinks:(target,links)=>{target.links=links}});
 vm.runInContext(fs.readFileSync('about-editorial.js','utf8'),context);
 return {ids,render:vm.runInContext('renderAboutEditorial',context),journey:vm.runInContext('renderStudioJourney',context)};
}
test('renders the initial profile and keeps hero artwork independent',()=>{
 const {ids,render}=fixture();
 const content=JSON.parse(fs.readFileSync('content.json','utf8'));
 render(content);
 assert.equal(ids['about-text'].textContent,content.about.people[0].bio);
 const expectedArt=content.about.image&&content.about.image!=='assets/about-arch.svg'
  ?content.about.image:(content.about.people[0]?.image||'assets/about-arch.svg');
 assert.ok(ids['about-portrait'].parts.img.src===expectedArt,'About artwork follows the saved content');
 const people=content.about.people.filter(p=>p&&p.name&&p.enabled!==false);
 assert.equal(ids['about-team'].hidden,people.length<2);
 assert.equal(ids['about-team-list'].children.length,Math.max(0,people.length-1));
});
test('renders enabled people in order and uses the first person’s photo',()=>{
 const {ids,render}=fixture();
 const data={profile:{},about:{people:[
  {name:'First',image:'first.jpg',bio:'First bio'},
  {name:'Hidden',enabled:false},{name:'Second',bio:'Second bio'}
 ]}};
 render(data);
 assert.equal(ids['about-portrait'].parts.img.src,'first.jpg');
 assert.equal(ids['about-team'].hidden,false);
 assert.equal(ids['about-team-list'].children.length,1);
 data.about.people.reverse();render(data);
 assert.equal(ids['about-text'].textContent,'Second bio');
 assert.equal(ids['about-team-list'].children.length,1);
 data.about.people=data.about.people.filter(p=>p.name!=='First');render(data);
 assert.equal(ids['about-team'].hidden,true);
});
test('disabling all profiles leaves no stale biography',()=>{
 const {ids,render}=fixture();
 render({profile:{about:'Old bio'},about:{people:[{name:'Hidden',enabled:false}]}});
 assert.equal(ids['about-text'].textContent,'');
 assert.equal(ids['about-team'].hidden,true);
});

test('the dedicated About photo overrides a person photo without changing the hero',()=>{
 const {ids,render}=fixture();
 const data={profile:{portrait:'hero.jpg'},about:{image:'about.jpg',people:[
  {name:'Lead',image:'person.jpg',bio:'Bio'}
 ]}};
 render(data);
 assert.equal(ids['about-portrait'].parts.img.src,'about.jpg');
 assert.equal(ids['about-portrait'].classList.contains('custom-art'),true);
 assert.equal(data.profile.portrait,'hero.jpg');
});
test('journey displays enabled milestones in order',()=>{
 const {ids,journey}=fixture();
 const content=JSON.parse(fs.readFileSync('content.json','utf8'));
 journey(content);
 assert.equal(ids['journey-year'].textContent,'2026');
 assert.equal(ids['journey-entries'].children.length,
  content.studioJourney.entries.filter(entry=>entry.title&&entry.enabled!==false).length);
 journey({studioJourney:{year:'2027',entries:[
  {title:'Hidden',enabled:false},{title:'Next',description:'A milestone'}
 ]}});
 assert.equal(ids['journey-year'].textContent,'2027');
 assert.equal(ids['journey-entries'].children.length,1);
});
