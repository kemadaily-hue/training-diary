/* 训练日记 · train.js — 训练页:首页部位卡片、动作记录编辑器、计时器、自定义动作
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */
function renderTrain(){
  const t=todayStr(),d=toDate(S.date);
  $("dateLbl").innerHTML=(d.getMonth()+1)+"月"+d.getDate()+"日 "+WD[d.getDay()]+(S.date===t?"<small>今天</small>":"<small>"+esc(ago(S.date))+"</small>");
  $("todayBtn").hidden=S.date===t; if($("datePick").value!==S.date)$("datePick").value=S.date;
  $("backBtn").hidden=!S.part&&S.date===t;
  const dy=day(S.date)||{entries:{}},ents=dy.entries||{};const cat=catalog().filter(e=>!e.hidden).map(e=>{const k=groupOfBase(e.base);return Object.assign({},e,{group:k,part:k})}); // 首页按合并后的组
  {const nb=$("ntBtn");nb.classList.toggle("has",!!dy.note);nb.setAttribute("aria-label",dy.note?"今日备注(已写)":"今日备注")}
  $("mmRow").hidden=!!S.part||!cat.length;
  let h="";
  const obWait=S.db&&(!S.catReady||!S.loaded||S.fromCache||Object.keys(S.days||{}).length>0); /* 有训练记录的人绝不是新用户:等记录和动作都从云端确认,缺的动作会自动从记录里找回 */
  if(!S.part&&!cat.length){$("exList").innerHTML=obWait?'<div class="empty">正在读取…</div>':'<div class="onboard"><b>先挑选你要练的动作</b><p>选好后,这里会按部位告诉你今天该练什么。</p><button class="primary" data-act="obOpen">选择动作</button></div>';if(!obWait&&!S.obShown){S.obShown=true;setTimeout(obOpen,200)}return}
  if(!S.part){ // 总览:按「今天该不该练」分组。只有一天里把该部位所有动作都做完才算练过:当天做完=已练;昨天做完=休息;其余都算要练
    const cols=4;
    const dates=allDates().filter(x=>x<=S.date).slice().reverse(),yest=shift(S.date,-1);
    const tiles=[];HG.forEach(g=>{const parts=[];cat.forEach(e=>{if(e.group===g.k&&!parts.includes(e.part))parts.push(e.part)});
      parts.forEach(p=>{const xs=cat.filter(e=>e.group===g.k&&e.part===p),n=(xs.length&&xs.every(e=>e.kind==="cardio"||e.base==="拉伸"))?1:xs.length;let last=null,cnt=0,full=null;
        const cOn=dt=>{const en=(day(dt)||{}).entries||{};return Math.min(n,xs.filter(e=>en[e.id]).length)};
        for(const dt of dates){const c=cOn(dt);if(c&&!last){last=dt;cnt=c}if(c>=n){full=dt;break}}
        const today=cOn(S.date),yc=cOn(yest);
        // 最近一次「整组做完」的日子(不含今天),距今不到 N 天就还在休息;N 在设置里按部位调
        // 一天里做了这个部位 80% 以上的动作,就算这天把这个部位练完了
        const need=partNeed(p,xs,n);
        let fullPrev=null,fpc=0;for(const dt of dates){if(dt>=S.date)continue;const c=cOn(dt);if(c>=need){fullPrev=dt;fpc=c;break}}
        const N=restDays(p),rg=fullPrev?gap(fullPrev,S.date):null;
        const kind=today>=need?"done":injGet(g.k)?"inj":(!today&&rg!=null&&rg<N)?"rest":"todo";
        tiles.push({g,p,n,need,last,cnt,today,yc,kind,rg,N,fpc,rest:last?gap(last,S.date):null})})});
    const todo=tiles.filter(x=>x.kind==="todo").sort((a,b)=>(b.today>0)-(a.today>0)||(b.rest==null?1e9:b.rest)-(a.rest==null?1e9:a.rest));
    const done=tiles.filter(x=>x.kind==="done"),rest=tiles.filter(x=>x.kind==="rest"),injL=tiles.filter(x=>x.kind==="inj");
    // 长按安排了以后哪天练:日子没到的放进「已安排」,当天的排在要练最前面
    const pl=k=>{const d=planGet(k);return d&&d>=S.date?d:null};
    const planned=todo.filter(x=>{const d=pl(x.g.k);return d&&d>S.date}).sort((a,b)=>pl(a.g.k)<pl(b.g.k)?-1:1);
    // 「今天」:手动安排到今天的部位 + 今天已经开练/练完的部位;其余没练的留在「要练」
    const inToday=x=>x.kind==="done"||(x.kind!=="inj"&&(x.today>0||pl(x.g.k)===S.date));
    const todayL=tiles.filter(inToday).sort((a,b)=>(a.kind==="done")-(b.kind==="done"));
    const todoNow=todo.filter(x=>!planned.includes(x)&&!inToday(x));
    const restL=rest.filter(x=>!inToday(x));
    const tile=x=>{let ct,wn,warn=false;const pd=pl(x.g.k);
      if(x.kind==="todo"&&pd&&pd>S.date){const dd=toDate(pd),gp=gap(S.date,pd);ct='<span class="ctw">'+(gp===1?'明天':gp===2?'后天':WD[dd.getDay()])+'</span>';wn='📌 '+(dd.getMonth()+1)+'月'+dd.getDate()+'日'}
      else if(x.kind==="todo"){
        if(x.today){ct=x.today+'/'+x.n;wn=''}
        else if(x.rest==null){ct='–';wn='没练过'}
        else if(x.rest>=3){const ld=toDate(x.last);ct='<span class="ctw ctd">'+(ld.getMonth()+1)+'月'+ld.getDate()+'日</span>';wn=''} // 前天再往前:直接标上次练的日期
        else{ct='<span class="ctw">'+(x.rest===1?'昨天':'前天')+'</span>';wn='上次 '+x.cnt+' 个'}}
      else if(x.kind==="done"){ct=x.today+'/'+x.n;wn='✓ 今天练了'}
      else if(x.kind==="inj"){const sd=injGet(x.g.k);ct='<span class="ctw">🩹</span>';wn=sd?'休息第 '+(gap(sd,S.date)+1)+' 天':'受伤休息'}
      else{ct=x.fpc+' 个';wn=(x.rg===1?'昨天练完 · ':x.rg===2?'前天练完 · ':'')+'再歇'+(x.N-x.rg)+'天'}
      if(x.kind==="todo"&&pd===S.date&&!x.today)wn='📌 今天计划';
      const isPl=x.kind==="todo"&&pd&&pd>S.date;
      const isLast=S.lastEx&&S.lastEx.date===S.date&&(cat.find(e=>e.id===S.lastEx.id)||{}).group===x.g.k;
      if(x.kind==="rest"&&pd===S.date){wn='📌 今天计划';ct='<span class="ctw">'+(x.rg===1?'昨天':x.rg===2?'前天':'')+'</span>'}
      return '<button class="mod '+(isPl?'plan':x.kind==="rest"&&pd===S.date?'todo':x.kind)+(warn?' part-warn':'')+(isLast?' lastg':'')+(pd===S.date&&x.kind==="todo"?' plan-today':'')+'" data-act="part" data-lp="1" data-g="'+esc(x.g.k)+'" data-p="'+esc(x.p)+'"><span class="pn"><i class="dot '+x.g.c+'"></i>'+esc(x.p)+'</span><span class="ct'+(x.kind==="todo"&&!x.today&&x.rest==null?' z':'')+'">'+ct+'</span><span class="wn">'+wn+'</span>'+(isLast?'<span class="last-tag">上一个</span>':'')+'</button>'};
    const dn=S.date===todayStr()?"今天":"当天";
    const sect=(cls,title,sub,list)=>'<div class="sect st-'+cls+'"><h2>'+title+' <span class="sc">'+list.length+'</span><small>'+sub+'</small></h2><div class="mods" style="--cols:'+cols+'">'+list.map(tile).join("")+'</div></div>';
    h+='<div class="home-bar"><div class="vsw" role="group" aria-label="切换视图"><button data-act="hview" data-v="status" aria-pressed="'+(S.homeView!=="group")+'">训练建议</button><button data-act="hview" data-v="group" aria-pressed="'+(S.homeView==="group")+'">按部位</button></div></div>';
    if(S.homeView==="group"){ // 按部位:固定顺序 胸肩 / 背·核心 / 臀腿,一排三个;没选动作的部位显示「+ 选动作」
      const ph=g=>'<button class="mod ph-add" data-tab="set" data-focus="lib-'+esc(g.bases[0])+'"><span class="pn"><i class="dot '+g.c+'"></i>'+esc(g.k)+'</span><span class="pa">+</span><span class="wn">选动作</span></button>';
      // 按部位:上肢 / 下肢 / 核心(/ 有氧)分行;合并后的组按多数部位归类
      const catOf=g=>{const c={};g.bases.forEach(b=>c[BASE_C[b]]=(c[BASE_C[b]]||0)+1);return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||"upper"};
      const ROWS=[[["upper"],"上肢"],[["lower"],"下肢"],[["core","cardio"],"核心"],[["stretch"],"拉伸"]];
      ROWS.forEach(([cks,cl])=>{const gs=HG.filter(g=>cks.includes(catOf(g)));if(!gs.length)return;if(cks.length>1&&gs.some(g=>catOf(g)==="cardio"))cl=gs.some(g=>catOf(g)==="core")?"核心 · 有氧":"有氧";
        h+='<div class="sect"><h2>'+cl+'</h2><div class="mods" style="--cols:4">'+gs.map(g=>{const ls=tiles.filter(x=>x.g.k===g.k);return ls.length?ls.map(tile).join(""):ph(g)}).join("")+'</div></div>'});
      h+='<div class="vlg"><span><i class="todo"></i>要练</span><span><i class="done"></i>已练</span><span><i class="rest"></i>休息</span></div>';
      $("exList").innerHTML=h;fitHome();return}
    h+=todayL.length?sect("today",dn,todayL.filter(x=>x.kind==="done").length+'/'+todayL.length+' 练完',todayL):'<div class="sect st-today"><h2>'+dn+'</h2><div class="today-empty">长按部位加入到'+(dn==="今天"?"今天":"这天")+'的训练计划</div></div>';
    h+=todoNow.length?sect("todo","要练",S.date===todayStr()&&!S.lpTip?'长按可安排哪天练':'',todoNow):'<div class="sect st-todo"><h2>要练</h2><div class="empty">没有待练的部位,'+dn+'可以休息</div></div>';
    if(planned.length)h+=sect("plan","已安排","到那天会进入今天",planned);
    if(restL.length)h+=sect("rest","休息","还在恢复期",restL);
    if(injL.length)h+=sect("inj","受伤休息","伤好了长按恢复",injL);
    $("exList").innerHTML=h;fitHome();return}
  {const g=HG.find(x=>x.k===S.part.g)||HG[0],p=S.part.p,list=cat.filter(e=>e.group===g.k&&e.part===p).map((e,i)=>[e,i]).sort((x,y)=>(isCompound(y[0])-isCompound(x[0]))||(x[1]-y[1])).map(x=>x[0]);
    h+='<div class="part" style="margin-top:2px"><h2 class="ph"><span><i class="dot '+g.c+'"></i> '+esc(g.k===p?p:g.k+" · "+p)+'</span><span class="ph-n">今天 '+list.filter(e=>ents[e.id]).length+' / 共 '+list.length+' 个</span></h2><div class="list">';
    if(!list.length)h+='<div class="empty">这个部位还没有动作。</div>';
    let togS=null;if(S.date===todayStr())try{const allM=[];convs().forEach(c=>thread(c).forEach(m=>allM.push(m)));allM.sort((a,b)=>a.t-b.t);togS=togetherSet(allM)}catch(_){}
    list.forEach(ex=>{const e=ents[ex.id];const src=e?{date:S.date,e}:lastBefore(ex.id,S.date);
      const w=src?wText(ex,src.e):{t:"–",u:""};
      const tags=(src&&src.e.variant?'<span class="tag">'+esc(src.e.variant)+'</span>':'')+(e&&isPR(ex,S.date)?'<span class="tag pr">新高</span>':'');
      const lx=S.lastEx&&S.lastEx.date===S.date&&S.lastEx.id===ex.id;
      h+='<button class="ex'+(e?" done":(src?" prev":""))+(lx?" lastx":"")+'" data-act="open" data-ex="'+esc(ex.id)+'"><span class="ck">✓</span>'
        +'<span class="nm">'+(lx?'<span class="last-pill">上一个</span>':'')+(isCompound(ex)?'<span class="cpd" title="复合动作:调动大面积肌群,建议先练">★ 复合</span>':'')+esc(ex.name)+(!e&&togS&&togS.has(ex.name)?'<em class="tog-b">一起练</em>':'')+(tags?'<span class="tg">'+tags+'</span>':'')+'</span>'
        +'<span class="wc"><b>'+esc(w.t)+'</b><small>'+esc(w.u)+'</small></span>'
        +(ex.kind==="cardio"?'<span class="rs cdx">'+esc(src?cardioBrief(ex,src.e):"")+'</span>':cells(src?(src.e.sets||[]):[]))
        +(()=>{const n=src?gap(src.date,S.date):-1,rec=n>=0&&n<=2;return '<span class="ag'+(rec?" d"+n:"")+'">'+(rec?["今天","昨天","前天"][n]:"–")+'</span></button>'})()});
    h+='</div></div><button class="add" data-tab="set" data-focus="lib-'+esc(g.bases[0])+'">+ 添加动作</button>'}
  $("exList").innerHTML=h;$("v-train").classList.remove("compact");
}

