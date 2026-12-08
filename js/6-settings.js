/* 训练日记 · settings.js — 设置页:动作选择、休息天数规则、部位合并、导出/导入备份
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */
function renderSet(){const el=$("v-set"),cat=setCat(),on=cat.filter(e=>!e.hidden),onIds=new Set(on.map(e=>e.id)),lib=libItems();
  const TH=[["auto","跟随系统"],["dark","暗色"],["light","亮色"]];
  const SK=[["default","默认","",["#1F4FD8","#14181D","#F1F3F5"]],["cute","粉粉可爱","球国公主专属",["#FF6F9C","#FFBE4D","#A98BEF"]],["psy","迷幻球国","全国球兽来助阵",["#FF9ECF","#C7A6FF","#9FF0C8"]],["power","Power!","力量全开",["#FF5A1F","#FFC22E","#1B1D22"]]];
  let h='<div class="menu-lbl">外观</div><div class="menu-card"><div class="menu-row col"><span class="mi-t">主题</span><div class="skins">'+SK.map(([k,l,d,c])=>'<button class="skin" data-act="skin" data-v="'+k+'" aria-pressed="'+((S.skin||"default")===k)+'"><span class="sw">'+c.map(x=>'<i style="background:'+x+'"></i>').join("")+'</span><b>'+l+'</b>'+(d?'<small>'+d+'</small>':'')+'</button>').join("")+'</div></div>'
    +(S.skin&&S.skin!=="default"?'</div>':'<div class="menu-row" style="border-top:1px solid var(--line)"><span class="mi-t">颜色模式</span><div class="vsw th3" role="group" aria-label="颜色模式">'+TH.map(([k,l])=>'<button data-act="theme" data-v="'+k+'" aria-pressed="'+((S.theme||"auto")===k)+'">'+l+'</button>').join("")+'</div></div></div>');
  h+='<div class="menu-lbl">训练规则</div><div class="menu-card">'+mergeHtml()+rulesHtml()+'</div>';
  // 训练动作:整体可折叠;里面按部位分块,每块左边「未选」、右边「已选」
  h+='<div class="menu-lbl">动作</div><div class="menu-card"><details class="menu-item" data-fold="s_acts"'+(foldOpen("s_acts",false)?' open':'')+'><summary><span class="mi-t">训练动作</span><span class="mi-v">已选 '+on.length+' 个</span><span class="chev"></span></summary><div class="mi-body">'
    +(S.saveMsg?'<div class="save-msg '+(S.saveMsg.ok?'ok':'err')+'" role="status">'+(S.saveMsg.ok?'✓ ':'')+esc(S.saveMsg.t)+'</div>':'')
    +'<p class="mi-p">点开一个部位:点左边的动作选上,它会移到右边;点右边的动作取消。改完点下方的「保存」才会生效。</p>'
    +'<button class="add-ex" data-act="addEx">＋ 自定义动作</button>';
  const parts=[];LIB.forEach(([g,p])=>{if(!parts.some(x=>x.p===p&&x.g===g))parts.push({g,p})});
  cat.forEach(e=>{if(!parts.some(x=>x.p===e.part&&x.g===e.group))parts.push({g:e.group,p:e.part})});
  const seenG=new Set();
  parts.forEach(({g,p})=>{const G=GROUPS.find(x=>x.k===g)||GROUPS[0];
    const ids=[];const add=it=>{if(!ids.some(x=>x.id===it.id))ids.push(it)};
    cat.filter(e=>e.group===g&&e.part===p).forEach(add);lib.filter(it=>it.group===g&&it.part===p).forEach(add);
    const sel=ids.filter(it=>onIds.has(it.id)),uns=ids.filter(it=>!onIds.has(it.id));
    const anchor=seenG.has(g)?'':' id="lib-'+esc(g)+'"';seenG.add(g);
    const chip=(it,on)=>'<button class="pk'+(on?' on':'')+'" data-act="'+(on?'exOff':'exOn')+'" data-ex="'+esc(it.id)+'">'+(on?'':'+ ')+esc(it.name)+(on?' <span aria-hidden="true">×</span>':'')+'</button>';
    const fk="pk_"+g;
    h+='<details class="pick" data-fold="'+esc(fk)+'"'+anchor+(foldOpen(fk,false)?' open':'')+'><summary><span class="pk-sum"><b><i class="dot '+G.c+'"></i>'+esc(p)+'</b><span class="pk-names">'+(sel.length?sel.map(it=>esc(it.name)).join("、"):'还没选')+'</span></span><span class="pc">已选 '+sel.length+' / '+ids.length+'</span><span class="chev"></span></summary>'
      +'<div class="pk-cols"><div class="pk-col"><div class="pk-t">未选</div>'+(uns.length?uns.map(it=>chip(it,false)).join(""):'<div class="pk-e">全部选上了</div>')+'</div>'
      +'<div class="pk-col sel"><div class="pk-t">已选</div>'+(sel.length?sel.map(it=>chip(it,true)).join(""):'<div class="pk-e">还没选</div>')+'</div></div></details>'});
  h+='</div></details></div>';
  h+='<div class="menu-lbl">备份</div><div class="menu-card"><div class="menu-row col"><span class="mi-t">导出我的训练记录</span><p class="mi-p" style="margin:4px 0 8px">把你的全部训练记录导出成表格文件(CSV,Excel 和 Google 表格都能打开),每个动作一行,每组一格。建议隔一阵导出一次,存到自己的网盘里。</p><button class="ghost" data-act="exportCsv">⬇ 导出表格</button><div class="sync" id="expMsg" style="white-space:normal;margin-top:6px"></div></div><div class="menu-row col"><span class="mi-t">完整备份 / 恢复</span><p class="mi-p" style="margin:4px 0 8px">把训练记录、动作列表和各项设置打包成一个 .json 文件;也可以导入旧版或之前导出的备份。</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="ghost" data-act="exportJson">⬇ 导出完整备份</button><button class="ghost" data-act="importJson">⬆ 导入备份</button><button class="ghost" data-act="histOpen">↺ 动作列表历史版本</button></div><div id="histBox"></div><div class="sync" id="bkMsg" style="white-space:normal;margin-top:6px"></div></div></div>';
  {const fu=window.FB&&FB.user&&FB.user();if(fu)h+='<div class="menu-lbl">账号</div><div class="menu-card"><div class="menu-row col"><span class="mi-t">'+esc(fu.displayName||"已登录")+'</span><p class="mi-p" style="margin:4px 0 8px">'+esc(fu.email||"")+' · Google 账号登录</p><button class="ghost" data-act="fbLogout">退出登录</button></div></div>'}
  h+='<div class="menu-lbl">测试</div><div class="menu-card"><div class="menu-row col"><span class="mi-t">体验新用户流程</span><p class="mi-p" style="margin:4px 0 8px">用一个空白账号从头走一遍新用户第一次进来的流程。测试中的操作不会保存,随时可以退出,你的真实记录不受影响。</p>'+(S.sandbox?'<button class="ghost" data-act="sbExit">退出测试模式</button>':'<button class="ghost" data-act="sbEnter">🧪 开始测试</button>')+'</div></div>';
  const df=draftDiff();
  if(df.n||S.saving)h+='<div class="save-bar"><div class="sb-t"><b>'+(S.saving?'正在保存…':'有 '+df.n+' 项改动还没保存')+'</b>'+(df.add.length?'<span>加入:'+df.add.map(esc).join("、")+'</span>':'')+(df.del.length?'<span>移除:'+df.del.map(esc).join("、")+'</span>':'')+'</div>'
    +'<div class="sb-b"><button class="ghost" data-act="draftDiscard"'+(S.saving?' disabled':'')+'>放弃</button><button class="primary" data-act="draftSave"'+(S.saving?' disabled':'')+'>'+(S.saving?'保存中…':'保存')+'</button></div></div>';
  el.innerHTML=h}
