/* 训练日记 · body.js — 体重页:体重/腰围记录、体重比赛、趋势图(拖动/全屏)、记录键盘;以及历史页 renderHist
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */

/* ---------- 体重 / 腰围 ---------- */
S.body={};
const BCONV=(v,from,to)=>v==null||from===to?v:to==="公斤"?v*LB2KG:to==="磅"?v/LB2KG:to==="厘米"?v*2.54:v/2.54;
const r1=v=>v==null?null:Math.round(v*100)/100;
function bodyUnits(){const B=S.body||{},ds=Object.keys(B).sort(),last=ds.length?B[ds[ds.length-1]]:{};return{wu:S.bodyWU||last.wu||"磅",cu:S.bodyCU||last.cu||"英寸"}}
function bodyKeep(){const w=$("bwIn"),c=$("bcIn");if(w||c)S.bodyDraft={date:S.bodyDate,w:w?w.value:"",c:c?c.value:""}}
function renderBody(){const el=$("v-body"),B=S.body||{},t=todayStr(),{wu,cu}=bodyUnits(),all=Object.keys(B).sort();
  let h=bodyBoard(wu,cu);
  // 记录列表:每天一张卡片,显示体重和相比上一次的变化;点卡片修改
  if(all.length){const wds=all.filter(d=>B[d].w!=null),wv=d=>r1(BCONV(+B[d].w,B[d].wu||wu,wu));
    h+='<details class="bk-hist"'+(S.bkHistOpen?' open':'')+'><summary><b>历史记录</b><small>'+all.length+' 条</small></summary><div class="bk-list">'+all.slice().reverse().map(d=>{const v=B[d],dt=toDate(d),pi=wds.indexOf(d),pd=pi>0?wds[pi-1]:null,ch=v.w!=null&&pd?r1(wv(d)-wv(pd)):null;
      return '<div class="bk-day">'+(dt.getMonth()+1)+'月'+dt.getDate()+'日</div><button class="bk-item" data-act="bkOpen" data-d="'+d+'"><span class="bk-ic '+(ch==null?'':ch<0?'down':ch>0?'up':'')+'">'+(ch==null?'•':ch<0?'↘':ch>0?'↗':'→')+'</span>'
        +'<span class="bk-c"><small>体重</small><b class="num">'+(v.w!=null?wv(d):'–')+'</b><em>'+(v.w!=null?wu:'')+'</em></span>'
        +'<span class="bk-c"><small>'+(v.waist!=null&&v.w==null?'腰围':'变化')+'</small>'+(v.waist!=null&&v.w==null?'<b class="num">'+r1(BCONV(+v.waist,v.cu||cu,cu))+'</b><em>'+cu+'</em>':'<b class="num '+(ch==null?'':ch<0?'down':ch>0?'up':'')+'">'+(ch==null?'–':(ch<0?'↓':ch>0?'↑':'')+Math.abs(ch))+'</b><em>'+(ch==null?'':wu)+'</em>')+(v.waist!=null&&v.w!=null?'<span class="bk-w2">腰围 '+r1(BCONV(+v.waist,v.cu||cu,cu))+' '+cu+'</span>':'')+'</span><span class="bk-go">›</span></button>'}).join("")+'</div></details>'}
  else h+='<div class="empty bd-empty">点右下角的「+」记下第一次体重</div>';
  h+='<button class="fab" data-act="bkOpen" aria-label="记体重">+</button>';
  el.innerHTML=h;drawBodyChart();bindBodyDrag("bsChart",()=>bfsOpen());{const hd=el.querySelector(".bk-hist");if(hd)hd.ontoggle=()=>{S.bkHistOpen=hd.open}}{const vs=$("bodyViewSel");if(vs)vs.onchange=()=>{S.bodyView=vs.value;renderBody()}}}
/* ---------- 体重比赛:加入比赛的人彼此都能看到(不需要是好友) ---------- */
S.bshare={};S.bsW={};
function watchShare(db,u){if(!db||!u||S.bsW[u])return;S.bsW[u]=1;
  db.doc("bodyshare/"+u).onSnapshot(d=>{S.bshare[u]=d.exists?d.data():null;if(u!==S.uid)delete (S.bsReadErr||{})[u];
    if(u===S.uid){const v=S.bshare[u],st=v?(v.t||0):0;
      /* 本机记得已加入、云端却没有(上次没写成功):以本机为准,再写一次;云端更新的状态(在别的设备上退出/加入)以云端为准 */
      if(S.bsLocalT&&S.bsLocalT>st){if(S.bshareOn&&!(v&&v.on))publishShare();else if(!S.bshareOn&&v&&v.on)S.db.doc("bodyshare/"+S.uid).set({on:false,t:Date.now()}).catch(()=>{})}
      else{S.bshareOn=!!(v&&v.on);S.bsLocalT=st;if(v&&v.on)S.bsWaist=v.waist!==false;lsSet("tl_bs_"+S.uid,{on:S.bshareOn,t:st,waist:S.bsWaist!==false})}
      if(S.bshareOn&&v&&v.on&&!S.bsErr)S.bsErr=null}if(S.tab==="body"&&!S.bodyEditing)renderBody()},()=>{})}
