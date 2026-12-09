/* 训练日记 · core.js — 基础:部位分组、新手引导、工具函数、本地缓存、云端同步、启动(boot)、页面切换(render)
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */

/* 基础部位(8 个)+ 用户自定义合并:同一组的基础部位在首页等处当成一个部位 */
const BASES=["胸","肩","背","手臂","核心","臀","腿","有氧","拉伸"];
const BASE_C={胸:"upper",肩:"upper",背:"upper",手臂:"upper",核心:"core",臀:"lower",腿:"lower",有氧:"cardio",拉伸:"stretch"};
const DEF_GROUPS=[["胸","肩"],["背","手臂"],["臀","腿"],["核心"],["有氧"],["拉伸"]];
/* GROUPS:8 个基础部位,统计/历史/设置都用它;HG:用户合并后的组,只在首页判断要练/休息时用 */
const GROUPS=BASES.map(b=>({k:b,c:BASE_C[b],bases:[b]}));const HG=[];let NEWP=[];
function normGroups(gs){const seen=new Set(),out=[];(gs||[]).forEach(a=>{const b=(a||[]).filter(x=>BASES.includes(x)&&!seen.has(x));b.forEach(x=>seen.add(x));if(b.length)out.push(b.sort((x,y)=>BASES.indexOf(x)-BASES.indexOf(y)))});
  BASES.forEach(x=>{if(!seen.has(x))out.push([x])});return out.sort((a,b)=>BASES.indexOf(a[0])-BASES.indexOf(b[0]))}
function groupsFromAssign(a){const m={};BASES.forEach(b=>{const k=a&&a[b]!=null?String(a[b]):"s_"+b;(m[k]=m[k]||[]).push(b)});return normGroups(Object.values(m))}
function assignFromGroups(gs){const a={};normGroups(gs).forEach((g,i)=>g.forEach(b=>a[b]=i));return a}
function applyGroups(gs){const n=normGroups(gs);HG.splice(0,HG.length,...n.map(a=>({k:a.join(""),c:BASE_C[a[0]],bases:a})));NEWP=HG.map(g=>g.k);if(typeof rebuildLib==="function"&&typeof LIB!=="undefined")rebuildLib()}
function groupOfBase(b){const g=HG.find(g=>g.bases.includes(b));return g?g.k:b}
const CORE_IDS=["plank","side_plank","ab_crunch","cable_crunch","leg_raise","russian_twist","torso_rot","ab_wheel","dead_bug"];
/* 复合动作:一次调动大面积肌群,建议先练 */
const COMPOUND_IDS=new Set(["bench_press","db_press","chest_press","incline_press","push_up","shoulder_press","db_shoulder_press","pull_up","assisted_pullup","lat_pulldown","seated_row","bb_row","db_row","dips","hip_thrust","rdl","bulgarian","squat","smith_squat","hack_squat","leg_press","lunge","deadlift"]);
function isCompound(ex){return COMPOUND_IDS.has(ex.id)||(!!ex.custom&&/深蹲|硬拉|卧推|臀推|划船|引体|推举|腿举|箭步|分腿蹲/.test(ex.name||""))?1:0}
/* 新用户引导:第一次进来弹窗选动作 */
const OB_REC=["chest_press","pec_fly","shoulder_press","lateral_raise","lat_pulldown","seated_row","bicep_curl","tricep_pushdown","hip_thrust","squat","leg_press","leg_curl","plank","ab_crunch","treadmill"];
function obOpen(){S.ob={sel:[],unit:"磅",step:1};$("ob").hidden=false;renderOb()}
function renderOb(){const o=S.ob;if(!o)return;let h;
  if(o.step===2){const sk=!o.n;
    const F=[["👆","长按首页的部位","安排它从哪天开始练,比如把「腿」挪到明天。"],["⚙️","设置里自己定规则","新增自定义动作,决定每个部位练完要休息几天。"],["📈","「进步」看变化","最大重量、训练容量、次数的曲线,还有每个部位的周环比。"],["🏋️","「一起练」","和朋友互发今天要练的动作,实时看彼此的进度。"]];
    h='<div class="ob-done"><div class="ob-big">'+(sk?'👋':'🎉')+'</div><h2 id="obTitle">'+(sk?'没问题,稍后再选':'设置好了!')+'</h2>'
     +'<p>'+(sk?'随时在首页点「选择动作」,或去 <b>「设置 → 训练动作」</b> 添加。':'已添加 '+o.n+' 个动作,首页会按部位告诉你今天该练什么。以后想增减,去 <b>「设置 → 训练动作」</b> 修改。')+'</p>'
     +'<div class="ob-feat"><div class="ob-ft">这些功能可以帮你练得更好</div>'+F.map(([i,t,d])=>'<div class="ob-f"><span class="ob-fi">'+i+'</span><span><b>'+t+'</b><small>'+d+'</small></span></div>').join("")+'</div>'
     +'<button class="primary ob-go" data-act="obClose">'+(sk?'知道了':'开始训练')+'</button></div>';
    $("obBody").innerHTML=h;$("obBody").scrollTop=0;return}
  const items=libItems(),by={};items.forEach(it=>{const b=BASE_BY_ID[it.id]||it.part;(by[b]=by[b]||[]).push(it)});
  h='<div class="mm-h"><b id="obTitle">欢迎!先选你常练的动作</b></div><p class="ob-p">点一下选中,再点取消。不确定的话,用下面的「常用推荐」一键选上。</p>'
   +'<div class="ob-tools"><button class="chip" data-act="obRec">✨ 常用推荐</button>'+(o.sel.length?'<button class="chip" data-act="obClear">清空</button>':'')+'<span class="ob-unit">重量单位 '+["磅","公斤"].map(u=>'<button class="chip" data-act="obUnit" data-v="'+u+'" aria-pressed="'+(o.unit===u)+'">'+u+'</button>').join("")+'</span></div>'
   +'<div class="ob-list">'+BASES.filter(b=>by[b]).map(b=>'<div class="ob-g"><div class="ob-gn"><i class="dot '+(BASE_C[b]||"upper")+'"></i>'+esc(b)+'<small>'+by[b].filter(it=>o.sel.includes(it.id)).length+'/'+by[b].length+'</small></div><div class="chips">'+by[b].map(it=>'<button class="chip ob-x" data-act="obPick" data-id="'+esc(it.id)+'" aria-pressed="'+o.sel.includes(it.id)+'">'+esc(it.name)+'</button>').join("")+'</div></div>').join("")+'</div>'
   +'<div class="ob-foot"><button class="ghost" data-act="obSkip">稍后再选</button><button class="primary" data-act="obSave"'+(o.sel.length?'':' disabled')+'>'+(o.saving?'保存中…':'完成'+(o.sel.length?'('+o.sel.length+')':''))+'</button></div>';
  const sc=$("obBody").querySelector(".ob-list"),top=sc?sc.scrollTop:0;$("obBody").innerHTML=h;const sc2=$("obBody").querySelector(".ob-list");if(sc2)sc2.scrollTop=top}
