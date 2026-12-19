/* Local slots are independent of project IDs. CAS checks and replacement
   take place within one read/write transaction, including the previous copy. */
window.Shelf = (() => {
  'use strict';
  const shared='framelog-local-v2';
  async function databaseName() {
    if(location.protocol!=='file:')return shared;
    // The URL identifies a folder in this browser, including neither language
    // nor fragment. Do not include the machine's path in a storage label.
    const folder=new URL('.',location.href).href;
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(folder));
    const id=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    return shared+'-folder-'+id;
  }
  async function open() {
    const name=await databaseName();
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open(name,1);
      r.onupgradeneeded=()=>{
        r.result.createObjectStore('records',{keyPath:'slot'});
        r.result.createObjectStore('prefs');
      };
      r.onerror=()=>reject(r.error);
      r.onblocked=()=>reject(new Error('存储被其他窗口占用'));
      r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result)};
    });
  }
  // Called only after the user explicitly chooses to review the old file store.
  // Abort a first-time upgrade instead of leaving an empty legacy database.
  async function earlier() {
    if(location.protocol!=='file:')return [];
    const old=await new Promise((resolve,reject)=>{
      const r=indexedDB.open(shared);
      r.onupgradeneeded=()=>{r.transaction.abort();resolve(null)};
      r.onerror=()=>reject(r.error);
      r.onblocked=()=>reject(new Error('存储被其他窗口占用'));
      r.onsuccess=()=>resolve(r.result);
    });
    if(!old)return [];
    try{
      return await new Promise((resolve,reject)=>{
        const t=old.transaction('records','readonly');
        const rows=t.objectStore('records').getAll();
        t.oncomplete=()=>resolve(rows.result);
        t.onabort=()=>reject(t.error);
      });
    }finally{old.close()}
  }
  function transaction(db,mode,fn) {
    return new Promise((resolve,reject)=>{
      const t=db.transaction(['records','prefs'],mode);
      let result,cause;
      t.oncomplete=()=>resolve(result);
      t.onabort=()=>reject(cause||t.error||new Error('保存事务已中止'));
      const set=x=>{result=x};
      const abort=err=>{cause=err;t.abort()};
      fn(t.objectStore('records'),t.objectStore('prefs'),set,abort);
    });
  }
  function list(db) {
    return transaction(db,'readonly',(records,prefs,set)=>{
      const objects=records.getAll(),last=prefs.get('last');
      last.onsuccess=()=>set({items:objects.result,last:last.result});
    });
  }
  function write(db,slot,stamp,project,media=null) {
    Frame.validate(project);
    return transaction(db,'readwrite',(records,prefs,set,abort)=>{
      const read=records.get(slot);
      read.onsuccess=()=>{
        const prev=read.result;
        if((stamp===null&&prev)||(stamp!==null&&(!prev||prev.stamp!==stamp))){
          abort(new Error('项目已在其他窗口修改或删除，请另存副本或重新载入'));
          return;
        }
        const next={slot,stamp:Frame.id('t'),current:project,previous:prev?.current||null};
        if(media){
          const key=[slot,media.target];
          if(media.bytes)prefs.put(media.bytes,key);else prefs.delete(key);
        }
        records.put(next);prefs.put(slot,'last');
        const check=records.get(slot);
        check.onsuccess=()=>{
          if(JSON.stringify(check.result?.current)!==JSON.stringify(project)){
            abort(new Error('存档读回不一致'));return;
          }
          set(next);
        };
      };
    });
  }
  function activate(db,slot) {
    return transaction(db,'readwrite',(_,prefs)=>prefs.put(slot,'last'));
  }
  function erase(db,slot,stamp) {
    return transaction(db,'readwrite',(records,prefs,set,abort)=>{
      const read=records.get(slot);
      read.onsuccess=()=>{
        if(read.result?.stamp!==stamp)return abort(new Error('项目已变动，请重新载入'));
        for(const x of read.result.current.links||[])prefs.delete([slot,x.target]);
        records.delete(slot);
        const last=prefs.get('last');
        last.onsuccess=()=>{if(last.result===slot)prefs.delete('last')};
      };
    });
  }
  function cached(db,slot,key){
    return transaction(db,'readonly',(_,prefs,set)=>{
      const r=prefs.get([slot,key]);r.onsuccess=()=>set(r.result);
    });
  }
  return {open,earlier,list,write,activate,erase,cached};
})();
