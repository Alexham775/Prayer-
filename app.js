const $=id=>document.getElementById(id);
const key='devoted-prototype-v1';
let data={requests:[],journal:[]};
try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
const save=()=>{localStorage.setItem(key,JSON.stringify(data));render()};
const day=86400000;
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const el=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
const button=(parent,label,fn)=>{const b=el('button',label,parent);b.onclick=fn;return b};
const active=()=>data.requests.filter(r=>['Active','Ongoing'].includes(r.status));
const calendarDay=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/day};
const age=r=>r.lastPrayed&&Number.isFinite(Date.parse(r.lastPrayed))?Math.max(0,calendarDay(Date.now())-calendarDay(r.lastPrayed)):Infinity;
const frequency=r=>Math.max(1,Number(r.frequency)||1);
const eventDue=r=>{const t=Date.parse(r.event);return Number.isFinite(t)&&calendarDay(t)===calendarDay(Date.now())&&(!r.lastPrayed||Date.parse(r.lastPrayed)<t)&&Date.now()>=t};
const due=r=>age(r)>=frequency(r)||eventDue(r);
const score=r=>{const t=Date.parse(r.event);const upcoming=Number.isFinite(t)&&calendarDay(t)===calendarDay(Date.now());return (upcoming?1000:0)+(frequency(r)===1?40:0)+Number(r.priority||1)*10+Math.min(90,age(r)===Infinity?30:age(r)/frequency(r)*10)};
const ranked=()=>active().filter(due).sort((a,b)=>score(b)-score(a)||String(a.created).localeCompare(String(b.created))||String(a.id).localeCompare(String(b.id)));
const verses={Health:['Psalm 46:1','God is our refuge and strength, a very present help in trouble.'],Marriage:['Colossians 3:14','And above all these things put on charity, which is the bond of perfectness.'],Temptation:['Ephesians 6:11','Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.'],Grief:['Psalm 34:18','The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.'],Wisdom:['James 1:5','If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.'],Thanksgiving:['Psalm 107:1','O give thanks unto the LORD, for he is good: for his mercy endureth for ever.'],General:['1 Thessalonians 5:17','Pray without ceasing.']};
// Curated references, not AI-generated Scripture. Full corpus verification remains pending.
const additionalVerses={Health:[['Psalm 34:18','The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.']],Marriage:[['Ephesians 4:32','And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ’s sake hath forgiven you.']],Temptation:[['James 4:7','Submit yourselves therefore to God. Resist the devil, and he will flee from you.']],Grief:[['Matthew 5:4','Blessed are they that mourn: for they shall be comforted.']],Wisdom:[['Proverbs 3:5','Trust in the LORD with all thine heart; and lean not unto thine own understanding.']],Thanksgiving:[['Psalm 100:4','Enter into his gates with thanksgiving, and into his courts with praise: be thankful unto him, and bless his name.']],General:[['Psalm 145:18','The LORD is nigh unto all them that call upon him, to all that call upon him in truth.']]};
const reflections={Health:'Pray for comfort, wise care and strength without assuming a particular medical outcome.',Marriage:'Consider how patience, kindness and forgiveness can shape your prayers.',Temptation:'Pray for strength, wise boundaries and supportive accountability.',Grief:'Make room for sorrow and pray for comfort and companionship.',Wisdom:'Ask for wisdom and humility in decisions.',Thanksgiving:'Name a specific reason for gratitude today.',General:'Bring your concerns before God and consider how you can care for others.'};
const scriptureFor=(category,date=Date.now())=>{const c=Object.hasOwn(verses,category)?category:'General';const pool=[verses[c],...additionalVerses[c]];const n=calendarDay(date);return {verse:pool[((n%pool.length)+pool.length)%pool.length],reflection:reflections[c],category:c}};
const pages=['home','requests','pray','journal','settings'];
for(const p of pages)button($('nav'),p[0].toUpperCase()+p.slice(1),()=>pages.forEach(x=>$(x).hidden=x!==p));
$('journalForm').elements.date.value=today();
$('requestForm').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));data.requests.push({...f,id:crypto.randomUUID(),status:'Active',created:new Date().toISOString(),history:[],prayed:[]});e.target.reset();save()};
$('journalForm').onsubmit=e=>{e.preventDefault();data.journal.push({...Object.fromEntries(new FormData(e.target)),id:crypto.randomUUID()});e.target.elements.body.value='';save()};
$('month').onchange=render;
const journalControls=el('div','',$('journal'));
$('journal').insertBefore(journalControls,$('entries'));
const searchLabel=el('label','Search journal',journalControls);
const journalSearch=el('input','',searchLabel);journalSearch.type='search';journalSearch.placeholder='Search your reflections';
const typeLabel=el('label','Entry type',journalControls);
const journalType=el('select','',typeLabel);
for(const t of ['All types','Reflection','Gratitude','Answered prayer','Fasting'])el('option',t,journalType);
const yearLabel=el('label','Year (optional)',journalControls);
const journalYear=el('input','',yearLabel);journalYear.type='number';journalYear.min='1';journalYear.max='9999';journalYear.placeholder='2026';
const journalCount=el('p','',journalControls);journalCount.setAttribute('aria-live','polite');
journalSearch.oninput=renderJournal;journalType.onchange=renderJournal;journalYear.oninput=renderJournal;
button(journalControls,'Clear filters',()=>{$('month').value='';journalSearch.value='';journalType.selectedIndex=0;journalYear.value='';renderJournal()});
function renderJournal(){
const query=journalSearch.value.trim().toLocaleLowerCase();
const entries=[...data.journal].filter(j=>(!$('month').value||j.date.startsWith($('month').value))&&(!journalYear.value||j.date.slice(0,4)===journalYear.value.padStart(4,'0'))&&(journalType.selectedIndex===0||j.type===journalType.value)&&(!query||[j.body,j.type,j.date].join(' ').toLocaleLowerCase().includes(query))).sort((a,b)=>b.date.localeCompare(a.date));
journalCount.textContent=entries.length+' of '+data.journal.length+' entries · '+entries.filter(j=>j.type==='Answered prayer').length+' answered prayer reflections';
$('entries').replaceChildren();
if(!entries.length)el('p','No matching journal entries.',$('entries'));
for(const j of entries){const a=el('article','',$('entries'));el('strong',j.date+' · '+j.type,a);el('p',j.body,a);button(a,'Edit entry',()=>{const body=prompt('Edit journal entry',j.body);if(body?.trim()){j.body=body.trim();j.updatedAt=new Date().toISOString();save()}});if(j.updatedAt)el('small','Edited '+new Date(j.updatedAt).toLocaleString(),a)}
}
function render(){
$('summary').textContent=active().length+' active requests · '+ranked().length+' due · '+data.requests.filter(r=>r.status==='Answered').length+' answered';
$('verse').replaceChildren();const focus=ranked()[0]||active()[0];const selection=scriptureFor(focus?.category);const v=selection.verse;el('small','Prayer focus: '+selection.category,$('verse'));el('strong',v[0]+' (KJV)', $('verse'));el('p',v[1],$('verse'));el('small','Reflection: '+selection.reflection,$('verse'));
$('reminders').replaceChildren();
const reminders=active().flatMap(r=>[['event','Pray for '],['followup','Check in with '],['outreachAt','Send scheduled message to ']].filter(([k])=>r[k]&&Number.isFinite(Date.parse(r[k]))&&r.completedReminders?.[k]!==r[k]).map(([k,l])=>({request:r,key:k,date:r[k],label:l+r.title}))).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
for(const item of reminders){const row=el('article','',$('reminders'));el('p',new Date(item.date).toLocaleString()+' — '+item.label,row);el('small',Date.parse(item.date)<=Date.now()?'Due now or overdue':'Upcoming',row);if(item.key!=='outreachAt')button(row,'Mark reminder complete',()=>{item.request.completedReminders??={};item.request.completedReminders[item.key]=item.date;item.request.history.push({date:new Date().toISOString(),update:'Reminder completed: '+item.label});save()});else el('small',' Confirm sending in Requests to record outreach.',row)}
if(!reminders.length)el('p','No pending reminders.',$('reminders'));
$('requestList').replaceChildren();for(const r of data.requests){const a=el('article','',$('requestList'));el('h3',r.title,a);el('p',r.detail,a);el('small',r.category+' · '+r.status+' · Every '+r.frequency+' day(s)',a);const s=el('select','',a);s.setAttribute('aria-label','Request status');for(const status of ['Active','Ongoing','Answered','Paused','Archived']){const o=el('option',status,s);o.selected=status===r.status}s.onchange=()=>{if(r.status===s.value)return;r.history.push({date:new Date().toISOString(),status:s.value,previousStatus:r.status});r.status=s.value;save()};button(a,'Add update',()=>{const update=prompt('Prayer update');if(update?.trim()){r.history.push({date:new Date().toISOString(),update});save()}});for(const h of r.history)el('p',new Date(h.date).toLocaleDateString()+': '+(h.update||(h.previousStatus?h.previousStatus+' → ':'')+h.status),a);const draft=el('textarea','',a);draft.setAttribute('aria-label','Encouragement message');draft.value=r.draft||'Thinking of you and praying for you today. How are you doing?';draft.onchange=()=>{r.draft=draft.value;localStorage.setItem(key,JSON.stringify(data))};button(a,'Copy message',async()=>{try{await navigator.clipboard.writeText(draft.value);alert('Copied. Send or schedule in your messaging app.')}catch{draft.select();alert('Select and copy the message manually.')}});const when=el('input','',a);when.type='datetime-local';when.setAttribute('aria-label','Schedule outreach reminder');when.value=r.outreachAt||'';button(a,'Schedule outreach',()=>{if(!draft.value.trim()||!when.value||Date.parse(when.value)<=Date.now()){alert('Enter a message and a future time.');return}r.draft=draft.value;r.outreachAt=when.value;save()});if(r.outreachAt){el('p','Outreach reminder: '+new Date(r.outreachAt).toLocaleString(),a);button(a,'Cancel reminder',()=>{delete r.outreachAt;save()})}button(a,'Confirm message sent',()=>{r.lastContact=new Date().toISOString();r.history.push({date:r.lastContact,update:'Outreach confirmed sent'});delete r.outreachAt;save()});if(!r.phone&&r.lastContact)el('small','Last outreach: '+new Date(r.lastContact).toLocaleString(),a);if(r.phone){const link=el('a','Open text draft',a);link.href='sms:'+encodeURIComponent(r.phone)+'?body='+encodeURIComponent(draft.value);if(r.lastContact)el('small',' Last outreach: '+new Date(r.lastContact).toLocaleString(),a)}}
renderJournal();
}
let queue=[],index=0;
$('start').onclick=()=>{const mins=Math.max(1,Math.min(120,Number($('minutes').value)||15));const candidates=ranked();queue=candidates.slice(0,Math.max(1,Math.floor(mins/2))).map(r=>r.id);index=0;showCard();if(candidates.length>queue.length)el('small',(candidates.length-queue.length)+' additional due requests remain for another session.',$('session'))};
function showCard(){const root=$('session');root.replaceChildren();while(index<queue.length&&!active().some(r=>r.id===queue[index]))index++;const r=data.requests.find(r=>r.id===queue[index]);if(!r){el('h3',queue.length?'Session complete':'No requests due',root);return}el('small',(index+1)+' of '+queue.length,root);el('h3',r.title,root);el('p',r.detail,root);const selection=scriptureFor(r.category);el('strong',selection.verse[0]+' (KJV)',root);el('p',selection.verse[1],root);el('small',selection.reflection,root);button(root,'Prayed',()=>{r.lastPrayed=new Date().toISOString();r.prayed.push(r.lastPrayed);r.history.push({date:r.lastPrayed,update:'Prayer recorded'});index++;save();showCard()});button(root,'Skip',()=>{index++;showCard()})}
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='devoted-export.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('clear').onclick=()=>{if(confirm('Delete all local prayer and journal data?')){data={requests:[],journal:[]};queue=[];index=0;save();showCard()}};
// Local import review: one candidate per non-empty line; no external AI or network.
const importPanel=el('section','',$('requests'));
el('h3','Review imported prayer requests',importPanel);
el('p','Fictional data only. Paste one request per line, optionally as Title: details. Nothing is saved until approved.',importPanel);
const importInput=el('textarea','',importPanel);importInput.maxLength=12000;importInput.setAttribute('aria-label','Prayer request import text');
const importReview=el('div','',importPanel);
button(importPanel,'Prepare review',()=>{
 importReview.replaceChildren();
 const lines=importInput.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(lines.length>50){el('p','Review at most 50 requests at a time.',importReview);return}
 if(!lines.length){el('p','Enter at least one request.',importReview);return}
 const candidates=lines.map(line=>{
  const i=line.indexOf(':');return {title:i>0?line.slice(0,i).trim():'Imported request',detail:i>0?line.slice(i+1).trim():line};
 });
 const rows=candidates.map(c=>{
  const row=el('article','',importReview);
  const label=el('label','Include this request',row);const include=el('input','',label);include.type='checkbox';include.style.width='auto';
  const title=el('input','',el('label','Title',row));title.value=c.title;title.maxLength=150;
  const detail=el('textarea','',el('label','Details',row));detail.value=c.detail;
  const category=el('select','',el('label','Category',row));for(const k of ['General','Health','Marriage','Temptation','Grief','Wisdom','Thanksgiving'])el('option',k,category);
  return {include,title,detail,category};
 });
 const status=el('p','Select only the requests you approve.',importReview);status.setAttribute('aria-live','polite');
 button(importReview,'Save approved requests',()=>{
  const selected=rows.filter(x=>x.include.checked);
  if(!selected.length){status.textContent='Select at least one request.';return}
  if(selected.some(x=>!x.title.value.trim()||x.title.value.trim().length>150||!x.detail.value.trim())){status.textContent='Every selected request needs a valid title and details.';return}
  const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
  const seen=new Set(data.requests.map(x=>JSON.stringify([normalize(x.title),normalize(x.detail)])));
  let added=0;const now=new Date().toISOString();
  for(const x of selected){const title=x.title.value.trim(),detail=x.detail.value.trim(),signature=JSON.stringify([normalize(title),normalize(detail)]);if(seen.has(signature))continue;seen.add(signature);data.requests.push({id:crypto.randomUUID(),title,detail,category:x.category.value,priority:'1',frequency:'7',status:'Active',created:now,history:[{date:now,update:'Approved local import'}],prayed:[]});added++}
  save();importInput.value='';importReview.replaceChildren();el('p',added+' saved; '+(selected.length-added)+' duplicates skipped.',importReview);
 });
 button(importReview,'Discard review',()=>importReview.replaceChildren());
});
render();