async function obSave(){const o=S.ob;if(!o||!o.sel.length||o.saving)return;o.saving=true;renderOb();
  /* 保险:保存前先问一下云端是不是已经有动作列表了,有的话直接用云端的,绝不覆盖 */
  if(S.db&&S.base){try{const sn=await S.db.doc(S.base+"/catalog").get({source:"server"});const v=sn.exists?sn.data():null;
    if(v&&Array.isArray(v.list)&&v.list.length){S.catalog=clone(v.list);S.catReady=true;saveCache();S.ob=null;o.saving=false;const m=$("ob");if(m)m.hidden=true;render();return}}catch(e){}}
  const lib=libItems(),list=o.sel.map(id=>{const it=clone(lib.find(e=>e.id===id));if(it.kind!=="cardio"&&it.kind!=="time"&&!(it.variants||[]).includes("自重"))it.units={[(it.variants||[])[0]||""]:o.unit};return it});
  S.catDraft=list;await saveDraft();o.saving=false;
  if(S.saveMsg&&!S.saveMsg.ok){renderOb();return}
  S.saveMsg=null;o.step=2;o.n=list.length;renderOb();render()}
const GLUTE_IDS=["hip_thrust","glute_bridge","glute_kick","cable_kickback","hip_abd","single_leg_ext","rotary_hip"];
const BASE_BY_ID={};
function isCore(e){return e.part==="核心"||e.group==="核心"||CORE_IDS.includes(e.id)||/卷腹|平板|举腿|转体|健腹|死虫|腹肌/.test(e.name||"")}
function isTri(e){return ["tricep_pushdown","overhead_ext","tricep_ext","dips"].includes(e.id)||/三头|下压|臂屈伸|双杠/.test(e.name||"")}
function baseOf(e){if(e.base&&BASES.includes(e.base))return e.base;if(BASE_BY_ID[e.id])return BASE_BY_ID[e.id];
  const P=e.part||"",G=e.group||"",n=e.name||"";
  if(e.kind==="cardio"||P==="有氧")return "有氧";if(P==="拉伸"||G==="拉伸")return "拉伸";if(isCore(e))return "核心";
  if(BASES.includes(P))return P;if(P==="大腿"||P==="小腿")return "腿";
  if(/臀|髋外展|后踢/.test(n))return "臀";if(G==="臀腿"||P==="臀腿"||/腿|蹲|硬拉|提踵|髋内收/.test(n))return "腿";
  if(isTri(e)||/弯举|二头|三头/.test(n))return "手臂";
  if(/肩|推举|平举|飞鸟|面拉/.test(n))return "肩";if(/背|划船|下拉|引体/.test(n))return "背";
  if(/胸|卧推|夹胸|俯卧撑/.test(n)||P.includes("胸"))return "胸";return "背"}
function partOf(e){return groupOfBase(baseOf(e))}
const UNITS=["磅","公斤","刻度"];
const WD=["周日","周一","周二","周三","周四","周五","周六"];
const DEFAULT_CATALOG=[
 {id:"chest_press",name:"坐姿推胸",group:"上肢",part:"胸"},
 {id:"pec_fly",name:"蝴蝶机夹胸",group:"上肢",part:"胸"},
 {id:"lateral_raise",name:"侧平举",group:"上肢",part:"肩",variants:["机器","哑铃"]},
 {id:"shoulder_press",name:"肩推",group:"上肢",part:"肩"},
 {id:"rear_fly",name:"反向飞鸟",group:"上肢",part:"肩"},
 {id:"seated_row",name:"坐姿划船",group:"上肢",part:"背"},
 {id:"lat_pulldown",name:"高位下拉",group:"上肢",part:"背"},
 {id:"pull_up",name:"引体向上",group:"上肢",part:"背"},
 {id:"tricep_pushdown",name:"绳索下压",group:"上肢",part:"手臂"},
 {id:"bicep_curl",name:"二头弯举",group:"上肢",part:"手臂",variants:["杠铃","哑铃","机器"]},
 {id:"overhead_ext",name:"哑铃颈后臂屈伸",group:"上肢",part:"手臂"},
 {id:"leg_press",name:"腿举机",group:"臀腿",part:"大腿"},
 {id:"leg_curl",name:"腿弯举",group:"臀腿",part:"大腿"},
 {id:"leg_ext",name:"坐姿屈伸",group:"臀腿",part:"大腿"},
 {id:"hip_add",name:"髋内收",group:"臀腿",part:"大腿"},
 {id:"glute_kick",name:"后踢机",group:"臀腿",part:"臀"},
 {id:"hip_abd",name:"髋外展",group:"臀腿",part:"臀"},
 {id:"calf_raise",name:"提踵",group:"臀腿",part:"小腿"},
 {id:"plank",name:"平板支撑",group:"核心",part:"核心",kind:"time"},
 {id:"ab_crunch",name:"卷腹机",group:"核心",part:"核心",variants:["自重"]},
 {id:"torso_rot",name:"躯干旋转",group:"核心",part:"核心"}
];