/* 设置里的改动先放进草稿,点「保存」才写入,写完再读回来核对 */
/* 把以前手打添加的动作(id 以 c_ 开头)并到同名的预设动作上,记录一起搬过去。每次打开检查一次 */
const ALIAS={rdl:["罗马尼亚硬拉","rdl","直腿硬拉"],bulgarian:["保加利亚","bulgarian","分腿蹲"],hip_thrust:["臀推","hipthrust"],hip_abd:["髋外展"],hip_add:["髋内收","髋内展"],hack_squat:["哈克"],smith_squat:["史密斯深蹲"],deadlift:["硬拉"],squat:["深蹲"],leg_press:["腿举"],leg_ext:["腿屈伸","坐姿屈伸"],leg_curl:["腿弯举"],glute_bridge:["臀桥"],lunge:["箭步蹲","弓步"],calf_raise:["提踵"]};
function normName(t){return String(t||"").toLowerCase().replace(/[\s()()\[\]【】·・\-_]/g,"")}
function matchPreset(name){const n=normName(name);let best=null,score=0;
  libItems().forEach(it=>{[it.name,...(ALIAS[it.id]||[])].forEach(a=>{const k=normName(a);if(!k)return;const sc=n===k?100:(k.length>=2&&n.includes(k)?k.length:0);if(sc>score){score=sc;best=it}})});
  return score>=2?best:null}