/* ---------- 录入面板 ---------- */
function openEditor(exId){const ex=exById(exId);if(!ex)return;const cur=day(S.date)&&day(S.date).entries&&day(S.date).entries[exId];
  const d={exId,date:S.date,dirty:false,isNew:!cur,note:"",variant:"",unit:"",sets:[],addV:false};
  if(ex.kind==="cardio"){const fs=cardioFields(ex),l=lastBefore(exId,S.date),src=cur?cur.sets:(l&&l.e.sets);d.note=cur&&cur.note||"";
    d.sets=(src&&src.length?src:[{}]).map(s=>{const o={};fs.forEach(f=>o[f]=nf(s[f]));return o});d.dirty=!cur&&!!(src&&src.length);
    S.draft=d;S.sheetMode="edit";$("sheet").hidden=false;renderEditor();return}
  if(cur){d.variant=cur.variant||"";d.unit=unitOf(ex,cur);d.note=cur.note||"";d.drop=!!cur.drop;d.sets=(cur.sets||[]).map(s=>({w:nf(s.w),r:nf(s.r),f:!!s.f,auto:false,ph:"",dl:(s.d||[]).map(x=>({w:nf(x.w),r:nf(x.r),ph:""}))}))}
  else{const l=lastBefore(exId,S.date);d.variant=l?(l.e.variant||""):((ex.variants||[])[0]||"");d.drop=!!(l&&l.e.drop);prefill(d,ex)}
  if(d.drop)fixLevels(d);
  const l0=cur?(lastBefore(exId,S.date,d.variant)||lastBefore(exId,S.date)):null,src0=l0?(l0.e.sets||[]):[];
  while(d.sets.length<Math.max(4,cur?src0.length:0)){const p=d.sets[d.sets.length-1];d.sets.push({w:p?p.w:"",r:"",f:false,auto:true,ph:"",dl:p&&p.dl?p.dl.map(x=>({w:x.w,r:"",ph:""})):[]})}
  if(cur)d.sets.forEach((s,i)=>{const o=src0[i];if(!o)return;if(s.r===""&&o.r!=null)s.ph=nf(o.r);(s.dl||[]).forEach((x,k)=>{const q=o.d&&o.d[k];if(x.r===""&&q&&q.r!=null)x.ph=nf(q.r)})}); // 已有记录再打开:没填的组继续显示上次的灰字做参考
  if(d.drop)fixLevels(d);
  S.draft=d;S.sheetMode="edit";$("sheet").hidden=false;renderEditor()}