const S={fold:{mine:false,add:true},theme:"auto",db:null,days:{},pending:{},queue:{},inflight:{},catalog:null,loaded:false,
  tab:"train",date:todayStr(),group:"胸肩",onlyTodo:false,draft:null,sheetMode:null,
  progEx:null,progSeries:null,progMetric:"top",dates:null};

/* ---------- 小工具 ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
function pad(n){return String(n).padStart(2,"0")}
function fmtD(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function todayStr(){return fmtD(new Date())}
function toDate(s){const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)}
function shift(s,n){const d=toDate(s);d.setDate(d.getDate()+n);return fmtD(d)}
function ts(s){const [y,m,d]=s.split("-").map(Number);return Date.UTC(y,m-1,d)}
function gap(a,b){return Math.round((ts(b)-ts(a))/864e5)}
function md(s){return s.slice(5).replace("-","/")}
function ago(s){const n=gap(s,todayStr());return n===0?"今天":n===1?"昨天":n===2?"前天":n>0?n+" 天前":md(s)}
function wText(ex,e){if(ex.kind==="cardio"){const m=cardioMin(e);return {t:m?nf(m):"–",u:"分钟"}}if(ex.kind==="time")return {t:"",u:"秒"};const ws=[...new Set((e.sets||[]).map(s=>s.w).filter(w=>w!=null))];
  if(!ws.length)return {t:"–",u:""};if(ws.every(w=>w===0))return {t:"空载",u:""};
  return {t:ws.length>1?nf(Math.min(...ws))+"～"+nf(Math.max(...ws)):nf(ws[0]),u:unitOf(ex,e)}}
function weekStart(s){const d=toDate(s);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return fmtD(d)}
function num(v){if(v==null)return null;const t=String(v).replace(/[,，]/g,".").trim();if(t==="")return null;const n=parseFloat(t);return isFinite(n)?n:null}
function nf(n){return n==null?"":String(Math.round(n*100)/100)}

function catalog(){const c=S.catalog||(S.db?[]:DEFAULT_CATALOG);c.forEach(e=>{if(e.id==="hike"&&(e.name!=="徒步"||(e.fields||[]).length!==1)){e.name="徒步";e.fields=["t"]} /* 徒步只记时长 */if(e.id==="dead_bug"&&e.kind==="time"){delete e.kind;if(!e.variants||!e.variants.length)e.variants=["自重"]} /* 死虫式改成按次数 */if(!e.base)e.base=baseOf(e);e.part=e.base;e.group=e.base}); // 统计用基础部位;首页再按合并分组
 const ab=c.find(e=>e.id==="ab_crunch");if(ab&&!(ab.variants||[]).includes("自重"))ab.variants=[...(ab.variants||[]),"自重"];return c}
const isBW=v=>v==="自重";
function exById(id){return catalog().find(e=>e.id===id)}
function day(d){return S.pending[d]||S.days[d]||null}
function allDates(){ if(!S.dates){const set=new Set([...Object.keys(S.days),...Object.keys(S.pending)]);S.dates=[...set].filter(d=>day(d)).sort()} return S.dates }
function sessions(exId){const out=[];for(const d of allDates()){const e=day(d).entries&&day(d).entries[exId];if(e)out.push({date:d,e})}return out}
/* 有氧:每次记录可以有好几段,每段的字段由动作决定(跑步机:时间/速度/坡度…) */
const CF={t:{l:"时间",u:"分钟"},spd:{l:"速度",u:""},inc:{l:"坡度",u:"%"},lvl:{l:"档位",u:""},res:{l:"阻力",u:""},dist:{l:"距离",u:"km"},distm:{l:"距离",u:"米"},floors:{l:"层数",u:"层"},elev:{l:"爬升",u:"米"},cnt:{l:"个数",u:"个"}};
function cardioFields(ex){return ex.fields&&ex.fields.length?ex.fields:["t"]}
function cardioMin(e){return (e.sets||[]).reduce((a,s)=>a+(s.t||0),0)}
function segText(ex,s){return cardioFields(ex).filter(f=>s[f]!=null).map(f=>f==="t"?nf(s.t)+"分钟":CF[f].l+" "+nf(s[f])+CF[f].u).join(" · ")}
function cardioText(ex,e){return (e.sets||[]).map(s=>segText(ex,s)).filter(Boolean).join(" / ")||(e.note||"")}
function cardioBrief(ex,e){const s=(e.sets||[])[0]||{};return cardioFields(ex).filter(f=>f!=="t"&&s[f]!=null).map(f=>CF[f].l+nf(s[f])+CF[f].u).join(" ")+((e.sets||[]).length>1?" 等"+e.sets.length+"段":"")}
function unitOf(ex,e){if(ex.kind==="cardio")return "分钟";return ex.kind==="time"?"秒":(e.unit||(ex.units&&ex.units[e.variant||""])||"")}
function sKey(ex,e){return (e.variant||"")+"|"+unitOf(ex,e)}
/* 助力类动作(引体向上用的是助力配重):重量越小越强,对比时反过来算 */
function isAssist(ex){return !!ex&&(ex.id==="pull_up"||ex.id==="assisted_pullup"||/辅助|助力|assist/i.test(ex.name||""))}
/* 递减组:一组里有好几段重量(比如 12 磅→7 磅→4 磅),每段各自的次数。存成 {w,r,d:[{w,r},…]} */
function segs(sets){const o=[];(sets||[]).forEach(s=>{o.push(s);(s.d||[]).forEach(x=>o.push(x))});return o}
function repsOf(s){return (s.r||0)+(s.d||[]).reduce((a,x)=>a+(x.r||0),0)}
function metric(ex,e){const sets=e.sets||[];
  if(ex.kind==="cardio"){const m=cardioMin(e);return {top:m||null,vol:m,reps:0,n:sets.length}}
  if(ex.kind==="time"){const rs=sets.map(s=>s.r).filter(r=>r!=null);return {top:rs.length?Math.max(...rs):null,vol:rs.reduce((a,b)=>a+b,0),reps:rs.reduce((a,b)=>a+b,0),n:sets.length}}
  const ws=sets.map(s=>s.w).filter(w=>w!=null);
  const sg=segs(sets);return {top:ws.length?(isAssist(ex)?Math.min(...ws):Math.max(...ws)):null,vol:sg.reduce((a,s)=>a+(s.w||0)*(s.r||0),0),reps:sg.reduce((a,s)=>a+(s.r||0),0),n:sets.length}}