function shareCPts(){const B=S.body||{},o={};Object.keys(B).forEach(d=>{const v=B[d];if(v&&v.waist!=null)o[d]=r1(BCONV(+v.waist,v.cu||"英寸","英寸"))});return o}
function sharePts(){const B=S.body||{},o={};Object.keys(B).forEach(d=>{const v=B[d];if(v&&v.w!=null)o[d]=r1(BCONV(+v.w,v.wu||"磅","磅"))});return o}
async function publishShare(){if(!S.bshareOn||!S.db||!S.uid)return;const fu=window.FB&&FB.user&&FB.user();
  try{await S.db.doc("bodyshare/"+S.uid).set(Object.assign({on:true,name:(fu&&fu.displayName)||"",t:S.bsLocalT||Date.now(),pts:sharePts()},S.bsWaist!==false?{waist:true,cpts:shareCPts()}:{waist:false}));S.bsErr=null}catch(e){console.error("bodyshare",e);S.bsErr=(e&&e.code)||"error"}if(S.tab==="body"&&!S.bodyEditing)renderBody()}
function saveBodyU(){const v={wu:S.bodyWU||"磅",cu:S.bodyCU||"英寸"};if(S.uid)lsSet("tl_bodyu_"+S.uid,v);if(S.db&&S.base)S.db.doc(S.base+"/bodyprefs").set(v).catch(()=>{})}
function renderBsSet(){const {wu,cu}=bodyUnits(),on=!!S.bshareOn;
  const sw=S.bsWaist!==false;
  $("bsSetBody").innerHTML='<div class="bss-row"><div><b>体重比赛</b><p>'+(on?'已加入。所有参加比赛的人都能看到你的体重'+(sw?'和腰围':'')+'变化。':'没加入。打开后所有参加比赛的人都能看到你的体重和腰围变化,你也能看到他们。')+'</p></div><button class="bss-sw" role="switch" aria-checked="'+on+'" data-act="bsToggle" aria-label="体重比赛"><i></i></button></div>'
   +(on?'<div class="bss-row"><div><b>共享腰围</b><p>'+(sw?'参赛的人能在「腰围」曲线里看到你的腰围。':'腰围只有你自己能看到。')+'</p></div><button class="bss-sw" role="switch" aria-checked="'+sw+'" data-act="bsWaistToggle" aria-label="共享腰围"><i></i></button></div>':'')
   +'<div class="bss-row"><div><b>体重单位</b></div><span class="vsw">'+["磅","公斤"].map(u=>'<button data-act="bodyWU" data-v="'+u+'" aria-pressed="'+(wu===u)+'">'+u+'</button>').join("")+'</span></div>'
   +'<div class="bss-row"><div><b>腰围单位</b></div><span class="vsw">'+["英寸","厘米"].map(u=>'<button data-act="bodyCU" data-v="'+u+'" aria-pressed="'+(cu===u)+'">'+u+'</button>').join("")+'</span></div>'
   +'<p class="bss-note">单位改了以后,所有记录、曲线和比赛看板都会自动换算显示。</p>'}
async function bsSet(on){if(!S.uid){alert("连上云端后才能使用体重比赛。");return}if(on&&!S.bshareOn)S.bsWaist=true;S.bshareOn=on;S.bsLocalT=Date.now();lsSet("tl_bs_"+S.uid,{on,t:S.bsLocalT,waist:S.bsWaist!==false});renderBody();if(!$("bsSet").hidden)renderBsSet();
  if(!S.db)return;try{if(on)await publishShare();else await S.db.doc("bodyshare/"+S.uid).set({on:false,t:S.bsLocalT})}catch(e){}}
const BS_C=["var(--g-upper)","var(--g-cardio)","var(--g-core)","var(--g-lower)","#8E6CEF","#E0679B","#3BA7A0","#C98A1B"];
/* 参与者:我 + 打开了比赛的好友。每人一行,同时就是曲线的图例,点一下显示/隐藏这条线 */
function bodyPeople(m){const C=m==="c",mine=C?shareCPts():sharePts(),pk=C?"cpts":"pts";
  const all=[S.uid].concat(S.bshareOn?Object.keys(S.bshare).filter(u=>u!==S.uid&&S.bshare[u]&&S.bshare[u].on&&S.bshare[u].pts).sort((a,b)=>(S.bshare[a].name||"").localeCompare(S.bshare[b].name||"")):[]);const ids=C?all.filter(u=>u===S.uid||(S.bshare[u].waist!==false&&S.bshare[u].cpts)):all;
  return ids.map(u=>{const sh=S.bshare[u],pts=(u===S.uid?mine:(sh&&sh[pk]))||{},ds=Object.keys(pts).sort();
    return{u,nm:u===S.uid?"我":(S.names[u]||(sh&&sh.name)||"好友"),c:BS_C[all.indexOf(u)%BS_C.length],pts,ds}})}