function maybeMigrate(){if(!S.db||!S.loaded||!S.catReady||S.migrated||!S.catalog)return;S.migrated=true;
  const list=clone(S.catalog);const moves=[];
  list.filter(e=>String(e.id).startsWith("c_")).forEach(e=>{const it=matchPreset(e.name);if(it&&it.id!==e.id)moves.push([e.id,it])});
  if(!moves.length)return;
  moves.forEach(([cid,it])=>{const i=list.findIndex(e=>e.id===cid);const old=list[i];list.splice(i,1);
    const tgt=list.find(e=>e.id===it.id);if(tgt){if(!old.hidden)delete tgt.hidden}else{const n=clone(it);if(old.units)n.units=old.units;if(old.hidden)n.hidden=true;list.push(n)}
    Object.keys(S.days).forEach(d=>{const dy=day(d);const en=dy&&dy.entries;if(!en||!en[cid])return;const nd=clone(dy);const a=nd.entries[cid],b=nd.entries[it.id];
      if(b){b.sets=(b.sets||[]).concat(a.sets||[]);if(a.note)b.note=(b.note?b.note+" · ":"")+a.note}else nd.entries[it.id]=a;delete nd.entries[cid];saveDay(nd)})});
  saveCatalog(list)}
/* 要练的口径:每个部位「N 天前练完的,今天算要练」。默认 2(昨天练完的休息) */
const RULE_DEF=2,RULE_MIN=1,RULE_MAX=7;
/* 核对用:云端返回的字段顺序可能和写入时不同,按键名排序后再比较内容 */
function stableStr(v){if(Array.isArray(v))return "["+v.map(stableStr).join(",")+"]";if(v&&typeof v==="object")return "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+stableStr(v[k])).join(",")+"}";return JSON.stringify(v)}
/* 每次练几个动作算「练完」:设置里手动定了就用手动的;没定就按最近 8 次这个部位实际做的动作数取中位数 */
function autoTarget(xs,n){const ids=xs.map(e=>e.id),cs=[],t=todayStr(),ds=allDates();
  for(let i=ds.length-1;i>=0&&cs.length<8;i--){const d=ds[i];if(d>=t)continue;const en=(day(d)||{}).entries||{};const c=ids.filter(id=>en[id]).length;if(c>0)cs.push(c)}
  if(!cs.length)return Math.min(n,4);cs.sort((a,b)=>a-b);return Math.max(1,Math.min(n,cs[Math.floor(cs.length/2)]))}
