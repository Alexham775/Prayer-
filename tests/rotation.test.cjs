// Run with node --test tests/rotation.test.cjs from the repository root.
// Exercise the actual prototype rotation functions with a deterministic clock.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
function engine(requests,now){
 const start=source.indexOf('const active='),end=source.indexOf('const verses=');
 assert.ok(start>=0&&end>start,'Rotation source must be present');
 class Clock extends Date {static now(){return new Date(now).getTime()}}
 return vm.runInNewContext('const day=86400000;'+source.slice(start,end)+';({ranked,due})',{Date:Clock,data:{requests}});
}
const req=(id,extra={})=>({id,status:'Active',frequency:1,priority:1,created:'2026-11-01',...extra});
const now='2026-12-01T07:00:00';
const ids=e=>Array.from(e.ranked(),r=>r.id);
test('daily requests recur on the next local calendar day',()=>{
 assert.deepEqual(ids(engine([req('daily',{lastPrayed:'2026-11-30T23:00:00'})],now)),['daily']);
});
test('same-day completed daily request is not repeated',()=>{
 assert.deepEqual(ids(engine([req('daily',{lastPrayed:'2026-12-01T06:00:00'})],now)),[]);
});
test('weekly requests respect frequency',()=>{
 assert.deepEqual(ids(engine([req('early',{frequency:7,lastPrayed:'2026-11-29T12:00:00'}),req('due',{frequency:7,lastPrayed:'2026-11-24T12:00:00'})],now)),['due']);
});
test('inactive requests are excluded; ongoing requests remain eligible',()=>{
 assert.deepEqual(ids(engine(['Answered','Paused','Archived','Ongoing'].map(status=>req(status,{status})),now)),['Ongoing']);
});
test('same-day event ranks above ordinary due requests',()=>{
 assert.deepEqual(ids(engine([req('urgent',{priority:3}),req('event',{event:'2026-12-01T08:00:00'})],now)),['event','urgent']);
});
test('event can recur after its scheduled time even if prayed earlier',()=>{
 assert.deepEqual(ids(engine([req('event',{frequency:7,event:'2026-12-01T08:00:00',lastPrayed:'2026-12-01T06:00:00'})],'2026-12-01T09:00:00')),['event']);
});
test('ties are deterministic',()=>{
 assert.deepEqual(ids(engine([req('b'),req('a')],now)),['a','b']);
});