function bodyBoard(wu,cu){const t=todayStr(),rg=S.bodyRange||"week",cut=rg==="week"?shift(t,-6):rg==="month"?shift(t,-29):rg==="q"?shift(t,-89):"",view=S.bodyView||"w",hide=S.bsHide||{};
  const MC=view==="c",P=bodyPeople(MC?"c":"w"),cv=v=>r1(MC?BCONV(v,"英寸",cu):BCONV(v,"磅",wu)),UU=MC?cu:wu;
  const rows=P.map(x=>{const inR=x.ds.filter(d=>d>=cut&&d<=t),last=x.ds.length?x.pts[x.ds[x.ds.length-1]]:null,prev=x.ds.length>1?x.pts[x.ds[x.ds.length-2]]:null;
    return Object.assign(x,{last,dPrev:last!=null&&prev!=null?last-prev:null,pct:inR.length>1?(x.pts[inR[inR.length-1]]/x.pts[inR[0]]-1)*100:null})});
  const rk=rows.slice().sort((a,b)=>(a.pct==null)-(b.pct==null)||(a.pct-b.pct));
  const MV=[["w","体重"],["pct","变化 %"],["c","腰围"]];
  let h='<div class="bs-card bs-top"><div class="tr-hd"><span class="tr-t">'+(S.bshareOn?'🏆 体重比赛':'趋势')+'</span><label class="tr-sel"><select id="bodyViewSel" aria-label="看哪项数据">'+MV.map(([v,l])=>'<option value="'+v+'"'+(view===v?' selected':'')+'>'+l+'</option>').join("")+'</select></label></div>';
  h+='<div class="seg4" role="group" aria-label="时间范围">'+[["week","近一周"],["month","近一月"],["q","近三月"],["all","全部"]].map(([v,l])=>'<button data-act="bodyRange" data-v="'+v+'" aria-pressed="'+(rg===v)+'">'+l+'</button>').join("")+'</div>';
  h+='<div class="tr-sub"><span>单位:'+(view==="c"?cu:view==="pct"?"%":wu)+'</span><span>左右拖动 · 点一下全屏</span></div>';
  h+='<div class="chart bs-chart" id="bsChart"></div>';
  // 统计(我自己,当前范围)
  {const B=S.body||{},k=view==="c"?"waist":"w",U=view==="c"?cu:wu,uk=view==="c"?"cu":"wu";
   const ds=Object.keys(B).sort().filter(d=>(!cut||d>=cut)&&d<=t&&B[d][k]!=null),vs=ds.map(d=>r1(BCONV(+B[d][k],B[d][uk]||U,U)));
   const ch=vs.length>1?r1(vs[vs.length-1]-vs[0]):null;
   h+='<div class="tr-stats"><div><small>记录天数</small><b class="num">'+ds.length+'</b></div><div><small>变化</small><b class="num '+(ch==null?'':ch<0?'down':ch>0?'up':'')+'">'+(ch==null?'–':(ch>0?'+':'')+ch)+'</b></div><div><small>最高</small><b class="num">'+(vs.length?Math.max(...vs):'–')+'</b></div><div><small>最低</small><b class="num">'+(vs.length?Math.min(...vs):'–')+'</b></div></div>'}
  if(S.bshareOn){h+='<div class="bs-board">';
    h+=rk.map((x,i)=>{const dp=x.dPrev,off=hide[x.u];
      return '<button class="bs-row'+(off?' off':'')+'" data-act="bsLeg" data-u="'+esc(x.u)+'" aria-pressed="'+!off+'"><span class="bs-rk">'+(x.pct!=null?i+1:'')+'</span><i class="bs-dot" style="background:'+x.c+'"></i><span class="bs-nm">'+esc(x.nm)+'</span>'
        +'<span class="bs-w num">'+(x.last!=null?cv(x.last)+'<em>'+esc(UU)+'</em>':'–')+'</span>'
        +'<span class="bs-d num '+(dp==null?'':dp<0?'down':dp>0?'up':'')+'">'+(dp==null?'–':dp===0?'持平':(dp<0?'▼':'▲')+cv(Math.abs(dp)))+'</span>'
        +'<span class="bs-p2 num '+(x.pct==null?'':x.pct<0?'down':x.pct>0?'up':'')+'">'+(x.pct==null?'–':(x.pct>0?'+':'')+(Math.round(x.pct*10)/10)+'%')+'</span></button>'}).join("");
    if(S.bsErr)h+='<div class="bs-wait" style="color:var(--bad)">⚠️ 你的比赛数据没同步到云端,好友看不到你('+esc(S.bsErr)+')。'+(S.bsErr==="permission-denied"?'需要在 Firebase 发布最新的数据库规则。':'请联网后重新打开 App。')+'</div>';
    if(rows.length<2)h+='<div class="bs-wait">'+(MC&&bodyPeople("w").length>1?'其他人还没共享腰围':'等待其他人加入比赛…')+'</div>';
    h+='</div>'}
  if(!S.bshareOn)h+='<button class="ghost bs-join" data-act="bsJoin">🏆 加入体重比赛,和大家比一比</button>';
  return h+'</div>'}