function tgtManual(gk){const d=S.tgtDraft;if(d&&gk in d)return d[gk];const m=(S.tgt||{})[gk];return Number.isInteger(m)?m:null}
/* 做了这个部位任意 1 个动作,这天就算练过这个部位;做几个由用户自己把握 */
function partNeed(gk,xs,n){return 1}
function grpXs(gk){return catalog().filter(e=>!e.hidden&&groupOfBase(baseOf(e))===gk)}
function grpN(xs){return (xs.length&&xs.every(e=>e.kind==="cardio"||baseOf(e)==="拉伸"))?1:xs.length}
/* 导出:一个动作一行,每组一格(重量×次数) */
function exportRows(){const NS=8,H=["日期","星期","部位","动作","器械","单位","组数"];for(let k=1;k<=NS;k++)H.push("第"+k+"组");H.push("更多组","有氧内容","动作备注","当天备注");
  const lib=libItems(),find=id=>exById(id)||catalog().find(e=>e.id===id)||lib.find(e=>e.id===id)||{id,name:id},rows=[H];
  const one=(w,r)=>w==null||w===""?(r==null?"":String(r)):(r==null?String(w):w+"×"+r);
  const cell=x=>[one(x.w,x.r)].concat((x.d||[]).filter(y=>y&&(y.w!=null||y.r!=null)).map(y=>one(y.w,y.r))).join(" → ");
  allDates().forEach(d=>{const dy=day(d);if(!dy)return;const en=dy.entries||{},wd=WD[toDate(d).getDay()];let first=true;
    Object.keys(en).forEach(id=>{const ex=find(id),e=en[id]||{},b=baseOf(ex)||ex.part||"",u=unitOf(ex,e),dn=first?(dy.note||""):"";first=false;
      const ss=e.sets||[],r=[d,wd,b,ex.name,e.variant||"",u,ex.kind==="cardio"?"":ss.length];
      const cs=ex.kind==="cardio"?[]:ss.map(cell);for(let k=0;k<NS;k++)r.push(cs[k]||"");
      r.push(cs.slice(NS).join(" / "),ex.kind==="cardio"?cardioText(ex,e):"",e.note||"",dn);rows.push(r)});
    if(!Object.keys(en).length&&dy.note){const r=[d,wd,"","","","",""];for(let k=0;k<NS+2;k++)r.push("");r.push("",dy.note);rows.push(r)}});
  return rows}
