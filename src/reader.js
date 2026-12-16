/* The reader is rendered from Frame.brief's whitelist only. The output
   has no scripts, serialized application state, external assets or forms. */
(function(root){
  'use strict';
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const css=`
*{box-sizing:border-box}
:root{--ink:#152e2b;--deep:#103a35;--muted:#576e68;--line:#d9e2dc;--mint:#d3f39d;--gold:#eed29d;--accent:#126651}
body{margin:0;color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;background:#f3f4ee;overflow-wrap:anywhere}
main{max-width:1120px;width:92%;margin:auto}
header,footer,.mark,.section,.meta,.badge,.head,.signal,.line,.sub,.credits,.cover,.fromto,.tag{display:flex;align-items:center}
header,footer,.section,.head,.line{justify-content:space-between;gap:18px}
header{padding:23px 0}.mark{font-size:19px;font-weight:740;gap:8px;letter-spacing:-.02em}
.logo{width:30px;height:30px;border-radius:9px;background:var(--deep);display:grid;place-items:center}
.logo:after{content:"";display:block;width:17px;height:16px;clip-path:polygon(0 0,100% 0,78% 34%,0 34%,0 46%,70% 46%,47% 76%,0 76%,0 85%,38% 85%,20% 100%,0 100%);background:var(--mint)}
.mark span{font-size:15px;letter-spacing:-.04em}
.mono,.label,time,.rev,.file,.fromto,.idx{font-family:ui-monospace,"SFMono-Regular",Consolas,monospace;font-variant-numeric:tabular-nums}
.mono,.label,.rev{font-size:11px;letter-spacing:.13em;text-transform:uppercase}
.mono{color:#48665c}.rev{font-size:12px;border:1px solid #516f66;border-radius:30px;padding:4px 12px;letter-spacing:.05em}
.cover{min-height:220px;position:relative;isolation:isolate;background:var(--deep);border-radius:22px;overflow:hidden;color:white;padding:34px 40px}
.cover img,.band{position:absolute;right:0;top:0;height:100%;width:60%;object-fit:cover;z-index:-2}
.cover:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#103a35 37%,#103a35b0 49%,transparent 78%);z-index:-1}
.band{background:repeating-linear-gradient(115deg,#144a43 0,#144a43 15px,#246758 16px,#246758 29px)}
.cover .label{color:var(--mint)}.cover>div:not(.band){width:62%}
h1,h2,h3,p{margin:0}h1{font-size:clamp(32px,4.4vw,55px);letter-spacing:.015em;line-height:1.25;margin:14px 0 17px}
.meta{gap:12px;flex-wrap:wrap;font-size:14px}.meta i{width:3px;height:3px;background:var(--mint);border-radius:3px}
.badge{gap:12px}.stamp{position:absolute;bottom:16px;right:20px;font-size:11px;color:white;background:#162c2999;padding:4px 10px;border-radius:6px}
.section{margin:29px 0 13px;align-items:baseline;flex-wrap:wrap;gap:5px 16px}
h2{font-size:21px;font-weight:690}.idx{color:var(--accent);font-size:13px;margin-right:12px}
small,.note{color:var(--muted);font-size:13px}
.changes,.sheet,.end{border:1px solid var(--line);border-radius:18px;overflow:hidden;background:#fff}
.change{padding:22px 28px;border-left:5px solid #1c8467;display:grid;grid-template-columns:1.05fr 2fr 1.6fr;align-items:center;gap:22px}
.change+.change,.take+.take{border-top:1px solid var(--line)}
h3{font-size:17px}.change h3{margin-bottom:4px}
.fromto{gap:13px;font-size:17px;flex-wrap:wrap}.fromto del{color:#7d8986;font-size:15px;text-decoration-thickness:1px}
.fromto strong{background:#dff3e6;padding:6px 12px;border-radius:7px;color:#0b5b44;font-size:19px}
.explain small{display:block;font-size:12px;margin-bottom:3px}
.signal{border-top:1px solid var(--line);background:#fafbf8;padding:13px 29px;gap:10px 27px;flex-wrap:wrap}
.plus,.minus{font-weight:600;font-size:14px}.plus{color:#0e7052}.minus{color:#a14730}
.strip{display:flex;gap:4px;margin:0 0 12px;height:6px;border-radius:4px;overflow:hidden}
.strip span{background:#b9cfbf;border-radius:2px}.strip .hot{background:#167157}
.take{display:grid;grid-template-columns:145px minmax(116px, .65fr) minmax(0,1.4fr) minmax(0,1.5fr);gap:20px;align-items:center;padding:19px 24px;break-inside:avoid}
.take.hit{background:#f0f8f0}.take.hit .file,.hit .sn{color:#11664c}
.thumb{width:100%;aspect-ratio:1.93/1;border-radius:9px;overflow:hidden;background:linear-gradient(133deg,#2d5f57,#a9c8b8);color:#fff;display:grid;place-items:center}
.thumb img{display:block;width:100%;height:100%;object-fit:cover}
.sn{font-size:14px;margin-bottom:3px;font-weight:600}.file{font-size:17px;font-weight:bold;margin:0 0 4px}
time{white-space:nowrap;font-size:11px;color:#52665f}
.sub{align-items:flex-start;gap:5px;flex-direction:column}.tag{gap:8px;flex-wrap:wrap}
.take .pill{background:#e6efea;font-size:12px;padding:2px 7px;border-radius:5px;font-weight:600}
.hit .pill{background:var(--deep);color:#fff}
.reason{font-size:14px}.ref{font-size:12px;color:#566e65;margin-top:5px}
.prompt{grid-column:2/-1;white-space:pre-wrap;color:#48655e;font-size:13px;padding:10px;background:#ffffffad;border:1px solid var(--line);border-radius:9px}
.credits{flex-wrap:wrap;gap:15px 38px;padding:19px 25px}.credit{display:grid;gap:4px;min-width:120px}.credit strong{font-size:17px}
footer{padding:24px 3px 40px;color:var(--muted);font-size:12px}
@media(max-width:850px){
 .change{grid-template-columns:1fr 2fr;gap:14px}.explain{grid-column:1/-1}
 .take{grid-template-columns:105px 110px minmax(0,1fr);gap:12px}.detail{grid-column:2/-1}.stamp{right:10px;bottom:10px}
}
@media(max-width:590px){
 main{width:calc(100% - 30px)}header{padding:15px 0;gap:6px}.mark{font-size:17px}.mono{display:none}.badge{gap:5px}
 .cover{min-height:208px;padding:20px;align-items:flex-end;border-radius:16px}.cover>div:not(.band){width:100%}.cover img,.band{width:100%}
 .cover:after{background:linear-gradient(0deg,#0c312f 0%,#0c312fda 40%,transparent 100%)}.stamp{top:8px;bottom:auto}.meta{font-size:12px;gap:9px}
 h1{margin:7px 0 12px}.section{margin:20px 0 9px}.section h2{font-size:18px}
 .change{display:block;padding:17px}.fromto{margin:10px 0;gap:9px}.fromto strong{font-size:16px}
 .signal{padding:13px 17px;gap:6px;align-items:flex-start;flex-direction:column}
 .take{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px 15px;padding:16px}
 .detail,.fileBlock,.prompt{grid-column:1/-1}.fileBlock{border-bottom:1px solid #dce5df;padding-bottom:9px}
 .thumb{max-width:170px}.credits{padding:18px;gap:15px}.credit{min-width:95px}footer{display:block}footer span{display:block;margin-bottom:8px}
}
@media print{body{background:white;font-size:12px;print-color-adjust:exact;-webkit-print-color-adjust:exact}main{width:100%}.cover{min-height:125px;padding:20px 26px}h1{font-size:30px}
 .section{margin-top:15px;break-after:avoid}.change,.credit,.signal{break-inside:avoid}.take{grid-template-columns:105px 105px 1fr 1fr;gap:10px;padding:11px}.detail{grid-column:auto}.file,.fromto strong{font-size:14px}.sheet{overflow:visible}}
`;
  function reader(info,art){
    const {title,total,revision,rows,changes,credits,added,removed,comparison}=info;
    const artFor=r=>{
      const match=info.example&&r.file.match(/^0([123])([ab])\.mp4$/);
      if(!match||!art)return '';
      const src=art((Number(match[1])-1)*2+Number(match[2]==='b'));
      return src.startsWith('data:image/svg+xml;')?`<img alt="示例插画" src="${esc(src)}">`:'';
    };
    const hero=artFor(rows.find(r=>r.changed)||rows[0]);
    const names=arr=>arr.map(x=>esc(x.name)+'（'+esc(x.source)+'）').join('、')||'无';
    const section=(i,name,note)=>`<div class="section"><h2><span class="idx">0${i} /</span>${name}</h2><small>${esc(note)}</small></div>`;
    return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · 剪辑交接 r${revision}</title>
<style>${css}</style></head><body><main>
<header><div class="mark"><i class="logo"></i>帧笺 <span>FrameLog</span></div><div class="badge"><span class="mono">Editor handoff</span><span class="rev">只读 · r${revision}</span></div></header>
<div class="cover">${hero||'<div class="band"></div>'}<div><span class="label">剪辑交接 &nbsp; / &nbsp; Final selects</span><h1>${esc(title)}</h1>
<div class="meta">${rows.length} 镜头<i></i>${total} 秒<i></i>${changes.length} 镜变更<i></i>${credits.length} 项署名</div></div>${hero?'<span class="stamp">示例插画</span>':''}</div>
${section(1,changes.length?'本次变更':'采用状态',comparison)}
<section class="changes">
${changes.map(c=>`<article class="change"><div><h3>${c.no}　${esc(c.title)}</h3><small>${esc(c.what)}</small></div><div class="fromto">${c.from&&c.from!==c.to?`<del>${esc(c.from)}</del><span>→</span>`:''}<strong>${esc(c.to)}</strong></div><div class="explain"><small>采用理由</small>${esc(c.reason)}</div></article>`).join('')||'<div class="signal">没有记录到换版或新增镜头，请按下方清单剪辑。</div>'}
<div class="signal"><span class="plus">＋ 新增署名　${names(added)}</span><span class="minus">− 移除署名　${names(removed)}</span></div>
</section>
${section(2,'采用清单','按剪辑顺序排列 · 时间为计划起止点（分:秒）')}
<div class="strip">${rows.map(r=>`<span class="${r.changed?'hot':''}" style="flex:${r.seconds}"></span>`).join('')}</div>
<section class="sheet">
${rows.map(r=>`<article class="take ${r.changed?'hit':''}"><div class="thumb">${artFor(r)||r.no}</div>
<div><div class="sn">${r.no}　${esc(r.title)}</div><time>${r.span}</time></div>
<div class="fileBlock"><div class="file">${esc(r.file)}</div><div class="tag"><span class="pill">${r.label} 版</span><small>${r.seconds}s　·　${esc(r.model)}</small></div></div>
<div class="detail"><div class="reason">${esc(r.reason)}</div>${r.sources.map(a=>`<div class="ref">${esc(a.label)}　/　${esc(a.source)}　·　${esc(a.credit)}</div>`).join('')}</div>
${r.prompt?`<div class="prompt">采用指令　${esc(r.prompt)}${r.negative?'\n负向词　'+esc(r.negative):''}</div>`:''}
</article>`).join('')}
</section>
${section(3,'片尾署名','仅保留当前采用项，按来源与署名去重')}
<section class="end credits">${credits.map(x=>`<div class="credit"><strong>${esc(x.name)}</strong><small>${esc(x.source)}　·　${x.shots.join(' / ')}</small></div>`).join('')}</section>
<footer><span>只读交接页 · 媒体另行传递。请核对文件名、署名与授权范围。</span><span>FrameLog　/　r${revision}</span></footer>
</main></body></html>`;
  }
  if(typeof module!=='undefined')module.exports=reader;else root.renderReader=reader;
})(globalThis);
