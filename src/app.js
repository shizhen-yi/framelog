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
const ts=t=>new Date(t).toLocaleString(tr('zh-CN','en-GB'),{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const dlg=$('dialog');
let db,slot,stamp,p,sid,tab='shots',dirty=false,error='',saving=null,timer,notifyTimer,submit,dialogDirty=false,busy=false,openFields=false;
// Only interface strings use tr(). Project and media fields are rendered verbatim.
let language=new URLSearchParams(location.search).get('lang')==='en'?'en':'zh';
const tr=(zh,en)=>language==='en'?en:zh;
const take=letter=>tr(letter+' 版','Take '+letter);
const errors=new Map([
  ["请输入 1–120 个镜头，每行一镜", "Enter 1–120 shots, one shot per line"],
  ["请填写有效交接文件名，不含路径、链接或占位文字", "Enter a valid handoff filename without a path, link, or placeholder text"],
  ["请填写实际模型和版本指令", "Enter the actual model and version prompt"],
  ["请写下这次决定的理由", "Write down the reason for this decision"],
  ["此素材仍被镜头或历史候选引用，不能删除", "This source is still referenced by a shot or historical candidate and cannot be deleted"],
  ["素材有关联指纹，请保留该修订", "This source has an associated fingerprint; keep this revision"],
  ["记录格式错误", "Invalid record format"],
  ["文本类型或长度无效", "Invalid text type or length"],
  ["备份版本不支持，请用原版本打开", "Unsupported backup version; open it with the original version"],
  ["ID 重复或无效", "Duplicate or invalid ID"],
  ["状态格式无效", "Invalid state format"],
  ["日期无效", "Invalid date"],
  ["修订号无效", "Invalid revision number"],
  ["缺少镜头", "No shots found"],
  ["素材组无效", "Invalid source group"],
  ["素材引用丢失或重复", "Missing or duplicate source reference"],
  ["镜头状态无效", "Invalid shot state"],
  ["候选归属错误", "Invalid candidate ownership"],
  ["候选的上版引用无效", "Invalid parent-version reference for candidate"],
  ["已锁定候选缺少有效结果、模型或指令", "Locked candidate is missing a valid result, model, or prompt"],
  ["历史修订号无效", "Invalid historical revision number"],
  ["记录缺少决定理由", "Record is missing a decision reason"],
  ["备份超过 4 MiB，请分拆项目", "Backup exceeds 4 MiB; split the project"],
  ["旧项目缺少节点、边或标题", "Legacy project is missing nodes, edges, or a title"],
  ["旧节点 ID 重复或无效", "Legacy node ID is duplicate or invalid"],
  ["旧候选 ID 重复或无效", "Legacy candidate ID is duplicate or invalid"],
  ["JSON 无效或文件不完整", "Invalid JSON or incomplete file"],
  ["媒体关联重复或对象不存在", "Duplicate media link or target does not exist"],
  ["媒体指纹或格式错误", "Invalid media fingerprint or format"],
  ["交接基线无效", "Invalid handoff baseline"],
  ["基线秒数错误", "Invalid baseline seconds"],
  ["基线重复或版本归属无效", "Duplicate baseline entry or invalid version ownership"],
  ["内容指纹不同。即使同名也不会覆盖原版，请创建新修订。", "Content fingerprints differ. Even with the same name, the original will not be overwritten; create a new revision."],
  ["需要安全的本机来源，请通过 127.0.0.1 打开", "A secure local origin is required; open it through 127.0.0.1"],
  ["文件损坏或此浏览器无法解码，请换用支持的原文件", "The file is corrupted or this browser cannot decode it; use a supported original file"],
  ["请选择非空且不超过 48 MiB 的文件", "Choose a non-empty file no larger than 48 MiB"],
  ["内容指纹不同。同名也不可替换，请为新内容创建修订。", "Content fingerprints differ. A same-name file cannot replace it; create a revision for the new content."],
  ["存储被其他窗口占用", "Storage is occupied by another window"],
  ["保存事务已中止", "The save transaction was aborted"],
  ["项目已在其他窗口修改或删除，请另存副本或重新载入", "The project was modified or deleted in another window; save a copy or reload it"],
  ["存档读回不一致", "The archive read-back does not match"],
  ["项目已变动，请重新载入", "The project has changed; reload it"],
  ["本地存储不可用", "Local storage unavailable"],
  ["浏览器拒绝写入，请检查可用空间", "Could not save. Check storage space."]
]);
function message(text){
  if(language!=='en')return text;
  const limit=/^列表无效或超过数量上限 (\d+)$/.exec(text);
  return limit?'Invalid list. Maximum items allowed '+limit[1]:errors.get(text)||text;
}
function header(){
  document.documentElement.lang=tr('zh-CN','en');
  document.title=tr('帧笺 · FrameLog','FrameLog · Shot tracker');
  $('language').textContent=tr('English','中文');
  $('language').lang=tr('en','zh-CN');
  $('language').setAttribute('aria-label',tr('Switch to English','切换到中文'));
  $('privacy').textContent=tr('本机预览 · 媒体不随交接发出 · 不连接生成服务',
    'Local previews only · Send media separately · No connection to generation services');
}
header();
$('app').querySelector('p').textContent=tr('正在打开本地项目…','Opening your local project…');
$('language').onclick=()=>{
  if(busy||dlg.open||!p)return;
  language=tr('en','zh');
  const url=new URL(location.href);
  url.searchParams.set('lang',language);
  // File URLs in some browsers cannot be updated with replaceState.
  try{history.replaceState(history.state,'',url)}catch{/* Keep working offline. */}
  header();
  render();
};

const shot=()=>p.shots.find(x=>x.id===sid);
const counts=x=>x.shots.reduce((n,s)=>n+s.versions.length,0);
const toast=t=>{clearTimeout(notifyTimer);$('toast').textContent=t;$('toast').classList.add('on');notifyTimer=setTimeout(()=>$('toast').classList.remove('on'),3000)};
function status() {
  if(!p)return;
  const msg=error?tr("未保存","Unsaved"):dirty||saving?tr("保存中…","Saving…"):remote?tr("有更新","Out of date"):tr("已存本机","Saved locally");
  $('saved').innerHTML=`<i class="dot ${error?'danger':dirty?'pending':''}"></i>${msg}<span>r${p.revision}</span>`;
  $('notice').innerHTML=error?`<div class="alert"><strong>${tr("当前改动尚未写入","Changes have not been saved")}</strong><span>${esc(message(error))}</span>${btn('retry',tr("重试","Retry"))}${btn('fork',tr("另存副本","Save a copy"))}${btn('emergency',tr("应急备份","Emergency backup"),'down')}${btn('reload',tr("重新载入","Reload"))}</div>`:
    remote?`<div class="alert">${tr("其他窗口已更新此项目，请载入最新记录或另存当前副本。","This project changed in another window. Load the latest version or save a copy.")}${btn('reload',tr("载入最新","Load latest"))}${btn('fork',tr("另存副本","Save a copy"))}</div>`:
    location.protocol==='file:'?`<div class="file-note">${tr("本地文件 · 项目按文件夹路径分组。移动或改名前请先备份 JSON。","Local file · Projects follow this folder path. Back up JSON before moving or renaming it.")} ${btn('earlier',tr("找回早期记录","Recover earlier saves"),'','link')}</div>`:'';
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
      if(!db)throw new Error(tr("本地存储不可用","Local storage unavailable"));
      const entry=await Shelf.write(db,slot,stamp,snap);
      stamp=entry.stamp;remote=false;broadcast();
      if(p.revision===snap.revision)dirty=false;
    }catch(e){error=e.message||tr("浏览器拒绝写入，请检查可用空间","Could not save. Check the available browser storage.")}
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
  if(!db)throw new Error(tr("本地存储不可用，请先下载应急备份","Local storage unavailable. Download an emergency backup first."));
  const r=await Shelf.write(db,F.id('local'),null,project);
  activate(r);
}
function download(name,text,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  toast(tr("已发起下载，请核对文件内容","Download started. Check the file contents."));
}
function backup(emergency=false) {
  const text=F.backup(p);
  download((emergency?'emergency-':'project-')+p.id.slice(-8)+'-'+slot.slice(-5)+'-r'+p.revision+'.json',text,'application/json');
}
function close(force=false) {
  if(!force&&dialogDirty&&!confirm(tr("放弃尚未确认的表单内容？","Discard unsaved form changes?")))return false;
  cleanPreview();dialogDirty=false;dlg.close();dlg.innerHTML='';submit=null;return true;
}
function modal(title,content,ok='',fn=null,wide=false) {
  cleanPreview();dialogDirty=false;submit=fn;
  dlg.className=wide?'wide':'';
  dlg.innerHTML=`<form><div class="dhead"><h2 id="dialogTitle">${esc(title)}</h2>${mini('close',tr("关闭","Close"),'close')}</div>
    <div class="dmain">${content}</div><p role="alert" class="formError"></p>
    ${ok?`<div class="dfoot">${btn('close',tr("取消","Cancel"))}<button type="submit" class="primary">${esc(ok)}</button></div>`:''}</form>`;
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
}
function problem(e) {
  if(dlg.open){dlg.querySelector('.formError').textContent=message(e.message);dlg.querySelector('.formError').scrollIntoView({block:'nearest'})}
  else toast(message(e.message));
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
  try {await navigator.clipboard.writeText(t);toast(tr("已复制","Copied"))}
  catch{modal(tr("复制未完成","Could not copy"),field(tr("浏览器未允许自动复制，请手动选取文本","Clipboard unavailable. Select and copy the text below."),`<textarea rows="7" readonly>${esc(t)}</textarea>`));dlg.querySelector('textarea').select()}
}
function update(fn) {
  const before=F.clone(p);
  try{fn();F.validate(p)}catch(e){p=before;throw e}
  changed();
}
function image(s,v,small=false) {
  const actual=v&&M.get(v.id);
  if(actual)return M.html(actual);
  if(v&&fingerprint(v.id))return `<span class="abstract missingArt">${tr("等待重连","Reconnect media")}</span>`;
  const i=p.shots.indexOf(s),j=s.versions.indexOf(v);
  if(p.example&&i<3&&j>=0&&j<2){
    const sample=v.file.match(/^0([123])([ab])\.mp4$/);
    if(sample)return `<img src="${sceneArt((Number(sample[1])-1)*2+Number(sample[2]==='b'))}" alt="${tr("合成分镜插画","Sample storyboard illustration")}">`;
  }
  return `<span class="abstract art${(i+j+3)%3}">${small?F.no(i):F.no(i)+' / '+F.label(s,v)}</span>`;
}
const tags=refs=>refs.map(k=>`<button type="button" class="ref" data-act="trace" data-key="${k}">${icon('asset')}${esc(F.getAsset(p,k).label||tr("未命名","Untitled"))}</button>`).join('')||`<span class="muted">${tr("尚未登记来源","No sources recorded")}</span>`;
function refPicker(item,scope) {
  return `<fieldset><legend>${tr("关联素材","Linked sources")}</legend>${p.assets.map(a=>`<label class="check"><input type="checkbox" data-ref="${a.id}" data-v="${scope}" ${item.refs.includes(a.id)?'checked':''}>${esc(a.label)} <small>${esc(a.source)}</small></label>`).join('')}${btn('assetNew',tr("登记素材","Register source"),'plus','link')}</fieldset>`;
}
function tools() {
  $('tools').innerHTML=`${btn('projects',tr("项目","Projects"),'folder','plain')}${btn('backup',tr("备份","Backup"),'down','plain')}${btn('import',tr("导入","Import"),'up','plain')}
    ${btn('deliver',tr("交接清单","Handoff"),'open','primary')}`;
  status();
}
function render() {
  tools();
  const adopted=p.shots.filter(F.selected).length;
  $('app').innerHTML=`<section class="heading"><div><div class="title"><h1>${esc(p.title||tr("未命名项目","Untitled project"))}</h1>
      ${mini('projectEdit',tr("编辑项目","Edit project"),'edit')}${p.example?chip(tr("示例项目","Sample project")):''}<span id="missingCount">${missingNotice()}</span></div>
      <div class="meta">${p.shots.length}${tr(" 镜头 "," shots ")}<i></i> ${counts(p)}${tr(" 个版本 "," versions ")}<i></i>${tr(" 已采用 "," Selected ")}${adopted}/${p.shots.length} <i></i> <span id="duration">${F.total(p)} / ${p.target}${tr(" 秒"," sec")}</span></div></div>
    <nav>${[['shots',tr("镜头台","Shots"),'shots'],['assets',tr("素材追溯","Sources"),'asset'],['history',tr("变更记录","History"),'time']].map(([key,t,ico])=>btn('tab',t,ico,key===tab?'active':'',key,`aria-pressed="${key===tab}"`)).join('')}</nav></section>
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
    <div class="bar"><h2>${tr("镜头序列","Shot list")}</h2>${mini('addShot',tr("添加镜头","Add shot"),'plus')}</div>
    <div id="rail">${p.shots.map((x,i)=>{
      const a=F.selected(x);
      return `<button type="button" class="shotRow ${x===s?'current':''}" data-act="shot" data-key="${x.id}" aria-pressed="${x===s}">
        <span class="thumb" data-picture="${a?.id||x.versions[0]?.id||''}">${image(x,a||x.versions[0],true)}</span><span class="shotInfo">
        <span class="num">${F.no(i)}　·　${x.seconds}s</span>
        <strong>${esc(x.title||tr("未命名镜头","Untitled shot"))}</strong></span>
        <span class="stat ${a?'on':''}">${a?icon('ok')+F.label(x,a):x.state==='redo'?tr("重做","Redo"):tr("待选","Unselected")}</span></button>`;
    }).join('')}</div>
    <div class="seq"><div class="bar"><span>${tr("时长分布","Duration")}</span><b>${F.total(p)}s</b></div><div class="ticks">${p.shots.map((x,i)=>`<button data-act="shot" data-key="${x.id}" aria-label="${tr("定位 ","Go to ")}${F.no(i)}" class="${s===x?'lit':''}" style="flex:${x.seconds||1}"></button>`).join('')}</div>
    <div class="bar">${btn('moveUp',tr("上移","Move up"),'left','link','',idx?'':'disabled')}${btn('moveDown',tr("下移","Move down"),'chev','link','',idx<p.shots.length-1?'':'disabled')}</div></div>
    <div class="sideActions">${btn('addShot',tr("添加镜头","Add shot"),'plus','dashed')}${btn('tasks',tr("待执行清单","Tasks"),'list','plain')}</div>
    <div class="startHere">${btn('quickNew',tr("新建项目","New project"),'plus','create')}${btn('guide',tr("使用指南","Guide"),'','link')}</div>
  </aside>
  <section class="stage"><div class="bar shotHead"><div><div class="title"><span class="code">${F.no(idx)}</span><h2>${esc(s.title||tr("未命名镜头","Untitled shot"))}</h2>
    <span class="muted">${s.seconds}${tr(" 秒"," sec")}</span></div>
    <p>${esc(s.objective||tr("展开镜头计划，填写画面目标与生成指令。","Open the shot plan and add the visual goal and generation prompt."))}</p></div>
    <div class="actions">${btn('editShot',openFields?tr("收起计划","Hide plan"):tr("镜头计划","Shot plan"),'edit','')}${btn('newVersion',tr("新增版本","Add take"),'plus','dark')}</div></div>
    ${versions.length>1?`<div class="jump"><span>${tr("快速切换","Quick switch")}</span>${versions.map((x,i)=>btn('jump',F.letter(i)+(x===v?tr(" · 已采用"," · Selected"):x.draft?tr(" · 编辑"," · Edit"):tr(" · 采用"," · Select")),'',x===v?'dark':'',x.id)).join('')}</div>`:''}
    ${openFields?shotEditor(s):''}
    ${s.legacy?`<p class="warn">${esc(s.legacy)}${tr("。原型记录仅供核对，请补充来源、指令并重新选择。",". This legacy record is for review. Add sources and prompts, then choose a take again.")}</p>`:''}
    <div class="cards">${versions.map((ver,i)=>versionCard(s,ver,i)).join('')||`<div class="blank"><h3>${tr("为这个镜头收集候选","Collect candidates for this shot")}</h3><p>${tr("手动记录模型、提示词和文件名，不上传媒体。","Record the model, prompt and filename manually. media is not uploaded.")}</p>${btn('newVersion',tr("建立 A 版","Create version A"),'plus','primary')}</div>`}</div>
    ${p.example&&p.shots.indexOf(s)===1?`<section class="cutEvidence" aria-label="S02 file and credit change"><div><small>${tr("原始示例　/　02a → 02b　/　S02","Example S02 · 02a → 02b")}</small><strong>${tr("替换文件","File replaced")}</strong><span><del>02a.mp4</del>　→　<b>02b.mp4</b></span><em>${tr("船入画完整，接下镜更顺","The boat is fully in frame, making the next cut smoother.")}</em></div><div><small>${tr("原始示例　/　片尾署名","Original credits")}</small><strong>${tr("选择 B 版后","After selecting version B")}</strong><span class="creditsDelta"><b>${tr("甲","A (甲)")}</b>${tr(" 保留　"," kept　")}<span>${tr("乙","B (乙)")}</span>${tr(" 移除　"," removed　")}<b>${tr("丙","C (丙)")}</b>${tr(" 新增"," added")}</span><em>${tr("确认后写入交接清单。丁仍在第三镜。","The handoff keeps D (丁) on shot 3.")}</em></div></section>`:''}
    <section class="decision"><div class="medal">${icon(v?'ok':'time')}</div>
    <div class="grow"><strong>${v?tr("当前采用 ","Selected · ")+take(F.label(s,v)):s.state==='redo'?tr("需要重做","Needs redo"):tr("等待选版","Awaiting selection")}</strong>
      <p>${esc(F.reason(p,s)||tr("核对候选结果和素材，填写采用理由。","Review the candidate and source, then add a reason for selecting it."))}</p></div>
    <div class="actions">${previous(s)?btn('undo',tr("回到 ","Return to ")+take(F.label(s,previous(s))),'back'):''}${v?btn('redo',tr("需重做","Needs redo"),'','plain'):''}</div></section>
    ${p.example?`<div class="guideLine"><span>${p.history.length===3?tr("试一试　选 S02 的 B 版，查看替换文件和署名变化。","Try it: select version B of S02 to inspect the file and credit changes."):tr("换版后打开交接清单，下载剪辑者可直接阅读的独立页面。","After changing a shot, open the handoff and download a standalone page for the editor.")}</span>${btn('guide',tr("查看指南","View guide"),'arrow','link')}</div>`:''}
  </section></div>`;
}
function shotEditor(s) {
  return `<section id="editor" class="editBox">
    <div class="fields">${field(tr("镜头名称","Take name"),inline('title',s.title))}${field(tr("时长（秒）","Duration (seconds)"),inline('seconds',s.seconds,'','number'))}
    ${field(tr("景别","Framing"),inline('framing',s.framing))}${field(tr("运镜","Camera motion"),inline('motion',s.motion))}</div>
    ${field(tr("画面目标","Visual goal"),area('objective',s.objective))}
    <div class="fields">${field(tr("音频提示","Audio prompt"),inline('audio',s.audio))}${field(tr("角色、场景与风格","Characters, scene and style"),inline('references',s.references,'','text',6000))}</div>
    ${field(tr("镜头指令草稿","Shot prompt draft"),area('prompt',s.prompt))}${field(tr("负向词","Negative prompt"),area('negative',s.negative))}
    ${refPicker(s,'')}<div class="bar"><small>${tr("草稿仅用于后续新建版本，已记录的快照不变。","Drafts are for future versions. recorded snapshots do not change.")}</small>${btn('copyPlan',tr("复制指令","Copy prompt"),'copy')}</div>
  </section>`;
}
function versionCard(s,v,i){
  const active=v===F.selected(s),l=F.letter(i);
  const title=`<span class="ver">${take(l)}</span>`;
  const edit=`<div class="draftFields">${v.legacy?`<p class="warn">${esc(v.legacy)}</p>`:''}
    ${field(tr("交接文件名（不含路径）","Handoff filename (no path)"),inline('file',v.file,v.id,'text',200))}
    ${field(tr("实际模型 / 来源工具","Actual model / source tool"),inline('model',v.model,v.id))}
    ${field(tr("版本指令","Version prompt"),area('prompt',v.prompt,v.id))}
    <details class="privateFields"><summary>${tr("负向词与私有引用","Negative prompt and private reference")}</summary>
    ${field(tr("负向词","Negative prompt"),area('negative',v.negative,v.id))}
    ${field(tr("私有引用 · 仅入备份，不填凭据","Private reference · backup only. never enter credentials"),area('priv',v.priv,v.id))}
    </details>${refPicker(v,v.id)}</div>`;
  return `<article class="card ${active?'adopted':''}" id="v-${v.id}">
    ${v.draft?`<div class="draftTop">${title}${tr(" 可编辑草稿 "," Editable draft ")}${mediaButton(v.id)}</div>${fingerprint(v.id)?`<div class="scene" data-picture="${v.id}">${image(s,v)}</div>`:""}`:`<div class="scene"><div class="picture" data-picture="${v.id}">${image(s,v)}</div>
      ${title}${mediaButton(v.id)}${active?`<span class="selected">${icon('ok')}${tr("已采用","Selected")}</span>`:''}</div>`}
    <div class="cardBody">${v.draft?edit:`<div class="bar"><h3>${esc(v.file)}</h3>${chip(v.model)}</div>
      <p class="words">${esc(v.prompt)}</p><div class="tags">${tags(v.refs)}</div>`}
    <div class="bar cardFoot"><div class="actions">${mini('copyVersion',tr("复制 ","Copy ")+l+tr(" 版指令"," version prompt"),'copy',v.id)}
      ${v.draft?btn('lock',tr("存为候选","Lock take"),'','link',v.id):btn('inspect',tr("详情","Details"),'','link',v.id)}</div>
      ${active?btn('clone',tr("修订为新版","Revise"),'edit','',v.id):btn('choose',tr("采用 ","Select ")+take(l),'arrow','primary',v.id)}</div></div>
  </article>`;
}
function credits(){
  const credits=[...F.lines(p).values()];
  return `<div class="credit"><h3>${tr("当前片尾署名","Current end credits")}</h3>${credits.map(a=>`<span class="creditLine">${esc(a.name||tr("未核对","Not checked"))} <small>${esc(a.source)} · ${a.shots.join(' / ')}</small></span>`).join('')||`<small>${tr("采用带有来源的版本后自动汇总","Credits appear after selecting a version with a source.")}</small>`}</div>`;
}
function sources() {
  return `<section class="panel"><div class="bar"><div><h2>${tr("素材与使用范围","Sources and usage")}</h2><p>${tr("点击版本定位镜头。深色为当前采用，浅色保留历史关联。","Select a version to locate its shot. Dark items are selected. light items are historical links.")}</p></div>${btn('assetNew',tr("登记素材","Register source"),'plus','primary')}</div>
    <div class="sourceRows">${p.assets.map((a,i)=>{
      const uses=F.uses(p,a.id),active=uses.filter(v=>v.active);
      return `<div class="sourceRow" id="r-${a.id}">
        <div><small>R${i}　${a.reviewed?tr("已核对","Reviewed"):tr("待核对","Needs review")}</small><h3>${esc(a.label)}</h3><p>${esc(a.source)}${tr("　·　署名 ","　· Credit ")}${esc(a.credit||tr("待补充","To be added"))}</p>
          ${a.id!==a.group?`<small>${tr("独立修订 · 不回写旧引用","Independent revision · does not rewrite old references")}</small>`:''}</div>
        <div class="refs"><small>${tr("关联 ","Linked ")}${uses.length}${tr(" 版　→　当前采用 "," → Selected ")}${active.length}${tr(" 镜"," shots")}</small>
          <div class="tags">${uses.map(x=>btn('locate',x.caption,'',x.active?'dark':'',x.versionId)).join('')}</div></div>
        <div class="actions">${mediaButton(a.id)}${btn('review',a.reviewed?tr("标为待核","Mark for review"):tr("确认核对","Confirm review"),'','',a.id)}${btn('assetEdit',tr("详情与修订","Details and revision"),'','',a.id)}</div>
      </div>`;
    }).join('')||`<div class="blank">${tr("还没有素材。用来源标签和署名登记自制内容或外部参考。","No sources yet. Register original content or external references with a source label and credit.")}</div>`}</div>${credits()}</section>`;
}
function historyView(){
  return `<section class="panel"><div class="bar"><div><h2>${tr("选版与重做","Selections and rework")}</h2><p>${tr("每次决定保留当时的理由和署名变化。顺序调整后按当前镜号显示。","Each decision keeps its reason and credit changes. After reordering, entries use the current shot number.")}</p></div>${chip(p.history.length+tr(" 条"," entries"))}</div>
    ${[...p.history].reverse().map(e=>{
      const s=p.shots.find(s=>s.id===e.shotId),find=id=>s.versions.find(v=>v.id===id),before=find(e.from),after=find(e.to);
      return `<div class="historyRow"><span class="code">${F.no(p.shots.indexOf(s))}</span><div class="grow">
      <strong>${esc(before?.file||tr("未选","Not selected"))}　→　${esc(after?.file||tr("重做","Redo"))}</strong>
      <p>${esc(e.reason)}</p>${delta(e)}<small>r${e.revision} · ${ts(e.at)}</small></div>${btn('shot',tr("查看镜头","View shot"),'arrow','link',s.id)}</div>`;
    }).join('')||`<div class="blank">${tr("还没有采用记录。","No selection records yet.")}</div>`}</section>`;
}
function previous(s){
  const e=[...p.history].reverse().find(e=>e.shotId===s.id&&e.to&&e.to!==s.selectedVersionId);
  return s.versions.find(v=>v.id===e?.to);
}
const delta=x=>`<div class="delta">${x.add.length?`<span>${tr("＋ 新增署名 ","+ Added credit ")}`+esc(x.add.join('、'))+'</span>':''}${x.remove.length?`<span class="red">${tr("− 移除署名 ","− Removed credit ")}`+esc(x.remove.join('、'))+'</span>':''}${!x.add.length&&!x.remove.length?tr("署名不变","Credits unchanged"):''}</div>`;
function decision(v){
  const s=shot(),cur=F.selected(s),diff=F.difference(p,s,v);
  if(v) {
    F.need(F.usable(v),tr("请先填写有效交接文件名，不含路径或链接","Enter a filename without paths or URLs."));
    F.need(F.present(v.prompt)&&F.present(v.model),tr("请补版本指令和实际模型","Add the prompt and model for this take."));
  }
  modal(v?tr("采用 ","Select ")+take(F.label(s,v)):tr("标记为需重做","Mark for rework"),
    `<p>${F.no(p.shots.indexOf(s))}　${esc(s.title)}</p><div class="compare">${esc(cur?.file||tr("未选","Not selected"))} ${icon('arrow')} <b>${esc(v?.file||tr("取消采用","Cancel selection"))}</b></div>${delta(diff)}
      <p>${v?tr("其他候选与素材快照将保留。确认后此版本锁定，修订将产生新版本。","Other candidates and source snapshots remain. After confirmation this version is locked. revisions create a new version."):tr("保留所有候选和历史理由，重新采用后可交接。","All candidates and reasons remain. select again before handoff.")}</p>`+
      formText(v?tr("采用理由","Selection reason"):tr("重做原因","Rework reason"),'reason'),v?tr("确认采用","Confirm selection"):tr("确认重做","Confirm rework"),data=>{
        update(()=>F.choose(p,shot(),v?.id||null,data.get('reason')));
        toast(v?tr("已更新采用版本与署名","Selected version and credits updated"):tr("已移入待执行清单","Moved to pending tasks"));
      });
  dlg.querySelector('textarea').focus({preventScroll:true});
}
function assetModal(a) {
  const active=a?F.uses(p,a.id).filter(x=>x.active):[];
  modal(a?tr("查看与修订素材","View and revise source"):tr("登记素材","Register source"),`<p>${a?tr("另建一条修订。原来的候选保持不变，需在新版中主动改绑素材。","Create a separate revision. Existing candidates stay unchanged. bind the source again in the new version."):tr("仅保存文字，不上传文件。自制内容可以标注“自制，无需署名”。","Text only. no files are uploaded. Original content may be marked “original, no credit required.”")}</p>`+
    formInput(tr("素材名称","Source name"),'label',a?.label)+formInput(tr("公开来源标签","Public source label"),'source',a?.source,300)+formInput(tr("署名行 / 免署名说明","Credit line / no-credit note"),'credit',a?.credit,300)+
    formText(tr("私有引用（选填，仅随 JSON 保存，勿填凭据）","Private reference (optional. JSON backup only, never enter credentials)"),'priv',a?.priv,false)+
    `<label class="check"><input type="checkbox" name="reviewed">${tr("我已核对来源、使用范围和署名","I checked the source, usage scope and credit")}</label>${a?`<div class="bar"><small>${tr("关联　","Linked　")}${F.uses(p,a.id).map(x=>x.caption).join('、')||tr("无","None")}<br>${tr("当前采用　","Selected in　")}${active.map(x=>x.caption).join('、')||tr("无","None")}</small>${btn('deleteAsset',tr("删除此项","Delete source"),'','plain red',a.id)}</div>`:''}`,
    a?tr("保存为新修订","Save as new revision"):tr("保存素材","Save source"),data=>{
      const fresh=F.asset(data.get('label').trim(),data.get('source').trim(),data.get('credit').trim(),data.has('reviewed'),data.get('priv'));
      F.need(fresh.label&&fresh.source&&fresh.credit,tr("名称、来源和署名不能只含空格","Name, source and credit cannot contain only spaces"));
      if(a)fresh.group=a.group;
      update(()=>p.assets.push(fresh));
    });
}
function editProject(create) {
  modal(create?tr("按行建立项目","Create project by lines"):tr("编辑项目","Edit project"),
    (create?`<p>${tr("每行写一个镜头名，自动分配时长。每镜预留两张可编辑的候选卡。","Enter one shot name per line. duration is assigned automatically. Each shot gets two editable candidate cards.")}</p>`:'')+
    formInput(tr("项目名","Project name"),'title',create?'':p.title)+
    (create?formText(tr("镜头名 · 每行一镜，按顺序分配时长","Shot names · one per line, duration assigned in order"),'titles'):formText(tr("项目简述","Project summary"),'brief',p.brief,false))+
    field(tr("目标时长（整秒）","Target duration (whole seconds)"),`<input name="target" type="number" min="1" max="86400" value="${create?12:p.target}" required>`)+
    (create?`<div class="estimate" id="estimate">${tr("等待输入镜头","Waiting for shot names")}</div><label class="check"><input type="checkbox" name="selfmade">${tr("全部使用自制素材，无需署名。为每镜预填此来源。","Use original material for every shot. no credit required. Pre-fill this source for each shot.")}</label>`:'')+
    `<small>${tr("现有项目和版本保留。可在「项目」中切换副本。","Existing projects and versions remain. Switch copies from “Projects”.")}</small>`,create?tr("建立项目","Create project"):tr("保存设置","Save settings"),async data=>{
      const title=data.get('title').trim(),total=Number(data.get('target'));
      F.need(title,tr("请输入项目名","Enter a project name"));
      if(create){
        const names=data.get('titles').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        F.need(names.every(s=>s.length<=150),tr("每个镜名最多 150 字","Each shot name can contain at most 150 characters"));
        const fresh=F.project(title,names,total);
        if(data.has('selfmade')){
          const own=F.asset(tr("自制素材","Original material"),tr("本人制作","Made by me"),tr("自制，无需署名","Original, no credit required"),true);
          fresh.assets.push(own);fresh.shots.forEach(s=>s.refs.push(own.id));
        }
        for(const s of fresh.shots)s.versions.push(F.draft(s),F.draft(s));
        await newCopy(fresh);
      }else update(()=>Object.assign(p,{title,target:total,brief:data.get('brief')}));
    });
  if(create){
    const titles=dlg.querySelector('[name=titles]'),target=dlg.querySelector('[name=target]');
    titles.placeholder=tr("江面\n桥面\n靠岸","River\nBridge\nShore");
    const estimate=()=>{
      const lines=titles.value.split(/\r?\n/).filter(t=>t.trim()),sec=Number(target.value);
      $('estimate').textContent=lines.length&&Number.isInteger(sec)&&sec>=lines.length?
        lines.length+tr(" 镜 · "," shots · ")+lines.map((_,i)=>(Math.floor(sec/lines.length)+(i<sec%lines.length?1:0))+'s').join(' / '):tr("每镜至少分配 1 秒","Assign at least 1 second per shot");
    };
    titles.oninput=target.oninput=estimate;
  }
}
let slots=[];
async function projects() {
  F.need(await flush(),tr("请先另存副本或恢复保存，避免丢失当前改动","Save a copy or restore saving before leaving this project."));
  slots=(await Shelf.list(db)).items.reverse();
  modal(tr("本机项目","Local projects"),`<div class="actions">${btn('new',tr("按行新建","New project"),'plus','primary')}${btn('demo',tr("打开示例副本","Open sample copy"),'shots')}${btn('practice',tr("六镜练习","Six-shot practice"),'list')}${btn('fork',tr("复制当前项目","Copy current project"),'copy')}${btn('import',tr("导入备份","Import backup"),'up')}</div>
    <p>${tr("每份项目独立保存。清除站点数据会丢失全部本机记录，请定期下载私用 JSON。","Each project is saved independently. Clearing site data loses all local records. download private JSON backups regularly.")}</p>
    ${slots.map(r=>{
      const x=r.current;
      return `<div class="slot"><div class="grow"><strong>${esc(x?.title||tr("未命名","Untitled"))} ${r.slot===slot?tr("· 当前","· Current"):''}</strong>
        <p>r${esc(x?.revision)} · ${esc(r.slot.slice(-6))} · ${ts(x?.updatedAt)}</p></div>
        <div class="actions">${r.previous?btn('recover',tr("上一快照","Previous snapshot"),'','',r.slot):''}${r.slot===slot?'':btn('switch',tr("打开","Open"),'','dark',r.slot)}
        ${btn('deleteSlot',tr("删除","Delete"),'','link red',r.slot)}</div></div>`;
    }).join('')}`,'',null,true);
}
function reviewEarlier(){
  if(location.protocol!=='file:')return;
  const title=tr("早期本地文件存档","Earlier local saves");
  modal(title,`<p>${tr("这个浏览器早期的共享列表可能含有其他文件夹的项目。只在自己的设备上查看。这里只能下载私用备份，不会迁移或删除旧项目。","The earlier list may include projects from other folders in this browser. Review it only on your own device. You can download private backups here. No projects will be moved or deleted.")}</p>`,
    tr("查看早期列表","Review earlier saves"),async()=>{
      const rows=await Shelf.earlier();
      const copies=[];
      const html=rows.flatMap(row=>['current','previous'].map(kind=>{
        const project=row?.[kind];
        if(!project)return '';
        try{F.validate(project)}catch{
          return `<p class="warn">${tr("一份存档无法读取，请用原版本核对。","A save could not be read. Check it in the original version.")}</p>`;
        }
        const label=kind==='current'?tr("当前记录","Last save"):tr("上一快照","Previous snapshot");
        const key=String(copies.push(project)-1);
        return `<div class="slot"><div class="grow"><strong>${esc(project.title||tr("未命名","Untitled"))}</strong>
          <p>${label} · r${esc(project.revision)} · ${ts(project.updatedAt)}</p></div>
          ${btn('earlierBackup',tr("下载私用 JSON","Download private JSON"),'down','',key)}</div>`;
      })).join('');
      const help=html?tr("JSON 包含草稿和私有引用，仅供本人使用。下载后关闭此窗口，从顶部导入，再重连媒体。","Keep JSON private. It includes drafts and private references. After downloading, close this dialog, use Import in the toolbar and reconnect your media."):
        tr("在这个浏览器里没有找到早期存档。","No earlier saves found in this browser.");
      modal(title,`<p>${help}</p>`+html,'',null,true);
      for(const button of dlg.querySelectorAll('[data-act="earlierBackup"]')){
        const item=copies[Number(button.dataset.key)];
        button.onclick=()=>{
          download('earlier-'+item.id.slice(-8)+'-r'+item.revision+'.json',F.backup(item),'application/json');
        };
      }
      dlg.querySelector('button').focus();
      return false;
    });
}
function previewImport(x,old=false,recovery=false) {
  F.validate(x);
  modal(recovery?tr("恢复上一快照","Recover previous snapshot"):tr("导入预览","Import preview"),`<h3>${esc(x.title)}</h3>
    <p>${x.shots.length}${tr(" 镜 · "," shots · ")}${counts(x)}${tr(" 版 · "," versions · ")}${x.assets.length}${tr(" 条素材 · "," sources · ")}${x.shots.filter(F.selected).length}${tr(" 镜已采用"," shots selected")}</p>
    <p>${tr("当前项目「","Current project “")}${esc(p.title)}」r${p.revision}${tr(" 将保留。新副本保留项目标识，使用独立的本机存档。"," will remain. The new copy keeps its project identity in a separate local archive.")}</p>
    ${x.links?.length?`<p class="warn">${tr("含 ","Contains ")}${x.links.length}${tr(" 条媒体指纹，导入后请重连本机文件。不会从其他项目复制媒体。"," media fingerprints. Reconnect local files after import. media is not copied from another project.")}</p>`:''}
    ${old?`<p class="warn">${tr("识别为旧原型。仅迁移镜头与候选文本。旧理由、指针和冲突标记留作核对，全部待重新选择。请保留原文件，补齐实际指令、来源和署名。","Legacy format. Only shots and candidate text will be imported. Check the old reasons, links and conflicts, then select each take again. Keep the original and add prompts, sources and credits.")}</p>`:''}
    <div class="previewList">${x.shots.map((s,i)=>`<p>${F.no(i)} · ${esc(s.title)}　${esc(F.selected(s)?.file||tr("待选","Unselected"))}</p>`).join('')}</div>`,
    tr("保存为独立副本","Save as independent copy"),async()=>{F.need(await flush(),tr("请先处理当前未保存的改动","Handle unsaved changes first"));await newCopy(x);toast(tr("已作为独立项目打开","Opened as an independent project"))});
}
$('importFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    F.need(file.size<=F.MAX_BYTES,tr("文件超过 4 MiB","File exceeds 4 MiB"));
    const {p:x,old}=F.parse(await file.text());previewImport(x,old);
  }catch(err){modal(tr("没有导入","Import failed"),`<p class="warn">${esc(message(err.message))}</p><p>${tr("当前项目未变。请检查文件或改用另一份备份。","The current project is unchanged. Check the file or use another backup.")}</p>`)}
};
// A file attachment is a separate, atomic save. Never copy bytes into JSON.
const M=LocalMedia;
let pending=null,probeId=0,readerURL='',remote=false;
let updates;
async function connect(){
  db=await Shelf.open();
  if(typeof BroadcastChannel==='undefined')return;
  const local=location.protocol==='file:';
  updates=new BroadcastChannel(local?db.name:'framelog-v2-local');
  updates.onmessage=e=>{
    if(e.data.slot!==slot||e.data.stamp===stamp||!db||!p)return;
    checkLatest().catch(()=>{});
  };
}
const broadcast=()=>updates?.postMessage({slot,stamp});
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
  return btn('media',current?(current.stored?tr("本机预览","Local preview"):tr("本窗预览","This-window preview")):link?tr("缺失 · 重连","Missing · reconnect"):tr("关联媒体","Link media"),current?'play':'clip','mediaBtn '+(current?'isLocal':link?'lost':''),key);
}
function refreshMedia(key){
  const current=M.get(key);if(!current)return;
  document.querySelectorAll('[data-picture="'+key+'"]').forEach(node=>node.innerHTML=M.html(current));
  document.querySelectorAll('[data-act="media"][data-key="'+key+'"]').forEach(node=>node.outerHTML=mediaButton(key));
  if($('missingCount'))$('missingCount').innerHTML=missingNotice();
}
function missingNotice(){
  const items=(p.links||[]).filter(x=>!M.get(x.target));
  return items.length?btn('missing',items.length+tr(" 份媒体待重连"," media items need reconnection"),'clip','missing'):'';
}
function missingPanel(){
  const pending=(p.links||[]).filter(x=>!M.get(x.target));
  modal(tr("本机媒体待重连","Local media needs reconnection"),`<p>${tr("备份只带内容指纹。可选择改名后的同一份文件，文件名相同也需校验内容。其他窗口中的临时预览不共享。","Backups contain content fingerprints only. Choose the same file under a new name. matching names still require content verification. Temporary previews are not shared between windows.")}</p>
    ${pending.map(x=>`<div class="slot"><div class="grow">${esc(targetName(x.target))}<p>SHA-256 · ${x.hash.slice(0,12)}…</p></div>${mediaButton(x.target)}</div>`).join('')}`);
}
function targetName(key){
  const source=F.getAsset(p,key);
  if(source)return tr("素材 · ","Source · ")+source.label;
  const s=p.shots.find(x=>x.versions.some(y=>y.id===key)),v=s.versions.find(x=>x.id===key);
  return F.no(p.shots.indexOf(s))+' · '+F.label(s,v)+tr(" 版　"," take　")+(v.file||tr("未填交接名","no handoff filename"));
}
function viewOf(v){
  return `<div class="localStage">${M.html(v,true)}</div><small>${v.width} × ${v.height}${v.duration?'　·　'+v.duration.toFixed(2)+tr(" 秒"," sec"):''}</small>`;
}
async function attach(key,release=false){
  F.need(await flush(),tr("请先保存当前编辑或另存副本","Save the current edit or save a copy first"));
  F.need(!remote,tr("其他窗口有更新，请先重新载入或另存副本","Another window has updates. reload or save a copy first"));
  const next=F.clone(p),candidate=pending;
  let stored=false;
  if(!release){
    F.need(candidate,tr("请选择并等待校验通过","Choose a file and wait for validation to pass"));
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
  broadcast();toast(release?tr("已释放本机副本，保留内容指纹","Local copy released. content fingerprint kept"):stored?tr("已关联并存入此设备","Linked and saved on this device"):tr("已核对内容，仅在本窗口预览","Content verified. preview is available in this window only"));
}
function mediaDialog(key){
  const current=M.get(key),link=fingerprint(key);
  const ver=p.shots.flatMap(s=>s.versions).find(v=>v.id===key);
  modal(tr("本机媒体 · ","Local media · ")+targetName(key),`
    <div id="localResult">${current?viewOf(current):''}${link?`<p>${current?(current.stored?tr("已在本机保留副本","Copy kept on this device"):tr("仅此窗口可用","Available in this window only")):tr("媒体缺失，请重新选择原文件","Media is missing. choose the original file again")}　·　SHA-256　${link.hash.slice(0,16)}…</p>`:''}</div>
    <label class="picker">${icon('clip')}${link?tr("重连同一文件","Reconnect the same file"):tr("选择本机文件","Choose a local file")}<input type="file" id="localPicker" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"></label>
    <small>${tr("PNG / JPEG / WebP / MP4 / WebM / MOV · 最多 48 MiB，播放取决于浏览器。只核对内容，不按文件名匹配。不同内容请创建新修订。","PNG / JPEG / WebP / MP4 / WebM / MOV · up to 48 MiB. playback depends on the browser. Content is verified, not filenames. Create a new revision for different content.")}</small>
    <div id="probe" role="status"></div>
    <label class="check"><input id="cacheFile" type="checkbox" ${current?.stored?'checked':''}>${tr("在此浏览器保留媒体副本，便于重开和同源窗口预览","Keep a media copy in this browser for reopening and same-origin previews")}</label>
    <small>${tr("默认仅本窗口有效。备份只记录指纹与大小、类型。交接页不含媒体、指纹或本机路径。","By default this works only in this window. Backups record only the fingerprint, size, and type. Handoffs contain no media, fingerprint, or local path.")}</small>
    ${current?btn('release',tr("释放预览与本机副本（保留指纹）","Release preview and local copy (keep fingerprint)"),'','link red',key):''}`,
    tr("确认关联","Confirm link"),async()=>attach(key),true);
  const input=$('localPicker'),ok=dlg.querySelector('[type=submit]');
  ok.disabled=true;
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    $('probe').className='';const ticket=++probeId;
    if(pending)URL.revokeObjectURL(pending.view.url);
    pending=null;ok.disabled=true;dialogDirty=true;
    $('probe').textContent=tr("正在校验内容与解码…","Validating content and decoding…");
    try{
      const result=await M.prepare(file,link);
      if(ticket!==probeId){URL.revokeObjectURL(result.view.url);return}
      pending={...result,name:file.name};
      const aliases=p.shots.flatMap(s=>s.versions).filter(v=>v.id!==key&&v.file.trim().normalize().toLowerCase()===file.name.normalize().toLowerCase());
      $('localResult').innerHTML=viewOf(result.view);
      $('probe').innerHTML=`<strong>${link?tr("原件指纹匹配","Original fingerprint matches"):tr("文件可预览","File can be previewed")} · ${esc(file.name)}</strong>
        <p>${(file.size/1024).toFixed(1)} KiB　·　SHA-256　${result.fingerprint.hash.slice(0,16)}…</p>
        ${aliases.length?`<p class="warn">${tr("另有版本使用相同文件名。请核对内容，并为不同采用文件填写不同交接名。","Another version uses the same filename. Verify its contents and use a distinct handoff filename for a different selected file.")}</p>`:''}
        ${ver&&ver.file&&ver.file!==file.name?`<p>${tr("交接仍使用「","Handoff still uses “")}${esc(ver.file)}${tr("」，交付时请同步媒体别名。","”. sync the media alias when delivering.")}</p>`:''}
        ${ver?.draft&&!ver.file.trim()&&file.name.length<=200&&F.usable({file:file.name})?`<label class="check"><input id="useName" type="checkbox">${tr("将本机文件名填入公开交接名","Use this local filename as the public handoff name")}</label>`:''}`;
      ok.disabled=false;
    }catch(e){if(ticket===probeId){$('probe').textContent=message(e.message);$('probe').className='red'}}
  };
}


