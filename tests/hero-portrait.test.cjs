const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('the homepage includes the bundled portrait before content loads',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const profile=JSON.parse(fs.readFileSync('content.json','utf8')).profile;
 assert.match(html,/src="assets\/hero-portrait\.png"/);
 assert.ok(profile.portrait);
 const image=fs.readFileSync('assets/hero-portrait.png');
 assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
});

test('a failed configured portrait falls back to the bundled image',()=>{
 const app=fs.readFileSync('app.js','utf8');
 const code=app.slice(app.indexOf('function portraitImage('),app.indexOf('function populate('));
 const load=vm.runInNewContext(code+'; portraitImage');
 const img={getAttribute(){return this.src}};
 const placeholder={hidden:true};
 const target={querySelector:s=>s==='.hero-portrait-image'?img:placeholder};
 load(target,'missing.png','Portrait');
 img.onerror();
 assert.equal(img.src,'assets/hero-portrait.png');
 img.onload();
 assert.equal(img.hidden,false);
 assert.equal(placeholder.hidden,true);
 img.onerror();
 assert.equal(img.hidden,true);
 assert.equal(placeholder.hidden,false);
});
