/* FrameLog • local workstation */
(()=>{
'use strict';
const F=Frame, $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
  clip:'M20 11 11 20a6 6 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8',
  play:'M5 4v16l15-8z',
  plus:'M12 5v14M5 12h14', close:'M6 6l12 12M6 18L18 6', back:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
  down:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',up:'M12 16V3M7 8l5-5 5 5M4 16v4h16v-4',
  edit:'M4 20l5-1L21 7l-4-4L5 15Zm10-14 4 4', ok:'M4 12l5 5L20 6',
  arrow:'M4 12h16m-7-7 7 7-7 7', asset:'M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  shots:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4M17 9h4m-4 6h4',
  time:'M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v6l4 2',
  folder:'M2 6h8l2 2h10v12H2zM2 9h20',copy:'M8 8h12v13H8zM4 16H3V3h12v1',
  more:'M4 12h1m6 0h1m6 0h1',open:'M5 19 19 5H7m12 0v12',chev:'M6 9l6 6 6-6',
  warn:'M12 3l10 18H2zM12 10v4m0 3v.2',left:'M6 15l6-6 6 6',list:'M4 5h16M4 12h16M4 19h16',
};
const icon=k=>k?`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`:'';
const btn=(act,text,ico='',cls='',key='',extra='')=>`<button type="button" class="${cls}" data-act="${act}" data-key="${esc(key)}" ${extra}>${icon(ico)}${esc(text)}</button>`;
const mini=(act,text,ico,key='',extra='')=>btn(act,'',ico,'mini',key,`aria-label="${esc(text)}" title="${esc(text)}" ${extra}`);
const chip=t=>`<span class="chip">${esc(t)}</span>`;
const inline=(k,v,scope='',type='text',max=150)=>`<input type="${type}" value="${esc(v)}" maxlength="${max}" data-field="${k}" data-v="${scope}" ${type==='number'?'min="0" max="86400" step="1"':''}>`;
const field=(t,html)=>`<label class="field"><span>${t}</span>${html}</label>`;
const area=(k,v,scope='')=>`<textarea rows="2" maxlength="6000" data-field="${k}" data-v="${scope}">${esc(v)}</textarea>`;
const formInput=(t,k,value='',max=150,req=true)=>field(t,`<input name="${k}" value="${esc(value)}" maxlength="${max}" ${req?'required':''}>`);
const formText=(t,k,value='',req=true)=>field(t,`<textarea name="${k}" rows="3" maxlength="6000" ${req?'required':''}>${esc(value)}</textarea>`);
const ts=t=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const dlg=$('dialog');
let db,slot,stamp,p,sid,tab='shots',dirty=false,error='',saving=null,timer,notifyTimer,submit,dialogDirty=false,busy=false,openFields=false;
const shot=()=>p.shots.find(x=>x.id===sid);
const counts=x=>x.shots.reduce((n,s)=>n+s.versions.length,0);
const toast=t=>{clearTimeout(notifyTimer);$('toast').textContent=t;$('toast').classList.add('on');notifyTimer=setTimeout(()=>$('toast').classList.remove('on'),3000)};
function status() {
  if(!$('saved'))return;
  const msg=error?'未保存':dirty||saving?'保存中…':remote?'有更新':'已存本机';
  $('saved').innerHTML=`<i class="dot ${error?'danger':dirty?'pending':''}"></i>${msg}<span>r${p.revision}</span>`;
  $('notice').innerHTML=error?`<div class="alert"><strong>当前改动尚未写入</strong><span>${esc(error)}</span>${btn('retry','重试')}${btn('fork','另存副本')}${btn('emergency','应急备份','down')}${btn('reload','重新载入')}</div>`:
    remote?`<div class="alert">其他窗口已更新此项目，请载入最新记录或另存当前副本。${btn('reload','载入最新')}${btn('fork','另存副本')}</div>`:
    location.protocol==='file:'?'<p class="file-note">本地文件模式 · 不同路径可能无法续做，请定期下载 JSON 备份。推荐通过静态服务启动。</p>':'';
}
function changed() {
  p.revision++;p.updatedAt=F.now();dirty=true;
  clearTimeout(timer);timer=setTimeout(flush,180);status();
}
async function flush() {
  clearTimeout(timer);
  if(saving)await saving;
  if(saving)return flush();
  if(error||!dirty)return !error;
  const snap=F.clone(p);
  saving=(async()=>{
    try{
      if(!db)throw new Error('本地存储不可用');
      const entry=await Shelf.write(db,slot,stamp,snap);
      stamp=entry.stamp;remote=false;broadcast();
      if(p.revision===snap.revision)dirty=false;
    }catch(e){error=e.message||'浏览器拒绝写入，请检查可用空间'}
  })();
  await saving;saving=null;status();
  return dirty&&!error?flush():!error;
}
window.addEventListener('beforeunload',e=>{if(dirty||dialogDirty){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)flush()});
window.addEventListener('pagehide',()=>{if(dirty)flush()});
function activate(record) {
  F.validate(record.current);M.reset();remote=false;
  slot=record.slot;stamp=record.stamp;p=record.current;
  sid=p.shots[p.example&&p.shots.length>1?1:0].id;
  try{
    const remembered=sessionStorage.getItem('framelog-focus:'+slot);
    if(p.shots.some(s=>s.id===remembered))sid=remembered;
  }catch{/* Focus is optional. */}
  tab='shots';openFields=false;error='';dirty=false;render();
  M.restore(db,slot,p.links,refreshMedia);
}
async function newCopy(project) {
  if(!db)throw new Error('本地存储不可用，请先下载应急备份');
  const r=await Shelf.write(db,F.id('local'),null,project);
  activate(r);
}
function download(name,text,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  toast('已发起下载，请核对文件内容');
}
function backup(emergency=false) {
  const text=F.backup(p);
  download((emergency?'emergency-':'project-')+p.id.slice(-8)+'-'+slot.slice(-5)+'-r'+p.revision+'.json',text,'application/json');
}
function close(force=false) {
  if(!force&&dialogDirty&&!confirm('放弃尚未确认的表单内容？'))return false;
  cleanPreview();dialogDirty=false;dlg.close();dlg.innerHTML='';submit=null;return true;
}
function modal(title,content,ok='',fn=null,wide=false) {
  cleanPreview();dialogDirty=false;submit=fn;
  dlg.className=wide?'wide':'';
  dlg.innerHTML=`<form><div class="dhead"><h2 id="dialogTitle">${esc(title)}</h2>${mini('close','关闭','close')}</div>
    <div class="dmain">${content}</div><p role="alert" class="formError"></p>
    ${ok?`<div class="dfoot">${btn('close','取消')}<button type="submit" class="primary">${esc(ok)}</button></div>`:''}</form>`;
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
}
function problem(e) {
  if(dlg.open){dlg.querySelector('.formError').textContent=e.message;dlg.querySelector('.formError').scrollIntoView({block:'nearest'})}
  else toast(e.message);
}
dlg.oncancel=e=>{e.preventDefault();if(!busy)close()};
dlg.addEventListener('input',e=>{if(submit&&e.target.name)dialogDirty=true});
dlg.onsubmit=async e=>{
  e.preventDefault();if(!submit||busy)return;
  const data=new FormData(e.target);busy=true;
  try{if(await submit(data)!==false){close(true);render()}}
  catch(e){problem(e)}finally{busy=false}
};
async function copyText(t) {
  try {await navigator.clipboard.writeText(t);toast('已复制')}
  catch{modal('复制未完成',field('浏览器未允许自动复制，请手动选取文本',`<textarea rows="7" readonly>${esc(t)}</textarea>`));dlg.querySelector('textarea').select()}
}
function update(fn) {
  const before=F.clone(p);
  try{fn();F.validate(p)}catch(e){p=before;throw e}
  changed();
}
function image(s,v,small=false) {
  const actual=v&&M.get(v.id);
  if(actual)return M.html(actual);
  if(v&&fingerprint(v.id))return '<span class="abstract missingArt">等待重连</span>';
  const i=p.shots.indexOf(s),j=s.versions.indexOf(v);
  if(p.example&&i<3&&j>=0&&j<2){
    const sample=v.file.match(/^0([123])([ab])\.mp4$/);
    if(sample)return `<img src="${sceneArt((Number(sample[1])-1)*2+Number(sample[2]==='b'))}" alt="合成分镜插画">`;
  }
  return `<span class="abstract art${(i+j+3)%3}">${small?F.no(i):F.no(i)+' / '+F.label(s,v)}</span>`;
}
const tags=refs=>refs.map(k=>`<button type="button" class="ref" data-act="trace" data-key="${k}">${icon('asset')}${esc(F.getAsset(p,k).label||'未命名')}</button>`).join('')||'<span class="muted">尚未登记来源</span>';
function refPicker(item,scope) {
  return `<fieldset><legend>关联素材</legend>${p.assets.map(a=>`<label class="check"><input type="checkbox" data-ref="${a.id}" data-v="${scope}" ${item.refs.includes(a.id)?'checked':''}>${esc(a.label)} <small>${esc(a.source)}</small></label>`).join('')}${btn('assetNew','登记素材','plus','link')}</fieldset>`;
}
function tools() {
  $('tools').innerHTML=`<span id="saved" role="status"></span>
    ${btn('projects','项目','folder','plain')}${btn('backup','备份','down','plain')}${btn('import','导入','up','plain')}
    ${btn('deliver','交接清单','open','primary')}`;
  status();
}
function render() {
  tools();
  const adopted=p.shots.filter(F.selected).length;
  $('app').innerHTML=`<section class="heading"><div><div class="title"><h1>${esc(p.title||'未命名项目')}</h1>
      ${mini('projectEdit','编辑项目','edit')}${p.example?chip('示例项目'):''}<span id="missingCount">${missingNotice()}</span></div>
      <div class="meta">${p.shots.length} 镜头 <i></i> ${counts(p)} 个版本 <i></i> 已采用 ${adopted}/${p.shots.length} <i></i> <span id="duration">${F.total(p)} / ${p.target} 秒</span></div></div>
    <nav>${[['shots','镜头台','shots'],['assets','素材追溯','asset'],['history','变更记录','time']].map(([key,t,ico])=>btn('tab',t,ico,key===tab?'active':'',key,`aria-pressed="${key===tab}"`)).join('')}</nav></section>
    ${tab==='shots'?workstation():tab==='assets'?sources():historyView()}`;
  if(tab==='shots'){
    try{sessionStorage.setItem('framelog-focus:'+slot,sid)}catch{/* Optional UI preference. */}
    const current=document.querySelector('.shotRow.current'),rail=$('rail');
    if(rail.scrollWidth>rail.clientWidth)rail.scrollLeft=current.offsetLeft-rail.offsetLeft-12;
    if(rail.scrollHeight>rail.clientHeight)rail.scrollTop=current.offsetTop-rail.offsetTop-12;
  }
}
document.addEventListener('keydown',e=>{
  if(!p||dlg.open||tab!=='shots'||busy||e.repeat||!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
     e.target.closest('input, textarea, select, [contenteditable]'))return;
  const s=shot(),index=p.shots.indexOf(s);
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const dest=p.shots[index+(e.key==='ArrowRight'?1:-1)];
    e.preventDefault();if(dest){sid=dest.id;render();document.querySelector('.shotRow.current')?.focus({preventScroll:true})}
  }else if(/^Digit[1-9]$/.test(e.code)){
    const v=s.versions[Number(e.code.slice(-1))-1];
    if(v){e.preventDefault();document.querySelector('[data-act="jump"][data-key="'+v.id+'"]')?.click()}
  }
});
function workstation(){
  const s=shot(),idx=p.shots.indexOf(s),v=F.selected(s);
  const versions=s.versions;
  return `<div class="workspace"><aside>
    <div class="bar"><h2>镜头序列</h2>${mini('addShot','添加镜头','plus')}</div>
    <div id="rail">${p.shots.map((x,i)=>{
      const a=F.selected(x);
      return `<button type="button" class="shotRow ${x===s?'current':''}" data-act="shot" data-key="${x.id}" aria-pressed="${x===s}">
        <span class="thumb" data-picture="${a?.id||x.versions[0]?.id||''}">${image(x,a||x.versions[0],true)}</span><span class="shotInfo">
        <span class="num">${F.no(i)}　·　${x.seconds}s</span>
        <strong>${esc(x.title||'未命名镜头')}</strong></span>
        <span class="stat ${a?'on':''}">${a?icon('ok')+F.label(x,a):x.state==='redo'?'重做':'待选'}</span></button>`;
    }).join('')}</div>
    <div class="seq"><div class="bar"><span>时长分布</span><b>${F.total(p)}s</b></div><div class="ticks">${p.shots.map((x,i)=>`<button data-act="shot" data-key="${x.id}" aria-label="定位 ${F.no(i)}" class="${s===x?'lit':''}" style="flex:${x.seconds||1}"></button>`).join('')}</div>
    <div class="bar">${btn('moveUp','上移','left','link','',idx?'':'disabled')}${btn('moveDown','下移','chev','link','',idx<p.shots.length-1?'':'disabled')}</div></div>
    <div class="sideActions">${btn('addShot','添加镜头','plus','dashed')}${btn('tasks','待执行清单','list','plain')}</div>
    <div class="startHere">${btn('quickNew','新建项目','plus','create')}${btn('guide','使用指南','','link')}</div>
  </aside>
  <section class="stage"><div class="bar shotHead"><div><div class="title"><span class="code">${F.no(idx)}</span><h2>${esc(s.title||'未命名镜头')}</h2>
    <span class="muted">${s.seconds} 秒</span></div>
    <p>${esc(s.objective||'展开镜头计划，填写画面目标与生成指令。')}</p></div>
    <div class="actions">${btn('editShot',openFields?'收起计划':'镜头计划','edit','')}${btn('newVersion','新增版本','plus','dark')}</div></div>
    ${versions.length>1?`<div class="jump"><span>快速切换</span>${versions.map((x,i)=>btn('jump',F.letter(i)+(x===v?' · 已采用':x.draft?' · 编辑':' · 采用'),'',x===v?'dark':'',x.id)).join('')}</div>`:''}
    ${openFields?shotEditor(s):''}
    ${s.legacy?`<p class="warn">${esc(s.legacy)}。原型记录仅供核对，请补充来源、指令并重新选择。</p>`:''}
    <div class="cards">${versions.map((ver,i)=>versionCard(s,ver,i)).join('')||`<div class="blank"><h3>为这个镜头收集候选</h3><p>手动记录模型、提示词和文件名，不上传媒体。</p>${btn('newVersion','建立 A 版','plus','primary')}</div>`}</div>
    ${p.example&&p.shots.indexOf(s)===1?`<section class="cutEvidence" aria-label="S02 file and credit change"><div><small>原始示例　/　02a → 02b　/　S02</small><strong>替换文件</strong><span><del>02a.mp4</del>　→　<b>02b.mp4</b></span><em>船入画完整，接下镜更顺</em></div><div><small>原始示例　/　片尾署名</small><strong>选择 B 版后</strong><span class="creditsDelta"><b>甲</b> 保留　<span>乙</span> 移除　<b>丙</b> 新增</span><em>确认后写入交接清单。丁仍在第三镜。</em></div></section>`:''}
    <section class="decision"><div class="medal">${icon(v?'ok':'time')}</div>
    <div class="grow"><strong>${v?'当前采用 '+F.label(s,v)+' 版':s.state==='redo'?'需要重做':'等待选版'}</strong>
      <p>${esc(F.reason(p,s)||'核对候选结果和素材，填写采用理由。')}</p></div>
    <div class="actions">${previous(s)?btn('undo','回到 '+F.label(s,previous(s))+' 版','back'):''}${v?btn('redo','需重做','','plain'):''}</div></section>
    ${p.example?`<div class="guideLine"><span>${p.history.length===3?'试一试　选 S02 的 B 版，查看替换文件和署名变化。':'换版后打开交接清单，下载剪辑者可直接阅读的独立页面。'}</span>${btn('guide','查看指南','arrow','link')}</div>`:''}
  </section></div>`;
}
function shotEditor(s) {
  return `<section id="editor" class="editBox">
    <div class="fields">${field('镜头名称',inline('title',s.title))}${field('时长（秒）',inline('seconds',s.seconds,'','number'))}
    ${field('景别',inline('framing',s.framing))}${field('运镜',inline('motion',s.motion))}</div>
    ${field('画面目标',area('objective',s.objective))}
    <div class="fields">${field('音频提示',inline('audio',s.audio))}${field('角色、场景与风格',inline('references',s.references,'','text',6000))}</div>
    ${field('镜头指令草稿',area('prompt',s.prompt))}${field('负向词',area('negative',s.negative))}
    ${refPicker(s,'')}<div class="bar"><small>草稿仅用于后续新建版本，已记录的快照不变。</small>${btn('copyPlan','复制指令','copy')}</div>
  </section>`;
}
function versionCard(s,v,i){
  const active=v===F.selected(s),l=F.letter(i);
  const title=`<span class="ver">${l} 版</span>`;
  const edit=`<div class="draftFields">${v.legacy?`<p class="warn">${esc(v.legacy)}</p>`:''}
    ${field('交接文件名（不含路径）',inline('file',v.file,v.id,'text',200))}
    ${field('实际模型 / 来源工具',inline('model',v.model,v.id))}
    ${field('版本指令',area('prompt',v.prompt,v.id))}
    <details class="privateFields"><summary>负向词与私有引用</summary>
    ${field('负向词',area('negative',v.negative,v.id))}
    ${field('私有引用 · 仅入备份，不填凭据',area('priv',v.priv,v.id))}
    </details>${refPicker(v,v.id)}</div>`;
  return `<article class="card ${active?'adopted':''}" id="v-${v.id}">
    ${v.draft?`<div class="draftTop">${title} 可编辑草稿 ${mediaButton(v.id)}</div>${fingerprint(v.id)?`<div class="scene" data-picture="${v.id}">${image(s,v)}</div>`:""}`:`<div class="scene"><div class="picture" data-picture="${v.id}">${image(s,v)}</div>
      ${title}${mediaButton(v.id)}${active?`<span class="selected">${icon('ok')}已采用</span>`:''}</div>`}
    <div class="cardBody">${v.draft?edit:`<div class="bar"><h3>${esc(v.file)}</h3>${chip(v.model)}</div>
      <p class="words">${esc(v.prompt)}</p><div class="tags">${tags(v.refs)}</div>`}
    <div class="bar cardFoot"><div class="actions">${mini('copyVersion','复制 '+l+' 版指令','copy',v.id)}
      ${v.draft?btn('lock','存为候选','','link',v.id):btn('inspect','详情','','link',v.id)}</div>
      ${active?btn('clone','修订为新版','edit','',v.id):btn('choose','采用 '+l+' 版','arrow','primary',v.id)}</div></div>
  </article>`;
}
function credits(){
  const credits=[...F.lines(p).values()];
  return `<div class="credit"><h3>当前片尾署名</h3>${credits.map(a=>`<span class="creditLine">${esc(a.name||'未核对')} <small>${esc(a.source)} · ${a.shots.join(' / ')}</small></span>`).join('')||'<small>采用带有来源的版本后自动汇总</small>'}</div>`;
}
function sources() {
  return `<section class="panel"><div class="bar"><div><h2>素材与使用范围</h2><p>点击版本定位镜头。深色为当前采用，浅色保留历史关联。</p></div>${btn('assetNew','登记素材','plus','primary')}</div>
    <div class="sourceRows">${p.assets.map((a,i)=>{
      const uses=F.uses(p,a.id),active=uses.filter(v=>v.active);
      return `<div class="sourceRow" id="r-${a.id}">
        <div><small>R${i}　${a.reviewed?'已核对':'待核对'}</small><h3>${esc(a.label)}</h3><p>${esc(a.source)}　·　署名 ${esc(a.credit||'待补充')}</p>
          ${a.id!==a.group?'<small>独立修订 · 不回写旧引用</small>':''}</div>
        <div class="refs"><small>关联 ${uses.length} 版　→　当前采用 ${active.length} 镜</small>
          <div class="tags">${uses.map(x=>btn('locate',x.caption,'',x.active?'dark':'',x.versionId)).join('')}</div></div>
        <div class="actions">${mediaButton(a.id)}${btn('review',a.reviewed?'标为待核':'确认核对','','',a.id)}${btn('assetEdit','详情与修订','','',a.id)}</div>
      </div>`;
    }).join('')||'<div class="blank">还没有素材。用来源标签和署名登记自制内容或外部参考。</div>'}</div>${credits()}</section>`;
}
function historyView(){
  return `<section class="panel"><div class="bar"><div><h2>选版与重做</h2><p>每次决定保留当时的理由和署名变化。顺序调整后按当前镜号显示。</p></div>${chip(p.history.length+' 条')}</div>
    ${[...p.history].reverse().map(e=>{
      const s=p.shots.find(s=>s.id===e.shotId),find=id=>s.versions.find(v=>v.id===id),before=find(e.from),after=find(e.to);
      return `<div class="historyRow"><span class="code">${F.no(p.shots.indexOf(s))}</span><div class="grow">
      <strong>${esc(before?.file||'未选')}　→　${esc(after?.file||'重做')}</strong>
      <p>${esc(e.reason)}</p>${delta(e)}<small>r${e.revision} · ${ts(e.at)}</small></div>${btn('shot','查看镜头','arrow','link',s.id)}</div>`;
    }).join('')||'<div class="blank">还没有采用记录。</div>'}</section>`;
}
function previous(s){
  const e=[...p.history].reverse().find(e=>e.shotId===s.id&&e.to&&e.to!==s.selectedVersionId);
  return s.versions.find(v=>v.id===e?.to);
}
const delta=x=>`<div class="delta">${x.add.length?'<span>＋ 新增署名 '+esc(x.add.join('、'))+'</span>':''}${x.remove.length?'<span class="red">− 移除署名 '+esc(x.remove.join('、'))+'</span>':''}${!x.add.length&&!x.remove.length?'署名不变':''}</div>`;
function decision(v){
  const s=shot(),cur=F.selected(s),diff=F.difference(p,s,v);
  if(v) {
    F.need(F.usable(v),'请先填写有效交接文件名，不含路径或链接');
    F.need(F.present(v.prompt)&&F.present(v.model),'请补版本指令和实际模型');
  }
  modal(v?'采用 '+F.label(s,v)+' 版':'标记为需重做',
    `<p>${F.no(p.shots.indexOf(s))}　${esc(s.title)}</p><div class="compare">${esc(cur?.file||'未选')} ${icon('arrow')} <b>${esc(v?.file||'取消采用')}</b></div>${delta(diff)}
      <p>${v?'其他候选与素材快照将保留。确认后此版本锁定，修订将产生新版本。':'保留所有候选和历史理由，重新采用后可交接。'}</p>`+
      formText(v?'采用理由':'重做原因','reason'),v?'确认采用':'确认重做',data=>{
        update(()=>F.choose(p,shot(),v?.id||null,data.get('reason')));
        toast(v?'已更新采用版本与署名':'已移入待执行清单');
      });
  dlg.querySelector('textarea').focus({preventScroll:true});
}
function assetModal(a) {
  const active=a?F.uses(p,a.id).filter(x=>x.active):[];
  modal(a?'查看与修订素材':'登记素材',`<p>${a?'另建一条修订。原来的候选保持不变，需在新版中主动改绑素材。':'仅保存文字，不上传文件。自制内容可以标注“自制，无需署名”。'}</p>`+
    formInput('素材名称','label',a?.label)+formInput('公开来源标签','source',a?.source,300)+formInput('署名行 / 免署名说明','credit',a?.credit,300)+
    formText('私有引用（选填，仅随 JSON 保存，勿填凭据）','priv',a?.priv,false)+
    `<label class="check"><input type="checkbox" name="reviewed">我已核对来源、使用范围和署名</label>${a?`<div class="bar"><small>关联　${F.uses(p,a.id).map(x=>x.caption).join('、')||'无'}<br>当前采用　${active.map(x=>x.caption).join('、')||'无'}</small>${btn('deleteAsset','删除此项','','plain red',a.id)}</div>`:''}`,
    a?'保存为新修订':'保存素材',data=>{
      const fresh=F.asset(data.get('label').trim(),data.get('source').trim(),data.get('credit').trim(),data.has('reviewed'),data.get('priv'));
      F.need(fresh.label&&fresh.source&&fresh.credit,'名称、来源和署名不能只含空格');
      if(a)fresh.group=a.group;
      update(()=>p.assets.push(fresh));
    });
}
function editProject(create) {
  modal(create?'按行建立项目':'编辑项目',
    (create?'<p>每行写一个镜头名，自动分配时长。每镜预留两张可编辑的候选卡。</p>':'')+
    formInput('项目名','title',create?'':p.title)+
    (create?formText('镜头名 · 每行一镜，按顺序分配时长','titles'):formText('项目简述','brief',p.brief,false))+
    field('目标时长（整秒）',`<input name="target" type="number" min="1" max="86400" value="${create?12:p.target}" required>`)+
    (create?'<div class="estimate" id="estimate">等待输入镜头</div><label class="check"><input type="checkbox" name="selfmade">全部使用自制素材，无需署名。为每镜预填此来源。</label>':'')+
    '<small>现有项目和版本保留。可在「项目」中切换副本。</small>',create?'建立项目':'保存设置',async data=>{
      const title=data.get('title').trim(),total=Number(data.get('target'));
      F.need(title,'请输入项目名');
      if(create){
        const names=data.get('titles').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        F.need(names.every(s=>s.length<=150),'每个镜名最多 150 字');
        const fresh=F.project(title,names,total);
        if(data.has('selfmade')){
          const own=F.asset('自制素材','本人制作','自制，无需署名',true);
          fresh.assets.push(own);fresh.shots.forEach(s=>s.refs.push(own.id));
        }
        for(const s of fresh.shots)s.versions.push(F.draft(s),F.draft(s));
        await newCopy(fresh);
      }else update(()=>Object.assign(p,{title,target:total,brief:data.get('brief')}));
    });
  if(create){
    const titles=dlg.querySelector('[name=titles]'),target=dlg.querySelector('[name=target]');
    titles.placeholder='江面\n桥面\n靠岸';
    const estimate=()=>{
      const lines=titles.value.split(/\r?\n/).filter(t=>t.trim()),sec=Number(target.value);
      $('estimate').textContent=lines.length&&Number.isInteger(sec)&&sec>=lines.length?
        lines.length+' 镜 · '+lines.map((_,i)=>(Math.floor(sec/lines.length)+(i<sec%lines.length?1:0))+'s').join(' / '):'每镜至少分配 1 秒';
    };
    titles.oninput=target.oninput=estimate;
  }
}
let slots=[];
async function projects() {
  F.need(await flush(),'请先另存副本或恢复保存，避免丢失当前改动');
  slots=(await Shelf.list(db)).items.reverse();
  modal('本机项目',`<div class="actions">${btn('new','按行新建','plus','primary')}${btn('demo','打开示例副本','shots')}${btn('practice','六镜练习','list')}${btn('fork','复制当前项目','copy')}${btn('import','导入备份','up')}</div>
    <p>每份项目独立保存。清除站点数据会丢失全部本机记录，请定期下载私用 JSON。</p>
    ${slots.map(r=>{
      const x=r.current;
      return `<div class="slot"><div class="grow"><strong>${esc(x?.title||'未命名')} ${r.slot===slot?'· 当前':''}</strong>
        <p>r${esc(x?.revision)} · ${esc(r.slot.slice(-6))} · ${ts(x?.updatedAt)}</p></div>
        <div class="actions">${r.previous?btn('recover','上一快照','','',r.slot):''}${r.slot===slot?'':btn('switch','打开','','dark',r.slot)}
        ${btn('deleteSlot','删除','','link red',r.slot)}</div></div>`;
    }).join('')}`,'',null,true);
}
function previewImport(x,old=false,recovery=false) {
  F.validate(x);
  modal(recovery?'恢复上一快照':'导入预览',`<h3>${esc(x.title)}</h3>
    <p>${x.shots.length} 镜 · ${counts(x)} 版 · ${x.assets.length} 条素材 · ${x.shots.filter(F.selected).length} 镜已采用</p>
    <p>当前项目「${esc(p.title)}」r${p.revision} 将保留。新副本保留项目标识，使用独立的本机存档。</p>
    ${x.links?.length?`<p class="warn">含 ${x.links.length} 条媒体指纹，导入后请重连本机文件。不会从其他项目复制媒体。</p>`:''}
    ${old?'<p class="warn">识别为旧原型。仅迁移镜头与候选文本。旧理由、指针和冲突标记留作核对，全部待重新选择。请保留原文件，补齐实际指令、来源和署名。</p>':''}
    <div class="previewList">${x.shots.map((s,i)=>`<p>${F.no(i)} · ${esc(s.title)}　${esc(F.selected(s)?.file||'待选')}</p>`).join('')}</div>`,
    '保存为独立副本',async()=>{F.need(await flush(),'请先处理当前未保存的改动');await newCopy(x);toast('已作为独立项目打开')});
}
$('importFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    F.need(file.size<=F.MAX_BYTES,'文件超过 4 MiB');
    const {p:x,old}=F.parse(await file.text());previewImport(x,old);
  }catch(err){modal('没有导入',`<p class="warn">${esc(err.message)}</p><p>当前项目未变。请检查文件或改用另一份备份。</p>`)}
};
// A file attachment is a separate, atomic save. Never copy bytes into JSON.
const M=LocalMedia;
let pending=null,probeId=0,readerURL='',remote=false;
const updates=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('framelog-v2-local'):null;
const broadcast=()=>updates?.postMessage({slot,stamp});
if(updates)updates.onmessage=e=>{
  if(e.data.slot!==slot||e.data.stamp===stamp||!db||!p)return;
  checkLatest().catch(()=>{});
};
async function checkLatest(){
  if(!db||!stamp)return true;
  const before=stamp,local=slot;
  const item=(await Shelf.list(db)).items.find(r=>r.slot===local);
  if(local===slot&&stamp===before&&item?.stamp!==stamp){remote=true;status()}
  return !remote;
}
window.addEventListener('focus',()=>checkLatest().catch(()=>{}));
function cleanPreview(){
  probeId++;
  if(pending){URL.revokeObjectURL(pending.view.url);pending=null}
  if(readerURL){URL.revokeObjectURL(readerURL);readerURL=''}
}
const fingerprint=key=>p.links?.find(x=>x.target===key);
function mediaButton(key){
  const current=M.get(key),link=fingerprint(key);
  return btn('media',current?(current.stored?'本机预览':'本窗预览'):link?'缺失 · 重连':'关联媒体',current?'play':'clip','mediaBtn '+(current?'isLocal':link?'lost':''),key);
}
function refreshMedia(key){
  const current=M.get(key);if(!current)return;
  document.querySelectorAll('[data-picture="'+key+'"]').forEach(node=>node.innerHTML=M.html(current));
  document.querySelectorAll('[data-act="media"][data-key="'+key+'"]').forEach(node=>node.outerHTML=mediaButton(key));
  if($('missingCount'))$('missingCount').innerHTML=missingNotice();
}
function missingNotice(){
  const items=(p.links||[]).filter(x=>!M.get(x.target));
  return items.length?btn('missing',items.length+' 份媒体待重连','clip','missing'):'';
}
function missingPanel(){
  const pending=(p.links||[]).filter(x=>!M.get(x.target));
  modal('本机媒体待重连',`<p>备份只带内容指纹。可选择改名后的同一份文件，文件名相同也需校验内容。其他窗口中的临时预览不共享。</p>
    ${pending.map(x=>`<div class="slot"><div class="grow">${esc(targetName(x.target))}<p>SHA-256 · ${x.hash.slice(0,12)}…</p></div>${mediaButton(x.target)}</div>`).join('')}`);
}
function targetName(key){
  const source=F.getAsset(p,key);
  if(source)return '素材 · '+source.label;
  const s=p.shots.find(x=>x.versions.some(y=>y.id===key)),v=s.versions.find(x=>x.id===key);
  return F.no(p.shots.indexOf(s))+' · '+F.label(s,v)+' 版　'+(v.file||'未填交接名');
}
function viewOf(v){
  return `<div class="localStage">${M.html(v,true)}</div><small>${v.width} × ${v.height}${v.duration?'　·　'+v.duration.toFixed(2)+' 秒':''}</small>`;
}
async function attach(key,release=false){
  F.need(await flush(),'请先保存当前编辑或另存副本');
  F.need(!remote,'其他窗口有更新，请先重新载入或另存副本');
  const next=F.clone(p),candidate=pending;
  let stored=false;
  if(!release){
    F.need(candidate,'请选择并等待校验通过');
    F.link(next,key,candidate.fingerprint);
    stored=$('cacheFile').checked;
    const ver=next.shots.flatMap(s=>s.versions).find(v=>v.id===key);
    if(ver?.draft&&!ver.file.trim()&&$('useName')?.checked)ver.file=candidate.name;
  }
  next.updatedAt=F.now();next.revision++;F.validate(next);
  const saved=await Shelf.write(db,slot,stamp,next,{target:key,bytes:stored?candidate.bytes:null});
  stamp=saved.stamp;p=next;
  if(release)M.forget(key);
  else {M.bind(key,candidate.view,stored);pending=null}
  broadcast();toast(release?'已释放本机副本，保留内容指纹':stored?'已关联并存入此设备':'已核对内容，仅在本窗口预览');
}
function mediaDialog(key){
  const current=M.get(key),link=fingerprint(key);
  const ver=p.shots.flatMap(s=>s.versions).find(v=>v.id===key);
  modal('本机媒体 · '+targetName(key),`
    <div id="localResult">${current?viewOf(current):''}${link?`<p>${current?(current.stored?'已在本机保留副本':'仅此窗口可用'):'媒体缺失，请重新选择原文件'}　·　SHA-256　${link.hash.slice(0,16)}…</p>`:''}</div>
    <label class="picker">${icon('clip')}${link?'重连同一文件':'选择本机文件'}<input type="file" id="localPicker" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"></label>
    <small>PNG / JPEG / WebP / MP4 / WebM / MOV · 最多 48 MiB，播放取决于浏览器。只核对内容，不按文件名匹配。不同内容请创建新修订。</small>
    <div id="probe" role="status"></div>
    <label class="check"><input id="cacheFile" type="checkbox" ${current?.stored?'checked':''}>在此浏览器保留媒体副本，便于重开和同源窗口预览</label>
    <small>默认仅本窗口有效。备份只记录指纹与大小、类型。交接页不含媒体、指纹或本机路径。</small>
    ${current?btn('release','释放预览与本机副本（保留指纹）','','link red',key):''}`,
    '确认关联',async()=>attach(key),true);
  const input=$('localPicker'),ok=dlg.querySelector('[type=submit]');
  ok.disabled=true;
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    $('probe').className='';const ticket=++probeId;
    if(pending)URL.revokeObjectURL(pending.view.url);
    pending=null;ok.disabled=true;dialogDirty=true;
    $('probe').textContent='正在校验内容与解码…';
    try{
      const result=await M.prepare(file,link);
      if(ticket!==probeId){URL.revokeObjectURL(result.view.url);return}
      pending={...result,name:file.name};
      const aliases=p.shots.flatMap(s=>s.versions).filter(v=>v.id!==key&&v.file.trim().normalize().toLowerCase()===file.name.normalize().toLowerCase());
      $('localResult').innerHTML=viewOf(result.view);
      $('probe').innerHTML=`<strong>${link?'原件指纹匹配':'文件可预览'} · ${esc(file.name)}</strong>
        <p>${(file.size/1024).toFixed(1)} KiB　·　SHA-256　${result.fingerprint.hash.slice(0,16)}…</p>
        ${aliases.length?'<p class="warn">另有版本使用相同文件名。请核对内容，并为不同采用文件填写不同交接名。</p>':''}
        ${ver&&ver.file&&ver.file!==file.name?`<p>交接仍使用「${esc(ver.file)}」，交付时请同步媒体别名。</p>`:''}
        ${ver?.draft&&!ver.file.trim()&&file.name.length<=200&&F.usable({file:file.name})?'<label class="check"><input id="useName" type="checkbox">将本机文件名填入公开交接名</label>':''}`;
      ok.disabled=false;
    }catch(e){if(ticket===probeId){$('probe').textContent=e.message;$('probe').className='red'}}
  };
}