function creditPanel(check) {
  const {packet,scope}=check,groups=F.creditGroups(packet);
  const titles={
    added:tr('新增','Added'),removed:tr('移除','Removed'),
    retained:tr('仍需保留','Still needed'),current:tr('当前署名','Current credits')
  };
  const explanation={
    pinned:tr('与基线 r'+p.anchor?.revision+' 对比，镜号按当前顺序。','Compared with baseline r'+p.anchor?.revision+' using today’s shot numbers.'),
    current:tr('未设交接基线。JSON 仅含当前署名。收到交接后先设基线，再换版。','No saved baseline. JSON covers the current cut only. Save a baseline before changing takes.'),
    partial:tr('镜头集合已变。JSON 只核对当前署名，不计算差异。','The shot list changed. JSON covers the current cut only, without a comparison.'),
    unavailable:tr('旧版有待核对或不宜分享的来源。JSON 仅含当前署名。','An earlier source needs review or is private. JSON covers the current cut only.')
  }[scope];
  const lists=Object.entries(groups).map(([key,rows])=>`<details data-credits="${key}">
    <summary>${titles[key]} <strong>${rows.length}</strong></summary>
    ${rows.length?`<ul>${rows.map(row=>`<li><b>${esc(row.credit)}</b> · ${esc(row.source)}<small>${esc(row.shots.join(" / "))}</small></li>`).join('')}</ul>`:tr('无','None')}
  </details>`).join('');
  return `<section class="creditPanel">
    <strong>Cut Credits</strong> · ${esc(explanation)}
    <div class="creditGroups">${lists}</div>
    <div class="creditExport"><small>${tr("包含来源与署名原文。镜头、文件和素材使用代号，不含指令。仅用于复核，不能恢复项目。","Includes actual sources and credit text. Shot, file and asset labels are aliases. No prompts. For checking only, not a backup.")}</small>
    ${btn("cutCredits",tr("下载署名核对 JSON","Save credit check JSON"),"down")}</div>
  </section>`;
}