/* 画曲线(拖动时只重画这一块) */
function bodyWindow(){const t=todayStr(),rg=S.bodyRange||"week",B=S.body||{},first=Object.keys(B).sort()[0];
  let d0=rg==="week"?shift(t,-6):rg==="month"?shift(t,-29):rg==="q"?shift(t,-89):(first||shift(t,-27));if(rg==="all"&&gap(d0,t)<27)d0=shift(t,-27);
  const past=gap(d0,t),d1=shift(t,rg==="all"?Math.max(14,Math.round(past*.55)):Math.round(past*1.5)),p=Math.round(S.bodyPan||0);return [shift(d0,p),shift(d1,p)]}
function drawBodyChart(boxId){boxId=boxId||"bsChart";const box=$(boxId);if(!box)return;const big=boxId==="bfsChart";const {wu,cu}=bodyUnits(),view=S.bodyView||"w",hide=S.bsHide||{},[D0,D1]=bodyWindow();
  let ser=[],unit="",fmt=null;
  if(view==="c"){ser=bodyPeople("c").filter(x=>!hide[x.u]).map(x=>({l:x.nm,c:x.c,pts:x.ds.map(d=>({date:d,v:r1(BCONV(x.pts[d],"英寸",cu))}))}));unit=cu}
  else{ser=bodyPeople().filter(x=>!hide[x.u]).map(x=>{const inW=x.ds.filter(d=>d>=D0&&d<=D1),base=inW.length?x.pts[inW[0]]:null;
      return{l:x.nm,c:x.c,pts:x.ds.map(d=>({date:d,v:view==="pct"?(base?Math.round((x.pts[d]/base-1)*1000)/10:null):r1(BCONV(x.pts[d],"磅",wu))})).filter(p=>p.v!=null)}});
    unit=view==="pct"?"%":wu;if(view==="pct")fmt=v=>(v>0?"+":"")+v}
  const vis=ser.filter(sr=>sr.pts.some(p=>p.date>=D0&&p.date<=D1));
  const o=fmt?{fmt}:{};if(big){const r=box.getBoundingClientRect(),rot=S.bfsRot,w=rot?r.height:r.width,hh=rot?r.width:r.height;o.W=640;o.H=Math.max(220,Math.round(640*(hh||300)/(w||640)))}
  const ch=timeChart(vis.length?vis:[{l:"",c:"transparent",pts:[]}],D0,D1,unit,o);
  if(big)S._bfsch=ch;else S._bsch=ch;box.innerHTML=ch.svg+'<div class="tip" hidden></div>'+(vis.length?'':'<div class="bs-none">这段时间没有记录</div>');if(!big&&!$("bfs").hidden)drawBodyChart("bfsChart")}
/* 体重用的时间轴曲线:横轴按真实日期等距,往前看这段时间、往后多留两周,今天画一条竖线 */

