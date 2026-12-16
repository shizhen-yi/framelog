// Optional regression witness. The old source is not bundled or executed unless its exact hash matches.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const F=require('../src/core.js');
async function main(){
  assert(process.argv[2],'Provide the preserved original HTML as the argument.');
  const file=path.resolve(process.argv[2]),url=pathToFileURL(file).href;
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    'e1e6914f99270b2c6766c0492c341f9fcb221bdd3b234a713f68a39908a24597');
  const b=await chromium.launch({executablePath:process.env.PW_CHROMIUM||undefined});
  try{
    const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
    await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort());
    await p.goto(url);
    const evidence=await p.evaluate(()=>{
      const click=id=>document.querySelector(id).click();
      const rect=id=>document.querySelector('[data-node-id="'+id+'"]').getBoundingClientRect();
      const a=rect('shot-3'),h=rect('version-hub');
      const overlap=Math.min(a.bottom,h.bottom)>Math.max(a.top,h.top)&&Math.min(a.right,h.right)>Math.max(a.left,h.left);
      click('[data-shot-id="shot-2"]');
      document.getElementById('result-v-2-b').value='02b.mp4';
      click('[data-select-version="v-2-b"]');
      const lost=getShots()[1].versions[1].resultUrl!=='02b.mp4';
      for(const x of ['a','b']){
        document.getElementById('result-v-2-'+x).value='02'+x+'.mp4';
        click('[data-save-result="v-2-'+x+'"]');
      }
      click('[data-select-version="v-2-a"]');
      const tasks=buildGenerationTaskList();
      click('[data-select-version="v-2-b"]');
      const same=tasks===buildGenerationTaskList();
      click('#quickSelectedBtn');
      const both=getShots()[1].versions.every(v=>v.status==='selected');
      const original=JSON.stringify({...state.project,risks:getRisks()});
      click('#generateBtn');
      for(const i of [1,2,3,4,5,6]){
        click('[data-shot-id="shot-'+i+'"]');click('[data-select-version="v-'+i+'-a"]');
      }
      return {overlap,lost,same,both,zero:getRisks().length===0,original};
    });
    for(const field of ['overlap','lost','same','both','zero'])assert.equal(evidence[field],true,field);
    const migrated=F.parse(evidence.original);
    assert.equal(migrated.p.shots.length,6);
    assert.equal(migrated.p.shots[1].selectedVersionId,null);
    assert.equal(migrated.p.shots[1].versions[1].file,'02b.mp4');
    await p.reload();
    assert.equal(await p.evaluate(()=>getShots()[1].selectedVersionId),'');
    console.log('PASS original SHA-256, E2–E7 negative witnesses and six-shot migration');
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
