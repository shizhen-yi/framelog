const {test}=require('node:test');
const assert=require('node:assert/strict');
const F=require('../src/core.js');
const {fixture,old}=require('./fixtures.cjs');
const swap=p=>F.choose(p,p.shots[1],p.shots[1].versions[1].id,'船入画完整，接下镜更顺');
test('A → B only changes the selected pointer plus the decision log',()=>{
  const p=fixture(),q=F.clone(p),s=p.shots[1];
  assert.ok(swap(p));assert.equal(swap(p),false);
  q.history.push(p.history.at(-1));q.shots[1].selectedVersionId='s2B';
  assert.deepEqual(p,q);
  assert.deepEqual(p.history.at(-1).add,['丙']);
  assert.deepEqual(p.history.at(-1).remove,['乙']);
  assert.equal(F.uses(p,'R0').length,4);
  assert.equal(F.uses(p,'R0').filter(v=>v.active).length,2);
  assert.equal(F.uses(p,'R1').length,2);
  assert.equal(F.uses(p,'R1').filter(v=>v.active).length,0);
  assert.deepEqual([...F.lines(p).values()].map(x=>x.name),['甲','丙','丁']);
  F.choose(p,s,null,'重拍');
  assert.equal(F.selected(s),undefined);assert.throws(()=>F.handoff(p),/重做/);
  F.choose(p,s,'s2A','回到 A');
  assert.equal(F.selected(s).file,'02a.mp4');F.validate(p);
});
test('immutable version content survives new drafts and reordering',()=>{
  const p=fixture(),s=p.shots[1],old=F.clone(F.selected(s));
  const d=F.draft(s,old);d.prompt='修改';d.refs.pop();d.file='03c.mp4';s.versions.push(d);
  s.prompt='新草稿';p.shots.reverse();
  assert.deepEqual(F.selected(s),old);
  assert.deepEqual(F.parse(F.backup(p)).p,p);
  assert.equal(F.label(s,d),'C');
  assert.throws(()=>F.removeAsset(p,'R1'),/引用/);
});
test('empty, placeholder, secret path, cross-shot and missing reason rejected',()=>{
  const p=fixture(),s=p.shots[0],v=F.draft(s);s.versions.push(v);v.model='测试';
  for(const invalid of ['','  ',' 未回填 ','待粘贴外部结果链接','xx/y.mp4','https://example.invalid/clip','../x','C:\\x.mov']){
    v.file=invalid;assert.throws(()=>F.choose(p,s,v.id,'新'));
  }
  v.file='x.mov';
  assert.throws(()=>F.choose(p,s,'s2B','跨镜'));
  assert.throws(()=>F.choose(p,s,v.id,'   '));
  assert.equal(s.selectedVersionId,'s1A');
});
test('six shots distribute 45 seconds, identity stays unique for equal titles',()=>{
  const titles=Array(6).fill('云');const p=F.project('🎈',titles,45);
  assert.deepEqual(p.shots.map(s=>s.seconds),[8,8,8,7,7,7]);
  assert.notEqual(p.id,F.project('🎈',titles,45).id);
  assert.equal(F.total(p),45);assert.throws(()=>F.project('空',[],2));
});
test('revoking shared source gates just two shots. Detect duplicate aliases and duration errors',()=>{
  const p=fixture();swap(p);p.assets[0].reviewed=false;
  assert.deepEqual(F.issues(p).map(x=>x.slice(0,3)),['S01','S02']);
  p.assets[0].reviewed=true;
  p.shots[1].versions[1].file='01A.mp4';p.target++;
  assert.equal(F.issues(p).length,2);assert.throws(()=>F.handoff(p));
});
test('JSON retains private data, CSV and Markdown use safe selected fields',()=>{
  const p=fixture();swap(p);
  p.assets[0].priv='PRIVATE-REF';p.shots[0].versions[0].priv='https://example.invalid/a?rev=sample';
  p.shots[0].title='=示例,"引号"';p.shots[0].versions[0].prompt='镜头\n私用指令';
  const {csv,md}=F.handoff(p);
  for(const out of [csv,md])assert.doesNotMatch(out,/example\.invalid|PRIVATE-REF|私用指令|03b\.mp4/);
  assert.match(csv,/"'=示例,""引号"""/);
  assert.match(md,/02a\.mp4 → 02b\.mp4/);
  assert.match(md,/新增署名 丙（远山组）　移除署名 乙（桥影组）/);
  assert.doesNotMatch(csv,/02a\.mp4/);
  assert.match(F.handoff(p,true).md,/固定机位等船/);
  assert.deepEqual(F.parse(F.backup(F.parse(F.backup(p)).p)).p,p);
  p.shots[1].versions[1].prompt='https://example.invalid/ref';
  assert.throws(()=>F.handoff(p,true));assert.doesNotThrow(()=>F.handoff(p));
});
test('invalid import never writes, cannot trust pointers, types or history',()=>{
  for(const alter of [
    p=>p.schemaVersion=99,p=>p.shots[0].id=p.shots[1].id,p=>p.shots[1].versions[0].shotId='s1',
    p=>p.shots[1].selectedVersionId='s2B',p=>p.shots[0].refs=['ghost'],p=>p.shots[0].versions[0].file='未回填',
    p=>p.shots[0].versions[0].id='<>',p=>p.shots[1].seconds=-1,p=>p.history.pop(),
    p=>p.assets[0].reviewed='false',p=>p.unexpected=true
  ]){
    const p=fixture();alter(p);assert.throws(()=>F.parse(JSON.stringify(p)));
  }
  assert.throws(()=>F.parse('{'));assert.throws(()=>F.parse(' '.repeat(F.MAX_BYTES+1)));
});
test('legacy dual selection and placeholders become unapproved drafts',()=>{
  const {p,old:isOld}=F.parse(JSON.stringify(old()));
  assert.ok(isOld);assert.equal(p.shots.length,6);
  assert.equal(p.shots[0].versions[0].file,'');
  assert.equal(p.shots[1].selectedVersionId,null);
  assert.match(p.shots[1].legacy,/v-2-b/);
  assert.equal(p.shots[1].versions[1].file,'02b.mp4');
  assert.equal(p.shots[1].versions[1].prompt,'');
  assert.throws(()=>F.handoff(p));assert.deepEqual(F.parse(F.backup(p)).p,p);
});

