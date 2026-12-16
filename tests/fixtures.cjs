// Synthetic records only. Run this file directly to rebuild examples.
const F=require('../src/core.js');
const fs=require('node:fs');
const path=require('node:path');
function fixture(){
  const p=F.demo(),at='2026-01-01T12:00:00.000Z';
  p.id='demo-river';p.createdAt=p.updatedAt=at;
  p.shots.forEach((s,i)=>{
    s.id='s'+(i+1);
    s.versions.forEach((v,j)=>Object.assign(v,{id:s.id+F.letter(j),shotId:s.id,createdAt:at}));
    s.selectedVersionId=s.versions[0].id;
    Object.assign(p.history[i],{shotId:s.id,to:s.selectedVersionId,at});
  });
  return F.validate(p);
}
function old(){
  const nodes=Array.from({length:6},(_,i)=>{
    const id='shot-'+(i+1),title='练习镜头 '+(i+1),status=i===1?'selected':'draft';
    return {id,type:'shot',title,status,data:{
      id,shotNo:i+1,title,objective:'合成练习',durationSec:5,framing:'远景',cameraMove:'平移',
      characterIds:[],styleIds:[],sceneIds:[],prompt:'旧镜头指令，时长 5 秒',negativePrompt:'',
      versions:['a','b'].map(l=>({id:'v-'+(i+1)+'-'+l,label:l,model:'合成工具',status:i===1?'selected':'generated',
        resultUrl:i===1?'02'+l+'.mp4':'待粘贴外部结果链接',reason:'原型占位理由'})),
      selectedVersionId:i===1?'v-2-a':'',status
    }};
  });
  return {id:'old-sample',title:'六镜迁移练习',brief:'双选与占位值',durationSec:30,nodes,edges:[],risks:[]};
}
if(require.main===module){
  for(const [name,p] of [['river',fixture()],['legacy-six',old()]]){
    fs.writeFileSync(path.join(__dirname,'../examples',name+'.json'),JSON.stringify(p,null,2)+'\n');
  }
}
module.exports={fixture,old};