function prefill(d,ex){const l=lastBefore(d.exId,d.date,d.variant);
  d.unit=ex.kind==="time"?"秒":(l?unitOf(ex,l.e):((ex.units&&ex.units[d.variant])||d.unit||""));
  const src=l?(l.e.sets||[]):[];const n=Math.max(src.length,d.sets.filter(s=>!s.auto||s.r!=="").length,4);
  const out=[];for(let i=0;i<n;i++){const old=d.sets[i],s=src[i]||src[src.length-1];
    if(old&&(!old.auto||old.r!==""))out.push(old);else out.push({w:s&&s.w!=null?nf(s.w):"",r:"",f:false,auto:true,ph:src[i]&&src[i].r!=null?nf(src[i].r):"",dl:((s&&s.d)||[]).map((x,k)=>({w:x.w!=null?nf(x.w):"",r:"",ph:src[i]&&src[i].d&&src[i].d[k]&&src[i].d[k].r!=null?nf(src[i].d[k].r):""}))})}
  d.sets=out}
/* 递减组:每组的段数统一成 d.levels(默认 3 段:第 1 段 + 后面 2 段) */
function fixLevels(d){if(!d.levels){d.levels=Math.max(3,1+Math.max(0,...d.sets.map(s=>(s.dl||[]).length)))}
  const first=d.sets.find(s=>(s.dl||[]).some(x=>x.w!==""));
  d.sets.forEach(s=>{s.dl=s.dl||[];while(s.dl.length<d.levels-1){const k=s.dl.length,src=first&&first.dl[k];s.dl.push({w:src?src.w:"",r:"",ph:src?src.ph:""})}s.dl.length=d.levels-1})}