function timeChart(series,d0,d1,unit,opt){opt=opt||{};const W=opt.W||340,H=opt.H||200,L=34,R=12,T=14,B=26,t0=ts(d0),t1=ts(d1),span=Math.max(1,t1-t0);
  const X=d=>L+(ts(d)-t0)/span*(W-L-R);
  /* 纵轴分段:几个人的体重差得远(比如 57 和 77 公斤)时,中间那段空白不画,每人各占一段,起伏都看得清 */
  const rng=series.map(sr=>{const vs=sr.pts.filter(p=>p.date>=d0&&p.date<=d1).map(p=>p.v);return vs.length?[Math.min(...vs),Math.max(...vs)]:null}).filter(Boolean).sort((a,b)=>a[0]-b[0]);
  let bands=[];rng.forEach(([a,b])=>{const last=bands[bands.length-1],pad=Math.max((b-a)*.2,Math.abs(b)*.004,.3);
    if(last&&a-pad<=last[1]+Math.max(1,(last[1]-last[0])*.6))last[1]=Math.max(last[1],b);else bands.push([a,b])});
  if(!bands.length)bands=[[0,1]];
  bands=bands.map(([a,b])=>{const pd=Math.max((b-a)*.15,Math.abs(b)*.003,.2);return[a-pd,b+pd]}).reverse(); // 高的在上
  const GAP=18,nb=bands.length,bh=(H-T-B-GAP*(nb-1))/nb,top=i=>T+i*(bh+GAP);
  const Y=v=>{let bi=bands.findIndex(([a,b])=>v>=a&&v<=b);if(bi<0){bi=0;let best=1e9;bands.forEach(([a,b],i)=>{const dd=Math.min(Math.abs(v-a),Math.abs(v-b));if(dd<best){best=dd;bi=i}})}
    const [a,b]=bands[bi];return top(bi)+(b-v)/(b-a||1)*bh};
  let g="";const fmtT=v=>{const r=Math.abs(bands[0][1]-bands[0][0])<3?Math.round(v*10)/10:Math.round(v);return r};
  bands.forEach(([a,b],i)=>{const n=nb>1?2:3;for(let k=0;k<=n;k++){const v=b-k*(b-a)/n,y=top(i)+k*bh/n;
      g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="var(--line)" stroke-width="1"/><text x="'+(L-4)+'" y="'+(y+3).toFixed(1)+'" text-anchor="end" font-size="9" fill="var(--muted)">'+(Math.round(v*10)/10)+'</text>'}
    if(i<nb-1){const yb=top(i)+bh+GAP/2;g+='<path d="M'+(L-6)+' '+(yb+3)+'l6 -6M'+(L-6)+' '+(yb+7)+'l6 -6" stroke="var(--muted)" stroke-width="1.2" fill="none"/><line x1="'+L+'" x2="'+(W-R)+'" y1="'+yb.toFixed(1)+'" y2="'+yb.toFixed(1)+'" stroke="var(--line)" stroke-dasharray="2 4"/>'}});
  const days=Math.round(span/864e5),step=days<=16?2:days<=45?7:days<=120?14:30;
  for(let d=d0;d<=d1;d=shift(d,step)){const x=X(d);g+='<line x1="'+x.toFixed(1)+'" x2="'+x.toFixed(1)+'" y1="'+(H-B)+'" y2="'+(H-B+3)+'" stroke="var(--muted)"/><text x="'+x.toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle" font-size="9" fill="var(--muted)">'+md(d)+'</text>'}
  const t=todayStr(),xt=X(t);g+='<rect x="'+xt.toFixed(1)+'" y="'+T+'" width="'+(W-R-xt).toFixed(1)+'" height="'+(H-T-B)+'" fill="var(--sunken)" opacity=".35"/><line x1="'+xt.toFixed(1)+'" x2="'+xt.toFixed(1)+'" y1="'+(T-4)+'" y2="'+(H-B)+'" stroke="var(--muted)" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="4 4"/><text x="'+xt.toFixed(1)+'" y="'+(T-5)+'" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)" opacity=".8">今天</text>';
  const boxes=[],hit=(x,y,w)=>boxes.some(b=>Math.abs(b.x-x)<(b.w+w)/2+2&&Math.abs(b.y-y)<11);
  series.forEach(sr=>{const ps=sr.pts.filter(p=>p.date>=d0&&p.date<=d1);if(!ps.length)return;let d="";ps.forEach(p=>{d+=(d?"L":"M")+X(p.date).toFixed(1)+" "+Y(p.v).toFixed(1)});
    g+='<path d="'+d+'" fill="none" stroke="'+sr.c+'" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
    ps.forEach(p=>{g+='<circle cx="'+X(p.date).toFixed(1)+'" cy="'+Y(p.v).toFixed(1)+'" r="3" fill="'+sr.c+'" stroke="var(--surface)" stroke-width="1.5"/>'});
    const one=series.length===1&&ps.length>2,mx=ps.reduce((a,p)=>p.v>a.v?p:a,ps[0]),mn=ps.reduce((a,p)=>p.v<a.v?p:a,ps[0]);
    (one?[mx,mn]:[ps[0],ps[ps.length-1]]).forEach((p,i)=>{if(i===1&&(ps.length===1||(one&&mx===mn)))return;const tx=(opt.fmt||String)(p.v)+(one?(i===0?'(最高)':'(最低)'):''),w=String(tx).length*5.6+4,px=X(p.date),py=Y(p.v);let x=Math.max(L+w/2,Math.min(W-R-w/2,px)),y=py-8;if(y<T+2||hit(x,y,w))y=py+15;if(hit(x,y,w))return;boxes.push({x,y,w});
      g+='<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="middle" font-size="10" font-weight="700" fill="'+sr.c+'" stroke="var(--surface)" stroke-width="3" paint-order="stroke">'+tx+'</text>'})});
  g+='<line class="hlx" x1="0" x2="0" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/>';
  return {svg:'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="趋势图">'+g+'</svg>',X,W,series,unit,fmt:opt.fmt||String}}
/* 拖动:往左拖看之后的日期,往右拖看之前的;轻点看当天数值 */
function bindBodyDrag(boxId,onTap){boxId=boxId||"bsChart";const box=$(boxId);if(!box||box._b)return;box._b=1;let st=null,raf=0;const big=boxId==="bfsChart";
  const span=()=>{const [a,b]=bodyWindow();return Math.max(1,gap(a,b))};
  const rot=()=>big&&S.bfsRot; // 手动旋转横屏时,图的横轴对应屏幕的竖直方向
  const along=ev=>rot()?ev.clientY:ev.clientX;
  const tipAt=ev=>{const ch=big?S._bfsch:S._bsch,svg=box.querySelector("svg"),tip=box.querySelector(".tip");if(!ch||!svg||!tip)return;const ds=[...new Set([].concat(...ch.series.map(s=>s.pts.map(p=>p.date))))].filter(d=>ch.X(d)>=0&&ch.X(d)<=ch.W).sort();if(!ds.length)return;
    const r=svg.getBoundingClientRect(),x=rot()?(ev.clientY-r.top)/r.height*ch.W:(ev.clientX-r.left)/r.width*ch.W;let bd=ds[0];ds.forEach(d=>{if(Math.abs(ch.X(d)-x)<Math.abs(ch.X(bd)-x))bd=d});const xx=ch.X(bd),hl=svg.querySelector(".hlx");
    if(hl){hl.setAttribute("x1",xx);hl.setAttribute("x2",xx);hl.setAttribute("visibility","visible")}
    tip.hidden=false;tip.innerHTML='<b>'+md(bd)+'</b>'+ch.series.map(s=>{const p=s.pts.find(q=>q.date===bd);return p&&s.l?'<span class="tl"><i style="background:'+s.c+'"></i>'+esc(s.l)+' '+ch.fmt(p.v)+(ch.unit?' '+esc(ch.unit):'')+'</span>':''}).join("");tip.style.left=Math.min(75,Math.max(25,xx/ch.W*100))+"%"};
  box.addEventListener("pointerdown",ev=>{const r=box.getBoundingClientRect();st={x:along(ev),p:S.bodyPan||0,w:rot()?r.height:r.width,moved:false,id:ev.pointerId}});
  box.addEventListener("pointermove",ev=>{if(!st){if(ev.pointerType==="mouse")tipAt(ev);return}const dx=along(ev)-st.x;if(!st.moved&&Math.abs(dx)<6)return;
    if(!st.moved){st.moved=true;try{box.setPointerCapture(st.id)}catch(e){}}
    const t=todayStr(),B=S.body||{},first=Object.keys(B).sort()[0]||t,np=st.p-dx/st.w*span()*1.1;
    const minP=-Math.max(0,gap(first,t)+30),maxP=60;S.bodyPan=Math.max(minP,Math.min(maxP,np));
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;drawBodyChart(boxId);if(big)drawBodyChart("bsChart")})});
  const end=ev=>{if(st&&!st.moved){if(onTap)onTap(ev);else tipAt(ev)}st=null};box.addEventListener("pointerup",end);box.addEventListener("pointercancel",()=>{st=null});
  box.addEventListener("pointerleave",ev=>{if(ev.pointerType==="mouse"&&!st){const tip=box.querySelector(".tip");if(tip)tip.hidden=true}})}
