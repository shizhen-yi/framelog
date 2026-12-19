const {test}=require('node:test');
const assert=require('node:assert/strict');
const F=require('../src/core.js');
const {fixture}=require('./fixtures.cjs');

test('issues keeps the default Chinese output and translates the same missing-field decisions',()=>{
  const p=fixture();
  p.title='';
  p.target++;
  p.shots[0].title='';
  p.shots[0].seconds=0;
  p.shots[1].selectedVersionId=null;
  p.shots[1].state='redo';
  const zh=F.issues(p);
  const en=F.issues(p,false,'en');
  assert.equal(zh.length,en.length);
  assert.ok(zh.includes('请补项目名'));
  assert.ok(en.includes('Please add a project name'));
  assert.ok(zh.some(x=>x.includes('时长合计')));
  assert.ok(en.some(x=>x.includes('Total duration')));
  assert.ok(zh.some(x=>x.includes('S01 · 请补镜头名与正整数时长')));
  assert.ok(en.some(x=>x.includes('S01 · Add a shot name and a positive integer duration')));
  assert.ok(zh.some(x=>x.includes('S02 · 需要重做')));
  assert.ok(en.some(x=>x.includes('S02 · Needs rework')));
  assert.doesNotMatch(en.join('\n'),/请补|时长合计|需要重做/);
});

test('English handoff-field warnings preserve shot identity and mixed-field detection',()=>{
  const p=fixture();
  const v=p.shots[1].versions[0];
  v.prompt='中文 / https://example.invalid/private';
  v.negative='folder / secret.mov';
  const zh=F.issues(p,true);
  const en=F.issues(p,true,'en');
  assert.equal(zh.length,en.length);
  assert.ok(zh.some(x=>x.startsWith('S02 · 交接字段疑似含链接')));
  assert.ok(en.some(x=>x.startsWith('S02 · Handoff fields may contain a link')));
  assert.ok(en.every(x=>!x.includes('交接字段疑似含链接')));
});

test('source and credit warnings retain the dynamic asset label in both languages',()=>{
  const p=fixture();
  const asset=p.assets[0];
  asset.reviewed=false;
  const zh=F.issues(p);
  const en=F.issues(p,false,'en');
  const zhWarning=zh.find(x=>x.includes(asset.label));
  const enWarning=en.find(x=>x.includes(asset.label));
  assert.equal(zhWarning,`S01 · ${asset.label} · 来源或署名待核对`);
  assert.equal(enWarning,`S01 · ${asset.label} · Source or credit needs review`);
});

test('duration and unselected state have matching counts and translated state text',()=>{
  const p=fixture();
  p.target++;
  p.shots[2].selectedVersionId=null;
  p.shots[2].state='redo';
  const zh=F.issues(p);
  const en=F.issues(p,false,'en');
  assert.equal(zh.length,en.length);
  assert.ok(zh.some(x=>x.includes('时长合计')));
  assert.ok(en.some(x=>x.includes('Total duration')));
  assert.ok(zh.some(x=>x.includes('S03 · 需要重做')));
  assert.ok(en.some(x=>x.includes('S03 · Needs rework')));
});

test('issues language selection does not mutate the project',()=>{
  const p=fixture();
  p.title='公开练习';
  p.shots[0].versions[0].prompt='中文 / English';
  const before=F.backup(p);
  F.issues(p,true);
  F.issues(p,true,'en');
  assert.equal(F.backup(p),before);
});

test('an English example starts with the original bridge shot and keeps the credit change',()=>{
  const p=F.demo('en');
  assert.equal(p.title,'A River Day');
  assert.equal(F.total(p),12);
  const picks=()=>p.shots.map(s=>F.selected(s).file);
  assert.deepEqual(picks(),['01a.mp4','02a.mp4','03a.mp4']);
  const shot=p.shots[1];
  F.choose(p,shot,shot.versions[1].id,'The boat fits in the frame');
  assert.equal(F.validate(p),p);
  assert.deepEqual(picks(),['01a.mp4','02b.mp4','03a.mp4']);
  assert.deepEqual(F.issues(p,false,'en'),[]);
  const result=F.handoff(p,false);
  assert.match(result.csv,/Contributor C/);
  assert.doesNotMatch(result.csv,/Contributor B/);
  assert.equal(F.demo().title,'河岸一日');
  assert.equal(F.practice('en').shots.length,6);
  assert.equal(F.practice().title,'六镜练习');
});
