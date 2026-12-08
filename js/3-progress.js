/* 训练日记 · progress.js — 进步页:曲线图、日历、部位周环比、单个动作详情、历史对比
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */

/* ---------- 进步 ---------- */
function niceStep(x){const p=Math.pow(10,Math.floor(Math.log10(x||1)));const f=x/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p}
function lineChart(pts,unit){const W=340,H=176,L=36,R=16,T=30,B=24;const vs=pts.map(p=>p.v);let lo=Math.min(...vs),hi=Math.max(...vs);
  if(lo===hi){lo-=1;hi+=1}const st=niceStep((hi-lo)/3);lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;if(lo===hi)hi=lo+st;
  const t0=ts(pts[0].date),t1=ts(pts[pts.length-1].date);
  const X=p=>t1===t0?(L+W-R)/2:L+(ts(p.date)-t0)/(t1-t0)*(W-L-R),Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  let g="";for(let v=lo;v<=hi+st/1e6;v+=st){g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="var(--line)" stroke-width="1"/><text x="'+(L-6)+'" y="'+(Y(v)+3.5)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+nf(v)+'</text>'}
  const xl='<text x="'+L+'" y="'+(H-6)+'" font-size="10" fill="var(--muted)">'+md(pts[0].date)+'</text>'+(pts.length>1?'<text x="'+(W-R)+'" y="'+(H-6)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+md(pts[pts.length-1].date)+'</text>':'');
  const path=pts.map((p,i)=>(i?"L":"M")+X(p).toFixed(1)+" "+Y(p.v).toFixed(1)).join(" ");
  const dots=pts.map(p=>'<circle cx="'+X(p).toFixed(1)+'" cy="'+Y(p.v).toFixed(1)+'" r="4" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>').join("");
  const last=pts[pts.length-1];
  const lab='<text x="'+Math.min(X(last),W-4)+'" y="'+(Y(last.v)-10)+'" text-anchor="end" font-size="13" font-weight="600" fill="var(--ink)" font-family="var(--num)">'+nf(last.v)+(unit?" "+esc(unit):"")+'</text>';
  return {svg:'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="折线图">'+g+xl+'<path d="'+path+'" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'+dots+lab+'<circle id="hl" r="7" fill="none" stroke="var(--ink)" stroke-width="2" visibility="hidden"/></svg>',
    xs:pts.map(X),ys:pts.map(p=>Y(p.v)),W}}
function spark(vs){if(vs.length<2)return "";const W=64,H=24,lo=Math.min(...vs),hi=Math.max(...vs);const X=i=>3+i/(vs.length-1)*(W-6),Y=v=>hi===lo?H/2:3+(hi-v)/(hi-lo)*(H-6);
  return '<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><polyline points="'+vs.map((v,i)=>X(i).toFixed(1)+","+Y(v).toFixed(1)).join(" ")+'" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="'+X(vs.length-1)+'" cy="'+Y(vs[vs.length-1])+'" r="3" fill="var(--accent)"/></svg>'}
function seriesOf(ex){const m=new Map();sessions(ex.id).forEach(s=>{const k=sKey(ex,s.e);if(!m.has(k))m.set(k,[]);m.get(k).push(s)});
  [...m.keys()].forEach(k=>{const [v,u]=k.split("|");if(u)return;const sib=[...m.keys()].filter(x=>x!==k&&x.split("|")[0]===v&&x.split("|")[1]);
    if(sib.length===1){const arr=m.get(sib[0]).concat(m.get(k)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);m.set(sib[0],arr);m.delete(k)}}); // 没填单位的旧记录并入同器械的那条线
  return m}
function sLabel(k){const [v,u]=k.split("|");return (v||"")+(v&&u?" · ":"")+(u||(v?"":"未设单位"))}

function abbr(p){return ({"手臂":"臂","大腿":"腿","小腿":"小","核心":"核"})[p]||p.slice(0,1)}
const CAL_C=[["upper","上肢"],["lower","下肢"],["core","核心"],["cardio","有氧"],["stretch","拉伸"]];
function calDone(ds){const en=(day(ds)||{}).entries||{},parts=new Set();Object.keys(en).forEach(id=>{const ex=exById(id);if(ex)parts.add(ex.base||ex.part)});return [...parts]}
function calHtml(){const t=todayStr();if(!S.calMonth)S.calMonth=t.slice(0,7);const [y,m]=S.calMonth.split("-").map(Number);
  const n=new Date(y,m,0).getDate(),off=(new Date(y,m-1,1).getDay()+6)%7;
  let days=0,g=["一","二","三","四","五","六","日"].map(w=>'<div class="wd">'+w+'</div>').join("");
  for(let i=0;i<off;i++)g+='<div></div>';
  for(let d=1;d<=n;d++){const ds=y+"-"+pad(m)+"-"+pad(d),ps=calDone(ds);if(ps.length)days++;
    const ord=BASES.filter(b=>ps.includes(b)).concat(ps.filter(p=>!BASES.includes(p)));
    g+='<div class="cday'+(ps.length?" on":"")+(ds===t?" td":"")+'"'+(ps.length?' title="'+esc(ps.join("、"))+'"':'')+'><b>'+d+'</b>'+(ps.length?'<span class="ctags">'+ord.map(p=>'<i class="'+(BASE_C[p]||"upper")+'">'+esc(abbr(p).slice(0,1))+'</i>').join("")+'</span>':'')+'</div>'}
  return '<div class="cal"><div class="cal-h"><button class="ibtn" data-act="calPrev" aria-label="上个月">‹</button><b>'+y+'年'+m+'月<small>练了 '+days+' 天</small></b><button class="ibtn" data-act="calNext" aria-label="下个月">›</button></div><div class="cal-g">'+g+'</div></div>'}

/* ---------- 进步页顶部:今天 vs 上次,逐组对比 ---------- */
const LB2KG=0.45359237;
function convW(w,from,to){if(w==null||from===to)return w;if(from==="磅"&&to==="公斤")return w*LB2KG;if(from==="公斤"&&to==="磅")return w/LB2KG;return undefined}
function todayCmp(){const t=todayStr(),en=(day(t)||{}).entries||{},cat=catalog();
  const rows=[];let n=0,vUp=0,wUp=0;
  const volOf=(ex,e,u)=>{if(ex.kind==="cardio")return cardioMin(e);if(isAssist(ex))return segs(e.sets).reduce((a,s)=>a+(s.r||0),0);const time=ex.kind==="time",eu=unitOf(ex,e);let ok=true;
    const v=segs(e.sets).reduce((a,s)=>{if(time||s.w==null)return a+(s.r||0);const w=convW(s.w,eu,u);if(w===undefined){ok=false;return a}return a+w*(s.r||0)},0);return ok?v:null};
  const topOf=(ex,e,u)=>{if(ex.kind==="time"||ex.kind==="cardio")return null;const eu=unitOf(ex,e);const ws=(e.sets||[]).map(s=>s.w).filter(w=>w!=null).map(w=>convW(w,eu,u)).filter(w=>w!=null);return ws.length?(isAssist(ex)?Math.min(...ws):Math.max(...ws)):null};
  cat.forEach(ex=>{const e=en[ex.id];if(!e||!(e.sets||[]).length)return;
    const last=lastBefore(ex.id,t,e.variant||"");const u=unitOf(ex,e);
    if(!last||!(last.e.sets||[]).length){rows.push({ex,e,first:true});return}
    const v=volOf(ex,e,u),pv=volOf(ex,last.e,u),w=topOf(ex,e,u),pw=topOf(ex,last.e,u);
    const as=isAssist(ex),wd=w!=null&&pw!=null?(as?pw-w:w-pw):0,vu=as?(wd>1e-9||(Math.abs(wd)<1e-9&&v!=null&&pv!=null&&v>pv)):(v!=null&&pv!=null&&v>pv+1e-9),wu=wd>1e-9;n++;if(vu)vUp++;if(wu)wUp++;
    rows.push({ex,e,last,u,v,pv,w,pw,vu,wu,as,wd,time:ex.kind==="time",cd:ex.kind==="cardio",bw:ex.kind!=="time"&&ex.kind!=="cardio"&&w==null})});
  const vn=x=>nf(Math.round(x));
  rows.forEach(r=>{r.st=r.first?"new":r.vu?"up":(r.as&&r.wd<-1e-9)?"down":(r.v!=null&&r.pv!=null&&r.v<r.pv-1e-9&&!(r.as&&r.wd>1e-9))?"down":"same"});
  const dn=rows.filter(r=>r.st==="down").length;
  let h='<div class="cmp"><div class="cmp-h"><b>今天 vs 上次</b><small>每个动作和它的上一次比</small></div>';
  if(!rows.length)return h+'<div class="cmp-empty">今天还没有训练记录。练完回来看看哪些动作有进步。</div></div>';
  h+='<div class="cmp-sum"><span class="k up"><i class="num">'+rows.filter(r=>r.st==="up").length+'</i>进步</span><span class="k same"><i class="num">'+rows.filter(r=>r.st==="same").length+'</i>持平</span><span class="k down"><i class="num">'+dn+'</i>退步</span>'
   +(wUp?'<span class="k w"><i class="num">'+wUp+'</i>重量突破</span>':'')+'</div>';
  const tile=r=>{let big,sub;
    if(r.st==="new"){big='首次';sub='下次开始对比'}
    else if(r.as&&Math.abs(r.wd)>1e-9){big=r.wd>0?'助力↓':'助力↑';sub='助力 '+nf(r.pw)+' → '+nf(r.w)}
    else if(r.v==null||r.pv==null){big='—';sub='单位不同'}
    else{const pct=r.pv>0?Math.round((r.v-r.pv)/r.pv*100):null;big=r.st==="same"||pct===0?'持平':(pct==null?'↑':(pct>0?'+':'')+pct+'%');
      sub=vn(r.pv)+' → '+vn(r.v)+(r.time?' 秒':r.cd?' 分钟':(r.bw||r.as)?' 次':'')}
    return '<button class="cmod '+r.st+'" data-act="prog" data-ex="'+esc(r.ex.id)+'"><span class="cn">'+esc(r.ex.name)+(r.e.variant?'<small>'+esc(r.e.variant)+'</small>':'')+'</span><span class="cb num">'+big+'</span><span class="cs2 num">'+sub+'</span>'
      +(r.wu?'<span class="cw">'+(r.as?'助力减少 ':'重量突破 ')+nf(r.pw)+'→'+nf(r.w)+'</span>':'')+'</button>'};
  GROUPS.forEach(g=>{const rs=rows.filter(r=>r.ex.group===g.k);if(!rs.length)return;
    h+='<div class="sect cmp-g"><h2><i class="dot '+g.c+'"></i>'+g.k+'</h2><div class="cmods">'+rs.map(tile).join("")+'</div></div>'});
  return h+'</div>'}
/* 可折叠区块:状态记在 S.fold 里(也存在这台设备上),重新渲染后保持 */
function foldOpen(k,def){return S.fold[k]===undefined?!!def:!!S.fold[k]}
function foldHead(k,title,def,extra){return '<details class="fold" data-fold="'+k+'"'+(foldOpen(k,def)?' open':'')+'><summary><h2>'+title+'</h2>'+(extra||'')+'<span class="chev"></span></summary>'}
function renderProg(){const el=$("v-prog");if(S.progEx&&exById(S.progEx))return renderDetail(el);if(S.progPart){const ps=partSeries(S.progPart);if(ps.length)return renderPartDetail(el,ps);S.progPart=null}
  const dates=allDates(),t=todayStr(),ws=weekStart(t),cat=catalog();
  if(!dates.length){el.innerHTML='<div class="empty">'+(S.loaded||!S.db?"还没有训练记录。去「训练」页记下第一组,这里就会出现你的进步曲线。":"正在读取记录…")+'</div>';return}
  const wk=dates.filter(d=>d>=ws);const wkSets=wk.reduce((a,d)=>a+Object.values(day(d).entries||{}).reduce((x,e)=>x+(e.sets||[]).length,0),0);
  let prs=0;const from=shift(t,-29);dates.filter(d=>d>=from).forEach(d=>cat.forEach(ex=>{if(isPR(ex,d))prs++}));
  let h=todayCmp();
  h+='<div class="sec">'+foldHead("p_cal","训练日历",false)+'<p>每天练了哪些部位。</p>'+calHtml()+'</details></div>';
  // 各部位每周组数
  const weeks=[];for(let i=5;i>=0;i--)weeks.push(shift(ws,-7*i));const parts=[];cat.forEach(e=>{if(!parts.includes(e.part))parts.push(e.part)});
  const cnt={},lastD={};parts.forEach(p=>{cnt[p]=weeks.map(()=>0)});
  dates.forEach(d=>{const w=weeks.indexOf(weekStart(d));Object.entries(day(d).entries||{}).forEach(([id,e])=>{const ex=exById(id);if(!ex)return;lastD[ex.part]=d;if(w>=0)cnt[ex.part][w]+=(e.sets||[]).length})});
  const mx=Math.max(1,...parts.flatMap(p=>cnt[p]));
  h+='<div class="sec">'+foldHead("p_heat","各部位每周组数",false)+'<p>最近 6 周,颜色越深练得越多。最右一列是距离上次训练的时间。</p><div class="heat"><table><thead><tr><th class="p"></th>'+weeks.map((w,i)=>'<th>'+(i===5?"本周":md(w))+'</th>').join("")+'<th></th></tr></thead><tbody>';
  parts.forEach(p=>{const ld=lastD[p],n=ld?gap(ld,t):null;h+='<tr><th class="p">'+esc(p)+'</th>'+cnt[p].map(v=>'<td class="'+(v?"h"+Math.max(1,Math.ceil(v/mx*4)):"z")+'">'+(v||"·")+'</td>').join("")+'<td class="ago'+(n==null||n>=7?" warn":"")+'">'+(n==null?"没练过":n>=7?n+" 天没练":esc(ago(ld)))+'</td></tr>'});
  h+='</tbody></table></div></details></div>';
  // 部位整体
  const pr=BASES.filter(b=>b!=="有氧"&&b!=="拉伸").map(b=>({b,ps:partSeries(b)})).filter(x=>x.ps.length);
  if(pr.length){h+='<div class="sec">'+foldHead("p_part","每个部位的变化",false)+'<p>把同一部位的所有动作合在一起,最近 7 天和再往前 7 天比。只拿两周都做过的动作来比,多练或少练的动作不算进去。力量:这些动作最大重量的平均变化;容量:这些动作平均每次练的 重量 × 次数 的变化,练得勤不勤不影响结果。点进去看曲线。</p><div class="list">';
    pr.forEach(({b,ps})=>{const last=ps[ps.length-1],si=ps.map(x=>x.str).filter(v=>v!=null),w=partWoW(b);
      h+='<button class="pl" data-act="progPart" data-p="'+esc(b)+'"><span class="m"><span class="nm"><i class="dot '+(BASE_C[b]||"upper")+'"></i> '+esc(b)+'</span><br><span class="sb">'+(w?esc(w.label):'近两周没练 · '+esc(ago(last.date)))+'</span></span>'+spark(si)
        +'<span class="val wow">'+(w&&w.na&&w.np?'<span class="wr"><small>力量</small><b class="num '+pcls(w.str)+'">'+(w.str==null?'–':pct(w.str))+'</b></span><span class="wr"><small>容量</small><b class="num '+pcls(w.vol)+'">'+pct(w.vol)+'</b></span>':'<small>'+(w&&!w.na?'近 7 天没练':w&&!w.np?'前 7 天没练':'暂无对比')+'</small>')+'</span></button>'});
    h+='</div></details></div>'}
  // 动作列表
  h+='<div class="sec">'+foldHead("p_ex","每个动作的变化",false)+'<p>数字是最近一次的最大重量,下面是和第一次记录相比的变化。点进去看曲线。</p>';
  GROUPS.forEach(g=>{const rows=cat.filter(e=>e.group===g.k&&sessions(e.id).length);if(!rows.length)return;
    h+='<div class="part"><h2><span><i class="dot '+g.c+'"></i> '+g.k+'</span></h2><div class="list">';
    rows.forEach(ex=>{const ss=sessions(ex.id),lastS=ss[ss.length-1],k=sKey(ex,lastS.e);const ser=ss.filter(s=>sKey(ex,s.e)===k).map(s=>metric(ex,s.e).top).filter(v=>v!=null);
      const cur=ser[ser.length-1],df=ser.length>1?cur-ser[0]:null,u=unitOf(ex,lastS.e);
      h+='<button class="pl" data-act="prog" data-ex="'+esc(ex.id)+'"><span class="m"><span class="nm">'+esc(ex.name)+'</span><br><span class="sb">'+esc(ex.part)+' · 练过 '+ss.length+' 次 · '+esc(ago(lastS.date))+(lastS.e.variant?' · '+esc(lastS.e.variant):'')+'</span></span>'+spark(ser)
        +'<span class="val">'+(isAssist(ex)&&cur?'<small class="as">助力</small>':'')+'<span class="num">'+(cur==null?"–":cur===0?(isAssist(ex)?"无助力":"空载"):nf(cur))+'</span> '+esc(cur===0?"":u)+'<small class="'+((isAssist(ex)?-df:df)>0?"up":(isAssist(ex)?-df:df)<0?"down":"")+'">'+(df==null?"仅 1 次":df===0?"持平":(df>0?"+":"")+nf(df))+'</small></span></button>'});
    h+='</div></div>'});
  h+='</details></div>';el.innerHTML=h}
/* 部位整体:同一部位当天所有动作合计。容量统一换算成磅(刻度/没单位的按原数);力量指数 = 各动作最大重量 ÷ 该动作第一次最大重量 的平均 ×100(助力动作取倒数) */
function partSeries(b){const exs=catalog().filter(e=>(e.base||e.part)===b&&e.kind!=="cardio"),base={};
  exs.forEach(ex=>{const ser=seriesOf(ex);ser.forEach((rows,k)=>{const f=rows.map(r=>metric(ex,r.e).top).find(v=>v!=null&&v>0);rows.forEach(r=>{base[ex.id+"@"+r.date]=f})})});
  const out=[];
  allDates().forEach(d=>{const en=day(d).entries||{};let vol=0,reps=0,rs=[],names=[],any=false;
    exs.forEach(ex=>{const e=en[ex.id];if(!e)return;const m=metric(ex,e);any=true;names.push(ex.name);
      if(ex.kind==="time")return;reps+=m.reps||0;
      if(!isAssist(ex)){const u=unitOf(ex,e);vol+=u==="公斤"?m.vol/LB2KG:(m.vol||0)}
      const f=base[ex.id+"@"+d];if(m.top!=null&&f&&m.top>0)rs.push(isAssist(ex)?f/m.top:m.top/f)});
    if(any)out.push({date:d,vol:Math.round(vol),reps,str:rs.length?rs.reduce((a,x)=>a+x,0)/rs.length*100:null,names})});
  return out}
/* 周环比:最近 7 天(含今天) vs 再往前 7 天。力量 = 两段都练过的动作,各自最重 ÷ 上段最重 的平均;容量 = 两段总容量之比 */
function partWoW(b){const exs=catalog().filter(e=>(e.base||e.part)===b&&e.kind!=="cardio"&&e.kind!=="time"),t=todayStr(),a0=shift(t,-6),p0=shift(t,-13);
  const W={a:{vol:0,vk:{},vc:{},top:{},n:0},p:{vol:0,vk:{},vc:{},top:{},n:0}};
  allDates().forEach(d=>{if(d<p0||d>t)return;const X=d>=a0?W.a:W.p,en=day(d).entries||{};let hit=false;
    exs.forEach(ex=>{const e=en[ex.id];if(!e)return;hit=true;const m=metric(ex,e),u=unitOf(ex,e);if(!isAssist(ex)){const v=u==="公斤"?m.vol/LB2KG:(m.vol||0);X.vol+=v;X.vk[ex.id]=(X.vk[ex.id]||0)+v;X.vc[ex.id]=(X.vc[ex.id]||0)+1}
      if(m.top!=null&&m.top>0){const t2=u==="公斤"?m.top/LB2KG:m.top,k=ex.id+"|"+(e.variant||"")+"|"+(u==="公斤"?"磅":u),o=X.top[k];X.top[k]={v:o==null?t2:(isAssist(ex)?Math.min(o.v,t2):Math.max(o.v,t2)),as:isAssist(ex)}}});if(hit)X.n++});
  if(!W.a.n&&!W.p.n)return null;
  const rs=Object.keys(W.a.top).filter(k=>W.p.top[k]).map(k=>W.a.top[k].as?W.p.top[k].v/W.a.top[k].v:W.a.top[k].v/W.p.top[k].v);
  /* 只拿两周都做过的动作比,而且比的是「平均每次」的容量:多练几个动作、多练几次,都不会让数字虚高 */
  const ck=Object.keys(W.a.vk).filter(id=>W.p.vk[id]>0&&W.a.vk[id]>0),va=ck.reduce((x,id)=>x+W.a.vk[id]/W.a.vc[id],0),vp=ck.reduce((x,id)=>x+W.p.vk[id]/W.p.vc[id],0);
  const nc=new Set(Object.keys(W.a.top).filter(k=>W.p.top[k]).map(k=>k.split("|")[0]).concat(ck)).size;
  return {str:rs.length?(rs.reduce((x,y)=>x+y,0)/rs.length-1)*100:null,vol:ck.length&&vp?(va/vp-1)*100:null,na:W.a.n,np:W.p.n,nc,label:"近7天 "+W.a.n+" 次 / 前7天 "+W.p.n+" 次 · 对比 "+nc+" 个两周都做过的动作"}}
function pct(v){if(v==null)return "–";const r=Math.round(v);return (r>0?"+":"")+r+"%"}
function pcls(v){if(v==null)return "";const r=Math.round(v);return r>0?"up":r<0?"down":""}
function bindMulti(ch,rows,lines){const box=$("chart");if(!box)return;const svg=box.querySelector("svg"),tip=$("tip"),hl=svg.querySelector("#hlx");
  const show=ev=>{const r=svg.getBoundingClientRect();const x=(ev.clientX-r.left)/r.width*ch.W;let bi=0;ch.xs.forEach((v,i)=>{if(Math.abs(v-x)<Math.abs(ch.xs[bi]-x))bi=i});
    hl.setAttribute("x1",ch.xs[bi]);hl.setAttribute("x2",ch.xs[bi]);hl.setAttribute("visibility","visible");
    tip.hidden=false;tip.innerHTML='<b>'+md(rows[bi].date)+'</b>'+lines.map(ln=>'<span class="tl"><i style="background:'+ln.c+'"></i>'+ln.l+' '+(ln.vals[bi]==null?'–':nf(Math.round(ln.vals[bi]*10)/10))+(ln.u?' '+esc(ln.u):'')+'</span>').join("");tip.style.left=Math.min(75,Math.max(25,ch.xs[bi]/ch.W*100))+"%"};
  svg.addEventListener("pointermove",show);svg.addEventListener("pointerdown",show);svg.addEventListener("pointerleave",()=>{tip.hidden=true;hl.setAttribute("visibility","hidden")})}
function bindChartEl(boxId,tipId,ch,rows,lines){const box=$(boxId);if(!box)return;const svg=box.querySelector("svg"),tip=$(tipId),hl=svg.querySelector("#hlx");
  const show=ev=>{const r=svg.getBoundingClientRect();const x=(ev.clientX-r.left)/r.width*ch.W;let bi=0;ch.xs.forEach((v,i)=>{if(Math.abs(v-x)<Math.abs(ch.xs[bi]-x))bi=i});
    hl.setAttribute("x1",ch.xs[bi]);hl.setAttribute("x2",ch.xs[bi]);hl.setAttribute("visibility","visible");
    tip.hidden=false;tip.innerHTML='<b>'+md(rows[bi].date)+'</b>'+lines.map(ln=>'<span class="tl"><i style="background:'+ln.c+'"></i>'+ln.l+' '+(ln.vals[bi]==null?'–':nf(Math.round(ln.vals[bi]*10)/10))+(ln.u?' '+esc(ln.u):'')+'</span>').join("");tip.style.left=Math.min(75,Math.max(25,ch.xs[bi]/ch.W*100))+"%"};
  svg.addEventListener("pointermove",show);svg.addEventListener("pointerdown",show);svg.addEventListener("pointerleave",()=>{tip.hidden=true;hl.setAttribute("visibility","hidden")})}
function renderPartDetail(el,rows){const b=S.progPart,ww=partWoW(b);S.progHide=S.progHide||{};
  const M=[["str","力量指数",""],["vol","容量","磅"],["reps","总次数","次"]];
  const lines=M.map(([k,l,u],i)=>({k,l,u,c:MC[i],dash:MD[i],vals:rows.map(r=>r[k]),hide:!!S.progHide[k]}));
  const lastV=ln=>{for(let i=ln.vals.length-1;i>=0;i--)if(ln.vals[i]!=null)return ln.vals[i];return null},firstV=ln=>ln.vals.find(v=>v!=null);
  let h='<button class="back" data-act="progBack">‹ 返回</button><h2 style="margin:2px 0 10px;font-size:20px"><i class="dot '+(BASE_C[b]||"upper")+'"></i> '+esc(b)+' · 整体</h2>'+(ww?'<p class="sync" style="margin:-6px 0 8px">周环比 = 最近 7 天 vs 前 7 天('+esc(ww.label)+')</p>':'');
  h+='<div class="mlg">'+lines.map(ln=>{const lv=lastV(ln),fv=firstV(ln);let dl="";
    if(ww&&ln.k==="str"&&ww.str!=null)dl='<small class="'+pcls(ww.str)+'">'+pct(ww.str)+' 周环比</small>';
    else if(ww&&ln.k==="vol"&&ww.vol!=null)dl='<small class="'+pcls(ww.vol)+'">'+pct(ww.vol)+' 周环比</small>';
    return '<div class="mlg-i'+(ln.hide?' off':'')+'"><span class="mlg-k"><i style="background:'+ln.c+'"></i>'+ln.l+'</span><b class="num">'+(lv==null?'–':nf(Math.round(lv)))+'<em>'+esc(ln.u)+'</em></b>'+dl+'</div>'}).join("")+'</div>';
  const ch=multiChart(rows,lines);
  h+='<div class="chart" id="chart">'+ch.svg+'<div class="tip" id="tip" hidden></div><div class="clg">'+lines.map(ln=>'<button class="clg-i'+(ln.hide?' off':'')+'" data-act="pLine" data-m="'+ln.k+'" aria-pressed="'+!ln.hide+'"><svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke="'+ln.c+'" stroke-width="2.5" stroke-linecap="round"'+(ln.dash?' stroke-dasharray="4 3"':'')+'/></svg>'+ln.l+'</button>').join("")+'</div></div>';
  h+='<p class="sync mnote">力量指数:当天练的每个动作,最大重量和它自己第一次相比,再取平均;100 = 起点,110 = 平均重了 10%。不同动作的重量没法直接相加,所以用这个比。容量:当天这个部位所有动作的 重量 × 次数 加起来(公斤换算成磅)。三条线各按自己的高低缩放,看走势就好;按住图表看当天具体数值。</p>';
  if(rows.length===1)h+='<p class="sync" style="white-space:normal;margin:8px 0 0">目前只有 1 次记录,再练一次就能看出变化。</p>';
  h+='<details class="pdays" data-fold="p_days"'+(foldOpen("p_days",false)?' open':'')+'><summary><span>每日数据</span><small>'+rows.length+' 次</small><span class="chev"></span></summary><table class="tbl"><thead><tr><th>日期</th><th>力量</th><th>容量</th><th>动作</th></tr></thead><tbody>'
    +rows.slice().reverse().map(r=>'<tr><td>'+md(r.date)+'</td><td class="num">'+(r.str==null?'–':Math.round(r.str))+'</td><td class="num">'+(r.vol?nf(r.vol):'–')+'</td><td class="pd-n">'+r.names.map(esc).join("、")+'</td></tr>').join("")+'</tbody></table></details>';
  el.innerHTML=h;bindMulti(ch,rows,lines)}
const MC=["var(--g-upper)","var(--g-cardio)","var(--g-core)"],MD=["","","5 4"];
function multiChart(rows,lines){const W=340,H=190,L=10,R=10,T=12,B=24;
  const t0=ts(rows[0].date),t1=ts(rows[rows.length-1].date);
  const X=i=>t1===t0?W/2:L+(ts(rows[i].date)-t0)/(t1-t0)*(W-L-R);
  let g="";for(let k=0;k<=3;k++){const y=T+k*(H-T-B)/3;g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" stroke="var(--line)" stroke-width="1"/>'}
  g+='<text x="'+L+'" y="'+(H-6)+'" font-size="10" fill="var(--muted)">'+md(rows[0].date)+'</text>'+(rows.length>1?'<text x="'+(W-R)+'" y="'+(H-6)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+md(rows[rows.length-1].date)+'</text>':'');
  const ys=[];
  lines.forEach((ln,li)=>{const vs=ln.vals.filter(v=>v!=null);ys[li]=[];if(!vs.length||ln.hide)return;let lo=Math.min(...vs),hi=Math.max(...vs);const pad_=(hi-lo)*.12||1;lo-=pad_;hi+=pad_;
    const Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);let d="";ln.vals.forEach((v,i)=>{if(v==null)return;const y=Y(v);ys[li][i]=y;d+=(d?"L":"M")+X(i).toFixed(1)+" "+y.toFixed(1)});
    g+='<path d="'+d+'" fill="none" stroke="'+ln.c+'" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"'+(ln.dash?' stroke-dasharray="'+ln.dash+'"':'')+'/>';
    ln.vals.forEach((v,i)=>{if(v!=null)g+='<circle cx="'+X(i).toFixed(1)+'" cy="'+ys[li][i].toFixed(1)+'" r="3" fill="'+ln.c+'" stroke="var(--surface)" stroke-width="1.5"/>'})});
  // 关键拐点:每条线的第一个点 + 数值变化的那个点标上数字;数值没变就不重复标
  const boxes=[],fmtV=v=>{const r=Math.round(v*10)/10;return Math.abs(r)>=10000?(Math.round(r/100)/10)+"k":nf(r)};
  const hit=(x,y,w)=>boxes.some(b=>Math.abs(b.x-x)<(b.w+w)/2+2&&Math.abs(b.y-y)<11);
  lines.forEach((ln,li)=>{if(ln.hide)return;let prev=null;ln.vals.forEach((v,i)=>{if(v==null)return;const key=Math.round(v*10);if(prev!==null&&key===prev)return;prev=key;
    const t=fmtV(v),w=t.length*5.6+4,px=X(i),py=ys[li][i];if(py==null)return;let x=Math.max(L+w/2,Math.min(W-R-w/2,px));
    let y=py-8;if(y<T+2||hit(x,y,w))y=py+15;if(hit(x,y,w)||y>H-B+12)return;boxes.push({x,y,w});
    g+='<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="middle" font-size="10" font-weight="700" fill="'+ln.c+'" stroke="var(--surface)" stroke-width="3" paint-order="stroke" style="font-family:var(--num)">'+t+'</text>'})});
  g+='<line id="hlx" x1="0" x2="0" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--ink)" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/>';
  return {svg:'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="折线图">'+g+'</svg>',xs:rows.map((r,i)=>X(i)),W}}
function renderDetail(el){const ex=exById(S.progEx),time=ex.kind==="time",ser=seriesOf(ex),keys=[...ser.keys()];
  if(!keys.length){S.progEx=null;return renderProg()}
  if(!S.progSeries||!ser.has(S.progSeries)){S.progSeries=keys.slice().sort((x,y)=>{const lx=ser.get(x),ly=ser.get(y);return lx[lx.length-1].date<ly[ly.length-1].date?1:-1})[0]}
  const rows=ser.get(S.progSeries),unit=S.progSeries.split("|")[1];
  const M=ex.kind==="cardio"?[["top","总时长","分钟"]]:time?[["top","单组最长","秒"],["vol","总时长","秒"]]:isAssist(ex)?[["top","最小助力",unit],["reps","总次数","次"]]:[["top","最大重量",unit],["vol","容量",""],["reps","总次数","次"]];
  S.progHide=S.progHide||{};
  const ms=rows.map(s=>metric(ex,s.e));
  const lines=M.map(([k,l,u],i)=>({k,l,u,c:MC[i],dash:MD[i],vals:ms.map(m=>m[k]==null?null:m[k]),hide:!!S.progHide[k]&&M.length>1}));
  let h='<button class="back" data-act="progBack">‹ 全部动作</button><h2 style="margin:2px 0 10px;font-size:20px">'+esc(ex.name)+'</h2>';
  if(keys.length>1)h+='<div class="fld"><label>器械 / 单位(不同器械分开统计)</label><div class="chips">'+keys.map(k=>'<button class="chip" data-act="pSeries" data-k="'+esc(k)+'" aria-pressed="'+(k===S.progSeries)+'">'+esc(sLabel(k))+'</button>').join("")+'</div></div>';
  const lastV=ln=>{for(let i=ln.vals.length-1;i>=0;i--)if(ln.vals[i]!=null)return ln.vals[i];return null},firstV=ln=>ln.vals.find(v=>v!=null);
  h+='<div class="mlg">'+lines.map(ln=>{const lv=lastV(ln),fv=firstV(ln);let dl="";if(lv!=null&&fv!=null&&rows.length>1&&fv!==0){const pc=Math.round((lv-fv)/Math.abs(fv)*100)*(ln.k==="top"&&isAssist(ex)?-1:1);dl='<small class="'+(pc>0?'up':pc<0?'down':'')+'">'+(pc>0?'+':'')+pc+'%</small>'}
    return '<div class="mlg-i'+(ln.hide?' off':'')+'"><span class="mlg-k"><i style="background:'+ln.c+'"></i>'+ln.l+'</span><b class="num">'+(lv==null?'–':nf(lv))+'<em>'+esc(ln.u||"")+'</em></b>'+dl+'</div>'}).join("")+'</div>';
  let ch=null;
  if(rows.length){ch=multiChart(rows,lines);h+='<div class="chart" id="chart">'+ch.svg+'<div class="tip" id="tip" hidden></div>'+(M.length>1?'<div class="clg">'+lines.map(ln=>'<button class="clg-i'+(ln.hide?' off':'')+'" data-act="pLine" data-m="'+ln.k+'" aria-pressed="'+!ln.hide+'"><svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke="'+ln.c+'" stroke-width="2.5" stroke-linecap="round"'+(ln.dash?' stroke-dasharray="4 3"':'')+'/></svg>'+ln.l+'</button>').join("")+'</div>':'')+'</div>'}
  h+='<p class="sync mnote">'+(M.length>1?(M.length===3?'三':'两')+'条线各按自己的高低缩放,看走势就好;':'')+'按住图表看当天具体数值。'+(M.some(m=>m[0]==="vol")&&!time?'容量 = 每组重量 × 次数之和。':'')+(M.length>1?'点图下方的图例可以隐藏/显示对应曲线。':'')+'</p>';
  if(rows.length===1)h+='<p class="sync" style="white-space:normal;margin:8px 0 0">目前只有 1 次记录,再练一次就能看出变化。</p>';
  h+='<details class="pdays" data-fold="p_days"'+(foldOpen("p_days",false)?' open':'')+'><summary><span>每日数据</span><small>'+rows.length+' 次</small><span class="chev"></span></summary><table class="tbl"><thead><tr><th>日期</th><th>'+(ex.kind==="cardio"?"总时长(分钟)":time?"最长":isAssist(ex)?"最小助力":"最大重量")+'</th><th>'+(ex.kind==="cardio"?"内容":"每组")+'</th></tr></thead><tbody>'+rows.slice().reverse().map(s=>{const m=metric(ex,s.e);return '<tr><td>'+md(s.date)+'</td><td class="num">'+(m.top==null?"–":m.top===0&&!time?"空载":nf(m.top))+'</td><td>'+(ex.kind==="cardio"?esc(cardioText(ex,s.e)):(s.e.sets||[]).some(x=>x.r!=null)?cells(s.e.sets):"未记次数")+(s.e.note?'<br><span class="sync" style="white-space:normal">'+esc(s.e.note)+'</span>':'')+'</td></tr>'}).join("")+'</tbody></table></details>';
  el.innerHTML=h;
  if(ch){const box=$("chart"),svg=box.querySelector("svg"),tip=$("tip"),hl=svg.querySelector("#hlx");
    const show=ev=>{const r=svg.getBoundingClientRect();const x=(ev.clientX-r.left)/r.width*ch.W;let bi=0;ch.xs.forEach((v,i)=>{if(Math.abs(v-x)<Math.abs(ch.xs[bi]-x))bi=i});
      hl.setAttribute("x1",ch.xs[bi]);hl.setAttribute("x2",ch.xs[bi]);hl.setAttribute("visibility","visible");
      tip.hidden=false;tip.innerHTML='<b>'+md(rows[bi].date)+'</b>'+lines.map(ln=>'<span class="tl"><i style="background:'+ln.c+'"></i>'+ln.l+' '+(ln.vals[bi]==null?'–':nf(ln.vals[bi]))+(ln.u?' '+esc(ln.u):'')+'</span>').join("");tip.style.left=Math.min(75,Math.max(25,ch.xs[bi]/ch.W*100))+"%"};
    svg.addEventListener("pointermove",show);svg.addEventListener("pointerdown",show);svg.addEventListener("pointerleave",()=>{tip.hidden=true;hl.setAttribute("visibility","hidden")})}}

/* ---------- 历史 ---------- */
/* 历史里每个动作和它上一次(同器械、同单位)比:重量有没有突破,训练容量涨了还是跌了 */
function histW(ex,e){const sets=e.sets||[],u=unitOf(ex,e),ws=[...new Set(segs(sets).map(s=>s.w).filter(w=>w!=null))];
  if(!ws.length)return isBW(e.variant)?'<span class="hu">自重</span>':'<span class="hu">—</span>';
  if(ws.every(w=>w===0))return '<span class="hu">空载</span>';
  return '<span class="num">'+(ws.length>1?nf(Math.min(...ws))+'～'+nf(Math.max(...ws)):nf(ws[0]))+'</span>'+(u?'<span class="hu">'+esc(u)+'</span>':'')}
function histCmp(ex,e,d){const vv=e.variant||"",prev=sessions(ex.id).filter(s=>s.date<d&&(s.e.variant||"")===vv).pop();
  if(!prev)return{wUp:false,cls:"first",txt:"首次"};
  const as=isAssist(ex),strength=ex.kind!=="time"&&ex.kind!=="cardio";
  // 单位:没记单位的当作同一单位;磅和公斤之间换算;其他单位不同就不比
  const ue=unitOf(ex,e),up=unitOf(ex,prev.e);let cv=w=>w;
  if(strength&&ue&&up&&ue!==up){if(convW(1,up,ue)===undefined)return{wUp:false,cls:"same",txt:"–",tip:"单位不同"};cv=w=>w==null?w:convW(w,up,ue)}
  const top=x=>{const ws=x.map(s=>s.w).filter(w=>w!=null);return ws.length?(as?Math.min(...ws):Math.max(...ws)):null};
  const cur=segs(e.sets),old=segs(prev.e.sets).map(s=>Object.assign({},s,{w:cv(s.w)}));
  const t1=strength?top((e.sets||[])):null,t0=strength?top((prev.e.sets||[]).map(s=>({w:cv(s.w)}))):null;
  const wUp=strength&&t1!=null&&t0!=null&&(as?t1<t0-1e-9:t1>t0+1e-9);
  const vol=x=>ex.kind==="cardio"?cardioMin({sets:x}):(as||ex.kind==="time"||!x.some(s=>s.w))?x.reduce((a,s)=>a+(s.r||0),0):x.reduce((a,s)=>a+(s.w||0)*(s.r||0),0);
  const v=ex.kind==="cardio"?cardioMin(e):vol(cur),pv=ex.kind==="cardio"?cardioMin(prev.e):vol(old);
  if(!(pv>0))return{wUp,cls:"same",txt:"–"};
  const pct=Math.round((v-pv)/pv*100),tip="上次 "+md(prev.date)+":"+nf(Math.round(pv))+" → "+nf(Math.round(v));
  if(pct>0)return{wUp,cls:"up",txt:"+"+pct+"%",tip};if(pct<0)return{wUp,cls:"down",txt:pct+"%",tip};return{wUp,cls:"same",txt:"持平",tip}}