/* 点一下趋势图:全屏横向展示,右上角 × 关闭;拖动和点看数值都保留 */
async function bfsOpen(){const m=$("bfs");m.hidden=false;renderBfs();bfsFit(false);
  /* 能锁成横屏(安卓全屏)就用系统横屏;不行就把图旋转 90° 铺满竖屏 */
  try{const fs=m.requestFullscreen&&!document.fullscreenElement?Promise.race([m.requestFullscreen({navigationUI:"hide"}),new Promise((_,rj)=>setTimeout(rj,800))]):Promise.resolve();await fs;
    if(screen.orientation&&screen.orientation.lock){await Promise.race([screen.orientation.lock("landscape"),new Promise((_,rj)=>setTimeout(rj,800))]);setTimeout(()=>bfsFit(true),300)}}catch(e){}}
function bfsFit(locked){const m=$("bfs");if(m.hidden)return;const portrait=innerHeight>innerWidth;S.bfsRot=!locked&&portrait;m.classList.toggle("rot",S.bfsRot);drawBodyChart("bfsChart")}
function bfsClose(){const m=$("bfs");m.hidden=true;S.bfsRot=false;m.classList.remove("rot");try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock()}catch(e){}try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}}
function renderBfs(){const rg=S.bodyRange||"week",view=S.bodyView||"w",{wu,cu}=bodyUnits();
  $("bfsHd").innerHTML='<b>'+(view==="c"?"腰围":view==="pct"?"体重变化 %":"体重")+'<small> · '+(view==="c"?cu:view==="pct"?"%":wu)+'</small></b><span class="seg4 bfs-seg">'+[["week","近一周"],["month","近一月"],["q","近三月"],["all","全部"]].map(([v,l])=>'<button data-act="bfsRange" data-v="'+v+'" aria-pressed="'+(rg===v)+'">'+l+'</button>').join("")+'</span><button class="bfs-x" data-act="bfsClose" aria-label="关闭">×</button>';
  const P=view==="c"?bodyPeople("c"):bodyPeople("w"),hide=S.bsHide||{};$("bfsLg").innerHTML=P.length>1?P.map(x=>'<span class="'+(hide[x.u]?'off':'')+'"><i style="background:'+x.c+'"></i>'+esc(x.nm)+'</span>').join(""):'';
  drawBodyChart("bfsChart");bindBodyDrag("bfsChart")}