const reader=require('../src/reader.js');
test('v1 reader compatibility, pinned batch A → B → C, current timing and previous source credit',()=>{
  const p=fixture(),s=p.shots[1];assert.equal(p.schemaVersion,1);
  F.pin(p);p.revision++;swap(p);p.revision++;
  const third=F.draft(s,F.selected(s));third.file='third.webm';s.versions.push(third);
  F.choose(p,s,third.id,'取第三稿');p.revision++;
  const dto=F.brief(p);assert.equal(dto.changes.length,1);
  assert.equal(dto.changes[0].from,'02a.mp4');assert.equal(dto.changes[0].to,'third.webm');
  assert.deepEqual(dto.removed.map(x=>x.name),['乙']);
  assert.deepEqual(dto.added.map(x=>x.name),['丙']);
  assert.equal(dto.rows[1].span,'00:04 – 00:09');
  assert.deepEqual(F.parse(F.backup(p)).p,p);
  F.pin(p);assert.equal(F.brief(p).changes.length,0);
  p.shots.reverse();assert.deepEqual(F.brief(p).changes.map(c=>c.no),['S01','S03']);
});
test('one shared credit removed from two shots appears exactly once',()=>{
  const p=fixture();p.shots[2].versions[0].refs.push('R1');p.shots[2].versions[1].refs=['R3'];
  F.pin(p);p.revision++;swap(p);p.revision++;assert.equal(F.brief(p).removed.length,0);
  F.choose(p,p.shots[2],'s3B','改用远景');p.revision++;
  assert.deepEqual(F.brief(p).removed,[{source:'桥影组',name:'乙'}]);
});
test('new and old content cannot be ambiguous, invalid baseline cannot silently compare',()=>{
  const p=fixture();F.pin(p);p.revision++;swap(p);p.revision++;
  p.shots[1].versions[1].file='02A.MP4';
  assert.throws(()=>F.handoff(p),/同一交接名/);
  p.anchor.items[1].versionId='s2B';assert.throws(()=>F.validate(p),/基线/);
});
test('data minimization for public HTML, private values and literal markup stay inert',()=>{
  const p=fixture();p.example=false;p.title='<b>练习 & 烟花</b>';
  p.brief='never-write';p.shots[0].versions[1].priv='never-write';
  p.shots[0].versions[0].prompt='never-write';p.shots[0].prompt='never-write';
  p.shots[0].legacy='never-write';p.assets[1].priv='never-write';
  const html=reader(F.brief(p));
  assert.match(html,/&lt;b&gt;练习 &amp; 烟花&lt;\/b&gt;/);
  assert.doesNotMatch(html,/never-write|<script|<form|<iframe|blob:|01b\.mp4/);
  assert.match(reader(F.brief(p,true)),/never-write/);
});
test('English reader preserves user fields while translating the handoff chrome',()=>{
  const p=fixture();swap(p);p.title='My River Cut';p.shots[1].title='Bridge S02';
  const html=reader(F.brief(p),'', 'en');
  assert.match(html,/<html lang="en">/);
  assert.match(html,/Editor handoff/);
  assert.match(html,/Bridge S02/);
  assert.match(html,/02a\.mp4/);
  assert.match(html,/02b\.mp4/);
  assert.doesNotMatch(html,/剪辑交接|采用清单|片尾署名/);
});
test('English reader translates generated change labels but preserves user text',()=>{
  const p=fixture();swap(p);const html=reader(F.brief(p),'', 'en');
  assert.match(html,/FrameLog/);assert.doesNotMatch(html,/FrameNote|FrameLog\s*<span>FrameLog/);
  assert.match(html,/File replaced/);assert.doesNotMatch(html,/替换文件|新增镜头|更名|与交接基线|逐镜对比上一个不同采用版/);
  assert.match(html,/甲|丙|丁/); // credit names are user-entered and remain verbatim
});
test('media records scoped by target, hash and size, cannot attach to ghost or overwrite',()=>{
  const p=fixture(),data={hash:'d'.repeat(64),size:256,type:'image/png'};
  F.link(p,'R0',data);F.link(p,'R0',data);
  assert.equal(p.links.length,1);assert.throws(()=>F.link(p,'R0',{...data,hash:'a'.repeat(64)}),/指纹不同/);
  assert.deepEqual(F.parse(F.backup(p)).p,p);
  for(const invalid of [{target:'missing'},{size:0},{size:F.MAX_FILE+1},{hash:'bad'},{type:'image/svg+xml'}]){
    const q=F.clone(p);Object.assign(q.links[0],invalid);assert.throws(()=>F.parse(JSON.stringify(q)));
  }
});

test('bilingual handoff reasons survive the actual export filter',()=>{
  for(const text of ['中文 / English','船入画完整 / The boat is clear.','画面较稳。 / Steadier shot']){
    const p=fixture();F.choose(p,p.shots[1],'s2B',text);
    assert.deepEqual(F.issues(p),[]);
    assert.equal(F.brief(p).rows[1].reason,text);
    assert.ok(reader(F.brief(p),null,'en').includes(text));
    p.title=text;
    assert.ok(F.issues(p).length>0,'the exception must not apply to other fields');
  }
});
test('sensitive material in either half still blocks a handoff',()=>{
  for(const text of ['/private/boat.mov','folder / secret.txt','船 / secret.txt','资料 / Library/file.mov',
    '新镜头 / See private.txt now','船 / The scene is /private/file.mov','船 / ../secret','船 / mail@example.invalid',
    '船 / Visit https://example.invalid','船 / This uses token=example','/private/boat.mov 画面 / Clear shot',
    '附件 / C:\\Private\\shot.mov','中文 / A safe description / More text']){
    const p=fixture();F.choose(p,p.shots[1],'s2B',text);
    assert.ok(F.issues(p).some(message=>message.includes('路径')),text);
    assert.throws(()=>F.brief(p));
  }
});
