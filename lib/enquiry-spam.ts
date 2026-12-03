import {createHash} from 'node:crypto';

// Hash of the sender reported through the enquiry inbox. Personal addresses stay out of the client bundle.
const blockedSenders=new Set(['b7dcd71520f4125f6d34878862df70e4031be1593506396edade37b0c0d4b2b4']);

function senderKey(email:string) {
  const [name,host]=email.trim().toLowerCase().split('@');
  if(host==='gmail.com'||host==='googlemail.com')return name.split('+')[0].replaceAll('.','')+'@gmail.com';
  return email.trim().toLowerCase();
}

export function isEnquirySpam(email:unknown,body:unknown) {
  if(typeof email==='string'&&blockedSenders.has(createHash('sha256').update(senderKey(email)).digest('hex')))return true;
  if(typeof body!=='string')return false;
  const text=body.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/\s+/g,' ').toLowerCase();
  const marketing=/\b(?:seo|search engine optimi[sz]ation|search rankings|google rankings|link building|backlinks?|guest posts?)\b/.test(text);
  const auditedSite=/\b(?:your (?:website|site|competitors)|we (?:reviewed|audited|noticed))\b/.test(text);
  const pitch=/\b(?:our (?:review|audit|seo services|marketing services)|we can (?:help|improve|fix|boost)|(?:free|complimentary) (?:seo |website )?audit|provide (?:seo|backlinks?)|(?:buy|sell) (?:high.quality )?(?:backlinks?|guest posts?))\b/.test(text);
  return marketing&&auditedSite&&pitch;
}
