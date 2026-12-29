const test=require('node:test');
const assert=require('node:assert/strict');
const {normalizeWhatsAppNumber,buildContactMessage,whatsappChatUrl}=require('../contact.js');

test('WhatsApp numbers accept international formatting and reject incomplete values',()=>{
 assert.equal(normalizeWhatsAppNumber('+44 20 7946 0958'),'442079460958');
 assert.equal(normalizeWhatsAppNumber('0044 20 7946 0958'),'442079460958');
 for(const value of ['', '020 7946 0958','123','+44+12345678','call me'])
  assert.equal(normalizeWhatsAppNumber(value),'');
});
test('chat links include the visitor message and configured greeting',()=>{
 const message=buildContactMessage({name:'Alex',email:'alex@example.com',type:'Video',message:'Hello & welcome'},'Studio greeting');
 const url=new URL(whatsappChatUrl('+44 20 7946 0958',message));
 assert.equal(url.origin,'https://wa.me');
 assert.equal(url.pathname,'/442079460958');
 assert.equal(url.searchParams.get('text'),'Studio greeting\nName: Alex\nProject: Video\n\nHello & welcome');
 assert.equal(whatsappChatUrl('',message),'');
});
