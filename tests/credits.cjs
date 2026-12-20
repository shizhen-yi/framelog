const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../src/core.js');
function swap(p,i=1,j=1) {
  const shot=p.shots[i];
  F.choose(p,shot,shot.versions[j].id,'A cleaner cut');
  p.revision++;
}
function edited(){
  const p=F.demo();
  F.pin(p);
  swap(p);
  return p;
}

test('A saved cut identifies the old bridge and shared water line',()=>{
  const p=edited(),before=F.backup(p);
  const {scope,packet}=F.cutCredits(p);
  assert.equal(scope,'pinned');
  assert.deepEqual(packet.baseline,{S01:'S01-A',S02:'S02-A',S03:'S03-A'});
  assert.deepEqual(packet.selected,{...packet.baseline,S02:'S02-B'});
  assert.deepEqual(packet.shots.map(s=>s.versions.length),[1,2,1]);
  assert.deepEqual(F.creditGroups(packet),{
    added:[{source:'远山组',credit:'丙',shots:['S02']}],
    removed:[{source:'桥影组',credit:'乙',shots:['S02']}],
    retained:[{source:'晨光组',credit:'甲',shots:['S01','S02']},{source:'渡口组',credit:'丁',shots:['S03']}]
  });
  assert.equal(F.backup(p),before);
});

test('The landing can still need the old bridge',()=>{
  const p=edited();swap(p,2);
  const {packet}=F.cutCredits(p),groups=F.creditGroups(packet);
  assert.equal(groups.removed.length,0);
  assert.deepEqual(groups.retained.find(line=>line.credit==='乙').shots,['S03']);
  p.shots.reverse();
  const r=F.cutCredits(p).packet;
  assert.equal(r.baseline.S01,'S01-A');
  assert.equal(r.selected.S01,'S01-B');
  assert.deepEqual(F.creditGroups(r).retained.find(line=>line.credit==='乙').shots,['S01']);
});

test('Per-shot history and a partial anchor are never represented as a delivered cut',()=>{
  const p=F.demo();swap(p);
  const a=F.cutCredits(p);
  assert.equal(a.scope,'current');
  assert.ok(!('baseline' in a.packet));
  assert.equal(F.creditGroups(a.packet).current.length,3);
  assert.ok(!a.packet.assets.some(x=>x.credit==='乙'));
  F.pin(p);p.anchor.items.pop();swap(p,1,0);
  const b=F.cutCredits(p);
  assert.equal(b.scope,'partial');
  assert.ok(!('baseline' in b.packet));
  assert.deepEqual(b.packet.shots.map(s=>s.versions.length),[1,1,1]);
});

test('Private backup fields and unused versions stay out even with prompt sharing on',()=>{
  const p=edited();
  p.title=p.brief='CANARY';
  for(const s of p.shots) {
    s.title=s.prompt=s.audio='CANARY';
    for(const v of s.versions)v.priv=v.prompt=v.model=v.negative='CANARY';
  }
  for(const a of p.assets)a.priv=a.label='CANARY';
  for(const h of p.history)h.reason='CANARY';
  p.shots[2].versions[1].file='secret.mov';
  F.handoff(p,true);
  const out=JSON.stringify(F.cutCredits(p).packet);
  assert.doesNotMatch(out,/CANARY|secret|prompt|negative|priv|hash|mp4|history|reason|model/);
  for(const s of p.shots)assert.ok(!out.includes(s.id));
});

test('Old sources needing review can never appear in the check file',()=>{
  for(const patch of [{source:'https://example.invalid/old'},{source:'source pending'},{reviewed:false}]){
    const p=edited();Object.assign(p.assets[1],patch);
    const {packet,scope}=F.cutCredits(p);
    assert.equal(scope,'unavailable');
    assert.ok(!packet.baseline);
    assert.doesNotMatch(JSON.stringify(packet),/invalid|pending|桥影组|乙/);
  }
});

test('An explicit placeholder still blocks handoff after checking the review box',()=>{
  for(const value of ['SOURCE PENDING','Credit pending',' 署名待确认 ','待核实','TBD','Pending source']){
    const p=edited();p.assets[0].credit=value;
    assert.equal(F.issues(p).length,2);
    assert.match(F.issues(p,false,'en')[0],/needs review/);
    assert.throws(()=>F.handoff(p));
    assert.throws(()=>F.cutCredits(p));
    assert.equal(F.parse(F.backup(p)).p.assets[0].credit,value);
  }
  const p=edited();p.assets[0].credit='Pending Light Studio';
  assert.equal(F.issues(p).length,0);
});

test('Matching text with different sources remains distinct, identical pairs collapse',()=>{
  const p=edited();
  p.assets[2].credit='乙';
  let g=F.creditGroups(F.cutCredits(p).packet);
  assert.equal(g.added[0].source,'远山组');
  assert.equal(g.removed[0].source,'桥影组');
  p.assets[2].source='桥影组';
  g=F.creditGroups(F.cutCredits(p).packet);
  assert.deepEqual([g.added.length,g.removed.length,g.retained.length],[0,0,3]);
});

test('All handoff stops apply to the separate credit export',()=>{
  const p=edited();p.assets[2].reviewed=false;
  assert.throws(()=>F.cutCredits(p));
  p.assets[2].reviewed=true;
  F.choose(p,p.shots[1],null,'Try another take');p.revision++;
  assert.throws(()=>F.cutCredits(p));
});
