const test=require('node:test');
const assert=require('node:assert/strict');
const {contactSocialEntries,contactSocialUrl}=require('../contact-socials.js');

test('fixed platforms retain their individual visibility and URLs',()=>{
 const entries=contactSocialEntries({contactSocials:[{label:'facebook',url:'https://facebook.com/studio',enabled:false}]});
 assert.deepEqual(entries.map(e=>e.label),['Instagram','Facebook','LinkedIn','YouTube']);
 assert.equal(entries[1].enabled,false);
 assert.equal(entries[1].url,'https://facebook.com/studio');
});
test('an existing Instagram handle is converted to a profile link',()=>{
 assert.equal(contactSocialUrl('Instagram','tansihq@'),'https://www.instagram.com/tansihq/');
 assert.equal(contactSocialUrl('YouTube',''),'');
});