function toCsv(rows){return "﻿"+rows.map(r=>r.map(v=>{v=String(v==null?"":v);return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(",")).join("\r\n")}

/* 完整备份(JSON):训练记录 + 动作列表 + 各项设置,可在新版里导入 */
const BK_DOCS=["catalog","rules","groups","prefs","ui","injury"];
async function exportJson(){const m=$("bkMsg"),say=t=>{if(m)m.textContent=t};
  if(!S.db||!S.base){say("现在没连上云端,请联网后再试。");return}
  say("正在打包…");const out={app:"训练日记",v:1,at:new Date().toISOString(),docs:{},days:{}};
  try{for(const k of BK_DOCS){const sn=await S.db.doc(S.base+"/"+k).get();if(sn.exists)out.docs[k]=sn.data()}
    const q=await S.db.collection(S.base+"/train/days").limit(5000).get();q.docs.forEach(d=>{out.days[d.id]=d.data()});
    try{const qb=await S.db.collection(S.base+"/body/log").limit(5000).get();if(qb.docs.length){out.body={};qb.docs.forEach(d=>{out.body[d.id]=d.data()})}}catch(e){}}
  catch(e){console.error("export read",e);if(Object.keys(S.days||{}).length){out.days=JSON.parse(JSON.stringify(S.days));if(!out.docs.catalog&&S.catalog)out.docs.catalog={list:S.catalog};if(!out.docs.rules&&S.rules)out.docs.rules=S.rules}else{say("读取失败,请稍后再试。");return}}
  let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use("downloads"):null}catch(e){}
  if(!dl){say("这个环境里不能下载文件。");return}
  try{await dl.save({filename:"training-diary-backup_"+todayStr()+".json",data:JSON.stringify(out)});say("已导出 "+Object.keys(out.days).length+" 天的记录。")}
  catch(e){const c=e&&e.code;say(c==="declined"?"已取消导出。":c==="rate_limited"?"请稍等一下再试。":"导出失败,请稍后再试。")}}

function importJson(){const m=$("bkMsg"),say=t=>{if(m)m.textContent=t};
  if(!S.db||!S.base){say("现在没连上云端,请联网后再试。");return}
  const inp=document.createElement("input");inp.type="file";inp.accept=".json,application/json";
  inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;let v=null;
    try{v=JSON.parse(await f.text())}catch(e){say("这个文件打不开,请选择导出的 .json 备份文件。");return}
    if(!v||v.app!=="训练日记"||!v.days){say("这不是训练日记的备份文件。");return}
    const n=Object.keys(v.days).length;
    if(!confirm("导入 "+n+" 天的训练记录和动作设置?同一天已有的记录会被备份里的覆盖。"))return;
    say("正在导入…");
    try{for(const k of BK_DOCS){if(v.docs&&v.docs[k])await S.db.doc(S.base+"/"+k).set(v.docs[k])}
      if(v.body)for(const d of Object.keys(v.body)){try{await S.db.collection(S.base+"/body/log").doc(d).set(v.body[d])}catch(e){}}
      let i=0;for(const d of Object.keys(v.days)){await S.db.collection(S.base+"/train/days").doc(d).set(v.days[d]);i++;if(i%5===0)say("正在导入… "+i+" / "+n)}
      say("导入完成,共 "+n+" 天。");setTimeout(()=>location.reload(),900)}
    catch(e){console.error("import",e);say("导入中断了,请再试一次(已导入的不会重复)。"+(e&&(e.code||e.message)?" ["+(e.code||"")+" "+String(e.message||"").slice(0,160)+"]":""))}};
  inp.click()}
async function exportCsv(){const m=$("expMsg"),say=t=>{if(m)m.textContent=t};const rows=exportRows();
  if(rows.length<2){say("还没有训练记录可以导出。");return}
  let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use("downloads"):null}catch(e){}
  if(!dl){say("这个环境里不能下载文件。");return}
  try{await dl.save({filename:"training-log_"+todayStr()+".csv",data:toCsv(rows)});say("已导出 "+(rows.length-1)+" 行。")}
  catch(e){const c=e&&e.code;say(c==="declined"?"已取消导出。":c==="rate_limited"?"请稍等一下再试。":"导出失败,请稍后再试。")}}
function restDays(p){const r=(S.rules||{})[p];return Number.isInteger(r)?r:(((HG.find(g=>g.k===p)||{}).bases||[]).every(b=>b==="有氧"||b==="拉伸")?1:RULE_DEF)}
function ruleCur(p){const d=S.rulesDraft;return d&&Number.isInteger(d[p])?d[p]:restDays(p)}
function rulesChanged(){return (!!S.rulesDraft&&HG.some(g=>ruleCur(g.k)!==restDays(g.k)))||(!!S.tgtDraft&&HG.some(g=>(g.k in S.tgtDraft)&&S.tgtDraft[g.k]!==((S.tgt||{})[g.k]??null)))}
function ruleText(n){return n<=1?"练过就可以继续练(不休息)":(n-1===1?"练完休息 1 天":"练完休息 "+(n-1)+" 天")}
async function saveRules(){if(S.rulesSaving)return;const next={};HG.forEach(g=>next[g.k]=ruleCur(g.k));const tnext={};HG.forEach(g=>{const m=tgtManual(g.k);if(Number.isInteger(m))tnext[g.k]=m});S.rulesSaving=true;render();
  try{if(S.db){const ref=S.db.doc(S.base+"/rules");await ref.set({restDays:next,target:tnext});const back=await ref.get();const got=back.exists&&back.data()&&back.data().restDays;
      if(stableStr(got)!==stableStr(next))throw new Error("verify")}
    S.rules=next;S.rulesDraft=null;S.tgt=tnext;S.tgtDraft=null;const d=new Date();S.rulesMsg={ok:true,t:"已保存并核对无误 · "+pad(d.getHours())+":"+pad(d.getMinutes())}}
  catch(e){S.rulesMsg={ok:false,t:"保存没有成功,改动还在,请检查网络后再点一次。"}}
  S.rulesSaving=false;render()}