function repsStr(sets){if(sets.every(s=>s.r==null))return "";
  return sets.map(s=>(s.r==null?"–":s.r)+((s.d||[]).length?"+"+s.d.map(x=>x.r==null?"–":x.r).join("+"):"")+(s.f?"力竭":"")).join("/")}
/* 每组次数固定按 4 列显示,多于 4 组时换行 */
function cells(sets){const n=Math.max(4,sets.length);let h='<span class="rs">';
  for(let i=0;i<n;i++){const s=sets[i],has=s&&s.r!=null,dp=s&&(s.d||[]).length;h+='<i class="'+(has?"":"z")+(s&&s.f?" f":"")+(dp?" dp":"")+'"'+(dp?' title="递减组 '+esc(repsStr([s]))+'"':s&&s.f?' title="力竭"':'')+'>'+(has?nf(dp?repsOf(s):s.r):"·")+'</i>'}
  return h+'</span>'}
function fmtEntry(ex,e,html){const sets=e.sets||[],u=unitOf(ex,e),time=ex.kind==="time";
  if(ex.kind==="cardio"){const t=cardioText(ex,e);return html?'<span class="en"><span class="nr cdt">'+esc(t)+'</span></span>':t}
  if(!sets.length)return e.note?esc(e.note):"";
  let head="";
  if(!time){const ws=[...new Set(segs(sets).map(s=>s.w).filter(w=>w!=null))];
    if(!ws.length&&isBW(e.variant))head="自重";
    if(ws.length){const zero=ws.every(w=>w===0);const t=zero?"空载":ws.length>1?nf(Math.min(...ws))+"～"+nf(Math.max(...ws)):nf(ws[0]);
      head=(html&&!zero?'<span class="num">'+t+'</span>':t)+(!zero&&u?" "+esc(u):"")}}
  const hasR=sets.some(s=>s.r!=null);
  if(html)return '<span class="en">'+'<span class="wt'+(time?' wt-t':'')+'">'+(time?'计时 · 秒':head)+'</span>'+(hasR?cells(sets):'<span class="nr">未记次数</span>')+'</span>';
  return [head,hasR?repsStr(sets)+(time?" 秒":""):"未记次数"].filter(Boolean).join(" · ")}
function lastBefore(exId,date,variant){const ss=sessions(exId).filter(s=>s.date<date&&(variant===undefined||(s.e.variant||"")===variant));return ss.length?ss[ss.length-1]:null}
function isPR(ex,date){const e=day(date)&&day(date).entries&&day(date).entries[ex.id];if(!e)return false;const k=sKey(ex,e),top=metric(ex,e).top;if(top==null)return false;
  const prev=sessions(ex.id).filter(s=>s.date<date&&sKey(ex,s.e)===k).map(s=>metric(ex,s.e).top).filter(v=>v!=null);
  return prev.length>0&&(isAssist(ex)?top<Math.min(...prev):top>Math.max(...prev))}

/* ---------- 云端读写 ---------- */
function setSync(t,err){if(S.sandbox){t="测试模式";err=true}const el=$("sync");const ok=!err&&/^已(同步|保存)/.test(t);el.textContent=ok?"✓":t;el.title=t;el.setAttribute("aria-label",t);el.classList.toggle("err",!!err);el.classList.toggle("ok",ok)}
async function writeDay(date,data){const ref=S.db.collection(S.base+"/train/days").doc(date);const empty=!data||(!Object.keys(data.entries||{}).length&&!data.note);
  const go=()=>empty?ref.delete():ref.set(data);
  try{await go()}catch(e){if(e&&e.code==="unavailable"){await new Promise(r=>setTimeout(r,600+Math.random()*600));await go()}else throw e}}
