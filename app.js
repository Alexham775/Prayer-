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
const pages=['home','requests','pray','journal','settings'];
for(const p of pages)button($('nav'),p[0].toUpperCase()+p.slice(1),()=>pages.forEach(x=>$(x).hidden=x!==p));
$('journalForm').elements.date.value=today();
$('requestForm').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));data.requests.push({...f,id:crypto.randomUUID(),status:'Active',created:new Date().toISOString(),history:[],prayed:[]});e.target.reset();save()};
$('journalForm').onsubmit=e=>{e.preventDefault();data.journal.push({...Object.fromEntries(new FormData(e.target)),id:crypto.randomUUID()});e.target.elements.body.value='';save()};
$('month').onchange=render;
function render(){
$('summary').textContent=active().length+' active requests · '+ranked().length+' due · '+data.requests.filter(r=>r.status==='Answered').length+' answered';
$('verse').replaceChildren();const focus=ranked()[0]||active()[0];const v=verses[focus?.category]||verses.General;el('strong',v[0]+' (KJV)', $('verse'));el('p',v[1],$('verse'));el('small','Reflection: How can you pray and care for someone in light of this passage today?',$('verse'));
$('reminders').replaceChildren();const reminders=active().flatMap(r=>[['event','Pray for '],['followup','Check in with ']].filter(([k])=>r[k]).map(([k,l])=>({date:r[k],label:l+r.title}))).sort((a,b)=>a.date.localeCompare(b.date));for(const r of reminders)el('p',new Date(r.date).toLocaleString()+' — '+r.label,$('reminders'));if(!reminders.length)el('p','No scheduled reminders.',$('reminders'));
$('requestList').replaceChildren();for(const r of data.requests){const a=el('article','',$('requestList'));el('h3',r.title,a);el('p',r.detail,a);el('small',r.category+' · '+r.status+' · Every '+r.frequency+' day(s)',a);const s=el('select','',a);s.setAttribute('aria-label','Request status');for(const status of ['Active','Ongoing','Answered','Paused','Archived']){const o=el('option',status,s);o.selected=status===r.status}s.onchange=()=>{r.history.push({date:new Date().toISOString(),status:s.value});r.status=s.value;save()};button(a,'Add update',()=>{const update=prompt('Prayer update');if(update?.trim()){r.history.push({date:new Date().toISOString(),update});save()}});for(const h of r.history)el('p',new Date(h.date).toLocaleDateString()+': '+(h.update||h.status),a);if(r.phone){const link=el('a','Open text draft',a);link.href='sms:'+encodeURIComponent(r.phone)+'?body='+encodeURIComponent('Thinking of you and praying for you today. How are you doing?');button(a,'Record outreach',()=>{r.lastContact=new Date().toISOString();save()});if(r.lastContact)el('small',' Last outreach: '+new Date(r.lastContact).toLocaleString(),a)}}
$('entries').replaceChildren();for(const j of [...data.journal].sort((a,b)=>b.date.localeCompare(a.date)).filter(j=>!$('month').value||j.date.startsWith($('month').value))){const a=el('article','',$('entries'));el('strong',j.date+' · '+j.type,a);el('p',j.body,a)}
}
let queue=[],index=0;
$('start').onclick=()=>{const mins=Math.max(1,Math.min(120,Number($('minutes').value)||15));const candidates=ranked();queue=candidates.slice(0,Math.max(1,Math.floor(mins/2))).map(r=>r.id);index=0;showCard();if(candidates.length>queue.length)el('small',(candidates.length-queue.length)+' additional due requests remain for another session.',$('session'))};
function showCard(){const root=$('session');root.replaceChildren();const r=data.requests.find(r=>r.id===queue[index]);if(!r){el('h3',queue.length?'Session complete':'No requests due',root);return}el('small',(index+1)+' of '+queue.length,root);el('h3',r.title,root);el('p',r.detail,root);button(root,'Prayed',()=>{r.lastPrayed=new Date().toISOString();r.prayed.push(r.lastPrayed);index++;save();showCard()});button(root,'Skip',()=>{index++;showCard()})}
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='devoted-export.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('clear').onclick=()=>{if(confirm('Delete all local prayer and journal data?')){data={requests:[],journal:[]};queue=[];index=0;save();showCard()}};
render();