addEventListener("resize",()=>{if(!$("bfs").hidden)setTimeout(()=>bfsFit(!!(document.fullscreenElement&&screen.orientation&&/landscape/.test(screen.orientation.type))),60)});
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&!$("bfs").hidden&&!S.bfsRot&&innerHeight>innerWidth)bfsClose()});

/* ---------- 记体重:悬浮 + 按钮 → 底部数字键盘 ---------- */
function bkPre(d,f){const v=(S.body||{})[d],{wu,cu}=bodyUnits();if(!v)return"";if(f==="w"&&v.w!=null)return String(r1(BCONV(+v.w,v.wu||wu,wu)));if(f==="c"&&v.waist!=null)return String(r1(BCONV(+v.waist,v.cu||cu,cu)));return""}
function bkOpen(d){d=d||todayStr();S.bk={date:d,field:"w",val:bkPre(d,"w"),fresh:true};renderBk();$("bk").hidden=false}
function bkKey(k){const b=S.bk;if(!b)return;let v=b.fresh?"":b.val;b.fresh=false;
  if(k==="del")v=(b.val||"").slice(0,-1);else if(k===".")v=v.includes(".")?v:(v||"0")+".";else{if(/\.\d\d$/.test(v))return renderBk();if(v.replace(".","").length>=4)return renderBk();v=v==="0"?k:v+k}
  b.val=v;renderBk()}
function renderBk(){const b=S.bk;if(!b)return;const {wu,cu}=bodyUnits(),t=todayStr(),dt=toDate(b.date),has=!!(S.body||{})[b.date];
  $("bkCard").innerHTML='<div class="bk-hd"><label class="bk-date"><span>'+(dt.getMonth()+1)+'月'+dt.getDate()+'日 (周'+"日一二三四五六"[dt.getDay()]+') ▾</span><input type="date" id="bkDate" value="'+b.date+'" max="'+t+'" aria-label="日期"></label>'
    +'<span class="bk-f">'+[["w","体重"],["c","腰围"]].map(([v,l])=>'<button data-act="bkField" data-v="'+v+'" aria-pressed="'+(b.field===v)+'">'+l+'</button>').join("")+'</span><button class="bk-x" data-act="bkClose" aria-label="关闭">×</button></div>'
    +'<div class="bk-show"><b class="num'+(b.val?'':' z')+(b.fresh&&b.val?' pre':'')+'">'+(b.val||"0")+'</b><span>'+(b.field==="w"?wu:cu)+'</span></div>'
    +'<div class="bk-pad">'+["1","2","3","4","5","6","7","8","9",".","0","del"].map(k=>'<button data-act="bkKey" data-k="'+k+'" aria-label="'+(k==="del"?"删除":k)+'">'+(k==="del"?'⌫':k)+'</button>').join("")+'</div>'
    +(has?'<button class="bk-delday" data-act="bkDel">删除这天的记录</button>':'')
    +'<button class="bk-go-btn" data-act="bkSave">记录</button>';
  const di=$("bkDate");if(di)di.onchange=()=>{const d=di.value&&di.value<=t?di.value:t;S.bk={date:d,field:b.field,val:bkPre(d,b.field),fresh:true};renderBk()}}
async function bkSave(){const b=S.bk;if(!b)return;const v=parseFloat(b.val);if(!(v>0)){const s=document.querySelector(".bk-show b");if(s){s.classList.remove("shake");void s.offsetWidth;s.classList.add("shake")}return}
  const {wu,cu}=bodyUnits(),d=b.date,doc=Object.assign({},(S.body||{})[d]||{},{date:d,t:Date.now()});
  if(b.field==="w"){doc.w=r1(v);doc.wu=wu}else{doc.waist=r1(v);doc.cu=cu}
  S.body=Object.assign({},S.body,{[d]:doc});if(S.uid)lsSet("tl_body_"+S.uid,S.body);$("bk").hidden=true;S.bk=null;renderBody();
  try{tlToast((b.field==="w"?"体重":"腰围")+" "+r1(v)+" "+(b.field==="w"?wu:cu)+" 已记录")}catch(e){}
  if(S.db&&S.base){try{await S.db.collection(S.base+"/body/log").doc(d).set(doc)}catch(e){try{tlToast("没保存到云端,请检查网络")}catch(_){}}}publishShare()}