function renderEditor(){const d=S.draft,ex=exById(d.exId),time=ex.kind==="time";
  if(ex.kind==="cardio")return renderCardioEditor(d,ex);
  const l=lastBefore(d.exId,d.date,d.variant)||lastBefore(d.exId,d.date);
  const best=sessions(d.exId).filter(s=>s.date!==d.date&&sKey(ex,s.e)===(d.variant||"")+"|"+(time?"秒":d.unit)).map(s=>({date:s.date,v:metric(ex,s.e).top})).filter(x=>x.v!=null).sort((a,b)=>isAssist(ex)?a.v-b.v:b.v-a.v)[0];
  d.best=best&&!time&&(best.v>0||isAssist(ex))?best.v:null;
  let h='<div class="p-head"><button class="xbtn" data-act="cancelSheet" aria-label="取消">×</button><h2>'+esc(ex.name)+(ex.tip?'<span class="sub">'+esc(ex.tip)+'</span>':'')+'<button class="exmu-b" data-act="exMu" aria-label="查看肌肉和动作示范"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4c-2 1-3 4-2 7l1 3c0 2 1 4 3 5h6c2-1 3-3 3-5l1-3c1-3 0-6-2-7-1 2-3 3-5 3S8 6 7 4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>肌肉和动作</button></h2><button class="primary" data-act="saveSheet">保存</button></div>';
  if(!time){
    const bw=isBW(d.variant),vs=ex.variants||[];
    h+='<div class="opts2">'
      +'<label class="sel"><span>重量</span><select id="unitSel">'+[""].concat(UNITS).map(u=>'<option value="'+u+'"'+(!bw&&d.unit===u?' selected':'')+'>'+(u||'不选')+'</option>').join("")+'<option value="__bw"'+(bw?' selected':'')+'>自重</option></select></label>'
      +(d.addV?'<span class="sel addv"><input class="chip-in" id="newVariant" placeholder="如 哑铃" maxlength="8"><button class="chip" data-act="saveVariant">添加</button></span>'
        :'<label class="sel"><span>器械</span><select id="varSel"><option value=""'+(d.variant===""?' selected':'')+'>不分</option>'+vs.map(v=>'<option value="'+esc(v)+'"'+(d.variant===v?' selected':'')+'>'+esc(v)+'</option>').join("")+'<option value="__add">+ 添加器械…</option></select></label>')
      +'</div>';
    if(!bw)h+='<div class="drop-row"><button class="sw-t'+(d.drop?' on':'')+'" data-act="dropToggle" role="switch" aria-checked="'+!!d.drop+'"><i></i>递减组</button>'+(d.drop?'<span class="drop-tip">每组按顺序记几段重量,第 1 段最重</span>':'')+'</div>';
  }
  h+='<div class="fld"><div class="cols">';
  const wu=d.unit&&d.unit!=="刻度"?d.unit:d.unit==="刻度"?"档":"";
  const drop=!!d.drop&&!time&&!isBW(d.variant);
  if(drop)d.sets.forEach((s,i)=>{const L=[{w:s.w,r:s.r,ph:s.ph}].concat(s.dl||[]);h+='<div class="col dcol"><span class="ix">第 '+(i+1)+' 组</span><span class="lab">重量 × 次数</span>'
      +L.map((x,k)=>'<div class="dl'+(k?'':' d0')+'"><input class="dw" data-f="'+(k?'dw':'w')+'" data-i="'+i+'" data-k="'+(k-1)+'" inputmode="decimal" autocomplete="off" value="'+esc(x.w)+'" placeholder="'+(k?'–':'–')+'" aria-label="第'+(i+1)+'组第'+(k+1)+'段重量"><i>×</i><input class="dr" id="'+(k?'':'r'+i)+'" data-f="'+(k?'dr':'r')+'" data-i="'+i+'" data-k="'+(k-1)+'" inputmode="numeric" autocomplete="off" value="'+esc(x.r)+'" placeholder="'+esc(x.ph||"次")+'" aria-label="第'+(i+1)+'组第'+(k+1)+'段次数"></div>').join("")
      +'<button class="fail" data-act="fail" data-i="'+i+'" aria-pressed="'+!!s.f+'">力竭</button></div>'});
  else if(time&&ex.base==="拉伸")d.sets.forEach((s,i)=>{h+='<div class="col scol"><span class="ix">第 '+(i+1)+' 组</span>'+cdBtn(i,s)
      +'<button class="sdone" data-act="sdone" data-i="'+i+'" aria-pressed="'+(s.r!==""&&s.r!=null)+'">'+((s.r!==""&&s.r!=null)?'✓ 已完成':'○ 完成')+'</button></div>'});
  else d.sets.forEach((s,i)=>{h+='<div class="col"><span class="ix">第 '+(i+1)+' 组</span>'
    +(time||isBW(d.variant)?'':'<span class="lab">'+(isAssist(ex)?'助力':'重量')+'</span><div class="wwrap'+(wu?' hasu':'')+'"><input class="w" id="w'+i+'" data-f="w" data-i="'+i+'" inputmode="decimal" autocomplete="off" value="'+esc(s.w)+'" placeholder="–" aria-label="第'+(i+1)+'组重量">'+(wu?'<span class="wu">'+esc(wu)+'</span>':'')+'</div>')
    +(time?'':'<span class="lab">次数</span>')
    +(time?'<input class="r" id="r'+i+'" data-f="r" data-i="'+i+'" inputmode="decimal" autocomplete="off" enterkeyhint="next" value="'+esc(s.r)+'" placeholder="'+esc(s.ph||"秒")+'" aria-label="第'+(i+1)+'组秒数">'+tmrBtn(i):wheelHtml(s,i))
    +(time?'':'<button class="fail" data-act="fail" data-i="'+i+'" aria-pressed="'+!!s.f+'">力竭</button>')+'</div>'});
  h+='</div></div><div class="row-btns"><button class="ghost" data-act="addSet">+ 加一组</button>'+(d.sets.length>1?'<button class="ghost" data-act="delSet">− 减一组</button>':'')+(drop?'<button class="ghost" data-act="lvAdd">+ 加一段</button>'+(d.levels>2?'<button class="ghost" data-act="lvDel">− 减一段</button>':''):'')+(d.isNew?'':'<button class="danger" data-act="clearEntry" id="clearBtn">删除记录</button>')+'</div>';
  $("panel").innerHTML=h;
  document.querySelectorAll("#panel .wheel").forEach(w=>{const i=+w.dataset.wheel;w.scrollTop=d.sets[i].pos*WH;
    w.addEventListener("scroll",()=>{const s=S.draft&&S.draft.sets[i];if(!s)return;const idx=Math.max(0,Math.min(WMAX,Math.round(w.scrollTop/WH)));if(idx===s.pos)return;
      s.pos=idx;s.r=idx?String(idx):"";w.parentNode.classList.toggle("on",!!idx);touch()},{passive:true})})}