/* 部位合并:每个基础部位选一个组;保存后首页按组判断 */
/* 部位合并(拖拽版):至少 6 个组方块,可以再加,最多 8 个;拖动部位或「先点部位再点组」来移动 */
function grpBoxes(){if(!S.grpBoxes)S.grpBoxes=HG.map(g=>g.bases.slice());return S.grpBoxes}
function boxesAssign(){return assignFromGroups(grpBoxes().filter(g=>g.length))}
function curAssign(){return S.grpBoxes?boxesAssign():assignFromGroups(HG.map(g=>g.bases))}
function grpChanged(){return !!S.grpBoxes&&stableStr(boxesAssign())!==stableStr(assignFromGroups(HG.map(g=>g.bases)))}
function grpMoveTo(b,i){const bx=grpBoxes();bx.forEach((g,j)=>{bx[j]=g.filter(x=>x!==b)});bx[i].push(b);bx[i].sort((x,y)=>BASES.indexOf(x)-BASES.indexOf(y));S.grpBoxes=bx.filter(g=>g.length); // 搬空的组自动消失
  S.grpSel=null;S.grpMsg=null;render()}
function mergeHtml(){const bx=S.grpBoxes||HG.map(g=>g.bases.slice());
  let h='<details class="menu-item" data-fold="s_merge"'+(foldOpen("s_merge",false)?' open':'')+'><summary><span class="mi-t">部位合并</span><span class="mi-v"></span><span class="chev"></span></summary><div class="mi-body">'
    +'<p class="mi-p">把常在同一天练的部位放进同一个方块,首页就把它们当成一个部位来判断要练还是休息。按住部位拖到别的方块;也可以先点部位,再点要放进的方块。只影响首页。</p>';
  if(S.grpMsg)h+='<div class="save-msg '+(S.grpMsg.ok?'ok':'err')+'" role="status">'+(S.grpMsg.ok?'✓ ':'')+esc(S.grpMsg.t)+'</div>';
  h+='<div class="gboxes">'+bx.map((g,i)=>'<div class="gbox'+(g.length?'':' empty')+(S.grpSel?' can':'')+'" data-gi="'+i+'"><div class="gb-h"><span>第 '+(i+1)+' 组</span><b>'+(g.length?esc(g.join("")):'空')+'</b></div><div class="gb-c">'
    +(g.length?g.map(b=>'<span class="gchip c-'+BASE_C[b]+(S.grpSel===b?' sel':'')+'" data-b="'+esc(b)+'" role="button" tabindex="0" aria-label="'+esc(b)+',在第 '+(i+1)+' 组">'+esc(b)+'</span>').join(""):'<span class="gb-e">拖到这里</span>')+'</div></div>').join("")
    +(bx.length<BASES.length?'<button class="gbox gadd" data-act="grpAddBox">+ 加一组</button>':'')+'</div>';
  if(grpChanged()||S.grpSaving)h+='<div class="rule-bar"><button class="ghost" data-act="grpDiscard"'+(S.grpSaving?' disabled':'')+'>放弃</button><button class="primary" data-act="grpSave"'+(S.grpSaving?' disabled':'')+'>'+(S.grpSaving?'保存中…':'保存')+'</button></div>';
  return h+'</div></details>'}