let delivery;
function deliver(){
  modal(tr("剪辑交接","Editor handoff"),`<div class="bar"><strong>${esc(p.title)} · r${p.revision}</strong>${chip(tr("仅采用项","Selected takes only"))}</div>
    <label class="field"><span>${tr("只读 HTML 语言 / HTML language","HTML handoff language")}</span><select id="handoffLanguage"><option value="zh">中文</option><option value="en">English</option></select></label>
    <label class="check"><input type="checkbox" id="sendPrompt">${tr("附上采用版指令和负向词（默认隐藏）","Include selected prompts and negative prompts (hidden by default)")}</label>
    <div id="delivery"></div>`,'',null,true);
  dlg.classList.add('shipping');
  $('handoffLanguage').value=language;
  const preview=()=>{
    if(readerURL)URL.revokeObjectURL(readerURL);
    const include=$('sendPrompt').checked,alerts=F.issues(p,include,language);delivery=null;
    if(alerts.length){
      $('delivery').innerHTML=`<h3>${tr("还有 ","Review ")}${alerts.length}${tr(" 项待处理"," items need attention")}</h3><ul class="warn">${alerts.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul>
       <p>${tr("不完整的项目仍可备份。核对清单后再交给剪辑。","Incomplete projects can still be backed up. Review the checklist before handing it to the editor.")}</p>${btn('backup',tr("下载私用备份","Download private backup"),'down')}`;
      return;
    }
    delivery=F.handoff(p,include);
    delivery.check=F.cutCredits(p);
    delivery.html=renderReader(delivery.info,sceneArt,$('handoffLanguage').value);
    readerURL=URL.createObjectURL(new Blob([delivery.html],{type:'text/html;charset=utf-8'}));
    $('delivery').innerHTML=`<div class="actions exports">${btn('html',tr("下载只读交接页","Download read-only handoff"),'down','primary')}${btn('csv',tr("下载 CSV","Download CSV"),'down')}${btn('md',tr("下载 Markdown","Download Markdown"),'down')}${btn('copyDelivery',tr("复制交接","Copy handoff"),'copy')}</div>
      <p class="sendNote">${tr("独立 HTML，可离线打开。请另行传递媒体。","Offline HTML. Send media separately. ")}${p.links?.some(x=>!M.get(x.target))?tr("仍有本机媒体未重连，请核对交接文件。","Some local media is still disconnected. review the handoff."):''}</p>
      ${creditPanel(delivery.check)}
      <iframe title="${tr("只读交接页预览","Read-only handoff preview")}" sandbox="" src="${readerURL}"></iframe>
      <div class="bar compareFooter"><small>${esc(tr(delivery.info.comparison,p.anchor?'Compared with baseline r'+p.anchor.revision:'Compared with each shot’s previous selection'))}${tr("。对方收到本次清单后，可记录下次对照起点。",". Save a baseline after the editor receives this handoff.")}</small>${btn('pin',tr("设为下次交接基线","Save baseline"),'ok')}</div>`;
  };
  $('sendPrompt').onchange=preview;
  $('handoffLanguage').onchange=preview;
  preview();
}
function tasks(){
  const pending=p.shots.map((s,i)=>F.selected(s)?'':[F.no(i)+' '+s.title+' · '+s.seconds+tr(" 秒"," sec"),s.prompt||tr("待补镜头指令","Shot prompt needed"),s.negative?tr("负向词　","Negative prompt  ")+s.negative:'',s.state==='redo'?F.reason(p,s):''].filter(Boolean).join('\n')).filter(Boolean);
  modal(tr("待执行清单","Tasks"),`<p>${tr("仅列出未选与需重做的镜头。指令来自当前镜头草稿，供本人使用。","Only unselected shots and shots marked for rework are listed. Prompts come from the current shot plan.")}</p><pre id="taskText">${esc(pending.join('\n\n')||tr("全部镜头均已选版","Every shot has a selected take"))}</pre>${pending.length?btn('copyTasks',tr("复制清单","Copy list"),'copy'):''}`);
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
    if(el.checked&&item.refs.length>=100){el.checked=false;toast(tr("最多关联 100 条素材","Up to 100 sources can be linked"));return}
    item.refs=el.checked?[...item.refs,el.dataset.ref]:item.refs.filter(k=>k!==el.dataset.ref);
  } else if(el.dataset.field){
    const name=el.dataset.field;
    if(name==='seconds'){
      item.seconds=Math.min(86400,Math.max(0,Math.trunc(Number(el.value))));
      if(el.value&&Number(el.value)!==item.seconds)el.value=item.seconds;
      $('duration').textContent=F.total(p)+' / '+p.target+tr(" 秒"," sec");
    }else item[name]=el.value;
  }else return;
  // Leave space for a save marker so an emergency backup remains exportable.
  if(new TextEncoder().encode(JSON.stringify(p)).length>F.MAX_BYTES-64) {
    if(el.dataset.ref){item.refs=oldValue;el.checked=!el.checked}
    else {item[el.dataset.field]=oldValue;el.value=oldValue}
    toast(tr("已达容量上限，此次输入未写入。请先导出备份并拆分项目。","Capacity reached. this input was not saved. Export a backup and split the project first."));return;
  }
  changed();
});
$('app').addEventListener('change',e=>{
  if(['seconds','title','objective'].includes(e.target.dataset.field)){
    const s=shot(),i=p.shots.indexOf(s);
    document.querySelector('.shotRow.current strong').textContent=s.title||tr("未命名镜头","Untitled shot");
    document.querySelector('.shotRow.current .num').textContent=F.no(i)+'　·　'+s.seconds+'s';
    document.querySelector('.shotHead h2').textContent=s.title||tr("未命名镜头","Untitled shot");
    document.querySelector('.shotHead .muted').textContent=s.seconds+tr(" 秒"," sec");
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
      case 'quickNew':F.need(await flush(),tr("请先处理未保存的项目","Handle unsaved project changes first"));editProject(true);break;
      case 'guide':modal(tr("第一次使用","Quick guide"),`<div class="help"><h3>${tr("01　先试一次换版","01　Try a different take")}</h3><p>${tr("示例里的封面是合成分镜插画。选择第二镜的 B 版，写下理由，查看片尾增删。桌面按 Alt / Option + 左右键切镜，按 Alt / Option + 1–9 快速定位候选或打开采用确认。","The example uses synthetic storyboards. Select version B of the second take, write a reason, and inspect credit changes. On desktop, use Alt / Option + arrow keys to switch takes and Alt / Option + 1–9 to locate candidates or open selection confirmation.")}</p>
        <h3>${tr("02　建自己的项目","02　Start a project")}</h3><p>${tr("每行一镜，登记来源，录入候选与实际指令。关联本机图片或视频即可核对画面。","Use one shot per line, register sources, and enter candidates with their actual prompts. Link local images or videos to verify the picture.")}</p>
        <h3>${tr("03　分别保存与交接","03　Backup and handoff")}</h3><p>${tr("JSON 留给自己。把只读网页与媒体另外交给剪辑，确认对方收到后设为下次对照基线。","Keep JSON private. Give the read-only page and media to the editor separately, then record the handoff as the next comparison baseline.")}</p></div>${btn('quickNew',tr("新建自己的项目","Create your own project"),'plus','primary')}`);break;
      case 'jump':if(v.draft||v===F.selected(s))focusBlock('v-'+key);else decision(v);break;
      case 'media':mediaDialog(key);break;
      case 'release':
        if(confirm(tr("释放此版的预览和浏览器副本？保留内容指纹，可随时重连。","Release this version preview and browser copy? Keep the content fingerprint so it can be reconnected later."))){
          await attach(key,true);close(true);render();
        }break;
      case 'missing':missingPanel();break;
      case 'projects':await projects();break;
      case 'earlier':reviewEarlier();break;
      case 'new':editProject(true);break;
      case 'demo':await newCopy(F.demo(language));close(true);break;
      case 'practice':await newCopy(F.practice(language));close(true);break;
      case 'fork':{
        if(saving)await saving;
        if(!db)await connect();
        const copy=F.clone(p);
        copy.title=(copy.title.slice(0,142)+tr(" · 副本"," · Copy"));
        copy.revision++;copy.updatedAt=F.now();
        await newCopy(copy);close(true);toast(tr("已另存，原存档保留","Saved as a copy. the original archive remains"));break;
      }
      case 'switch':
        F.validate(record.current);await Shelf.activate(db,key);
        activate(record);close(true);break;
      case 'recover':previewImport(record.previous,false,true);break;
      case 'deleteSlot':
        if(!confirm(tr("将删除此本机项目及其上一快照。请先备份。确认删除「","This will delete this local project and its previous snapshot. Back up first. Confirm deleting “")+record.current.title+'」？'))break;
        await Shelf.erase(db,key,record.stamp);
        updates?.postMessage({slot:key,stamp:null});
        close(true);
        if(key===slot){M.reset();await start()}
        else await projects();
        break;
      case 'retry':
        if(!db)await connect();
        error='';dirty=true;await flush();break;
      case 'reload':
        F.need(db,tr("暂时无法打开本机存储，请先保留应急备份","Local storage is temporarily unavailable. keep an emergency backup first"));
        if(confirm(tr("未保存内容将被放弃，请先下载应急备份。重新载入本机最新项目？","Unsaved content will be discarded. Download an emergency backup first. Reload the latest local project?"))){
          const latest=(await Shelf.list(db)).items.find(r=>r.slot===slot);
          if(latest)activate(latest);else await start();
        }break;
      case 'projectEdit':editProject(false);break;
      case 'backup':case 'emergency':
        await flush();
        modal(tr("私用备份","Private backup"),`<p>${tr("将保存所有候选、草稿、采用历史和私有引用，包括尚未采用的内容。仅供本人恢复，勿直接公开。","This saves all candidates, drafts, selection history, and private references, including unselected content. For personal recovery only. do not publish it.")}</p>
          <p>${esc(p.title)} · r${p.revision} · ${counts(p)}${tr(" 个版本 · 不含原片"," versions · original media excluded")}</p>`,tr("下载 JSON","Download JSON"),()=>backup(act==='emergency'||!!error));break;
      case 'import':
        F.need(await flush(),tr("请先解决当前保存冲突或下载应急备份","Resolve the save conflict or download an emergency backup first"));
        $('importFile').click();break;
      case 'deliver':
        F.need(await flush()&&await checkLatest(),tr("请处理未保存的改动或载入最新版本","Handle unsaved changes or load the latest version"));deliver();break;
      case 'pin':
        modal(tr("记录交接基线","Save handoff baseline"),`<p>${tr("将本次 r","Use revision r")}${p.revision}${tr(" 的顺序、时长与采用版本设为下一次比较起点。已有基线将被替换。请先下载本次交接文件。"," as the next comparison starting point. The existing baseline will be replaced. Download this handoff first.")}</p>`,tr("确认基线","Save baseline"),()=>{update(()=>F.pin(p));toast(tr("已记录交接基线","Handoff baseline recorded"))});break;
      case 'cutCredits':case 'csv':case 'md':case 'html':case 'copyDelivery':
        F.need(delivery&&await checkLatest(),tr("其他窗口已更新，请重新载入再交接","Another window has updated the project. reload before handing off"));
        if(act==='cutCredits'){
          const {scope,packet}=delivery.check;
          download(scope==='pinned'?'cut-credits.json':'current-credits.json',JSON.stringify(packet,null,2)+'\n','application/json');
        }else if(act==='copyDelivery')await copyText(delivery.md);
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
        modal(tr("添加镜头","Add shot"),formInput(tr("镜头名称","Take name"),'title')+field(tr("时长（秒）","Duration (seconds)"),'<input name="seconds" type="number" required min="1" max="86400" value="4">')+
          `<label class="check"><input type="checkbox" name="expand" checked>${tr("同步增加项目目标时长","Increase the project target too")}</label>`,tr("添加","Add"),data=>{
            const x=F.shot(data.get('title').trim(),Number(data.get('seconds')));
            F.need(x.title,tr("请填写镜头名","Enter a take name"));x.versions.push(F.draft(x),F.draft(x));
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
        modal(F.label(s,v)+tr(" 版 · "," versions · ")+v.file,
          `<p>${esc(v.model)} · ${ts(v.createdAt)}${tr(" 记录"," recorded")}</p><pre>${esc(v.prompt)}\n\n${tr("负向词　","Negative prompt  ")}${esc(v.negative||tr("无","None"))}\n${tr("私有引用　","Private reference  ")}${esc(v.priv||tr("无","None"))}</pre>
            <div class="tags">${tags(v.refs)}</div><p>${tr("已锁定此版，修订时会保留本版。","This version is locked and will be kept when revising.")}</p>${btn('clone',tr("修订为新版本","Revise"),'plus','primary',v.id)}`);break;
      case 'clone':addVersion(s,v);break;
      case 'newVersion':addVersion(s);break;
      case 'lock':
        F.need(F.usable(v)&&F.present(v.model)&&F.present(v.prompt),tr("请填写不含路径的文件名、模型和版本指令","Enter a filename without a path, the model, and the version prompt"));
        update(()=>{v.draft=false});render();toast(tr("候选已锁定，修订将创建新版本","Candidate locked. revision will create a new version"));break;
      case 'choose':decision(v);break;
      case 'redo':decision(null);break;
      case 'undo':decision(previous(s));break;
      case 'trace':
        close(true);tab='assets';render();focusBlock('r-'+a.id);break;
      case 'assetNew':assetModal(null);break;
      case 'assetEdit':assetModal(a);break;
      case 'deleteAsset':
        if(confirm(tr("确认删除未被引用的素材？","Delete this unreferenced source?"))){
          update(()=>F.removeAsset(p,key));close(true);render()
        }break;
      case 'review':{
        const uses=F.uses(p,a.id).filter(v=>v.active);
        modal(a.reviewed?tr("设为待核对","Mark as needs review"):tr("核对来源与署名","Review source and credits"),`<h3>${esc(a.label)}</h3><p>${tr("来源　","Source  ")}${esc(a.source)}${tr("　·　署名　","　· Credit　")}${esc(a.credit)}</p>
         <p>${tr("影响当前采用　","Affects current selections  ")}${uses.map(x=>x.caption).join('、')||tr("无","None")}</p><p>${a.reviewed?tr("未重新确认前，包含该素材的定稿会暂停交接。","Final cuts using this source will pause handoff until reconfirmed."):tr("请确认已人工核对来源、署名与使用权限。","Confirm that source, credits, and usage rights were checked manually.")}</p>`,
          a.reviewed?tr("确认待核","Confirm needs review"):tr("已人工确认","Confirmed manually"),()=>update(()=>{a.reviewed=!a.reviewed}));break;
      }
    }
  }catch(err){problem(err)}finally{busy=false}
});
async function start(){
  clearTimeout(timer);
  try{
    if(!db)await connect();
    const {items,last}=await Shelf.list(db);
    const r=items.find(r=>r.slot===last)||items[0];
    if(!r){await newCopy(F.demo(language));return}
    try{activate(r)}catch{
      F.need(r.previous,tr("当前存档异常，已隔离。未覆盖原数据","The current archive is invalid and was isolated. Original data was not overwritten"));
      await newCopy(F.validate(r.previous));toast(tr("当前存档异常，已将上一份有效快照打开为副本","The current archive is invalid. The previous valid snapshot was opened as a copy"));
    }
  }catch(e){
    p=F.demo(language);sid=p.shots[1].id;tab='shots';slot=F.id('local');stamp=null;dirty=true;
    error=tr("临时模式 · ","Temporary mode · ")+message(e.message)+tr("。请下载应急备份。",". Download an emergency backup.");render();
  }
}
start();
})();