const WH=40,WMAX=50;
function wheelHtml(s,i){if(s.pos==null)s.pos=Math.max(0,Math.min(WMAX,Math.round(s.r!==""?+s.r:(+s.ph||12))||0));
  let h='<div class="wbox'+(s.r!==""?" on":"")+'"><div class="wheel" id="r'+i+'" data-wheel="'+i+'" tabindex="0" aria-label="第'+(i+1)+'组次数"><div class="wp"></div><div class="it">–</div>';
  for(let n=1;n<=WMAX;n++)h+='<div class="it">'+n+'</div>';
  return h+'<div class="wp"></div></div></div>'}
let saveT=null;
function touch(){S.draft.dirty=true}
/* 计时类动作(平板支撑等):每组下面一个计时器,按一下开始,再按一下停,秒数自动填进这一组 */
/* 拉伸:每组一个 30 秒倒计时,倒数完自动勾选这一组;也可以直接点「完成」 */
const CD_SEC=30;
function cdBtn(i,s){const on=S.cd&&S.cd.i===i,done=s&&s.r!==""&&s.r!=null;
  if(on){const left=Math.max(0,Math.ceil((S.cd.end-Date.now())/1000));return '<button class="cd on" data-act="cd" data-i="'+i+'" id="cd'+i+'" aria-label="取消倒计时" style="--p:'+(1-left/CD_SEC)+'"><b class="num">'+left+'</b><small>秒</small></button>'}
  return '<button class="cd'+(done?' done':'')+'" data-act="cd" data-i="'+i+'" id="cd'+i+'" aria-label="开始 30 秒倒计时">'+(done?'<b>✓</b><small>'+esc(s.r)+' 秒</small>':'<b>▶</b><small>'+CD_SEC+' 秒</small>')+'</button>'}
