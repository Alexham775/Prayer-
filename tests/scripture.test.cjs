// Run: node --test tests/scripture.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const start=source.indexOf('const verses='),end=source.indexOf('const pages=');
assert.ok(start>=0&&end>start);
const engine=vm.runInNewContext('const day=86400000; const calendarDay=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/day};'+source.slice(start,end)+';({scriptureFor,verses})');
const pick=(category,date)=>engine.scriptureFor(category,date);
const morning='2026-12-01T07:00:00',evening='2026-12-01T23:00:00',tomorrow='2026-12-02T07:00:00';
test('all curated categories have a reference, text and reflection',()=>{
 for(const category of Object.keys(engine.verses)){
  const s=pick(category,morning);
  assert.equal(s.category,category);
  assert.equal(s.verse.length,2);
  assert.ok(s.verse.every(v=>typeof v==='string'&&v.trim()));
  assert.ok(s.reflection.trim());
 }
});
test('selection is stable throughout a local day',()=>{
 for(const category of Object.keys(engine.verses))
  assert.equal(pick(category,morning).verse[0],pick(category,evening).verse[0]);
});
test('each category rotates on the next local day',()=>{
 for(const category of Object.keys(engine.verses))
  assert.notEqual(pick(category,morning).verse[0],pick(category,tomorrow).verse[0]);
});
test('unknown and inherited property names fall back to General',()=>{
 for(const category of [undefined,'Unknown','constructor','__proto__','toString'])
  assert.equal(pick(category,morning).category,'General');
});
test('dates before the epoch still select a valid passage',()=>{
 assert.ok(pick('Health','1969-12-31T12:00:00').verse[0]);
});
