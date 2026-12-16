const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const F=require('../src/core.js');
const file=n=>fs.readFileSync(path.join(__dirname,'../examples/'+n));
const input=(name,data,mimeType='image/png')=>({name,mimeType,buffer:data});
async function read(browser,data,engine,out){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'framelog-read-'));
  const filename=path.join(temp,'review.html');
  const ctx=await browser.newContext({offline:true,javaScriptEnabled:false,viewport:{width:1320,height:940}});
  try {
    fs.writeFileSync(filename,data);
    if(out)fs.writeFileSync(path.join(out,engine+'-review.html'),data);
    const p=await ctx.newPage(),requests=[];
    p.setDefaultTimeout(4000);
    p.on('request',r=>{if(r.url()!==pathToFileURL(filename).href&&!r.url().startsWith('data:'))requests.push(r.url())});
    await p.goto(pathToFileURL(filename).href);
    assert.equal(await p.locator('.take').count(),3);
    assert.equal(await p.locator('.change').count(),1);
    assert.deepEqual(await p.locator('.take .file').allInnerTexts(),['01a.mp4','02b.mp4','03a.mp4']);
    const change=await p.locator('.changes').innerText();
    for(const x of ['S02','02a.mp4','02b.mp4','新增署名','丙','移除署名','乙','船入画完整'])assert.ok(change.includes(x),x);
    assert.deepEqual(await p.locator('.credit strong').allInnerTexts(),['甲','丙','丁']);
    assert.deepEqual(await p.locator('time').allInnerTexts(),['00:00 – 00:04','00:04 – 00:09','00:09 – 00:12']);
    assert.equal(await p.locator('script,form,iframe,a,button,video').count(),0);
    assert.ok(await p.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth)));
    if(out)await p.screenshot({path:path.join(out,engine+'-reader.png'),fullPage:true});
    for(const width of [390,320]){
      await p.setViewportSize({width,height:844});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'reader overflow');
      if(out&&width===390)await p.screenshot({path:path.join(out,engine+'-reader-small.png'),fullPage:true});
    }
    assert.deepEqual(requests,[]);
    console.log(engine,'PASS isolated script-free reader from disk, adoption list, cut times, diff and credits');
  }finally{await ctx.close();fs.rmSync(temp,{recursive:true,force:true})}
}