function cdStop(){if(!S.cd)return;clearInterval(S.cd.iv);const i=S.cd.i;S.cd=null;return i}
function cdDone(i){const s=S.draft&&S.draft.sets[i];if(!s)return;s.r=String(CD_SEC);s.auto=false;touch();try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}
  if(typeof celebrate==="function")celebrate()}
function cdToggle(i){const was=S.cd&&S.cd.i===i;cdStop();if(was){renderEditor();return}
  S.cd={i,end:Date.now()+CD_SEC*1000,iv:setInterval(()=>{if(!S.cd)return;const left=(S.cd.end-Date.now())/1000;const b=$("cd"+S.cd.i);
    if(left<=0){const k=cdStop();cdDone(k);renderEditor();return}
    if(b){b.style.setProperty("--p",1-left/CD_SEC);const n=b.querySelector("b");if(n)n.textContent=Math.ceil(left)}},200)};renderEditor()}
function tmrFmt(ms){const t=Math.floor(ms/1000);return Math.floor(t/60)+":"+String(t%60).padStart(2,"0")}
function tmrBtn(i){const on=S.tmr&&S.tmr.i===i;return '<button class="tmr'+(on?' on':'')+'" data-act="tmr" data-i="'+i+'" id="tm'+i+'" aria-label="'+(on?'停止计时':'开始计时')+'">'+(on?'■ '+tmrFmt(Date.now()-S.tmr.start):'▶ 计时')+'</button>'}
function tmrStop(fill){const t=S.tmr;if(!t)return;clearInterval(t.iv);S.tmr=null;
  if(fill&&S.draft&&S.draft.sets[t.i]){const sec=Math.max(1,Math.round((Date.now()-t.start)/1000));const st=S.draft.sets[t.i];st.r=String(sec);st.auto=false;touch();
    const inp=$("r"+t.i);if(inp){inp.value=st.r;delete inp.dataset.prev}}
  const b=$("tm"+t.i);if(b){b.classList.remove("on");b.textContent="▶ 计时";b.setAttribute("aria-label","开始计时")}}