function saveDay(obj){S.pending[obj.date]=obj;S.dates=null;S.queue[obj.date]=obj;savePend();pump(obj.date);render();if(obj.date===todayStr()&&typeof syncPlans==="function")syncPlans()}
/* ---------- 离线:本机缓存 + 待同步队列 ---------- */
// 云端的数据在这台手机上留一份,打开时先显示;没网时记的训练先存在手机里,有网后自动补传
function lsGet(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}}
function lsSet(k,v){if(S.sandbox)return;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
/* 新用户测试模式:不连云端、不读写本机记录,刷新前一直有效,点「退出测试」回到自己的账号 */
function sbOn(){try{return localStorage.getItem("tl_sandbox")==="1"}catch(e){return false}}
function sbEnter(){try{localStorage.setItem("tl_sandbox","1")}catch(e){}location.reload()}
function sbExit(){try{localStorage.removeItem("tl_sandbox")}catch(e){}location.reload()}
function pendKey(){return "tl_pend_"+(S.uid||S.cacheUid||"")}
function savePend(){if(!(S.uid||S.cacheUid))return;lsSet(pendKey(),S.pending)}
let cacheT=null;
function saveCache(){if(!S.uid)return;clearTimeout(cacheT);cacheT=setTimeout(()=>{lsSet("tl_cache_"+S.uid,{days:S.days,catalog:S.catalog,rules:S.rules||{},grp:S.grpSaved||null,at:Date.now()});lsSet("tl_lastuid",S.uid)},800)}
function loadCache(){const uid=lsGet("tl_lastuid");if(!uid)return false;const c=lsGet("tl_cache_"+uid);S.cacheUid=uid;
  const pend=lsGet("tl_pend_"+uid)||{};Object.keys(pend).forEach(d=>{if(pend[d]&&pend[d].date){S.pending[d]=pend[d];S.queue[d]=pend[d]}});
  if(!c)return Object.keys(S.pending).length>0;
  S.days=c.days||{};S.dates=null;S.loaded=true;if(Array.isArray(c.catalog)){S.catalog=clone(c.catalog);S.catReady=true}
  S.rules=c.rules||{};if(c.grp){S.grpSaved=c.grp;applyGroups(groupsFromAssign(c.grp))}S.fromCache=true;return true}
function pendCount(){return Object.keys(S.pending).length}
function flushAll(){if(!S.db)return;Object.keys(S.queue).forEach(d=>pump(d))}
addEventListener("online",()=>{if(S.db)flushAll();else if(S.offline){if($("sheet").hidden)location.reload();else S.reloadOnClose=true}});
const withTimeout=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(Object.assign(new Error("timeout"),{code:"timeout"})),ms))]);
async function pump(date){ if(!S.db){setSync("离线 · 已存在手机里,联网后自动同步");return}
  if(S.inflight[date])return;S.inflight[date]=true;setSync("保存中…");
  try{while(S.queue[date]!==undefined){const data=S.queue[date];delete S.queue[date];try{await withTimeout(writeDay(date,data),15000)}catch(e){if(S.queue[date]===undefined)S.queue[date]=data;throw e}
      if(S.queue[date]===undefined){const empty=!Object.keys(data.entries||{}).length&&!data.note;if(empty)delete S.days[date];else S.days[date]=data;delete S.pending[date];S.dates=null;savePend();saveCache()}}
    setSync(pendCount()?"还有 "+pendCount()+" 天的记录待同步":"已保存到云端")}
  catch(e){const q=e&&e.code==="quota_exceeded";setSync(q?"云端空间已满,保存失败":"网络不好 · 已存在手机里,稍后自动重试",q);
    if(!q){clearTimeout(S.retryT&&S.retryT[date]);S.retryT=S.retryT||{};S.retryT[date]=setTimeout(()=>pump(date),15000)}}
  finally{S.inflight[date]=false}}
let catChain=Promise.resolve();
/* 自动找回:记录里出现过、动作列表里却没有的动作(正常删除有记录的动作只会隐藏,不会消失),说明动作列表被意外覆盖了,直接补回来 */
function repairCatalog(){if(!S.db||!S.base||!S.loaded||S.fromCache||!S.catReady||!S.catServer||S.catW>0||S.repairing)return;
  const have=new Set((S.catalog||[]).map(e=>e.id)),lib=libItems(),last={};
  Object.keys(S.days||{}).sort().forEach(d=>{const en=(S.days[d]||{}).entries||{};Object.keys(en).forEach(id=>{last[id]=en[id]})});
  const miss=Object.keys(last).filter(id=>!have.has(id)&&lib.some(e=>e.id===id));if(!miss.length)return;
  S.repairing=true;const list=clone(S.catalog||[]);
  miss.forEach(id=>{const it=clone(lib.find(e=>e.id===id)),en=last[id]||{};if(en.unit&&it.kind!=="cardio"&&it.kind!=="time")it.units={[en.variant||(it.variants||[])[0]||""]:en.unit};list.push(it)});
  saveCatalog(list);setTimeout(()=>{S.repairing=false},3000);
  try{tlToast("已从训练记录里自动找回 "+miss.length+" 个动作")}catch(e){}}
/* 一次性数据修正(2026-12):马克的「后踢机」早期把档位记成了几十(60 = 6 档),统一除以 10、单位改成「刻度」。只对他的账号执行一次 */
async function fixKickback(){try{const fu=window.FB&&FB.user&&FB.user();if(!fu||String(fu.email||"").toLowerCase()!=="ke.ma.daily@gmail.com")return;
  if(!S.db||!S.base||S.fromCache||S.kbFixing)return;S.kbFixing=true;
  const ref=S.db.doc(S.base+"/migr"),sn=await ref.get({source:"server"});if(sn.exists&&(sn.data()||{}).kick10)return;
  let n=0;Object.keys(S.days||{}).sort().forEach(d=>{const day=S.days[d],e=day&&day.entries&&day.entries.glute_kick;if(!e||!Array.isArray(e.sets))return;
    let ch=false;const fx=s=>{if(s&&typeof s.w==="number"&&s.w>=10){s.w=Math.round(s.w)/10;ch=true}(s&&s.d||[]).forEach(fx)};
    const ne=clone(e);ne.sets.forEach(fx);if(ne.unit!=="刻度"){ne.unit="刻度";ch=true}
    if(ch){const obj=clone(day);obj.date=d;obj.entries.glute_kick=ne;saveDay(obj);n++}});
  await ref.set({kick10:true,n,t:Date.now()},{merge:true});if(n)try{tlToast("已把后踢机 "+n+" 天的旧记录改成档位")}catch(e){}}catch(e){console.error("fixKickback",e);S.kbFixing=false}}