async function exercise(h){
  const {context,open,click,check,save,backup,submit,importText,download,screenshot,engine,out,log}=h;
  const c=await context(),p=await open(c);
  const sample=file('river.json');
  assert.equal(JSON.parse(sample).schemaVersion,1);
  await importText(p,sample.toString());await submit(p);
  await p.keyboard.press('Alt+ArrowRight');await check(p,'.shotHead',/S03/);
  await p.reload();await check(p,'.shotHead',/S03/);
  await p.keyboard.press('Alt+ArrowLeft');await check(p,'.shotHead',/S02/);
  await p.keyboard.press('Alt+Digit2');await check(p,'#dialog',/采用 B/);await click(p,'close');
  await click(p,'deliver');await click(p,'pin');await submit(p);await save(p);
  const previous=JSON.parse(await backup(p));assert.equal(previous.anchor.revision,1);
  const q=await open(c);
  const pick=async(p,data,keep=false)=>{
    await p.locator('#localPicker').setInputFiles(data);
    await p.waitForFunction(()=>document.querySelector('#probe')?.textContent&&!document.querySelector('#probe').textContent.startsWith('正在'));
    const note=await p.locator('#probe').innerText();
    assert.ok(await p.isEnabled('dialog [type=submit]'),note);
    if(keep)await p.check('#cacheFile');else await p.uncheck('#cacheFile');
    return note;
  };
  const first=input('02a.mp4.png',file('bridge.png'));
  await click(p,'media','s2B');await pick(p,first,true);
  await screenshot(p,'media');await submit(p);await save(p);
  await check(q,'.alert',/其他窗口/);
  q.once('dialog',d=>d.accept());await click(q,'reload');
  await q.locator('[data-key="s2B"].isLocal').waitFor();await check(q,'.isLocal',/本机预览/);
  const stored=JSON.parse(await backup(p));
  assert.equal(stored.links.length,1);assert.equal(stored.links[0].target,'s2B');
  assert.equal(stored.links[0].hash,require('node:crypto').createHash('sha256').update(first.buffer).digest('hex'));
  assert.ok(!JSON.stringify(stored).includes(first.name));
  await p.reload();await p.locator('[data-key="s2B"].isLocal').waitFor();
  await click(p,'media','s2B');
  await p.locator('#localPicker').setInputFiles(input(first.name,file('dusk.png')));
  await p.waitForFunction(()=>document.querySelector('#probe').textContent.includes('指纹不同'));
  assert.ok(await p.isDisabled('dialog [type=submit]'));
  await pick(p,input('renamed.png',first.buffer),true);await submit(p);await save(p);
  const confirmed=JSON.parse(await backup(p));
  assert.deepEqual(confirmed.links,stored.links);
  assert.deepEqual(confirmed.shots,stored.shots);
  await click(p,'media','s2B');p.once('dialog',d=>d.accept());await click(p,'release');
  await p.locator('dialog').waitFor({state:'hidden'});await check(p,'.lost',/重连/);
  await p.reload();await check(p,'.lost',/重连/);
  await click(p,'missing');await p.locator('dialog .lost').click();
  await pick(p,first,false);await submit(p);await check(p,'.isLocal',/本窗预览/);
  await p.reload();await check(p,'.lost',/重连/);
  await click(p,'media','s2B');await pick(p,first,true);await submit(p);
  log('PASS hashing, same-name rejection, renamed relink, persisted cache, cross-tab refresh, release and volatile previews');
  await click(p,'tab','assets');
  await click(p,'media','R2');
  const videoName=engine==='chromium'?'bridge.webm':'bridge.mp4';
  await pick(p,input(videoName,file(videoName),engine==='chromium'?'video/webm':'video/mp4'),true);
  const meta=await p.locator('dialog video').evaluate(async v=>{
    await v.play();await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(new Error('playback did not advance')),3000);
      v.ontimeupdate=()=>{if(v.currentTime>0){clearTimeout(t);resolve()}};
    });v.pause();return [v.videoWidth,v.videoHeight,Math.round(v.duration)];
  });
  assert.deepEqual(meta,[640,272,2]);await submit(p);await save(p);
  await p.reload();await click(p,'tab','assets');
  await p.locator('[data-key="R2"].isLocal').waitFor();
  await click(p,'media','R2');await p.locator('#localResult video').waitFor();
  await click(p,'close');await click(p,'tab','shots');
  await click(p,'choose','s2B');await p.fill('[name=reason]','换到定机位');await submit(p);
  const m=JSON.parse(await backup(p));
  assert.deepEqual(m.links.map(x=>x.target),['s2B','R2']);F.validate(m);
  await click(p,'deliver');
  const html=await download(p,()=>click(p,'html'));
  assert.ok(html.includes('与交接基线 r1 对比'));
  for(const x of [m.links[0].hash,m.links[1].hash,'bridge.webm','blob:',first.name,'data:video','横移过桥'])assert.ok(!html.includes(x),x);
  await click(p,'close');
  log('PASS local '+videoName+' decode and playback, asset reopen and private file exclusion');
  const n=await context(390,844,true),v=await open(n);
  await importText(v,JSON.stringify(m));await submit(v);
  await check(v,'.missing',/2 份/);assert.deepEqual(JSON.parse(await backup(v)),m);
  await v.locator('[data-act="jump"][data-key="s2A"]').tap();await v.fill('[name=reason]','回原定版本');await submit(v);await save(v);
  await check(v,'.adopted h3',/02a/);
  assert.equal(F.brief(JSON.parse(await backup(v))).changes.length,0);
  const before=await backup(v);
  for(const alter of [b=>b.links[0].hash='no',b=>b.links[0].target='missing',b=>b.anchor.items[0].versionId='s2B',b=>b.schemaVersion=999]){
    const broken=F.clone(m);alter(broken);await importText(v,JSON.stringify(broken));
    await check(v,'#dialog',/没有导入/);await click(v,'close');assert.equal(await backup(v),before);
  }
  await n.close();
  await click(p,'quickNew');await p.fill('[name=title]','海风与风车');await p.fill('[name=titles]','海风\n风车');
  await p.check('[name=selfmade]');await check(p,'#estimate',/2 镜/);await screenshot(p,'new');
  await submit(p);
  for(let i=0;i<2;i++){
    await p.locator('.shotRow').nth(i).click();
    const d=p.locator('.draftFields').first();
    await d.locator('[data-field=file]').fill('choose'+i+'.mp4');
    await d.locator('[data-field=model]').fill('实拍');
    await d.locator('[data-field=prompt]').fill('PRIVATE_PROMPT'+i);
    await d.locator('summary').click();
    await d.locator('[data-field=priv]').fill('PRIVATE_LOCAL'+i);
    await p.locator('.draftFields').nth(1).locator('[data-field=file]').fill('OUTTAKE.mov');
    await click(p,'choose');await p.fill('[name=reason]','自然光清晰');await submit(p);
  }
  await click(p,'deliver');const custom=await download(p,()=>click(p,'html'));
  assert.doesNotMatch(custom,/PRIVATE_|OUTTAKE|data:image|河岸一日|S03/);
  assert.match(custom,/海风与风车/);assert.match(custom,/choose1\.mp4/);
  if(out)fs.writeFileSync(path.join(out,engine+'-custom.html'),custom);
  await c.close();
  log('PASS cross-context missing references, fast touch change, 4 rejected imports, custom HTML privacy');
}
module.exports={read,exercise};