function tmrToggle(i){const was=S.tmr&&S.tmr.i===i;if(S.tmr)tmrStop(true);if(was)return;
  S.tmr={i,start:Date.now(),iv:setInterval(()=>{const b=$("tm"+i);if(b&&S.tmr)b.textContent="■ "+tmrFmt(Date.now()-S.tmr.start)},250)};
  const b=$("tm"+i);if(b){b.classList.add("on");b.textContent="■ 0:00";b.setAttribute("aria-label","停止计时")}}
function commitDraft(){clearTimeout(saveT);const d=S.draft;if(!d||!d.dirty)return;const ex=exById(d.exId),time=ex.kind==="time";
  if(ex.kind==="cardio"){const fs=cardioFields(ex);const sets=d.sets.map(s=>{const o={};fs.forEach(f=>{const v=num(s[f]);if(v!=null)o[f]=v});return o}).filter(o=>Object.keys(o).length);
    const base=clone(day(d.date)||{date:d.date,entries:{}});base.date=d.date;base.entries=base.entries||{};const note=d.note.trim();
    if(!sets.length&&!note)delete base.entries[d.exId];else{const e={sets};if(note)e.note=note;base.entries[d.exId]=e}d.dirty=false;saveDay(base);if(sets.length){S.lastEx={id:d.exId,date:d.date};lsSet("tl_lastex",S.lastEx)}return}
  const drop=!!d.drop&&!time&&!isBW(d.variant);
  const raw=d.sets.map(s=>({w:time||isBW(d.variant)?null:num(s.w),r:num(s.r),f:s.f,auto:s.auto,dl:drop?(s.dl||[]).map(x=>({w:num(x.w),r:num(x.r)})).filter(x=>x.r!=null):[]}));
  let keep=raw.filter(s=>s.r!=null||s.dl.length||(!s.auto&&s.w!=null));if(!keep.length){const k=raw.find(s=>!s.auto&&s.w!=null);if(k)keep=[k]}
  const sets=keep.map(s=>{const o={};if(s.w!=null)o.w=s.w;if(s.r!=null)o.r=s.r;if(s.f&&s.r!=null)o.f=true;if(s.dl.length)o.d=s.dl.map(x=>{const y={r:x.r};if(x.w!=null)y.w=x.w;return y});return o});
  const base=clone(day(d.date)||{date:d.date,entries:{}});base.date=d.date;base.entries=base.entries||{};
  const note=d.note.trim();
  if(!sets.length&&!note)delete base.entries[d.exId];
  else{const e={sets};if(d.variant)e.variant=d.variant;if(!time&&d.unit)e.unit=d.unit;if(note)e.note=note;if(drop)e.drop=true;base.entries[d.exId]=e}
  d.dirty=false;saveDay(base);
  if(sets.length){S.lastEx={id:d.exId,date:d.date};lsSet("tl_lastex",S.lastEx)} // 记住上一个录入的动作,首页高亮
  if(!time&&d.unit&&!((ex.units||{})[d.variant]===d.unit)){const list=clone(catalog()),x=list.find(e=>e.id===d.exId);x.units=x.units||{};x.units[d.variant]=d.unit;saveCatalog(list)}}
function renderCardioEditor(d,ex){const fs=cardioFields(ex),l=lastBefore(d.exId,d.date);
  let h='<div class="p-head"><button class="xbtn" data-act="cancelSheet" aria-label="取消">×</button><h2>'+esc(ex.name)+'<button class="exmu-b" data-act="exMu" aria-label="查看肌肉和动作示范"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4c-2 1-3 4-2 7l1 3c0 2 1 4 3 5h6c2-1 3-3 3-5l1-3c1-3 0-6-2-7-1 2-3 3-5 3S8 6 7 4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>肌肉和动作</button><span class="sub">'+(l?'上次 '+esc(md(l.date))+':'+esc(cardioText(ex,l.e)):'第一次记录')+'</span></h2><button class="primary" data-act="saveSheet">保存</button></div>';
  h+='<div class="csegs">'+d.sets.map((s,i)=>'<div class="cseg"><div class="cs-h"><b>'+(d.sets.length>1?'第 '+(i+1)+' 段':'本次')+'</b>'+(d.sets.length>1?'<button class="danger" data-act="delSet" data-i="'+i+'">删除这段</button>':'')+'</div>'
    +'<div class="cs-f" style="--n:'+Math.min(3,fs.length)+'">'+fs.map(f=>'<label class="cf"><span>'+CF[f].l+'</span><div class="wwrap"><input class="cin" id="c'+f+i+'" data-f="'+f+'" data-i="'+i+'" inputmode="decimal" autocomplete="off" value="'+esc(s[f]==null?"":s[f])+'" placeholder="–">'+(CF[f].u?'<span class="wu">'+esc(CF[f].u)+'</span>':'')+'</div></label>').join("")+'</div></div>').join("")+'</div>';
  h+='<div class="row-btns"><button class="ghost" data-act="addSet">+ 加一段</button>'+(d.isNew?'':'<button class="danger" data-act="clearEntry" id="clearBtn">删除记录</button>')+'</div>';
  $("panel").innerHTML=h}