async function histOpen(){const m=$("bkMsg"),box=$("histBox");if(!box)return;if(!S.db){if(m)m.textContent="连上云端后才能查看。";return}
  box.innerHTML='<div class="sync">正在读取…</div>';
  try{const q=await S.db.collection(S.base+"/catalog_hist/v").orderBy("t","desc").limit(15).get();
    if(!q.docs.length){box.innerHTML='<div class="sync" style="white-space:normal">还没有历史版本。以后每次改动作列表,旧版本都会自动留一份在这里。</div>';return}
    box.innerHTML='<div class="hist-list">'+q.docs.map(d=>{const v=d.data()||{},dt=new Date(v.t||+d.id);return '<button class="ghost hist-row" data-act="histRestore" data-id="'+esc(d.id)+'">'+(dt.getMonth()+1)+'月'+dt.getDate()+'日 '+String(dt.getHours()).padStart(2,"0")+':'+String(dt.getMinutes()).padStart(2,"0")+' 之前 · '+(v.n!=null?v.n:(v.list||[]).length)+' 个动作</button>'}).join("")+'</div>'}
  catch(e){box.innerHTML='<div class="sync">读取失败,请稍后再试。</div>'}}
async function histRestore(id){try{const sn=await S.db.doc(S.base+"/catalog_hist/v/"+id).get();const v=sn.exists?sn.data():null;if(!v||!Array.isArray(v.list))return;
    if(!confirm("把动作列表恢复成这个版本("+v.list.filter(e=>!e.hidden).length+" 个动作)?训练记录不受影响。"))return;
    S.histAt=0;saveCatalog(clone(v.list));const m=$("bkMsg");if(m)m.textContent="已恢复。";const b=$("histBox");if(b)b.innerHTML=""}catch(e){}}
function saveCatalog(list){const prev=Array.isArray(S.catalog)?clone(S.catalog):null;S.catalog=list;render();if(!S.db)return;const body={list:clone(list)};S.catW=(S.catW||0)+1;
  /* 每次改动作列表前,把旧版本留一份(10 分钟内连续改只留最早那份),随时可以在「设置 → 备份」里恢复 */
  if(prev&&prev.length&&(!S.histAt||Date.now()-S.histAt>600000)&&JSON.stringify(prev)!==JSON.stringify(list)){S.histAt=Date.now();const ts=Date.now();
    catChain=catChain.then(()=>S.db.doc(S.base+"/catalog_hist/v/"+ts).set({list:prev,t:ts,n:prev.filter(e=>!e.hidden).length})).catch(()=>{})}
  catChain=catChain.then(()=>S.db.doc(S.base+"/catalog").set(body)).then(()=>setSync("已保存到云端"),()=>setSync("动作列表保存失败",true)).finally(()=>{S.catW--;S.catAt=Date.now()})}

/* 第一次打开时,如果有人提前为这个账号准备了动作和历史记录(imports/<邮箱>),就搬进自己的私有空间 */
async function importPending(db,usr){let email="";try{email=((await usr.me()).email||"").toLowerCase()}catch(e){}
  let ref=null,snap=null;
  if(email){ref=db.doc("imports/"+email);snap=await ref.get();if(!snap.exists)snap=null}
  if(!snap){let owner=true;try{owner=await usr.isOwner()}catch(e){}
    if(!owner){const q=await db.collection("imports").limit(2).get();if(q.docs.length===1){snap=q.docs[0];ref=db.doc("imports/"+snap.id)}}}
  if(!snap)return;const v=snap.data()||{};setSync("正在导入你的记录…");
  const days=v.days||{};for(const d of Object.keys(days))await db.collection(S.base+"/train/days").doc(d).set(days[d]);
  if(Array.isArray(v.catalog))await db.doc(S.base+"/catalog").set({list:v.catalog});
  try{await ref.delete()}catch(e){}}