async function bodySave(){const t=todayStr(),d=($("bdDate")||{}).value||S.bodyDate||t,{wu,cu}=bodyUnits(),msg=x=>{const m=$("bdMsg");if(m)m.textContent=x};
  const wv=parseFloat((($("bwIn")||{}).value||"").replace(",",".")),cv=parseFloat((($("bcIn")||{}).value||"").replace(",","."));
  const hasW=isFinite(wv)&&wv>0,hasC=isFinite(cv)&&cv>0;if(!hasW&&!hasC){msg("填一下体重或腰围再保存。");return}
  if(d>t){msg("不能记未来的日期。");return}
  const doc={date:d,t:Date.now()};if(hasW){doc.w=r1(wv);doc.wu=wu}if(hasC){doc.waist=r1(cv);doc.cu=cu}
  S.body=Object.assign({},S.body,{[d]:doc});S.bodyDraft=null;S.bodyEditing=false;if(S.uid)lsSet("tl_body_"+S.uid,S.body);renderBody();
  const ok=$("bdMsg");if(ok)ok.textContent="已保存 ✓";
  if(S.db&&S.base){try{await S.db.collection(S.base+"/body/log").doc(d).set(doc)}catch(e){const m=$("bdMsg");if(m)m.textContent="没保存到云端,请检查网络后再点一次保存。"}}publishShare()}
async function bodyDel(d){if(!d||!confirm("删除 "+md(d)+" 的体重/腰围记录?"))return;const m=Object.assign({},S.body);delete m[d];S.body=m;if(S.uid)lsSet("tl_body_"+S.uid,m);renderBody();
  if(S.db&&S.base){try{await S.db.collection(S.base+"/body/log").doc(d).delete()}catch(e){}}publishShare()}
function renderHist(){const el=$("histIn")||$("v-hist"),dates=allDates().slice().reverse(),cat=catalog();
  if(!dates.length){el.innerHTML='<div class="empty">'+(S.loaded||!S.db?"还没有训练记录。":"正在读取记录…")+'</div>';return}
  el.innerHTML=dates.map((d,di)=>{const dy=day(d),ents=dy.entries||{},dt=toDate(d);let body="";
    GROUPS.forEach(g=>{const xs=cat.filter(e=>e.group===g.k&&ents[e.id]);if(!xs.length)return;const f1=!body;body+='<div class="gp'+(f1?' gp1':'')+'"><i class="dot '+g.c+'"></i>'+g.k+'</div>'+(f1?'<span class="hh">重量</span><span class="hh">次数</span><span class="hh hh-r">容量</span>':'');
      xs.forEach(ex=>{const e=ents[ex.id],c=histCmp(ex,e,d),sets=e.sets||[],time=ex.kind==="time",nm='<span class="hn">'+esc(ex.name)+(e.variant?'<small>'+esc(e.variant)+'</small>':'')+'</span>',hv='<span class="hv '+c.cls+'"'+(c.tip?' title="'+esc(c.tip)+'"':'')+'>'+c.txt+'</span>';
        let mid;
        if(ex.kind==="cardio")mid='<span class="hm">'+esc(cardioText(ex,e))+'</span>';
        else if(!sets.length)mid='<span class="hm">'+esc(e.note||"")+'</span>';
        else{let w=time?'<span class="hu">秒</span>':histW(ex,e);if(c.wUp)w+='<i class="wup" title="重量突破">▲</i>';
          mid='<span class="hw">'+w+'</span><span class="hr">'+(sets.some(s=>s.r!=null)?cells(sets):'<span class="nr">未记次数</span>')+'</span>'}
        body+=nm+mid+hv+(e.note&&sets.length?'<span class="hnote">'+esc(e.note)+'</span>':'')})});
    const parts=[...new Set(cat.filter(e=>ents[e.id]).map(e=>e.part))].join("、");
    return '<details class="day hday" data-fold="h_'+d+'"'+(foldOpen("h_"+d,di===0)?' open':'')+'><summary class="day-h"><b>'+(dt.getMonth()+1)+'月'+dt.getDate()+'日</b><span class="sync">'+WD[dt.getDay()]+' · '+esc(parts||(Object.keys(ents).length+' 个动作'))+'</span><span class="sp"></span><span class="chev"></span></summary><div class="hg">'+body+'</div>'+(dy.note?'<div class="dn">备注:'+esc(dy.note)+'</div>':'')+'<div class="hd-f"><button data-act="editDay" data-d="'+d+'">修改这一天</button></div></details>'}).join("")}

/* 「进步」页底部:训练历史(原来的历史 tab),默认折叠 */
const _renderProgBase=renderProg;
renderProg=function(){_renderProgBase.apply(this,arguments);if(S.progEx||S.progPart)return;const el=$("v-prog");if(!el||el.querySelector(".hist-psec"))return;
  const n=allDates().length,open=foldOpen("p_hist",false);
  el.insertAdjacentHTML("beforeend",'<div class="sec"><details class="fold hist-psec" data-fold="p_hist"'+(open?' open':'')+'><summary><h2>训练历史 <small>'+n+' 天</small></h2><span class="chev"></span></summary><div id="histIn"></div></details></div>');
  const d=el.querySelector(".hist-psec"),fill=()=>{if(d.open&&!d._f){d._f=1;renderHist()}};fill();d.addEventListener("toggle",fill)};
