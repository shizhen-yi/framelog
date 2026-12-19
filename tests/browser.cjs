// Run from any directory. A loopback-only server serves a fixed set of static files.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url');
const playwright=require('playwright');
const F=require('../src/core.js');
const dir=path.resolve(__dirname,'..');
const files=['index.html','src/app.css','src/art.js','src/core.js','src/storage.js','src/app.js','src/reader.js','src/media.js'];
const server=http.createServer((req,res)=>{
  const route=req.url.split('?')[0];
  const name=route==='/'?'index.html':route.slice(1);
  if(!files.includes(name)||req.method!=='GET'){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',name.endsWith('.css')?'text/css':name.endsWith('.js')?'text/javascript':'text/html; charset=utf-8');
  res.end(fs.readFileSync(path.join(dir,name)));
});
const engine=process.argv[2]||'chromium',out=process.env.FRAMELOG_EVIDENCE;
const log=(...s)=>console.log(engine,...s);
const html=pathToFileURL(path.join(dir,'index.html')).href;
const a=(name,key)=>'[data-act="'+name+'"]'+(key?'[data-key="'+key+'"]':'');
const click=(p,name,key)=>p.locator(a(name,key)).first().click();
const submit=async p=>{await p.locator('dialog button[type="submit"]').click();await p.locator('dialog').waitFor({state:'hidden'})};
const text=(p,s)=>p.locator(s).innerText();
const save=async p=>{await p.waitForFunction(()=>document.getElementById('saved')?.textContent.includes('已存本机'))};
const shotTab=async(p,i)=>{await p.locator('.shotRow').nth(i).click()};
const check=(p,s,match)=>text(p,s).then(t=>assert.match(t,match));
const screenshot=async(p,key)=>{
  if(out)await p.screenshot({path:path.join(out,engine+'-'+key+'.png'),fullPage:true});
};
async function download(p,fn){
  const wait=p.waitForEvent('download');
  await fn();
  const d=await wait;
  const stream=await d.createReadStream(),chunks=[];
  for await(const chunk of stream)chunks.push(chunk);
  assert.equal(await d.failure(),null);
  return Buffer.concat(chunks).toString('utf8');
}
async function backup(p,emergency=false){
  await click(p,emergency?'emergency':'backup');
  return download(p,()=>submit(p));
}
async function importText(p,t){
  await click(p,'import');await p.locator('#importFile').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(t)});
  await p.locator('#dialog[open]').waitFor();
}
async function choose(p,why){
  await click(p,'choose');
  await check(p,'#dialog',/新增署名 丙/);
  await check(p,'#dialog',/移除署名 乙/);
  await p.fill('[name=reason]',why);
  await submit(p);await save(p);
}
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const options={headless:true,executablePath:process.env['PW_'+engine.toUpperCase()]||undefined};
  if(engine==='chromium')options.args=['--disable-background-networking','--disable-component-update','--disable-sync'];
  const browser=await playwright[engine].launch(options);
  const errors=[],external=[];
  log(browser.version(),url);
  const context=async(width=1440,height=900,touch=false)=>{
    const ctx=await browser.newContext({acceptDownloads:true,viewport:{width,height},hasTouch:touch,isMobile:touch});
    await ctx.route('**/*',r=>{
      const u=r.request().url();
      if(u.startsWith(url)||u.startsWith(html.slice(0,-10))||u.startsWith('data:')||u.startsWith('blob:'))return r.continue();
      external.push(new URL(u).protocol);return r.abort();
    });
    ctx.on('page',p=>{p.setDefaultTimeout(6500);p.on('pageerror',err=>errors.push(err.message))});
    return ctx;
  };
  const open=async(ctx,location=url)=>{
    const p=await ctx.newPage();await p.goto(location);await p.locator('.shotRow').first().waitFor();return p;
  };
  try{
    const bilingual=await context(360,850);
    try {
      const eng=await open(bilingual,url+'?lang=en&source=demo#shots');
      await check(eng,'h1',/A River Day/);
      await check(eng,'#tools',/Handoff/);
      await click(eng,'choose');
      await check(eng,'#dialog',/Contributor C/);
      await check(eng,'#dialog',/Contributor B/);
      const reason='项目 备份 交接清单 / Bridge stays in frame';
      await eng.fill('[name=reason]',reason);
      await submit(eng);
      await eng.waitForFunction(()=>document.querySelector('#saved').innerText.includes('Saved locally'));
      const englishBefore=F.parse(await backup(eng)).p;
      assert.equal(englishBefore.shots[1].versions[1].file,'02b.mp4');
      await check(eng,'.adopted h3',/02b\.mp4/);
      await click(eng,'deliver');
      assert.equal(await eng.locator('#handoffLanguage').inputValue(),'en');
      const exportPage=await download(eng,()=>click(eng,'html'));
      assert.match(exportPage,/<html lang="en">/);
      assert.ok(exportPage.includes(reason));
      await eng.selectOption('#handoffLanguage','zh');
      assert.match(await download(eng,()=>click(eng,'html')),/<html lang="zh-CN">/);
      await click(eng,'close');
      for(const language of ['zh','en']){
        await eng.click('#language');
        const address=new URL(eng.url());
        assert.equal(address.searchParams.get('lang'),language);
        assert.equal(address.searchParams.get('source'),'demo');
        assert.equal(address.hash,'#shots');
        await check(eng,'h1',/A River Day/);
        assert.ok((await text(eng,'.decision')).includes(reason));
        assert.ok(await eng.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
      assert.deepEqual(F.parse(await backup(eng)).p,englishBefore);
      await eng.reload();
      await check(eng,'#tools',/Handoff/);
      await check(eng,'.adopted h3',/02b\.mp4/);
      await click(eng,'projectEdit');
      await eng.fill('[name=title]','项目 备份 · Projects');
      await submit(eng);
      await eng.click('#language');
      await eng.click('#language');
      assert.equal(await text(eng,'h1'),'项目 备份 · Projects');
      log('PASS English bridge decision, bilingual downloads, language switch and private data');
    } finally {
      await bilingual.close();
    }
    const ctx=await context(),p=await open(ctx);
    await save(p);
    await check(p,'.adopted h3',/02a\.mp4/);
    assert.equal(await p.locator('.shotRow').count(),3);
    assert.ok(await p.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0)));
    await screenshot(p,'workspace');
    const first=await backup(p);
    const initial=F.parse(first).p;
    assert.equal(initial.shots.flatMap(s=>s.versions).length,6);
    await click(p,'choose');await click(p,'close');await check(p,'.adopted h3',/02a/);
    await choose(p,'船入画完整，接下镜更顺 / The boat is clear.');
    await check(p,'.adopted h3',/02b/);
    assert.equal(await p.locator('.adopted').count(),1);
    const second=await backup(p);
    const b=F.parse(second).p;
    assert.deepEqual(initial.shots[0],b.shots[0]);assert.deepEqual(initial.shots[2],b.shots[2]);
    assert.deepEqual(initial.shots[1].versions,b.shots[1].versions);
    assert.equal(b.history.length,4);
    await click(p,'tab','assets');
    await check(p,'#r-R0',/关联 4 版.*当前采用 2 镜/);
    await check(p,'#r-R1',/当前采用 0 镜/);
    await screenshot(p,'sources');
    await click(p,'review','R0');await check(p,'#dialog',/S01 A、S02 B/);
    await click(p,'close');await click(p,'tab','shots');
    // Real export regression: language switch keeps user-entered fields and filters private data.
    await click(p,'deliver');
    await p.selectOption('#handoffLanguage','en');
    const readerBody=locale=>p.frameLocator('#delivery iframe').locator('html[lang="'+locale+'"] body');
    const englishText=await readerBody('en').innerText();
    assert.match(englishText,/EDITOR HANDOFF/);
    assert.match(englishText,/02a\.mp4/);assert.match(englishText,/02b\.mp4/);
    assert.match(englishText,/船入画完整，接下镜更顺 \/ The boat is clear\./);
    assert.doesNotMatch(englishText,/私有引用|旧桥图|PRIVATE|SECRET/);
    const english=await download(p,()=>click(p,'html'));
    assert.match(english,/<html lang="en">/);
    assert.match(english,/船入画完整，接下镜更顺 \/ The boat is clear\./);
    assert.doesNotMatch(english,/私有引用|旧桥图|PRIVATE|SECRET|<script|blob:|data:application/);
    const downloaded=await context(980,800);
    const downloadedPage=await downloaded.newPage();
    await downloadedPage.goto('data:text/html;charset=utf-8,'+encodeURIComponent(english));
    await downloadedPage.waitForLoadState('domcontentloaded');
    assert.match(await downloadedPage.locator('body').innerText(),/EDITOR HANDOFF/);
    await downloaded.close();
    await p.selectOption('#handoffLanguage','zh');
    await readerBody('zh-CN').waitFor();
    await p.check('#sendPrompt');await screenshot(p,'handoff');
    const withPrompt=await download(p,()=>click(p,'html'));
    assert.match(withPrompt,/固定机位等船/);
    await p.uncheck('#sendPrompt');
    const reader=await download(p,()=>click(p,'html'));
    assert.doesNotMatch(reader,/固定机位等船|横移过桥|<script|03b\.mp4|01b\.mp4/);
    await require('./round2.cjs').read(browser,reader,engine,out);
    await p.check('#sendPrompt');
    const csv=await download(p,()=>click(p,'csv'));
    const md=await download(p,()=>click(p,'md'));
    assert.equal(csv.trim().split(/\r?\n/).length,4);
    assert.match(csv,/02b\.mp4/);assert.doesNotMatch(csv,/02a\.mp4/);
    assert.match(md,/固定机位等船/);assert.match(md,/02a\.mp4 → 02b\.mp4/);
    assert.doesNotMatch(md,/旧桥图/);assert.match(md,/新增署名 丙（远山组）　移除署名 乙（桥影组）/);
    assert.equal(csv,F.handoff(b,true).csv);assert.equal(md,F.handoff(b,true).md);
    if(out){fs.writeFileSync(path.join(out,engine+'-selected.csv'),csv);fs.writeFileSync(path.join(out,engine+'-handoff.md'),md)}
    await click(p,'close');await click(p,'tab','shots');
    await p.reload();await check(p,'.adopted h3',/02b/);
    await p.close();
    const q=await open(ctx);await check(q,'.adopted h3',/02b/);
    log('PASS selection, source impact, actual CSV/MD/JSON downloads, reload and reopen');
    const other=await context(1152,864),r=await open(other);
    await check(r,'.adopted h3',/02a/);
    assert.ok(await r.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await importText(r,second);await submit(r);await save(r);
    assert.deepEqual(JSON.parse(await backup(r)),b);
    await click(r,'undo');await r.fill('[name=reason]','恢复桥身');await submit(r);await save(r);
    await check(r,'.adopted h3',/02a/);await click(r,'projects');
    await r.locator('.slot').first().waitFor();assert.equal(await r.locator('.slot').count(),2);
    await click(r,'recover');await submit(r);await save(r);await check(r,'.adopted h3',/02b/);
    await importText(r,'{"file":');await check(r,'#dialog',/没有导入/);await click(r,'close');
    await check(r,'.adopted h3',/02b/);
    await importText(r,first);await click(r,'close');await check(r,'.adopted h3',/02b/);
    await importText(r,fs.readFileSync(path.join(dir,'examples/legacy-six.json'),'utf8'));
    await check(r,'#dialog',/全部待重新选择/);await submit(r);await save(r);
    assert.equal(await r.locator('.shotRow').count(),6);
    await shotTab(r,1);await check(r,'.stage',/旧版待核对/);
    assert.equal(await r.locator('.adopted').count(),0);
    await other.close();log('PASS independent restore, rollback, previous snapshot, failed + cancelled import, legacy');
    const stale=await open(ctx);
    await click(q,'editShot');await q.fill('[data-field=prompt]','写入一');await save(q);
    await click(stale,'editShot');await stale.fill('[data-field=prompt]','并发修改二');
    await check(stale,'.alert',/其他窗口/);
    const emergency=JSON.parse(await backup(stale,true));
    assert.equal(emergency.shots[1].prompt,'并发修改二');
    await click(stale,'fork');await save(stale);
    assert.equal(JSON.parse(await backup(q)).shots[1].prompt,'写入一');
    await click(q,'projects');await click(q,'close');
    assert.equal(JSON.parse(await backup(stale)).shots[1].prompt,'并发修改二');
    log('PASS two-tab conflict, emergency JSON, independent fork');
    // Force a failed storage write; do not fill the user's disk.
    await q.evaluate(()=>{window.savedWrite=Shelf.write;Shelf.write=()=>Promise.reject(new DOMException('simulated quota','QuotaExceededError'))});
    await q.fill('[data-field=prompt]','未保存三');await check(q,'.alert',/quota/);
    assert.equal(JSON.parse(await backup(q,true)).shots[1].prompt,'未保存三');
    await q.evaluate(()=>{Shelf.write=window.savedWrite});
    await click(q,'retry');await save(q);
    await q.reload();await click(q,'editShot');assert.equal(await q.inputValue('[data-field=prompt]'),'未保存三');
    await q.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
    await click(q,'copyPlan');await check(q,'#dialog',/复制未完成/);assert.equal(await q.inputValue('dialog textarea'),'未保存三');await click(q,'close');
    log('PASS simulated quota refusal, retry, clipboard refusal');
    await ctx.close();
    const small=await context(390,844,true),m=await open(small);
    await screenshot(m,'mobile');
    const tap=async(name,key)=>m.locator(a(name,key)).first().tap();
    assert.ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for(const i of [0,2,1]){await m.locator('.shotRow').nth(i).tap();await check(m,'.shotHead',new RegExp(F.no(i)))}
    await tap('choose');await m.locator('[name=reason]').tap();await m.fill('[name=reason]','触控换版');
    await m.locator('dialog [type=submit]').tap();await m.locator('dialog').waitFor({state:'hidden'});await save(m);await m.reload();await check(m,'.adopted h3',/02b/);
    await importText(m,first);await m.locator('dialog [type=submit]').tap();await m.locator('dialog').waitFor({state:'hidden'});await save(m);await check(m,'.adopted h3',/02a/);
    await tap('projects');await tap('new');await m.fill('[name=title]','手动编排');await m.fill('[name=titles]','日出\n沿河\n夜色');
    await submit(m);await save(m);
    const file=m.locator('[data-field=file]');
    await file.nth(0).fill('test-a.mp4');await file.nth(1).fill('test-b.mp4');
    await m.locator('[data-field=model]').first().fill('工具一');await m.locator('.draftFields [data-field=prompt]').first().fill('实录');
    await tap('lock');await m.locator('.shotRow').nth(2).tap();await m.locator('.shotRow').first().tap();
    assert.equal(await file.first().inputValue(),'test-b.mp4');
    await tap('editShot');await m.locator('#editor [data-field=prompt]').fill('新键入');
    await tap('choose');await m.fill('[name=reason]','完整');await submit(m);await save(m);
    await m.reload();await check(m,'.adopted h3',/test-a/);assert.equal(await file.first().inputValue(),'test-b.mp4');
    await tap('deliver');await check(m,'#delivery',/缺少来源/);await tap('close');
    for(const viewport of [{width:320,height:720},{width:800,height:960},{width:940,height:940}]){
      await m.setViewportSize(viewport);assert.ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await small.close();log('PASS mobile touch selection, reload/import, manual shots, simultaneous drafts, widths');
    const manual=await context(),u=await open(manual);
    await click(u,'projects');await click(u,'new');await u.fill('[name=title]','新项目');
    await u.fill('[name=titles]','黎明\n出发\n抵达');await submit(u);
    await click(u,'tab','assets');await click(u,'assetNew');
    await u.fill('[name=label]','自制参考');await u.fill('[name=source]','个人手绘');
    await u.fill('[name=credit]','自制，无需署名');await u.fill('[name=priv]','SYNTHETIC_PRIVATE_REFERENCE');
    await u.check('[name=reviewed]');await submit(u);
    await click(u,'tab','shots');
    for(let i=0;i<3;i++){
      await shotTab(u,i);
      for(const j of [0,1]){
        const row=u.locator('.draftFields').nth(j);
        await row.locator('[data-field=file]').fill('river-'+i+'-'+j+'.mov');
        await row.locator('[data-field=model]').fill('手工工具'+j);
        await row.locator('[data-field=prompt]').fill('镜头'+i+'，候选'+j+'\n水面, "晨光"');
        await row.locator('[data-ref]').check();
      }
      await u.locator(a('choose')).first().click();
      await u.fill('[name=reason]','基线清楚');await submit(u);
      await click(u,'lock');
    }
    await shotTab(u,1);await click(u,'choose');
    await u.fill('[name=reason]','镜头稳定');await submit(u);
    await click(u,'deliver');
    const shared=await download(u,()=>click(u,'csv'));
    assert.equal(shared.trim().split(/\r?\n/).length,4);
    assert.match(shared,/river-1-1\.mov/);assert.doesNotMatch(shared,/SYNTHETIC_PRIVATE_REFERENCE|river-1-0\.mov/);
    await click(u,'close');
    await click(u,'clone');await u.locator('[data-field=file]').fill('revision-c.mp4');
    await u.locator('input[data-field=model]').fill('工具丙');
    await click(u,'lock');assert.equal(await u.locator('article.card').count(),3);
    await check(u,'.adopted h3',/river-1-1/);
    await click(u,'moveUp');await check(u,'.shotHead',/S01/);
    await check(u,'.adopted h3',/river-1-1/);
    await click(u,'tab','assets');await click(u,'review');await submit(u);
    await click(u,'deliver');await check(u,'#delivery',/还有 3 项/);await click(u,'close');
    await click(u,'review');await submit(u);
    await click(u,'assetEdit');await u.fill('[name=label]','第二稿');await submit(u);
    await u.locator('.sourceRow').nth(1).waitFor();
    await click(u,'locate');
    await u.locator(a('redo')).focus();await u.keyboard.press('Enter');
    await u.fill('[name=reason]','需修改');await submit(u);await click(u,'tasks');await check(u,'#taskText',/需修改/);
    await click(u,'close');await click(u,'undo');await u.fill('[name=reason]','复核通过');await submit(u);
    await click(u,'deliver');await u.locator(a('md')).waitFor();await click(u,'close');
    await click(u,'addShot');await u.fill('[name=title]','尾声');await submit(u);await save(u);
    const personal=JSON.parse(await backup(u));
    assert.equal(personal.shots.length,4);assert.equal(personal.target,16);
    assert.equal(personal.assets[0].priv,'SYNTHETIC_PRIVATE_REFERENCE');
    assert.equal(personal.shots[0].versions.length,3);
    await click(u,'projects');await click(u,'practice');await u.locator('dialog').waitFor({state:'hidden'});
    const six=JSON.parse(await backup(u));
    assert.deepEqual(six.shots.map(x=>x.seconds),[8,8,8,7,7,7]);
    assert.equal(six.shots.filter(s=>s.selectedVersionId).length,0);
    await manual.close();log('PASS blank project to handoff, source reviews, adding revisions, reorder, redo, keyboard');
    const denied=await context();
    await denied.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new Error('test-denied')}}));
    const z=await open(denied);
    await check(z,'.alert',/临时模式/);
    await click(z,'editShot');await z.fill('#editor [data-field=prompt]','断存储草稿');
    const tmp=F.parse(await backup(z,true)).p;
    assert.equal(tmp.shots[1].prompt,'断存储草稿');
    await denied.close();log('PASS blocked storage emergency export');
    await require('./round2.cjs').exercise({context,open,click,check,save,backup,submit,importText,download,screenshot,engine,out,log});
    const local=await context(),f=await open(local,html);await check(f,'.stage',/固定机位等船/);
    log('PASS file open',await text(f,'#saved'));await local.close();
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    log('PASS no external page requests or page errors');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