/* 拖拽:按下部位后移动超过几像素就开始拖;松手落在哪个方块就放进哪个。没移动就是「点选」 */
let gDrag=null;
document.addEventListener("contextmenu",ev=>{if(!ev.target.closest("input,textarea,[contenteditable],.ch-bub:not(.plan)"))ev.preventDefault()});
/* 禁止双指缩放(安卓靠 touch-action,iOS 靠拦截 gesture 事件) */
document.addEventListener("touchmove",ev=>{if(ev.touches&&ev.touches.length>1)ev.preventDefault()},{passive:false});
["gesturestart","gesturechange","gestureend"].forEach(t=>document.addEventListener(t,ev=>ev.preventDefault(),{passive:false}));
document.addEventListener("pointerdown",ev=>{const c=ev.target.closest(".gchip");if(!c)return;gDrag={b:c.dataset.b,x:ev.clientX,y:ev.clientY,el:c,ghost:null,moved:false};try{c.setPointerCapture(ev.pointerId)}catch(e){}});
document.addEventListener("pointermove",ev=>{if(!gDrag)return;const dx=ev.clientX-gDrag.x,dy=ev.clientY-gDrag.y;
  if(!gDrag.moved){if(Math.hypot(dx,dy)<6)return;gDrag.moved=true;const g=gDrag.el.cloneNode(true);g.classList.add("ghost");document.body.appendChild(g);gDrag.ghost=g;gDrag.el.classList.add("lifting")}
  ev.preventDefault();gDrag.ghost.style.left=ev.clientX+"px";gDrag.ghost.style.top=ev.clientY+"px";
  document.querySelectorAll(".gbox.over").forEach(x=>x.classList.remove("over"));const t=document.elementFromPoint(ev.clientX,ev.clientY);const bxEl=t&&t.closest(".gbox[data-gi]");if(bxEl)bxEl.classList.add("over")},{passive:false});
function endDrag(ev,cancel){if(!gDrag)return;const d=gDrag;gDrag=null;document.querySelectorAll(".gbox.over").forEach(x=>x.classList.remove("over"));if(d.ghost)d.ghost.remove();d.el.classList.remove("lifting");
  if(cancel)return;if(d.moved){const t=document.elementFromPoint(ev.clientX,ev.clientY);const bxEl=t&&t.closest(".gbox[data-gi]");if(bxEl){grpBoxes();grpMoveTo(d.b,+bxEl.dataset.gi)}}
  else{const bx=grpBoxes();if(S.grpSel&&S.grpSel!==d.b){const i=bx.findIndex(g=>g.includes(d.b));if(i>=0&&!bx[i].includes(S.grpSel)){grpMoveTo(S.grpSel,i);return}} // 已选中一个部位时,点别的组里的部位 = 放进那一组
    S.grpSel=S.grpSel===d.b?null:d.b;render()}}
document.addEventListener("pointerup",ev=>endDrag(ev,false));document.addEventListener("pointercancel",ev=>endDrag(ev,true));
async function grpSave(){if(S.grpSaving)return;const a=assignFromGroups(groupsFromAssign(curAssign()));S.grpSaving=true;render();
  try{if(S.db){const ref=S.db.doc(S.base+"/groups");await ref.set({assign:a});const back=await ref.get();const got=back.exists&&back.data()&&back.data().assign;if(stableStr(got)!==stableStr(a))throw new Error("verify")}
    S.grpSaved=a;applyGroups(groupsFromAssign(a));S.grpBoxes=null;S.grpSel=null;const d=new Date();S.grpMsg={ok:true,t:"已保存并核对无误 · "+pad(d.getHours())+":"+pad(d.getMinutes())}}
  catch(e){S.grpMsg={ok:false,t:"保存没有成功,改动还在,请检查网络后再点一次。"}}
  S.grpSaving=false;render()}