async function boot(){ if(sbOn()){S.sandbox=true;S.skin="default";applySkin();S.db=null;S.catalog=[];S.catReady=true;S.loaded=true;S.days={};S.dates=null;S.plan={};
    const b=$("banner");b.hidden=false;b.classList.add("sb-banner");b.innerHTML='🧪 新用户测试模式 · 这里的操作不会保存,也不影响你的真实记录<button class="tbtn" data-act="sbExit" style="margin-left:6px">退出测试</button>';setSync("测试模式",true);render();return}
  S.lastEx=lsGet("tl_lastex");S.lpTip=!!lsGet("tl_lptip");{const u=lsGet("tl_lastuid");if(u)S.plan=lsGet("tl_plan_"+u)||{}}const hadCache=loadCache();render();
  if(hadCache)setSync(pendCount()?"本机记录 · "+pendCount()+" 天待同步":"正在连接云端…");
  let db=null;try{db=window.claude&&window.claude.use?await window.claude.use("db"):null}catch(e){db=null}
  S.db=db;
  let uid=null,usr=null;if(db){try{usr=await window.claude.use("user");uid=usr?await usr.id():null}catch(e){uid=null}}
  if(!db||!uid){S.db=null;S.offline=true;const b=$("banner");b.hidden=false;
    if(hadCache){setSync("离线",true);b.innerHTML='现在没连上网,显示的是这台手机上保存的记录。离线时记的训练会先存在手机里,联网后自动同步。<button class="tbtn" data-act="reconnect" style="margin-left:6px">重新连接</button>'}
    else{setSync("未连接云端",true);b.innerHTML='现在连不上云端,这台手机上也还没有保存过记录。请联网后重新打开。<button class="tbtn" data-act="reconnect" style="margin-left:6px">重新连接</button>'}
    render();return}
  // 换了账号:丢掉别人的本机缓存
  if(S.cacheUid&&S.cacheUid!==uid){S.days={};S.dates=null;S.catalog=null;S.catReady=false;S.loaded=false;S.pending={};S.queue={};S.rules={};S.grpSaved=null;applyGroups(DEF_GROUPS);render()}
  // 每个人的记录和动作列表都存在自己的私有空间里,互相看不到
  S.prevUid=S.cacheUid;S.base="data/users/"+uid;S.uid=uid;S.usr=usr;S.cacheUid=uid;lsSet("tl_lastuid",uid);
  // 上次没网时存在手机里的记录,现在补传
  setTimeout(flushAll,0);
  // 打气留言板:所有人共享,按时间倒序
  db.collection("cheers").orderBy("t","desc").limit(200).onSnapshot(snap=>{S.cheers=snap.docs.map(d=>Object.assign({id:d.id},d.data()));if(S.tab==="cheer"){renderCheer();markSeen()}updDot();runMigrate()},()=>{});
  // 打气已读位置存在自己的私有空间,手机和电脑同步
  db.doc(S.base+"/ui").onSnapshot(sn=>{const v=sn.exists?sn.data():null;if(v&&v.skin&&v.skin!==S.skin){S.skin=v.skin;applySkin();try{localStorage.setItem("tl_skin",v.skin)}catch(e){}render()}
    else if(!(v&&v.skin)){ /* 云端没存过主题:同一账号沿用本机的;新账号一律用默认主题 */
      if(S.prevUid===uid&&S.skin&&S.skin!=="default")db.doc(S.base+"/ui").set({skin:S.skin}).catch(()=>{});
      else if(S.skin&&S.skin!=="default"){S.skin="default";applySkin();try{localStorage.setItem("tl_skin","default")}catch(e){}render()}}},()=>{});
  S.body=lsGet("tl_body_"+uid)||{};{const lb=lsGet("tl_bs_"+uid);if(lb){S.bshareOn=!!lb.on;S.bsLocalT=lb.t||0;if(lb.waist===false)S.bsWaist=false}const bp=lsGet("tl_bodyu_"+uid);if(bp){S.bodyWU=bp.wu||S.bodyWU;S.bodyCU=bp.cu||S.bodyCU}}
  watchShare(db,uid);if(S.bshareOn)setTimeout(publishShare,3000);
  /* 体重比赛对所有参赛的人公开:订阅所有 on=true 的人 */
  db.collection("bodyshare").where("on","==",true).limit(300).onSnapshot(sn=>{const seen={};sn.docs.forEach(d=>{seen[d.id]=1;if(d.id!==S.uid)S.bshare[d.id]=d.data()});Object.keys(S.bshare).forEach(u=>{if(u!==S.uid&&!seen[u]&&!(S.friends&&S.friends.has(u)))delete S.bshare[u]});if(S.tab==="body"&&!S.bodyEditing)renderBody()},e=>console.error("bodyshare list",e));db.doc(S.base+"/bodyprefs").onSnapshot(d=>{const v=d.exists?d.data():null;if(v){S.bodyWU=v.wu||S.bodyWU;S.bodyCU=v.cu||S.bodyCU;lsSet("tl_bodyu_"+uid,{wu:S.bodyWU,cu:S.bodyCU});if(S.tab==="body"&&!S.bodyEditing)renderBody()}},()=>{});
  db.collection(S.base+"/body/log").limit(5000).onSnapshot(sn=>{const m={};sn.docs.forEach(d=>{const v=d.data();if(v&&v.date)m[v.date]=v});S.body=m;lsSet("tl_body_"+uid,m);if(S.tab==="body"&&!S.bodyEditing)renderBody()},()=>{});
  S.inj=lsGet("tl_inj_"+uid)||{};
  db.doc(S.base+"/injury").onSnapshot(d=>{if(S.injT&&Date.now()-S.injT<8000)return;S.inj=(d.exists&&(d.data()||{}).g)||{};lsSet("tl_inj_"+uid,S.inj);render()},()=>{});
  S.plan=lsGet("tl_plan_"+uid)||{};
  // 安排:每个部位一个文档(plan/g/<id>),互不覆盖;本机刚改过的以本机为准,直到云端对上
  db.collection(S.base+"/plan/g").limit(100).onSnapshot(sp=>{const m={};sp.docs.forEach(x=>{const v=x.data();if(v&&v.k&&v.d)m[v.k]=v.d});S.plan=m;
    Object.keys(S.planOv).forEach(k=>{const o=S.planOv[k];if((m[k]||null)===(o.d||null)&&Date.now()-o.t>15000)delete S.planOv[k]});lsSet("tl_plan_"+uid,planAll());render();
    if(!sp.docs.length&&!S.planMig){S.planMig=true;db.doc(S.base+"/plan").get().then(o=>{const old=o.exists&&o.data()&&o.data().byGroup;if(old&&Object.keys(old).length){Object.keys(old).forEach(k=>{if(!(k in S.planOv))setPlan(k,old[k],true)})}}).catch(()=>{})}},()=>{});
  db.doc(S.base+"/rules").onSnapshot(sn=>{const v=sn.exists?sn.data():null;const r=(v&&v.restDays)||{};S.rules={};Object.keys(r).forEach(k=>S.rules[k.replace(/·/g,"")]=r[k]);S.tgt=(v&&v.target)||{};saveCache();render()},()=>{});
  db.doc(S.base+"/groups").onSnapshot(sn=>{const v=sn.exists?sn.data():null;S.grpSaved=v&&v.assign?v.assign:null;applyGroups(S.grpSaved?groupsFromAssign(S.grpSaved):DEF_GROUPS);saveCache();render()},()=>{});
  db.doc(S.base+"/prefs").onSnapshot(sn=>{const v=sn.exists?sn.data():null;S.seen=Math.max(S.seen||0,(v&&v.cheerSeen)||0);const cs=(v&&v.chatSeen)||{};Object.keys(cs).forEach(k=>S.chatSeen[k]=Math.max(S.chatSeen[k]||0,cs[k]||0));S.seenReady=true;if(S.tab==="cheer")markSeen();updDot()},()=>{});
  initChat(db).catch(e=>{S.chatErr="加密聊天初始化失败,请刷新重试。";if(S.tab==="cheer")renderCheer()});
  try{const c=await db.doc(S.base+"/catalog").get();if(!c.exists)await importPending(db,usr)}catch(e){}
  db.collection(S.base+"/train/days").orderBy("date","desc").limit(1000).onSnapshot(snap=>{
    const m={};snap.docs.forEach(d=>{const v=d.data();if(v&&v.date)m[v.date]=v});S.days=m;S.dates=null;S.loaded=true;S.fromCache=false;maybeMigrate();saveCache();setTimeout(repairCatalog,0);setTimeout(fixKickback,500);
    if(!Object.keys(S.inflight).some(k=>S.inflight[k]))setSync(pendCount()?"还有 "+pendCount()+" 天的记录待同步":"已同步");render()},
    e=>{console.error("days listener",e);setSync("云端连接中断,请刷新页面"+(e&&e.code?"("+e.code+")":""),true)});
  db.doc(S.base+"/catalog").onSnapshot(s=>{if(S.catW>0)return; /* 本机正在保存动作列表时,不被旧数据盖回去 */const v=s.exists?s.data():null;S.catalog=v&&Array.isArray(v.list)?clone(v.list):null;S.catReady=true;S.catServer=S.catServer||!s.fromCache;maybeMigrate();saveCache();render();setTimeout(repairCatalog,0)},()=>{S.catReady=true;render()});
}