let delivery;
function deliver(){
  modal('剪辑交接',`<div class="bar"><strong>${esc(p.title)} · r${p.revision}</strong>${chip('仅采用项')}</div>
    <label class="field"><span>只读 HTML 语言 / HTML language</span><select id="handoffLanguage"><option value="zh">中文</option><option value="en">English</option></select></label>
    <label class="check"><input type="checkbox" id="sendPrompt">附上采用版指令和负向词（默认隐藏）</label>
    <div id="delivery"></div>`,'',null,true);
  dlg.classList.add('shipping');
  const preview=()=>{
    if(readerURL)URL.revokeObjectURL(readerURL);
    const include=$('sendPrompt').checked,alerts=F.issues(p,include);delivery=null;
    if(alerts.length){
      $('delivery').innerHTML=`<h3>还有 ${alerts.length} 项待处理</h3><ul class="warn">${alerts.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul>
       <p>不完整的项目仍可备份。核对清单后再交给剪辑。</p>${btn('backup','下载私用备份','down')}`;
      return;
    }
    delivery=F.handoff(p,include);
    delivery.html=renderReader(delivery.info,sceneArt,$('handoffLanguage').value);
    readerURL=URL.createObjectURL(new Blob([delivery.html],{type:'text/html;charset=utf-8'}));
    $('delivery').innerHTML=`<div class="actions exports">${btn('html','下载只读交接页','down','primary')}${btn('csv','下载 CSV','down')}${btn('md','下载 Markdown','down')}${btn('copyDelivery','复制交接','copy')}</div>
      <p class="sendNote">独立 HTML，可离线打开。请另行传递媒体。${p.links?.some(x=>!M.get(x.target))?'仍有本机媒体未重连，请核对交接文件。':''}</p>
      <iframe title="只读交接页预览" sandbox="" src="${readerURL}"></iframe>
      <div class="bar compareFooter"><small>${esc(delivery.info.comparison)}。对方收到本次清单后，可记录下次对照起点。</small>${btn('pin','设为下次交接基线','ok')}</div>`;
  };
  $('sendPrompt').onchange=preview;
  $('handoffLanguage').onchange=preview;
  preview();
}
function tasks(){
  const pending=p.shots.map((s,i)=>F.selected(s)?'':[F.no(i)+' '+s.title+' · '+s.seconds+' 秒',s.prompt||'待补镜头指令',s.negative?'负向词　'+s.negative:'',s.state==='redo'?F.reason(p,s):''].filter(Boolean).join('\n')).filter(Boolean);
  modal('待执行清单',`<p>仅列出未选与需重做的镜头。指令来自当前镜头草稿，供本人使用。</p><pre id="taskText">${esc(pending.join('\n\n')||'全部镜头均已选版')}</pre>${pending.length?btn('copyTasks','复制清单','copy'):''}`);
}
function focusBlock(id) {
  requestAnimationFrame(()=>{
    const target=$(id);if(!target)return;
    target.scrollIntoView({block:'nearest'});
    target.classList.add('flash');setTimeout(()=>target.classList.remove('flash'),1400);
  });
}
function addVersion(s,source) {
  const v=F.draft(s,source);
  update(()=>s.versions.push(v));close(true);render();focusBlock('v-'+v.id);
  $('v-'+v.id).querySelector('input')?.focus({preventScroll:true});
}
$('app').addEventListener('input',e=>{
  const el=e.target,s=shot(),item=el.dataset.v?s.versions.find(v=>v.id===el.dataset.v):s;
  if(!item||item!==s&&!item.draft)return;
  const oldValue=el.dataset.ref?item.refs:item[el.dataset.field];
  if(el.dataset.ref) {
    if(el.checked&&item.refs.length>=100){el.checked=false;toast('最多关联 100 条素材');return}
    item.refs=el.checked?[...item.refs,el.dataset.ref]:item.refs.filter(k=>k!==el.dataset.ref);
  } else if(el.dataset.field){
    const name=el.dataset.field;
    if(name==='seconds'){
      item.seconds=Math.min(86400,Math.max(0,Math.trunc(Number(el.value))));
      if(el.value&&Number(el.value)!==item.seconds)el.value=item.seconds;
      $('duration').textContent=F.total(p)+' / '+p.target+' 秒';
    }else item[name]=el.value;
  }else return;
  // Leave space for a save marker so an emergency backup remains exportable.
  if(new TextEncoder().encode(JSON.stringify(p)).length>F.MAX_BYTES-64) {
    if(el.dataset.ref){item.refs=oldValue;el.checked=!el.checked}
    else {item[el.dataset.field]=oldValue;el.value=oldValue}
    toast('已达容量上限，此次输入未写入。请先导出备份并拆分项目。');return;
  }
  changed();
});
$('app').addEventListener('change',e=>{
  if(['seconds','title','objective'].includes(e.target.dataset.field)){
    const s=shot(),i=p.shots.indexOf(s);
    document.querySelector('.shotRow.current strong').textContent=s.title||'未命名镜头';
    document.querySelector('.shotRow.current .num').textContent=F.no(i)+'　·　'+s.seconds+'s';
    document.querySelector('.shotHead h2').textContent=s.title||'未命名镜头';
    document.querySelector('.shotHead .muted').textContent=s.seconds+' 秒';
    document.querySelector('.shotHead p').textContent=s.objective;
    document.querySelector('.seq b').textContent=F.total(p)+'s';
    document.querySelectorAll('.ticks button')[i].style.flex=s.seconds||1;
  }
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||busy||b.disabled)return;
  const {act,key}=b.dataset,s=shot(),v=s.versions.find(v=>v.id===key),a=F.getAsset(p,key),record=slots.find(r=>r.slot===key);
  busy=true;
  try{
    switch(act){
      case 'close':close();break;
      case 'quickNew':F.need(await flush(),'请先处理未保存的项目');editProject(true);break;
      case 'guide':modal('第一次使用',`<div class="help"><h3>01　先试一次换版</h3><p>示例里的封面是合成分镜插画。选择第二镜的 B 版，写下理由，查看片尾增删。桌面按 Alt / Option + 左右键切镜，按 Alt / Option + 1–9 快速定位候选或打开采用确认。</p>
        <h3>02　建自己的项目</h3><p>每行一镜，登记来源，录入候选与实际指令。关联本机图片或视频即可核对画面。</p>
        <h3>03　分别保存与交接</h3><p>JSON 留给自己。把只读网页与媒体另外交给剪辑，确认对方收到后设为下次对照基线。</p></div>${btn('quickNew','新建自己的项目','plus','primary')}`);break;
      case 'jump':if(v.draft||v===F.selected(s))focusBlock('v-'+key);else decision(v);break;
      case 'media':mediaDialog(key);break;
      case 'release':
        if(confirm('释放此版的预览和浏览器副本？保留内容指纹，可随时重连。')){
          await attach(key,true);close(true);render();
        }break;
      case 'missing':missingPanel();break;
      case 'projects':await projects();break;
      case 'new':editProject(true);break;
      case 'demo':await newCopy(F.demo());close(true);break;
      case 'practice':await newCopy(F.practice());close(true);break;
      case 'fork':{
        if(saving)await saving;
        if(!db)db=await Shelf.open();
        const copy=F.clone(p);
        copy.title=(copy.title.slice(0,142)+' · 副本');
        copy.revision++;copy.updatedAt=F.now();
        await newCopy(copy);close(true);toast('已另存，原存档保留');break;
      }
      case 'switch':
        F.validate(record.current);await Shelf.activate(db,key);
        activate(record);close(true);break;
      case 'recover':previewImport(record.previous,false,true);break;
      case 'deleteSlot':
        if(!confirm('将删除此本机项目及其上一快照。请先备份。确认删除「'+record.current.title+'」？'))break;
        await Shelf.erase(db,key,record.stamp);
        updates?.postMessage({slot:key,stamp:null});
        close(true);
        if(key===slot){M.reset();await start()}
        else await projects();
        break;
      case 'retry':
        if(!db)db=await Shelf.open();
        error='';dirty=true;await flush();break;
      case 'reload':
        F.need(db,'暂时无法打开本机存储，请先保留应急备份');
        if(confirm('未保存内容将被放弃，请先下载应急备份。重新载入本机最新项目？')){
          const latest=(await Shelf.list(db)).items.find(r=>r.slot===slot);
          if(latest)activate(latest);else await start();
        }break;
      case 'projectEdit':editProject(false);break;
      case 'backup':case 'emergency':
        await flush();
        modal('私用备份',`<p>将保存所有候选、草稿、采用历史和私有引用，包括尚未采用的内容。仅供本人恢复，勿直接公开。</p>
          <p>${esc(p.title)} · r${p.revision} · ${counts(p)} 个版本 · 不含原片</p>`,'下载 JSON',()=>backup(act==='emergency'||!!error));break;
      case 'import':
        F.need(await flush(),'请先解决当前保存冲突或下载应急备份');
        $('importFile').click();break;
      case 'deliver':
        F.need(await flush()&&await checkLatest(),'请处理未保存的改动或载入最新版本');deliver();break;
      case 'pin':
        modal('记录交接基线',`<p>将本次 r${p.revision} 的顺序、时长与采用版本设为下一次比较起点。已有基线将被替换。请先下载本次交接文件。</p>`,'确认基线',()=>{update(()=>F.pin(p));toast('已记录交接基线')});break;
      case 'csv':case 'md':case 'html':case 'copyDelivery':
        F.need(delivery&&await checkLatest(),'其他窗口已更新，请重新载入再交接');
        if(act==='copyDelivery')await copyText(delivery.md);
        else download((act==='csv'?'selected':'handoff')+'-'+p.id.slice(-8)+'-r'+p.revision+'.'+act,delivery[act],act==='csv'?'text/csv;charset=utf-8':act==='html'?'text/html;charset=utf-8':'text/markdown;charset=utf-8');
        break;
      case 'tasks':tasks();break;
      case 'copyTasks':await copyText($('taskText').textContent);break;
      case 'tab':tab=key;render();break;
      case 'shot':case 'locate':
        sid=act==='shot'?key:p.shots.find(x=>x.versions.some(y=>y.id===key)).id;
        tab='shots';render();
        if(act==='locate')focusBlock('v-'+key);
        break;
      case 'addShot':
        modal('添加镜头',formInput('镜头名称','title')+field('时长（秒）','<input name="seconds" type="number" required min="1" max="86400" value="4">')+
          '<label class="check"><input type="checkbox" name="expand" checked>同步增加项目目标时长</label>','添加',data=>{
            const x=F.shot(data.get('title').trim(),Number(data.get('seconds')));
            F.need(x.title,'请填写镜头名');x.versions.push(F.draft(x),F.draft(x));
            update(()=>{p.shots.push(x);if(data.has('expand'))p.target+=x.seconds});sid=x.id;openFields=true;
          });break;
      case 'moveUp':case 'moveDown':{
        const i=p.shots.indexOf(s),j=act==='moveUp'?i-1:i+1;
        if(p.shots[j]){update(()=>{[p.shots[i],p.shots[j]]=[p.shots[j],p.shots[i]]});render()}
        break;
      }
      case 'editShot':openFields=!openFields;render();if(openFields)focusBlock('editor');break;
      case 'copyPlan':await copyText(s.prompt);break;
      case 'copyVersion':await copyText(v.prompt);break;
      case 'inspect':
        modal(F.label(s,v)+' 版 · '+v.file,
          `<p>${esc(v.model)} · ${ts(v.createdAt)} 记录</p><pre>${esc(v.prompt)}\n\n负向词　${esc(v.negative||'无')}\n私有引用　${esc(v.priv||'无')}</pre>
            <div class="tags">${tags(v.refs)}</div><p>已锁定此版，修订时会保留本版。</p>${btn('clone','修订为新版本','plus','primary',v.id)}`);break;
      case 'clone':addVersion(s,v);break;
      case 'newVersion':addVersion(s);break;
      case 'lock':
        F.need(F.usable(v)&&F.present(v.model)&&F.present(v.prompt),'请填写不含路径的文件名、模型和版本指令');
        update(()=>{v.draft=false});render();toast('候选已锁定，修订将创建新版本');break;
      case 'choose':decision(v);break;
      case 'redo':decision(null);break;
      case 'undo':decision(previous(s));break;
      case 'trace':
        close(true);tab='assets';render();focusBlock('r-'+a.id);break;
      case 'assetNew':assetModal(null);break;
      case 'assetEdit':assetModal(a);break;
      case 'deleteAsset':
        if(confirm('确认删除未被引用的素材？')){
          update(()=>F.removeAsset(p,key));close(true);render()
        }break;
      case 'review':{
        const uses=F.uses(p,a.id).filter(v=>v.active);
        modal(a.reviewed?'设为待核对':'核对来源与署名',`<h3>${esc(a.label)}</h3><p>来源　${esc(a.source)}　·　署名　${esc(a.credit)}</p>
         <p>影响当前采用　${uses.map(x=>x.caption).join('、')||'无'}</p><p>${a.reviewed?'未重新确认前，包含该素材的定稿会暂停交接。':'请确认已人工核对来源、署名与使用权限。'}</p>`,
          a.reviewed?'确认待核':'已人工确认',()=>update(()=>{a.reviewed=!a.reviewed}));break;
      }
    }
  }catch(err){problem(err)}finally{busy=false}
});
async function start(){
  clearTimeout(timer);
  try{
    if(!db)db=await Shelf.open();
    const {items,last}=await Shelf.list(db);
    const r=items.find(r=>r.slot===last)||items[0];
    if(!r){await newCopy(F.demo());return}
    try{activate(r)}catch{
      F.need(r.previous,'当前存档异常，已隔离。未覆盖原数据');
      await newCopy(F.validate(r.previous));toast('当前存档异常，已将上一份有效快照打开为副本');
    }
  }catch(e){
    p=F.demo();sid=p.shots[1].id;tab='shots';slot=F.id('local');stamp=null;dirty=true;
    error='临时模式 · '+e.message+'。请下载应急备份。';render();
  }
}
start();
})();
