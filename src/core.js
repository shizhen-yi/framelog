/* FrameLog 0.3 — browser and Node share the same domain rules. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined') module.exports = api;
  else root.Frame = api;
})(globalThis, () => {
  'use strict';
  const MAX_BYTES = 4 * 1024 * 1024;
  const id = prefix => prefix + '-' + Array.from(crypto.getRandomValues(new Uint32Array(4)), x => x.toString(16).padStart(8,'0')).join('');
  const now = () => new Date().toISOString();
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const no = n => 'S' + String(n+1).padStart(2,'0');
  const letter = n => (n>=26 ? letter(Math.floor(n/26)-1) : '') + String.fromCharCode(65+n%26);
  const need = (condition,msg) => { if(!condition) throw new Error(msg); };
  const utf8 = s => new TextEncoder().encode(s).length;
  const present = s => !!s.trim() && !/^(未回填|待粘贴外部结果链接|待补|待填写|占位|placeholder|none|null|undefined|未记录|未知|待确认|未填写|未提供|n\/a|-+)$/i.test(s.trim());
  const safeText = s => !/(?:[a-z][\w+.-]*:\/\/|(?:^|\s)(?:[a-z]:[\\/]|~?\/|\.{1,2}\/)|[?&#](?:token|key|sign|auth|access_token)=|(?:bearer\s+|(?:token|secret|password|api[_-]?key)\s*[:=])|[\w.+-]+@[\w.-]+\.\w+)/i.test(s);
  // Treat one spaced slash as a bilingual separator only inside a reason.
  // Both clauses must independently pass the existing disclosure check.
  function safeReason(value) {
    if(safeText(value))return true;
    const halves=value.split(' / ');
    if(halves.length!==2||!halves.every(safeText))return false;
    const [zh,en]=halves;
    if(!/\p{Script=Han}[。！？]?$/u.test(zh))return false;
    if(/[\\/\r\n]/.test(zh+en)||/\w\.\w/.test(en))return false;
    return /^[A-Za-z][,.!?;:'() A-Za-z0-9-]*$/.test(en);
  }
  function usable(v) {
    return present(v.file) && !/[<>:"/\\|?*#\x00-\x1f]/.test(v.file) &&
      !/^\.+$/.test(v.file.trim()) && safeText(v.file);
  }
  function asset(label, source='', credit='', reviewed=false, priv='') {
    const key=id('r');
    return {id:key,group:key,label,source,credit,reviewed,priv};
  }
  function shot(title,seconds) {
    return {id:id('s'),title,seconds,objective:'',framing:'',motion:'',audio:'',references:'',
      prompt:'',negative:'',refs:[],versions:[],selectedVersionId:null,state:'draft',legacy:''};
  }
  function draft(s,copy) {
    return {id:id('v'),shotId:s.id,file:copy?.file||'',priv:copy?.priv||'',model:copy?.model||'',
      prompt:copy?copy.prompt:s.prompt,negative:copy?copy.negative:s.negative,refs:[...(copy?copy.refs:s.refs)],
      parent:copy?.id||null,createdAt:now(),draft:true,legacy:''};
  }
  function project(title,titles,seconds) {
    need(titles.length>0 && titles.length<=120,'请输入 1–120 个镜头，每行一镜');
    need(Number.isInteger(seconds) && seconds>=titles.length && seconds<=86400,'总时长应为正整数，每镜至少 1 秒');
    const time=now();
    return {format:'framelog',schemaVersion:1,id:id('p'),revision:0,createdAt:time,updatedAt:time,
      title,brief:'',target:seconds,example:false,assets:[],history:[],
      shots:titles.map((name,i)=>shot(name,Math.floor(seconds/titles.length)+(i<seconds%titles.length?1:0)))};
  }
  const selected = s => s.versions.find(v=>v.id===s.selectedVersionId);
  const getAsset = (p,key) => p.assets.find(a=>a.id===key);
  const label = (s,v) => v?letter(s.versions.indexOf(v)):'—';
  const reason = (p,s) => [...p.history].reverse().find(e=>e.shotId===s.id)?.reason||'';
  const total = p=>p.shots.reduce((n,s)=>n+s.seconds,0);
  function uses(p,ref) {
    return p.shots.flatMap((s,i)=>s.versions.filter(v=>v.refs.includes(ref)).map(v=>({
      shotId:s.id,versionId:v.id,caption:no(i)+' '+label(s,v),active:v.id===s.selectedVersionId
    })));
  }
  function lines(p,change={}) {
    const map=new Map();
    p.shots.forEach((s,i)=>{
      const v=change.shot===s?change.version:selected(s);
      for(const ref of v?.refs||[]) {
        const a=getAsset(p,ref);
        const name=a.credit.trim(), source=a.source.trim();
        const key=JSON.stringify([source,name]);
        if(!map.has(key))map.set(key,{name,source,shots:[]});
        const item=map.get(key);
        if(!item.shots.includes(no(i)))item.shots.push(no(i));
      }
    });
    return map;
  }
  function difference(p,s,v) {
    const before=lines(p), after=lines(p,{shot:s,version:v});
    const missing=(a,b)=>[...a].filter(([key])=>!b.has(key)).map(([,l])=>l.name||'待核对');
    return {add:missing(after,before),remove:missing(before,after)};
  }
  function choose(p,s,key,why) {
    need(p.shots.includes(s),'镜头不存在');
    const v=s.versions.find(item=>item.id===key);
    if(key!==null){
      need(v && v.shotId===s.id,'候选不属于本镜');
      need(usable(v),'请填写有效交接文件名，不含路径、链接或占位文字');
      need(present(v.model)&&present(v.prompt),'请填写实际模型和版本指令');
    }
    if(s.selectedVersionId===key && (key||s.state==='redo'))return false;
    need(present(why),'请写下这次决定的理由');
    const delta=difference(p,s,v);
    p.history.push({shotId:s.id,from:s.selectedVersionId,to:key,reason:why.trim(),at:now(),revision:p.revision+1,...delta});
    s.selectedVersionId=key;
    s.state=key?'ready':'redo';
    if(v)v.draft=false;
    return true;
  }
  function removeAsset(p,ref) {
    need(!uses(p,ref).length&&!p.shots.some(s=>s.refs.includes(ref)),'此素材仍被镜头或历史候选引用，不能删除');
    need(!p.links?.some(x=>x.target===ref),'素材有关联指纹，请保留该修订');
    p.assets=p.assets.filter(a=>a.id!==ref);
  }
  function practice(lang='zh') {
    const english=lang==='en';
    const titles=english
      ? ['Opening river','Bridge arrival','Close detail','Point-of-view turn','Motion match','Quiet ending']
      : ['开场环境','人物入场','细节特写','视角切换','动作衔接','结尾留白'];
    const p=project(english?'Six-shot practice':'六镜练习',titles,45);
    for(const s of p.shots){
      s.prompt=english?s.title+', duration '+s.seconds+' sec':s.title+'，时长 '+s.seconds+' 秒';
      s.versions.push(draft(s),draft(s));
    }
    return p;
  }

  function demo(lang='zh') {
    const english=lang==='en';
    const p=project(english?'A River Day':'河岸一日',english?['River surface','Bridge','Landing']:['江面','桥面','靠岸'],12);
    p.example=true;
    p.brief=english?'Follow the river from morning mist to the ferry landing, with one bridge take revised for a cleaner cut.':'沿河而行，从晨雾中的江面到暮色里的码头。';
    const sourceRows=english
      ? [['Water reference','Morning Light Group','Contributor A (甲)'],
        ['Old bridge image','Bridge Shadow Group','Contributor B (乙)'],
        ['New bridge image','Far Mountain Group','Contributor C (丙)'],
        ['Shore reference','Ferry Crossing Group','Contributor D (丁)']
      ]
      : [['水面参考','晨光组','甲'],['旧桥图','桥影组','乙'],['新桥图','远山组','丙'],['岸边参考','渡口组','丁']
      ];
    p.assets=sourceRows.map(([a,b,c],i)=>({...asset(a,b,c,true),id:'R'+i,group:'R'+i}));
    const data=english
      ? [
        [4,'Morning mist lifts as light reaches the river surface.','Wide shot','Straight push','Push across the river','High overhead view',[0],[0],'A straight push works better for the opening'],
        [5,'A boat crosses under the bridge. Keep the water continuous with the previous shot.','Wide shot','Lateral move','Move across the bridge','Locked camera on the boat',[0,1],[0,2],'The bridge stays clear and the water matches the previous shot'],
        [3,'The small boat reaches the shore and comes to a complete stop.','Medium shot','Follow','Follow the landing','Wide landing view',[3],[1,3],'The landing action is complete']
      ]
      : [
        [4,'薄雾初散，日光落在江面。','远景','平推','平推江面','高位俯视',[0],[0],'平推更适合开场'],
        [5,'船从桥下经过，保持水面与上个镜头连续。','全景','横移','横移过桥','固定机位等船',[0,1],[0,2],'桥身轮廓清晰，水面衔接自然'],
        [3,'暮色里小船抵达岸边，慢慢停稳。','中景','跟随','跟随靠岸','远景靠岸',[3],[1,3],'靠岸动作完整']
      ];
    p.shots.forEach((s,i)=>{
      const [seconds,objective,framing,motion,a,b,ra,rb,why]=data[i];
      Object.assign(s,{seconds,objective,framing,motion,prompt:a,refs:ra.map(n=>'R'+n),audio:english?'River and wind ambience':'江水与风声',negative:english?'Avoid camera shake':'避免画面抖动'});
      s.versions=[a,b].map((prompt,j)=>({...draft(s),file:'0'+(i+1)+(j?'b':'a')+'.mp4',model:english?(j?'Model B (乙)':'Model A (甲)'):(j?'模型乙':'模型甲'),prompt,refs:(j?rb:ra).map(n=>'R'+n),draft:false}));
      choose(p,s,s.versions[0].id,why);
    });
    p.revision=1;
    return p;
  }

  // Validate the same shape before a local commit and before accepting a backup.
  function obj(x,keys) {
    need(x && typeof x==='object' && !Array.isArray(x),'记录格式错误');
    const fields=keys.split(' ');
    need(Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k)),'字段不完整或含未知字段');
  }
  function list(arr,max) { need(Array.isArray(arr)&&arr.length<=max,'列表无效或超过数量上限 '+max); }
  function str(x,n=6000) { need(typeof x==='string'&&x.length<=n&&!x.includes('\0'),'文本类型或长度无效'); }
  const keyOK=k=>typeof k==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(k);
  function validate(p) {
    need(p?.format==='framelog' && [1,2].includes(p.schemaVersion),'备份版本不支持，请用原版本打开');
    obj(p,'format schemaVersion id revision createdAt updatedAt title brief target example assets history shots'+(p.schemaVersion===2?' links anchor':''));
    const keys=new Set();
    function unique(k){need(keyOK(k)&&!keys.has(k),'ID 重复或无效');keys.add(k);}
    const bool=b=>need(typeof b==='boolean','状态格式无效');
    const date=t=>{str(t,40);need(Number.isFinite(Date.parse(t)),'日期无效')};
    const seconds=t=>need(Number.isInteger(t)&&t>=0&&t<=86400,'时长须为 0–86400 秒的整数');
    unique(p.id);str(p.title,150);str(p.brief);seconds(p.target);date(p.createdAt);date(p.updatedAt);bool(p.example);
    need(Number.isSafeInteger(p.revision)&&p.revision>=0&&p.revision<1e12,'修订号无效');
    list(p.assets,500);list(p.history,2500);list(p.shots,120);need(p.shots.length,'缺少镜头');
    const refs=new Set(),shotMap=new Map(),picked=new Map();
    for(const a of p.assets) {
      obj(a,'id group label source credit reviewed priv');unique(a.id);refs.add(a.id);
      need(keyOK(a.group),'素材组无效');bool(a.reviewed);
      str(a.label,150);str(a.source,300);str(a.credit,300);str(a.priv);
    }
    const checkRefs=arr=>{
      list(arr,100);
      need(arr.every(ref=>refs.has(ref))&&new Set(arr).size===arr.length,'素材引用丢失或重复');
    };
    for(const s of p.shots) {
      obj(s,'id title seconds objective framing motion audio references prompt negative refs versions selectedVersionId state legacy');
      unique(s.id);seconds(s.seconds);str(s.title,150);
      for(const k of ['objective','framing','motion','audio','references','prompt','negative','legacy']) str(s[k]);
      need(['ready','draft','redo'].includes(s.state),'镜头状态无效');
      checkRefs(s.refs);list(s.versions,60);
      const locked=new Set();
      for(const v of s.versions){
        obj(v,'id shotId file priv model prompt negative refs parent createdAt draft legacy');
        unique(v.id);need(v.shotId===s.id,'候选归属错误');date(v.createdAt);bool(v.draft);
        str(v.file,200);str(v.model,150);
        for(const k of ['priv','prompt','negative','legacy'])str(v[k]);
        checkRefs(v.refs);need(v.parent===null||locked.has(v.parent),'候选的上版引用无效');
        if(!v.draft){need(usable(v)&&present(v.model)&&present(v.prompt),'已锁定候选缺少有效结果、模型或指令');locked.add(v.id)}
      }
      need((s.selectedVersionId===null&&s.state!=='ready')||(locked.has(s.selectedVersionId)&&s.state==='ready'),'选中项缺失或状态冲突');
      shotMap.set(s.id,locked);picked.set(s.id,null);
    }
    for(const e of p.history) {
      obj(e,'shotId from to reason at revision add remove');
      need(Number.isSafeInteger(e.revision)&&e.revision>0,'历史修订号无效');
      need(shotMap.has(e.shotId)&&picked.get(e.shotId)===e.from&&(e.to===null||shotMap.get(e.shotId).has(e.to)),'采用记录不连续或跨镜头');
      str(e.reason);need(present(e.reason),'记录缺少决定理由');date(e.at);
      for(const a of [e.add,e.remove]){list(a,100);a.forEach(s=>str(s,300))}
      picked.set(e.shotId,e.to);
    }
    for(const s of p.shots)need(s.selectedVersionId===picked.get(s.id),'采用记录与选中版本不符');
    if(p.schemaVersion===2)validateExtension(p,shotMap,refs);
    need(utf8(JSON.stringify(p))<=MAX_BYTES,'备份超过 4 MiB，请分拆项目');
    return p;
  }
  function legacy(data) {
    // Only convert the static prototype shape. Never render or evaluate the source graph.
    list(data.nodes,200);
    need(Array.isArray(data.edges)&&typeof data.brief==='string'&&typeof data.title==='string','旧项目缺少节点、边或标题');
    const oldIds=new Set();
    for(const n of data.nodes){
      need(keyOK(n?.id)&&!oldIds.has(n.id),'旧节点 ID 重复或无效');
      oldIds.add(n.id);
    }
    list(data.edges,4000);
    for(const edge of data.edges)need(oldIds.has(edge.from)&&oldIds.has(edge.to),'旧图含已丢失的引用');
    const nodes=data.nodes.filter(n=>n.type==='shot');
    need(nodes.length>0&&nodes.every(n=>n.data?.id===n.id&&Array.isArray(n.data.versions)),'不支持的旧镜头格式');
    const p=project(data.title,nodes.map(n=>n.title),data.durationSec);
    p.brief=[data.brief,data.videoType,data.targetPlatform||data.platform,data.style].filter(Boolean).join(' · ');
    nodes.forEach((n,i)=>{
      const s=p.shots[i],d=n.data;
      Object.assign(s,{seconds:d.durationSec,objective:d.objective||'',framing:d.framing||'',motion:d.cameraMove||'',
        prompt:d.prompt||'',negative:d.negativePrompt||'',references:[...(d.characterIds||[]),...(d.sceneIds||[]),...(d.styleIds||[])].join(' / ')});
      list(d.versions,60);
      const flags=d.versions.filter(v=>v.status==='selected').map(v=>v.id);
      s.legacy='旧版待核对 · '+JSON.stringify({id:n.id,status:d.status,pointer:d.selectedVersionId,marked:flags,notes:d.notes});
      d.versions.forEach(old=>{
        need(keyOK(old.id)&&!oldIds.has(old.id),'旧候选 ID 重复或无效');oldIds.add(old.id);
        const v=draft(s);
        const result=old.resultUrl||'';
        str(result);
        if(present(result)){
          if(usable({file:result})&&result.length<=200)v.file=result;
          else v.priv=result;
        }
        v.model=old.model||'';v.prompt='';v.negative='';
        v.legacy='旧版记录，未核实 · '+JSON.stringify({id:old.id,label:old.label,reason:old.reason,status:old.status});
        s.versions.push(v);
      });
    });
    return validate(p);
  }
  function parse(text) {
    need(utf8(text)<=MAX_BYTES,'备份超过 4 MiB');
    let data;
    try {data=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw new Error('JSON 无效或文件不完整')}
    if(data&&data.schemaVersion===undefined&&data.format===undefined&&Array.isArray(data.nodes))return {p:legacy(data),old:true};
    return {p:validate(data),old:false};
  }
  function backup(p){return JSON.stringify(validate(p))}
  // Upgrade only when a v2-only feature is used. v1 projects still round-trip.
  function extend(p) {
    if(p.schemaVersion===1)Object.assign(p,{schemaVersion:2,links:[],anchor:null});
  }
  function pin(p) {
    const errors=issues(p);need(!errors.length,errors.join('\n'));
    extend(p);
    p.anchor={revision:p.revision,items:p.shots.map(s=>({shotId:s.id,versionId:s.selectedVersionId,title:s.title,seconds:s.seconds}))};
  }
  const MAX_FILE=48*1024*1024;
  const TYPES=['image/png','image/jpeg','image/webp','video/mp4','video/webm','video/quicktime'];
  function validateExtension(p,shotMap,refs) {
    list(p.links,1200);
    const targets=new Set([...refs,...p.shots.flatMap(s=>s.versions.map(v=>v.id))]);
    for(const x of p.links) {
      obj(x,'target hash size type');
      need(targets.delete(x.target),'媒体关联重复或对象不存在');
      need(typeof x.hash==='string'&&/^[a-f0-9]{64}$/.test(x.hash)&&TYPES.includes(x.type),'媒体指纹或格式错误');
      need(Number.isSafeInteger(x.size)&&x.size>0&&x.size<=MAX_FILE,'媒体大小超限');
    }
    const a=p.anchor;
    if(a===null)return;
    obj(a,'revision items');list(a.items,120);
    need(a.items.length>0&&Number.isSafeInteger(a.revision)&&a.revision>=0&&a.revision<=p.revision,'交接基线无效');
    const ids=new Set();
    for(const x of a.items){
      obj(x,'shotId versionId seconds title');str(x.title,150);
      need(Number.isInteger(x.seconds)&&x.seconds>0&&x.seconds<=86400,'基线秒数错误');
      need(!ids.has(x.shotId)&&shotMap.get(x.shotId)?.has(x.versionId),'基线重复或版本归属无效');
      need(p.history.some(e=>e.shotId===x.shotId&&e.to===x.versionId&&e.revision<=a.revision),'基线所指的采用记录不存在');
      ids.add(x.shotId);
    }
  }
  function link(p,target,fingerprint) {
    extend(p);
    const old=p.links.find(x=>x.target===target);
    if(old){
      need(old.hash===fingerprint.hash&&old.size===fingerprint.size,'内容指纹不同。即使同名也不会覆盖原版，请创建新修订。');
      return;
    }
    p.links.push({target,hash:fingerprint.hash,size:fingerprint.size,type:fingerprint.type});
  }
  const stampTime=seconds=>[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  // A positive list for the editor. Never serialize a project into the reader.
  function brief(p,include=false) {
    validate(p);
    const errors=issues(p,include);
    need(!errors.length,errors.join('\n'));
    const oldCredits=new Map(),rows=[],changes=[];
    const remember=(v)=>{
      for(const k of v?.refs||[]){
        const a=getAsset(p,k),src=a.source.trim(),name=a.credit.trim();
        oldCredits.set(JSON.stringify([src,name]),{source:safeText(src)?src:'请线下核对',name:safeText(name)?name:'请线下核对'});
      }
    };
    let time=0;
    for(const [i,s] of p.shots.entries()){
      const v=selected(s),current=no(i);
      const prior=p.anchor?.items.find(x=>x.shotId===s.id);
      const last=p.anchor?prior?.versionId:[...p.history].reverse().find(e=>e.shotId===s.id&&e.to&&e.to!==v.id)?.to;
      const old=s.versions.find(x=>x.id===last);
      const was=prior?no(p.anchor.items.indexOf(prior)):current;
      remember(old||(p.anchor?null:v));
      const refs=v.refs.map(k=>getAsset(p,k));
      const row={no:current,title:s.title,seconds:s.seconds,span:stampTime(time)+' – '+stampTime(time+s.seconds),
        label:label(s,v),file:v.file.trim(),model:v.model,reason:reason(p,s),
        sources:refs.map(a=>({label:a.label,source:a.source,credit:a.credit}))};
      if(include){row.prompt=v.prompt;row.negative=v.negative}
      time+=s.seconds;
      const notes=[];
      if(prior&&was!==current)notes.push('原 '+was);
      if(prior&&prior.seconds!==s.seconds)notes.push(prior.seconds+'s → '+s.seconds+'s');
      if(prior&&prior.title!==s.title)notes.push('更名');
      if(p.anchor&&!prior)notes.push('新增镜头');
      if(old&&old!==v)notes.push('替换文件');
      if(notes.length){
        changes.push({no:current,was,from:old?.file.trim()||'',to:row.file,what:notes.join(' · '),reason:row.reason,title:row.title});
        row.changed=true;
      }
      rows.push(row);
    }
    const active=lines(p);
    const diff=(a,b)=>[...a].filter(([k])=>!b.has(k)).map(([,v])=>({source:v.source,name:v.name}));
    return {title:p.title,revision:p.revision,example:p.example,total:time,rows,changes,
      comparison:p.anchor?'与交接基线 r'+p.anchor.revision+' 对比':'逐镜对比上一个不同采用版',
      credits:[...active.values()],added:diff(active,oldCredits),removed:diff(oldCredits,active)};
  }


  // Only exact placeholders count. A note or an actual name can contain "pending".
  function signed(a) {
    const placeholder=/^(?:(?:source|credit|attribution|license)\s+(?:pending|tbd|unknown)|(?:pending|tbd)\s+(?:source|credit|attribution|license)|pending|tbd|to be confirmed|(?:来源|署名|授权)?待(?:定|补|核对|确认|填写|核实))$/i;
    return a && a.reviewed && [a.label,a.source,a.credit].every(present)
      && ![a.source,a.credit].some(t=>placeholder.test(t.trim()));
  }

  // A per-shot "last different take" can describe a cut that never existed.
  // Send a baseline only for a complete, shareable, pinned selection.
  function cutCredits(p) {
    validate(p);
    const warnings=issues(p);
    need(!warnings.length,warnings.join('\n'));
    const prior=new Map((p.anchor?.items||[]).map(x=>[x.shotId,x.versionId]));
    const assets=new Map(p.assets.map(a=>[a.id,a]));
    const publicLine=a=>signed(a)&&[a.source,a.credit].every(safeText);
    let scope=!p.anchor?'current':prior.size!==p.shots.length?'partial':'pinned';
    if(scope==='pinned'&&p.shots.some(s=>{
      const old=s.versions.find(v=>v.id===prior.get(s.id));
      return !old.refs.length || old.refs.some(id=>!publicLine(assets.get(id)));
    })) scope='unavailable';

    const packet={assets:[],shots:[],selected:{}};
    if(scope==='pinned')packet.baseline={};
    const aliases=new Map();
    function reference(key) {
      if(!aliases.has(key)){
        const a=assets.get(key);
        need(publicLine(a),'Check public credits');
        const id='R'+String(aliases.size+1).padStart(2,'0');
        aliases.set(key,id);
        packet.assets.push({id,label:id,source:a.source.trim(),credit:a.credit.trim(),reviewed:true});
      }
      return aliases.get(key);
    }
    p.shots.forEach((s,i)=>{
      const id=no(i),versions=[];
      s.versions.forEach((v,index)=>{
        const chosen=v.id===s.selectedVersionId;
        const pinned=scope==='pinned'&&v.id===prior.get(s.id);
        if(!chosen&&!pinned)return;
        const alias=id+'-'+letter(index);
        versions.push({id:alias,file:alias+'.ref',revision:index+1,assets:v.refs.map(reference)});
        if(chosen)packet.selected[id]=alias;
        if(pinned)packet.baseline[id]=alias;
      });
      packet.shots.push({id,title:id,versions});
    });
    return {packet,scope};
  }


  // Group exact public credit lines, even when several asset IDs share them.
  function creditGroups(packet) {
    const byId=new Map(packet.assets.map(a=>[a.id,a]));
    function collect(picks) {
      const rows=new Map();
      for(const shot of packet.shots) {
        const chosen=shot.versions.find(v=>v.id===picks[shot.id]);
        for(const id of chosen.assets) {
          const {source,credit}=byId.get(id), key=JSON.stringify([source,credit]);
          if(!rows.has(key))rows.set(key,{source,credit,shots:[]});
          const entry=rows.get(key);
          if(!entry.shots.includes(shot.id))entry.shots.push(shot.id);
        }
      }
      return rows;
    }
    const active=collect(packet.selected);
    if(!packet.baseline)return {current:[...active.values()]};
    const old=collect(packet.baseline);
    const match=(a,b,keep)=>[...a].filter(([key])=>b.has(key)===keep).map(([,v])=>v);
    return {added:match(active,old,false),removed:match(old,active,false),retained:match(active,old,true)};
  }


  function issues(p,include=false,lang='zh') {
    const en=lang==='en';
    const text=(zh,english)=>en?english:zh;
    const alerts=[],files=new Set();
    if(!present(p.title))alerts.push(text('请补项目名','Please add a project name'));
    if(!p.target||total(p)!==p.target)alerts.push(text('时长合计 '+total(p)+' 秒，目标 '+p.target+' 秒','Total duration '+total(p)+' seconds; target '+p.target+' seconds'));
    if(!safeText(p.title))alerts.push(text('项目名疑似含私有地址或凭据','Project name may contain a private path or credential'));
    p.shots.forEach((s,i)=>{
      const add=t=>alerts.push(no(i)+' · '+t);
      const v=selected(s);
      if(!s.seconds||!present(s.title))add(text('请补镜头名与正整数时长','Add a shot name and a positive integer duration'));
      if(!v){add(s.state==='redo'?text('需要重做','Needs rework'):text('尚未采用版本','No version selected'));return}
      const name=v.file.trim().normalize().toLowerCase();
      if(!usable(v)||files.has(name))add(text('文件名无效或重复，请给出唯一交接名','Invalid or duplicate filename; provide a unique handoff name'));
      const prior=p.anchor?p.anchor.items.find(x=>x.shotId===s.id)?.versionId:
        [...p.history].reverse().find(e=>e.shotId===s.id&&e.to&&e.to!==v.id)?.to;
      if(prior&&prior!==v.id&&s.versions.find(x=>x.id===prior)?.file.trim().normalize().toLowerCase()===name)
        add(text('新旧版本使用同一交接名，请修订并给新版本唯一文件名','Old and new versions use the same handoff name; revise it and give the new version a unique filename'));
      files.add(name);
      const words=[s.title,v.file,v.model];
      if(include)words.push(v.prompt,v.negative);
      if(!words.every(safeText)||!safeReason(reason(p,s)))add(text('交接字段疑似含链接、路径或凭据，请移除或关闭附带指令','Handoff fields may contain a link, path, or credential. Remove it or turn off included prompts'));
      if(!v.refs.length)add(text('缺少来源。自制素材也需登记来源与署名要求','Missing source. Original material still needs a source and credit requirement'));
      for(const ref of v.refs) {
        const a=getAsset(p,ref);
        if(!signed(a))add((a?.label||ref)+' · '+text('来源或署名待核对','Source or credit needs review'));
        else if(![a.source,a.credit,a.label].every(safeText))add(text('素材公开字段疑似含私有数据','Public source fields may contain private data'));
      }
    });
    return alerts;
  }
  function csvCell(v) {
    let text=String(v).replace(/[\r\n\t]+/g,' ');
    if(/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(text))text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  }
  function md(t) {
    return String(t).replace(/[\r\n\t]/g,' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/[\\\x60*_[\]{}()#+!|~]/g,'\\$&');
  }
  function handoff(p,include=false) {
    validate(p);
    const info=brief(p,include);
    const rows=[['shot_no','shot_id','title','seconds','selected_version','version_id','file','model','reason','sources','credits','revision']];
    if(include)rows[0].push('prompt','negative_prompt');
    const body=['# '+md(p.title)+' · 剪辑交接','',p.shots.length+' 镜头 · '+total(p)+' 秒 · r'+p.revision,''];
    p.shots.forEach((s,i)=>{
      const v=selected(s),as=v.refs.map(k=>getAsset(p,k)),why=reason(p,s);
      const sources=as.map(a=>a.label+'（'+a.source+'）').join(' / ');
      const credits=[...new Set(as.map(a=>a.credit))].join(' / ');
      const row=[no(i),s.id,s.title,s.seconds,label(s,v),v.id,v.file.trim(),v.model,why,sources,credits,p.revision];
      if(include)row.push(v.prompt,v.negative);
      rows.push(row);
      body.push('## '+no(i)+' '+md(s.title)+' · '+s.seconds+' 秒','',
        '- 采用 '+label(s,v)+' · '+md(v.file.trim())+' · '+md(v.model),
        '- 理由　'+md(why),'- 来源　'+md(sources),'- 署名　'+md(credits));
      if(include)body.push('- 版本指令　'+md(v.prompt),'- 负向词　'+md(v.negative));
      body.push('');
    });
    body.push('## 片尾署名','');
    for(const l of lines(p).values())body.push('- '+md(l.name)+' · '+md(l.source)+' · '+l.shots.join('、'));
    if(info.changes.length){
      body.push('','## 最近替换（'+info.comparison+'）','');
      for(const c of info.changes)body.push('- '+c.no+'　'+md(c.from||'新增')+' → '+md(c.to)+'　'+c.what+'　'+md(c.reason));
      const credits=arr=>arr.map(l=>md(l.name)+'（'+md(l.source)+'）').join('、');
      body.push('','新增署名 '+(credits(info.added)||'无')+'　移除署名 '+(credits(info.removed)||'无'));
    }
    body.push('','请另行传递媒体。交付前核对文件、署名和授权范围。');
    return {info,csv:'\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n',md:body.join('\n')+'\n'};
  }
  return {pin,link,brief,TYPES,MAX_FILE,id,now,clone,no,letter,need,usable,present,MAX_BYTES,asset,shot,draft,project,selected,getAsset,label,
    reason,total,uses,lines,difference,choose,removeAsset,demo,practice,validate,parse,backup,issues,handoff,cutCredits,creditGroups};
});