/* ---------- 渲染 ---------- */
function render(){
  document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===S.tab));
  if(S.tab==="hist"){S.tab="prog";S.progSub="hist"}const _ph=S.tab==="prog"&&S.progSub==="hist";
  $("v-train").hidden=S.tab!=="train";$("v-prog").hidden=S.tab!=="prog"||_ph;$("v-hist").hidden=!_ph;$("v-body").hidden=S.tab!=="body";$("v-musc").hidden=S.tab!=="musc";$("v-set").hidden=S.tab!=="set";$("v-cheer").hidden=S.tab!=="cheer";
  $("datebar").hidden=S.tab!=="train";
  if(S.tab!=="train")$("backBtn").hidden=!(S.tab==="cheer"&&S.chatWith);if(!(S.tab==="cheer"&&S.chatWith))$("chatPin").hidden=true;$("chatNewBtn").hidden=!(S.tab==="cheer"&&!S.chatWith&&S.chatReady);$("bodySetBtn").hidden=S.tab!=="body";
  const _d=toDate(S.date);$("pageTitle").textContent=S.tab==="train"?(S.date===todayStr()?"今日训练":"补记训练")+"("+(_d.getMonth()+1)+"月"+_d.getDate()+"日)":S.tab==="prog"?(_ph?"训练历史":"训练进步"):S.tab==="body"?"体重":S.tab==="musc"?"肌肉图":S.tab==="set"?"设置":S.tab==="cheer"?(S.chatWith?convName(S.chatWith):"一起练"):"训练历史";{const gb=$("gRenBtn");if(gb)gb.hidden=!(S.tab==="cheer"&&S.chatWith&&isG(S.chatWith))}
  if(S.tab==="train")renderTrain();else if(S.tab==="prog"){if(_ph)renderHist();else renderProg();if(!S.progEx&&!S.progPart){const pv=$(_ph?"v-hist":"v-prog");pv.insertAdjacentHTML("afterbegin",'<div class="prog-seg"><div class="vsw" role="group" aria-label="进步或历史"><button data-act="progSub" data-v="prog" aria-pressed="'+!_ph+'">进步</button><button data-act="progSub" data-v="hist" aria-pressed="'+_ph+'">历史</button></div></div>')}}else if(S.tab==="body")renderBody();else if(S.tab==="musc")renderMusc();else if(S.tab==="set")renderSet();else if(S.tab==="cheer"){renderCheer();markSeen()}else renderHist();
  syncHist();updDot();
  {const sl=$("slogan");const L=["再来一组!","今天的汗水,明天的力量","NO PAIN, NO GAIN","比昨天更强一点","重量不会骗人","LIGHT WEIGHT, BABY!","坚持就是超能力","每一组都算数"];
   const k=S.date.split("-").reduce((a,x)=>a+ +x,0);sl.textContent=L[k%L.length];sl.hidden=!(S.skin==="power"&&S.tab==="train"&&!S.part)}
  const st=document.querySelector('.tabs [data-tab="set"]');if(st)st.classList.toggle("unsaved",!!S.catDraft&&S.tab!=="set");
}
/* 手机返回手势:每进一层就在浏览器历史里记一步,返回时退一层,首页再返回才离开页面 */
let H=0,hSkip=false;
function depth(){let d=0;if(S.tab==="train"){if(S.part)d=1}else{d=1;if(S.tab==="prog"&&(S.progEx||S.progPart))d=2}if(!$("sheet").hidden)d++;return d}
function syncHist(){const want=depth();try{while(H<want){history.pushState({tl:H+1},"");H++}
  if(H>want){const n=H-want;H=want;hSkip=true;setTimeout(()=>{hSkip=false},1500);history.go(-n)}}catch(e){}}
window.addEventListener("popstate",()=>{if(hSkip){hSkip=false;return}if(H<=0)return;H--;
  if(!$("sheet").hidden)closeSheet(false);
  else if(S.tab==="prog"&&(S.progEx||S.progPart)){S.progEx=null;S.progPart=null;render()}
  else if(S.part){S.part=null;render()}
  else if(S.tab!=="train"){S.tab="train";render()}});
/* 首页总览尽量一屏放下:放不下时自动换成紧凑格子 */
function fitHome(){const v=$("v-train");v.classList.remove("compact");if(S.tab!=="train"||S.part)return;
  const tb=document.querySelector(".tabs").getBoundingClientRect().top,mb=$("mmRow").getBoundingClientRect().bottom;if(mb>tb-4||document.documentElement.scrollHeight>innerHeight+1)v.classList.add("compact")}
addEventListener("resize",()=>{if(S.tab==="train"&&!S.part)fitHome()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(S.tab==="train"&&!S.part)fitHome()});