function closeSheet(save){if(S.tmr)tmrStop(!!save);cdStop();if(S.reloadOnClose)setTimeout(()=>location.reload(),300);if(save&&S.sheetMode==="edit")commitDraft();S.draft=null;S.sheetMode=null;$("sheet").hidden=true;$("panel").innerHTML="";render()}

const NX_EQ=["机器","哑铃","杠铃","绳索","自重"];
function openAddEx(base){S.sheetMode="add";$("sheet").hidden=false;S.nx={name:"",base:BASES.includes(base)?base:"",kind:"",v:"",u:"磅",err:""};renderAddEx()}
function renderAddEx(){const n=S.nx,cardio=n.base==="有氧",str=n.base==="拉伸",time=str||n.kind==="time",bw=n.v==="自重";
  const chip=(act,v,cur,l)=>'<button class="chip" data-act="'+act+'" data-v="'+esc(v)+'" aria-pressed="'+(cur===v)+'">'+esc(l||v||"不分")+'</button>';
  let h='<div class="p-head"><button class="xbtn" data-act="closeSheet" aria-label="取消">×</button><h2>自定义动作</h2><button class="primary" data-act="saveEx">添加</button></div>'
   +'<div class="fld"><label for="nxName">动作名称</label><input class="txt" id="nxName" maxlength="20" placeholder="如 史密斯深蹲" value="'+esc(n.name)+'"></div>'
   +'<div class="fld"><label>身体部位</label><div class="chips">'+BASES.map(b=>chip("nxBase",b,n.base)).join("")+'</div></div>';
  if(cardio)h+='<p class="mi-p">有氧动作按时长(分钟)记录。</p>';
  else if(str)h+='<p class="mi-p">拉伸动作按每组 30 秒倒计时记录,也可以直接勾选完成。</p>';
  else{h+='<div class="fld"><label>记录方式</label><div class="chips">'+chip("nxKind","",n.kind,"重量 × 次数")+chip("nxKind","time",n.kind,"计时(秒)")+'</div></div>';
    if(!time){h+='<div class="fld"><label>默认器械</label><div class="chips">'+chip("nxV","",n.v)+NX_EQ.map(v=>chip("nxV",v,n.v)).join("")+'</div></div>';
      if(!bw)h+='<div class="fld"><label>默认重量单位</label><div class="chips">'+UNITS.map(u=>chip("nxU",u,n.u)).join("")+chip("nxU","",n.u,"不选")+'</div></div>'}}
  h+='<div class="sync err" id="nxErr">'+esc(n.err||"")+'</div>';
  $("panel").innerHTML=h}
function nxSet(k,v){const n=S.nx;if(!n)return;const el=$("nxName");if(el)n.name=el.value;n[k]=v;n.err="";renderAddEx()}
async function saveAddEx(){const n=S.nx;if(!n)return;n.name=($("nxName")||{}).value.trim();
  const err=t=>{n.err=t;renderAddEx()};
  if(!n.name)return err("请填写动作名称。");if(!n.base)return err("请选择身体部位。");
  const list=clone(setCat());if(list.some(e=>e.name===n.name&&!e.hidden)||libItems().some(e=>e.name===n.name&&!list.some(x=>x.id===e.id)))return err("已经有叫「"+n.name+"」的动作了,可以在下面的部位里直接选上。");
  const ex={id:"c_"+Date.now().toString(36),name:n.name,base:n.base,group:n.base,part:n.base,custom:1};
  if(n.base==="有氧"){ex.kind="cardio";ex.fields=["t"]}
  else if(n.base==="拉伸"||n.kind==="time")ex.kind="time";
  else{if(n.v)ex.variants=[n.v];if(n.v!=="自重"&&n.u)ex.units={[n.v]:n.u}}
  list.push(ex);S.nx=null;S.sheetMode=null;$("sheet").hidden=true;$("panel").innerHTML="";
  S.catDraft=list;await saveDraft();if(S.saveMsg&&S.saveMsg.ok)S.saveMsg={ok:true,t:"已添加「"+ex.name+"」到"+ex.base+",并已选上"};render()}
