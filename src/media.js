/* Accept only decodable local raster images and video. No paths, URLs or
   file handles are saved. A user's explicit opt-in caches private bytes. */
window.LocalMedia=(()=>{
  'use strict';
  const F=Frame,pool=new Map();
  let generation=0;
  function forget(key) {
    const value=pool.get(key);
    if(value)URL.revokeObjectURL(value.url);
    pool.delete(key);
  }
  function reset(){
    generation++;
    for(const key of pool.keys())forget(key);
  }
  async function hash(buffer) {
    F.need(crypto.subtle,'需要安全的本机来源，请通过 127.0.0.1 打开');
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
    return [...bytes].map(n=>n.toString(16).padStart(2,'0')).join('');
  }
  function decode(bytes,type) {
    const video=type.startsWith('video/');
    const el=document.createElement(video?'video':'img');
    const url=URL.createObjectURL(new Blob([bytes],{type}));
    return new Promise((resolve,reject)=>{
      const fail=()=>{clearTimeout(timer);URL.revokeObjectURL(url);reject(new Error('文件损坏或此浏览器无法解码，请换用支持的原文件'))};
      const timer=setTimeout(fail,15000);
      el.onerror=fail;
      el[video?'onloadeddata':'onload']=()=>{
        clearTimeout(timer);
        const width=video?el.videoWidth:el.naturalWidth,height=video?el.videoHeight:el.naturalHeight;
        if(!width||!height)return fail();
        resolve({video,url,width,height,duration:video&&Number.isFinite(el.duration)?el.duration:0});
      };
      if(video){el.muted=true;el.playsInline=true;el.preload='auto'}
      el.src=url;
    });
  }
  async function prepare(file,old) {
    F.need(F.TYPES.includes(file.type),'仅支持 PNG、JPEG、WebP、MP4、WebM 和 MOV');
    F.need(file.size>0&&file.size<=F.MAX_FILE,'请选择非空且不超过 48 MiB 的文件');
    const bytes=await file.arrayBuffer(),digest=await hash(bytes);
    if(old)F.need(old.hash===digest&&old.size===file.size,'内容指纹不同。同名也不可替换，请为新内容创建修订。');
    const fingerprint={hash:digest,size:file.size,type:file.type};
    const view=await decode(bytes,file.type);
    return {view,bytes,fingerprint};
  }
  async function restore(db,slot,links,done) {
    const ticket=generation;
    for(const link of links||[]){
      if(ticket!==generation)break;
      try{
        const bytes=await Shelf.cached(db,slot,link.target);
        if(ticket!==generation||pool.has(link.target)||!bytes||bytes.byteLength!==link.size||await hash(bytes)!==link.hash)continue;
        const view=await decode(bytes,link.type);
        if(ticket!==generation||pool.has(link.target)){URL.revokeObjectURL(view.url);continue}
        pool.set(link.target,{...view,stored:true});
        done(link.target);
      }catch{/* Invalid or unavailable cache stays visibly unlinked. */}
    }
  }
  function bind(key,view,stored){forget(key);pool.set(key,{...view,stored})}
  function html(v,controls=false){
    if(v.video)return `<video src="${v.url}" muted playsinline preload="metadata" ${controls?'controls':''}></video>`;
    return `<img alt="本机素材预览" src="${v.url}">`;
  }
  return {prepare,bind,restore,html,get:key=>pool.get(key),forget,reset};
})();