function rulesHtml(){let h='<details class="menu-item" id="dRule" data-fold="s_rule"'+(foldOpen("s_rule",false)?' open':'')+'><summary><span class="mi-t">每个部位歇几天</span><span class="mi-v"></span><span class="chev"></span></summary><div class="mi-body">'
  ;
  if(S.rulesMsg)h+='<div class="save-msg '+(S.rulesMsg.ok?'ok':'err')+'" role="status">'+(S.rulesMsg.ok?'✓ ':'')+esc(S.rulesMsg.t)+'</div>';
  h+='<p class="mi-p">这个部位哪天练过(做了任意一个动作),之后就休息这么多天再练。</p>';
  h+='<div class="rules">'+HG.map(g=>{const n=ruleCur(g.k),chg=n!==restDays(g.k);
    return '<div class="rule'+(chg?' chg':'')+'"><div class="rl"><b><i class="dot '+g.c+'"></i>'+esc(g.k)+'</b></div>'
      +'<div class="rs-step"><button data-act="ruleDec" data-p="'+esc(g.k)+'" aria-label="减少"'+(n<=RULE_MIN?' disabled':'')+'>−</button><span class="rv">休息 <b class="num">'+(n-1)+'</b> 天</span><button data-act="ruleInc" data-p="'+esc(g.k)+'" aria-label="增加"'+(n>=RULE_MAX?' disabled':'')+'>+</button></div>'
+'</div>'}).join("")+'</div>'
    ;
  if(rulesChanged()||S.rulesSaving)h+='<div class="rule-bar"><button class="ghost" data-act="ruleDiscard"'+(S.rulesSaving?' disabled':'')+'>放弃</button><button class="primary" data-act="ruleSave"'+(S.rulesSaving?' disabled':'')+'>'+(S.rulesSaving?'保存中…':'保存')+'</button></div>';
  return h+'</div></details>'}
function setCat(){return S.catDraft||catalog()}
function setDraft(list){S.catDraft=list;S.saveMsg=null;if(!draftDiff().n)S.catDraft=null;render()}
function draftDiff(){if(!S.catDraft)return {n:0,add:[],del:[]};const vis=l=>new Map(l.filter(e=>!e.hidden).map(e=>[e.id,e.name]));
  const a=vis(catalog()),b=vis(S.catDraft);const add=[...b].filter(([k])=>!a.has(k)).map(x=>x[1]),del=[...a].filter(([k])=>!b.has(k)).map(x=>x[1]);return {n:add.length+del.length,add,del}}
async function saveDraft(){const list=S.catDraft;if(!list||S.saving)return;S.saving=true;render();
  const n=list.filter(e=>!e.hidden).length,tm=()=>{const d=new Date();return pad(d.getHours())+":"+pad(d.getMinutes())};
  try{
    if(!S.db){S.catalog=clone(list);S.catDraft=null;S.saveMsg={ok:true,t:"已保存 · "+n+" 个动作 · "+tm()+"(未连接云端,只在本页有效)"}}
    else{const ref=S.db.doc(S.base+"/catalog");await ref.set({list:clone(list)});
      const back=await ref.get();const got=back.exists&&back.data()&&back.data().list;
      if(stableStr(got)!==stableStr(list))throw new Error("verify");
      S.catalog=clone(list);S.catDraft=null;S.saveMsg={ok:true,t:"已保存并核对无误 · 共 "+n+" 个动作 · "+tm()}}
  }catch(e){S.saveMsg={ok:false,t:"保存没有成功,改动还在,请检查网络后再点一次保存。"}}
  S.saving=false;render()}
function exOn(id){const list=clone(setCat());const ex=list.find(e=>e.id===id);
  if(ex){delete ex.hidden}else{const it=libItems().find(e=>e.id===id);if(!it)return;list.push(it)}
  setDraft(list)}
function exOff(id){const list=clone(setCat());const i=list.findIndex(e=>e.id===id);if(i<0)return;
  if(sessions(id).length)list[i].hidden=true;else list.splice(i,1);setDraft(list)}


/* ---------- 打气 ---------- */
const QUICK=[];
