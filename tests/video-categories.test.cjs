const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context=vm.createContext({URL,location:{origin:'http://localhost:8000'}});
vm.runInContext(fs.readFileSync('video-categories.js','utf8'),context);
test('recognizes Instagram reels and direct video URLs',()=>{
 const source=vm.runInContext('videoSource',context);
 assert.equal(source('https://www.instagram.com/reel/ABC_123/?igsh=test').kind,'instagram');
 assert.equal(source('https://example.com/video.mp4').kind,'video');
 assert.equal(source('/api/media/abc').kind,'video');
 assert.equal(source(''),null);
});
test('groups existing visible video projects by category',()=>{
 const seed=vm.runInContext('seedVideoCategories',context);
 const doors=[{id:'video',title:'Video Editing',categories:['Jewelry']}];
 const groups=seed([{category:'Jewelry',gatePublished:true,reelUrl:'https://instagram.com/reel/abc/'},
  {category:'Jewelry',gatePublished:true,previewVideo:'https://example.com/a.mp4'},
  {category:'Jewelry',gatePublished:false}],doors);
 assert.equal(groups.length,1);
 assert.equal(groups[0].name,'Jewelry');
 assert.equal(groups[0].videos.length,2);
});
