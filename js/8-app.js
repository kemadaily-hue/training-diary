/* 训练日记 · app.js — 全局点击事件分发(所有 data-act 按钮)、输入事件、主题皮肤、最后调用 boot() 启动
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */
document.addEventListener("click",ev=>{
  if(S.lpSkip){S.lpSkip=false;if(ev.target.closest(".mod[data-lp]")){ev.preventDefault();ev.stopPropagation();return}}
  const tab=ev.target.closest("[data-tab]");if(tab){if(!$("sheet").hidden)closeSheet();S.tab=tab.dataset.tab;S.part=null;S.chatWith=null;if(S.tab==="cheer")chatPull();if(S.tab==="prog")S.progPart=null,S.progEx=null;if(tab.dataset.focus){S.fold.s_acts=true;S.fold["pk_"+tab.dataset.focus.slice(4)]=true}render();window.scrollTo(0,0);const fe=tab.dataset.focus&&$(tab.dataset.focus);if(fe)fe.scrollIntoView({block:"start"});return}
  {const h1=ev.target.closest("#pageTitle");if(h1&&S.skin==="cute"&&ev.clientX-h1.getBoundingClientRect().left<44){bearEgg();return}if(h1&&S.skin==="psy"&&ev.clientX-h1.getBoundingClientRect().left<46){psyEgg();return}}
  if(ev.target===$("mm")){$("mm").hidden=true;return}
  if(ev.target===$("np")){$("np").hidden=true;return}
  if(ev.target===$("nt")){$("nt").hidden=true;return}
  if(ev.target===$("pl")){$("pl").hidden=true;return}
  if(ev.target===$("lp")){$("lp").hidden=true;return}
  if(ev.target===$("sheet")){closeSheet(false);return} // 点面板外的空白处 = 取消
  const wh=ev.target.closest("[data-wheel]");if(wh&&S.draft){const s=S.draft.sets[+wh.dataset.wheel];if(s&&s.r===""&&s.pos>0){s.r=String(s.pos);wh.parentNode.classList.add("on");touch()}return}
  {const gb=ev.target.closest(".gbox[data-gi]");if(gb&&S.grpSel&&!ev.target.closest(".gchip")){grpMoveTo(S.grpSel,+gb.dataset.gi);return}}
  const b=ev.target.closest("[data-act]");if(!b)return;const a=b.dataset.act,d=S.draft;
  if(a==="prevDay"){S.date=shift(S.date,-1);render()}
  else if(a==="nextDay"){S.date=shift(S.date,1);render()}
  else if(a==="today"){S.date=todayStr();render()}
  else if(a==="part"){S.part={g:b.dataset.g,p:b.dataset.p};render();window.scrollTo(0,0)}
  else if(a==="lpClose"){$("lp").hidden=true}
  else if(a==="lpPick"){S.lpTip=true;lsSet("tl_lptip",1);$("lp").hidden=true;setPlan(S.lpK,b.dataset.d)}
  else if(a==="lpClear"){$("lp").hidden=true;setPlan(S.lpK,null)}
  else if(a==="injOn"){$("lp").hidden=true;setInj(S.lpK,true)}
  else if(a==="injOff"){$("lp").hidden=true;setInj(S.lpK,false)}
  else if(a==="partBack"){S.part=null;render();window.scrollTo(0,0)}
  else if(a==="goBack"&&S.tab==="cheer"){S.chatWith=null;render();window.scrollTo(0,0)}
  else if(a==="goBack"){if(S.part)S.part=null;else S.date=todayStr();render();window.scrollTo(0,0)} // 左上返回:部位页→总览;别的日期→今天
  else if(a==="open"){openEditor(b.dataset.ex);syncHist()}
  else if(a==="closeSheet"||a==="cancelSheet")closeSheet(false)
  else if(a==="saveSheet"){closeSheet(true);celebrate()}
  else if(a==="addEx"){openAddEx();syncHist()}
  else if(a==="draftSave"){saveDraft()}
  else if(a==="tgtInc"||a==="tgtDec"){const p=b.dataset.p,xs=grpXs(p),N=grpN(xs);const v=Math.max(1,Math.min(N,partNeed(p,xs,N)+(a==="tgtInc"?1:-1)));S.tgtDraft=Object.assign({},S.tgtDraft||{},{[p]:v});S.rulesMsg=null;render()}
  else if(a==="tgtAuto"){S.tgtDraft=Object.assign({},S.tgtDraft||{},{[b.dataset.p]:null});S.rulesMsg=null;render()}
  else if(a==="ruleInc"||a==="ruleDec"){const p=b.dataset.p;const n=Math.max(RULE_MIN,Math.min(RULE_MAX,ruleCur(p)+(a==="ruleInc"?1:-1)));S.rulesDraft=Object.assign({},S.rulesDraft||{},{[p]:n});S.rulesMsg=null;render()}
  else if(a==="ruleSave"){saveRules()}
  else if(a==="grpSave"){grpSave()}
  else if(a==="grpDiscard"){S.grpBoxes=null;S.grpSel=null;S.grpMsg=null;render()}
  else if(a==="grpAddBox"){const bx=grpBoxes();if(bx.length<BASES.length)bx.push([]);render()}
  else if(a==="ruleDiscard"){S.tgtDraft=null;S.rulesDraft=null;S.rulesMsg=null;render()}
  else if(a==="draftDiscard"){S.catDraft=null;S.saveMsg=null;render()}
  else if(a==="exOn"){exOn(b.dataset.ex)}
  else if(a==="cheerSend"){cheerSend()}
  else if(a==="cheerQuick"){const ta=$("cheerText");ta.value=(ta.value?ta.value+" ":"")+b.dataset.v;ta.focus()}
  else if(a==="chatOpen"){S.chatWith=b.dataset.c;render();box_scroll();chatPull()}
  else if(a==="chatNew"){openNp()}else if(a==="invShare"){invShare()}else if(a==="invCopy"){invCopy()}else if(a==="invAdd"){invAdd()}
  else if(a==="ntOpen"){ntOpen()}
  else if(a==="reconnect"){location.reload()}
  else if(a==="planOpen"){if(!S.chatWith&&b.dataset.c){S.chatWith=b.dataset.c;render();box_scroll()}if(S.chatWith)planOpen()}
  else if(a==="pinShow"){S.pinOpen=S.pinOpen&&typeof S.pinOpen==="object"?S.pinOpen:{};S.pinOpen[b.dataset.u]=true;renderCheer();const el=$("chatPin");if(el)el.classList.add("flash"),setTimeout(()=>el.classList.remove("flash"),900)}
  else if(a==="pinToggle"){const u=b.dataset.u;S.pinOpen=S.pinOpen&&typeof S.pinOpen==="object"?S.pinOpen:{};if(u){S.pinOpen[u]=!S.pinOpen[u];renderCheer()}}
  else if(a==="plClose"){$("pl").hidden=true}
  else if(a==="plPick"){const id=b.dataset.id,i=S.plSel.indexOf(id);if(i>=0)S.plSel.splice(i,1);else S.plSel.push(id);renderPl()}
  else if(a==="plAll"){const k=(S.plKinds||[]).find(x=>x.g.k===b.dataset.g);if(k){const all=k.xs.every(e=>S.plSel.includes(e.id));k.xs.forEach(e=>{const i=S.plSel.indexOf(e.id);if(all&&i>=0)S.plSel.splice(i,1);if(!all&&i<0)S.plSel.push(e.id)})}renderPl()}
  else if(a==="plSend"){planSend()}
  else if(a==="plMore"){S.plMore=true;renderPl()}
  else if(a==="ntClose"){$("nt").hidden=true}
  else if(a==="ntSave"){ntSave()}
  else if(a==="npClose"){$("np").hidden=true}
  else if(a==="npPick"){const u=b.dataset.u,i=S.npSel.indexOf(u);if(i>=0)S.npSel.splice(i,1);else S.npSel.push(u);renderNp()}
  else if(a==="npGo"){npGo()}
  else if(a==="cheerDel"){if(b.dataset.sure){S.db&&S.db.doc("dm/"+S.uid+"/m/"+b.dataset.id).delete().catch(()=>{})}else{b.dataset.sure="1";b.textContent="确认删除"}}
  else if(a==="exMu"){const ex=S.draft&&exById(S.draft.exId);if(!ex)return;$("mmTitle").textContent=ex.name;$("mmBody").innerHTML=exDemoHtml(ex)+'<div class="demo-h" style="margin-top:14px">训练到的肌肉</div>'+exMuscHtml(ex);$("mm").hidden=false;$("mmBody").parentNode.scrollTop=0;demoRun(ex)}
  else if(a==="obOpen"){obOpen()}
  else if(a==="exportCsv"){exportCsv()}else if(a==="exportJson"){exportJson()}else if(a==="progSub"){S.progSub=b.dataset.v;S.progEx=null;S.progPart=null;render();scrollTo(0,0)}else if(a==="bodyMet"){S.bodyMet=b.dataset.v;renderBody()}else if(a==="bodyRange"){S.bodyRange=b.dataset.v;S.bodyPan=0;renderBody()}else if(a==="bodyWU"){S.bodyWU=b.dataset.v;bodyKeep();saveBodyU();renderBody();if(!$("bsSet").hidden)renderBsSet()}else if(a==="bodyCU"){S.bodyCU=b.dataset.v;bodyKeep();saveBodyU();renderBody();if(!$("bsSet").hidden)renderBsSet()}else if(a==="bsWaistToggle"){S.bsWaist=S.bsWaist===false;S.bsLocalT=Date.now();lsSet("tl_bs_"+S.uid,{on:S.bshareOn,t:S.bsLocalT,waist:S.bsWaist!==false});publishShare();renderBsSet();renderBody()}else if(a==="bfsClose"){bfsClose()}else if(a==="bfsRange"){S.bodyRange=b.dataset.v;S.bodyPan=0;renderBfs();renderBody()}else if(a==="bsSetOpen"){renderBsSet();$("bsSet").hidden=false}else if(a==="bsSetClose"){$("bsSet").hidden=true}else if(a==="bsToggle"){if(S.bshareOn){if(confirm("退出体重比赛?其他人将看不到你的体重。"))bsSet(false)}else bsSet(true)}else if(a==="bodySave"){bodySave()}else if(a==="bkOpen"){bkOpen(b.dataset.d)}else if(a==="bkClose"){$("bk").hidden=true;S.bk=null}else if(a==="bkKey"){bkKey(b.dataset.k)}else if(a==="bkField"){S.bk.field=b.dataset.v;S.bk.val=bkPre(S.bk.date,S.bk.field);renderBk()}else if(a==="bkSave"){bkSave()}else if(a==="bkDel"){const d=S.bk&&S.bk.date;$("bk").hidden=true;S.bk=null;bodyDel(d)}else if(a==="bsJoin"){bsSet(true)}else if(a==="bsLeave"){if(confirm("退出体重比赛?其他人将看不到你的体重。"))bsSet(false)}else if(a==="bsView"){S.bsView=b.dataset.v;renderBody()}else if(a==="bodyView"){S.bodyView=b.dataset.v;renderBody()}else if(a==="bsLeg"){if((S.bodyView||"w")==="c")return;S.bsHide=Object.assign({},S.bsHide);const u=b.dataset.u;if(S.bsHide[u])delete S.bsHide[u];else S.bsHide[u]=1;renderBody()}else if(a==="bodyDel"){bodyDel(b.dataset.d)}else if(a==="bodyEdit"){S.bodyDate=b.dataset.d;S.bodyDraft=null;renderBody();const f=$("bodyForm");if(f)f.scrollIntoView({behavior:"smooth",block:"center"})}else if(a==="histOpen"){histOpen()}else if(a==="histRestore"){histRestore(b.dataset.id)}else if(a==="importJson"){importJson()}else if(a==="fbLogout"){if(confirm("确定退出登录吗?"))window.FB&&FB.logout()}
  else if(a==="gRen"){gRenOpen()}
  else if(a==="gnClose"){$("gn").hidden=true}
  else if(a==="gnSave"){gRenSave()}
  else if(a==="sbEnter"){sbEnter()}
  else if(a==="sbExit"){sbExit()}
  else if(a==="obPick"){const id=b.dataset.id,i=S.ob.sel.indexOf(id);if(i>=0)S.ob.sel.splice(i,1);else S.ob.sel.push(id);renderOb()}
  else if(a==="obRec"){const lib=new Set(libItems().map(e=>e.id));OB_REC.forEach(id=>{if(lib.has(id)&&!S.ob.sel.includes(id))S.ob.sel.push(id)});renderOb()}
  else if(a==="obClear"){S.ob.sel=[];renderOb()}
  else if(a==="obUnit"){S.ob.unit=b.dataset.v;renderOb()}
  else if(a==="obSave"){obSave()}
  else if(a==="obSkip"){S.ob.step=2;S.ob.n=0;renderOb()}
  else if(a==="obClose"){$("ob").hidden=true;S.ob=null;render()}
  else if(a==="mmOpen"){$("mmTitle").textContent="这两天训练到的部位";$("mmBody").innerHTML=muscHtml();$("mm").hidden=false}
  else if(a==="mmClose"){$("mm").hidden=true}
  else if(a==="skin"){setSkin(b.dataset.v)}
  else if(a==="theme"){S.theme=b.dataset.v;try{localStorage.setItem("tl_theme",S.theme)}catch(e){}applyTheme();render()}
  else if(a==="hview"){S.homeView=b.dataset.v;try{localStorage.setItem("tl_hview",S.homeView)}catch(e){}render()}
  else if(a==="exOff"){exOff(b.dataset.ex)}
  else if(a==="saveEx"){saveAddEx()}
  else if(a==="nxBase"){nxSet("base",b.dataset.v)}else if(a==="nxKind"){nxSet("kind",b.dataset.v)}else if(a==="nxV"){nxSet("v",b.dataset.v)}else if(a==="nxU"){nxSet("u",b.dataset.v)}
  else if(a==="variant"){d.variant=b.dataset.v;if(d.isNew)prefill(d,exById(d.exId));else{const ex=exById(d.exId);if(ex.units&&ex.units[d.variant])d.unit=ex.units[d.variant]}touch();renderEditor()}
  else if(a==="addVariant"){d.addV=true;renderEditor();$("newVariant").focus()}
  else if(a==="saveVariant"){const v=$("newVariant").value.trim();d.addV=false;if(v){const list=clone(catalog()),ex=list.find(e=>e.id===d.exId);ex.variants=ex.variants||[];if(!ex.variants.includes(v))ex.variants.push(v);d.variant=v;saveCatalog(list);touch()}renderEditor()}
  else if(a==="unit"){d.unit=d.unit===b.dataset.u?"":b.dataset.u;const list=clone(catalog()),ex=list.find(e=>e.id===d.exId);touch();renderEditor()}
  else if(a==="fail"){const s=d.sets[+b.dataset.i];s.f=!s.f;b.setAttribute("aria-pressed",s.f);touch()}
  else if(a==="delSet"){d.sets.splice(+b.dataset.i,1);touch();renderEditor()}
  else if(a==="addSet"&&exById(d.exId).kind==="cardio"){d.sets.push({});touch();renderEditor()}
  else if(a==="dropToggle"){d.drop=!d.drop;if(d.drop)fixLevels(d);touch();renderEditor()}
  else if(a==="lvAdd"){d.levels=(d.levels||3)+1;fixLevels(d);touch();renderEditor()}
  else if(a==="lvDel"){if((d.levels||3)>2){d.levels--;fixLevels(d);touch();renderEditor()}}
  else if(a==="delSet"){if(d.sets.length>1){d.sets.pop();if(d.drop)fixLevels(d);touch();renderEditor()}}
  else if(a==="addSet"){const p=d.sets[d.sets.length-1];d.sets.push({w:p?p.w:"",r:"",f:false,auto:true,ph:"",dl:p&&p.dl?p.dl.map(x=>({w:x.w,r:"",ph:""})):[]});if(d.drop)fixLevels(d);renderEditor();const i=$("r"+(d.sets.length-1));if(i)i.focus()}
  else if(a==="tmr"){tmrToggle(+b.dataset.i)}
  else if(a==="cd"){cdToggle(+b.dataset.i)}
  else if(a==="sdone"){const i=+b.dataset.i,st=d.sets[i];if(S.cd&&S.cd.i===i)cdStop();const was=st.r!==""&&st.r!=null;st.r=was?"":String(CD_SEC);st.auto=false;touch();renderEditor();if(!was&&typeof celebrate==="function")celebrate()}
  else if(a==="maxW"){if(d.best!=null){d.sets.forEach(s=>{s.w=nf(d.best)});touch();renderEditor()}}
  else if(a==="copyLast"){d.sets.forEach(s=>{if(s.r===""&&s.ph){s.r=s.ph;s.pos=null}});touch();renderEditor()}
  else if(a==="clearEntry"){if(b.dataset.sure){d.sets=[];d.note="";d.dirty=true;closeSheet(true)}else{b.dataset.sure="1";b.textContent="再点一次确认删除"}}
  else if(a==="prog"){S.progEx=b.dataset.ex;S.progSeries=null;S.progMetric="top";render();window.scrollTo(0,0)}
  else if(a==="calDay"){S.calSel=b.dataset.d;render()}
  else if(a==="calPrev"||a==="calNext"){S.calSel=null;const [y,m]=S.calMonth.split("-").map(Number),dt=new Date(y,m-1+(a==="calNext"?1:-1),1);S.calMonth=dt.getFullYear()+"-"+pad(dt.getMonth()+1);render()}
  else if(a==="pLine"){S.progHide=S.progHide||{};const k=b.dataset.m;S.progHide[k]=!S.progHide[k];const tot=document.querySelectorAll(".clg-i").length,hid=Object.keys(S.progHide).filter(x=>S.progHide[x]&&document.querySelector('.clg-i[data-m="'+x+'"]')).length;if(hid>=tot)S.progHide[k]=false;render()}
  else if(a==="progBack"){S.progEx=null;S.progPart=null;render()}
  else if(a==="progPart"){S.progPart=b.dataset.p;S.progEx=null;render();window.scrollTo(0,0)}
  else if(a==="pSeries"){S.progSeries=b.dataset.k;render()}
  else if(a==="pMetric"){S.progMetric=b.dataset.m;render()}
  else if(a==="editDay"){S.date=b.dataset.d;S.tab="train";render();window.scrollTo(0,0)}
});
$("panel").addEventListener("input",ev=>{const t=ev.target,d=S.draft;if(!d)return;
  if(t.id==="exNote"){d.note=t.value;touch();return}
  if(t.dataset.f==="dw"||t.dataset.f==="dr"){const i=+t.dataset.i,k=+t.dataset.k,s=d.sets[i];if(!s||!s.dl||!s.dl[k])return;const key=t.dataset.f==="dw"?"w":"r";
    if(key==="w"){const old=s.dl[k].w;d.sets.forEach((o,j)=>{if(j>i&&o.dl&&o.dl[k]&&(o.dl[k].w===""||o.dl[k].w===old)){o.dl[k].w=t.value;const el=document.querySelector('#panel input[data-f="dw"][data-i="'+j+'"][data-k="'+k+'"]');if(el)el.value=t.value}})} // 后面几组同一段重量跟着填
    s.dl[k][key]=t.value;touch();return}
  if(t.dataset.f){const i=+t.dataset.i,s=d.sets[i];
    if(t.dataset.f==="w"){const old=s.w;d.sets.forEach((o,j)=>{if(j>i&&(o.w===""||o.w===old)){o.w=t.value;const el=document.querySelector('#panel input[data-f="w"][data-i="'+j+'"]');if(el)el.value=t.value}})}
    s[t.dataset.f]=t.value;
    if(t.dataset.f==="w")s.auto=false;
    touch()}});
$("panel").addEventListener("change",ev=>{const t=ev.target,d=S.draft;if(!d||!t||t.tagName!=="SELECT")return;
  if(t.id==="unitSel"){const ex=exById(d.exId);
    if(t.value==="__bw"){if(!isBW(d.variant))d.prevV=d.variant;d.variant="自重";d.drop=false;
      if(!(ex.variants||[]).includes("自重")){const list=clone(catalog()),x=list.find(e=>e.id===d.exId);x.variants=(x.variants||[]).concat("自重");saveCatalog(list)}}
    else{if(isBW(d.variant))d.variant=d.prevV&&!isBW(d.prevV)?d.prevV:"";d.unit=t.value}
    touch();renderEditor()}
  else if(t.id==="varSel"){if(t.value==="__add"){d.addV=true;renderEditor();const n=$("newVariant");if(n)n.focus();return}
    d.variant=t.value;const ex=exById(d.exId);if(d.isNew)prefill(d,ex);else if(ex.units&&ex.units[d.variant])d.unit=ex.units[d.variant];if(d.drop)fixLevels(d);touch();renderEditor()}});
$("panel").addEventListener("focusin",ev=>{const t=ev.target;if(!t.dataset||!t.dataset.f||t.dataset.prev!=null)return;
  t.dataset.prev=t.value;if(t.value!==""){t.placeholder=t.value;t.value=""}});
$("panel").addEventListener("focusout",ev=>{const t=ev.target;if(!t.dataset||t.dataset.prev==null)return;
  const prev=t.dataset.prev;delete t.dataset.prev;if(t.value===""&&prev!==""){t.value=prev;const d=S.draft;if(d){const s=d.sets[+t.dataset.i];if(s)s[t.dataset.f]=prev}}});
$("panel").addEventListener("keydown",ev=>{if(ev.key!=="Enter")return;const t=ev.target;if(t.id==="newVariant"){ev.preventDefault();document.querySelector('[data-act="saveVariant"]').click();return}
  if(t.dataset.f==="r"){ev.preventDefault();const n=$("r"+(+t.dataset.i+1));if(n)n.focus();else t.blur()}});
document.addEventListener("change",ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.grp)grpMove(t.dataset.grp,t.value)});
$("datePick").addEventListener("change",ev=>{if(ev.target.value){S.date=ev.target.value;render()}});
document.addEventListener("input",ev=>{if(ev.target&&ev.target.id==="cheerText"){const t=ev.target;t.style.height="auto";t.style.height=Math.min(120,t.scrollHeight)+"px"}});
function ntOpen(){const d=toDate(S.date),dy=day(S.date)||{};$("ntTitle").textContent=(S.date===todayStr()?"今日备注":"备注")+"("+(d.getMonth()+1)+"月"+d.getDate()+"日)";
  const ta=$("dayNote");ta.value=dy.note||"";$("nt").dataset.date=S.date;$("nt").hidden=false;setTimeout(()=>{ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)},50)}
function ntSave(){const date=$("nt").dataset.date||S.date,v=$("dayNote").value.trim();const base=clone(day(date)||{date,entries:{}});base.date=date;base.entries=base.entries||{};
  if(v)base.note=v;else delete base.note;$("nt").hidden=true;if((day(date)||{}).note!==base.note)saveDay(base);render()}

/* 折叠状态 */
document.addEventListener("toggle",ev=>{const t=ev.target;if(t.id==="dMine")S.fold.mine=t.open;else if(t.id==="dAdd")S.fold.add=t.open;
  else if(t.dataset&&t.dataset.fold){S.fold[t.dataset.fold]=t.open;try{const keep={};Object.keys(S.fold).filter(k=>k.startsWith("p_")).forEach(k=>keep[k]=S.fold[k]);localStorage.setItem("tl_fold",JSON.stringify(keep))}catch(e){}}},true);
try{const f=JSON.parse(localStorage.getItem("tl_fold")||"{}");Object.assign(S.fold,f)}catch(e){}
/* 主题(皮肤):本机先用缓存立即生效,登录后再以账号里保存的为准 */
function applySkin(){const r=document.documentElement;if(S.skin&&S.skin!=="default")r.setAttribute("data-skin",S.skin);else r.removeAttribute("data-skin")}
try{const k=localStorage.getItem("tl_skin");if(k)S.skin=k}catch(e){}
applySkin();
function setSkin(k){S.skin=k;applySkin();if(!S.sandbox)try{localStorage.setItem("tl_skin",k)}catch(e){}if(S.db&&S.base)S.db.doc(S.base+"/ui").set({skin:k}).catch(()=>{});render()}
function powerUp(){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return}catch(e){}
  const t=document.createElement("div");t.className="pw-burst";t.textContent=["POWER UP!","+1 STRONGER","BOOM!"][Math.floor(Math.random()*3)];document.body.appendChild(t);setTimeout(()=>t.remove(),950);
  const cx=innerWidth/2,cy=innerHeight*0.46;for(let i=0;i<8;i++){const b=document.createElement("i");b.className="pw-bolt";const a=i/8*Math.PI*2,d=110+Math.random()*40;b.style.left=(cx-13)+"px";b.style.top=(cy-18)+"px";b.style.setProperty("--dx",Math.cos(a)*d+"px");b.style.setProperty("--dy",Math.sin(a)*d+"px");b.style.setProperty("--r",(a*57+90)+"deg");document.body.appendChild(b);setTimeout(()=>b.remove(),750)}
  const w=document.querySelector(".wrap");if(w){w.classList.remove("shake");void w.offsetWidth;w.classList.add("shake");setTimeout(()=>w.classList.remove("shake"),320)}}
function bearEgg(){if($("egg"))return;const o=document.createElement("div");o.className="egg";o.id="egg";o.setAttribute("role","dialog");o.setAttribute("aria-label","凶熊熊给你加油");
  o.innerHTML='<div class="eb"></div><div class="bub">凶熊熊给你加油!<br><b>we are 伐木累!</b></div>';document.body.appendChild(o);
  for(let i=0;i<8;i++){const h=document.createElement("i");h.className="heart";h.textContent=["💗","💕","🌸"][i%3];h.style.left=(15+Math.random()*70)+"%";h.style.top=(55+Math.random()*25)+"%";h.style.animationDelay=(Math.random()*.6)+"s";o.appendChild(h)}
  const close=()=>{o.remove()};o.addEventListener("click",close);setTimeout(close,3200)}
function psyBurst(n){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return}catch(e){}
  const C=[["#FFF6A8","#FF9ECF"],["#FFD3EA","#C7A6FF"],["#E8FFF4","#7FE0B8"],["#FFF3C4","#FFC94D"],["#E6F4FF","#7CC4FF"],["#FFE2DA","#FF9E8A"]];
  const cx=innerWidth/2,cy=innerHeight*0.55;for(let i=0;i<(n||14);i++){const el=document.createElement("i");el.className="puff";const c=C[i%C.length];el.style.setProperty("--c1",c[0]);el.style.setProperty("--c2",c[1]);
    let sz=16+Math.random()*12;if(i%2===0){const K=["bear","puff","mush","bunny","croc","bee","panda","moose"];el.classList.add("cr");el.style.setProperty("--ci","var(--ic-"+K[(i/2)%K.length|0]+")");sz=26+Math.random()*10}el.style.width=el.style.height=sz+"px";
    const a=Math.random()*Math.PI*2,d=70+Math.random()*110;el.style.left=(cx-sz/2)+"px";el.style.top=(cy-sz/2)+"px";el.style.setProperty("--dx",Math.cos(a)*d+"px");el.style.setProperty("--dy",(Math.sin(a)*d-70)+"px");el.style.setProperty("--r",(Math.random()*240-120)+"deg");
    document.body.appendChild(el);setTimeout(()=>el.remove(),1300)}}
/* 全国球兽:每只球兽一句加油 */
const QIU=[{"g": "始祖球", "n": "小冬球", "t": "我是最老的球,看着你从第一组练到今天,继续冲!"}, {"g": "始祖球", "n": "小马球", "t": "哒哒哒~小马球陪你跑完最后一组!"}, {"g": "迷幻族", "n": "美国土球", "t": "土是土了点,但我力气大,再来一组!"}, {"g": "迷幻族", "n": "迷幻兔", "t": "兔兔竖起耳朵听你喊:最后一下!"}, {"g": "迷幻族", "n": "迷幻熊", "t": "彩虹能量注入中…你现在力大无穷 🌈"}, {"g": "迷幻族", "n": "迷幻菇", "t": "吃了这朵菇,重量都变轻了 🍄"}, {"g": "美丽e族", "n": "韩美球", "t": "练完更美了!今天也要漂漂亮亮地流汗 ✨"}, {"g": "美丽e族", "n": "泰q", "t": "萨瓦迪卡~泰q给你比心,再坚持一下!"}, {"g": "飞行球", "n": "蒙特雷土bee", "t": "嗡嗡嗡~我从蒙特雷飞来给你加油 🐝"}, {"g": "飞行球", "n": "臭鸥球", "t": "嘎!别偷懒,臭鸥球在天上盯着你呢"}, {"g": "文化球", "n": "五路通球", "t": "条条大路通健身房,今天这条你走对了!"}, {"g": "结婚球", "n": "手捧花球", "t": "练好身体,一起幸福一辈子 💐"}, {"g": "熊族", "n": "草莓熊", "t": "甜甜的草莓熊送你一口能量,继续!🍓"}, {"g": "熊族", "n": "胖熊熊", "t": "胖熊熊都在动了,你也不能停 💪"}, {"g": "熊族", "n": "凶熊熊", "t": "凶熊熊给你加油!we are 伐木累!"}, {"g": "武器e族", "n": "菇子剑", "t": "菇子剑出鞘!斩断偷懒的念头 ⚔️"}, {"g": "武器e族", "n": "小树剑", "t": "小树剑说:每一组都是在长新枝 🌱"}, {"g": "武器e族", "n": "雪花镖", "t": "嗖!雪花镖帮你冷静,呼吸,再来一组 ❄️"}, {"g": "武器e族", "n": "毒菇子剑", "t": "毒菇子剑专治不想练,一剑见效!"}, {"g": "野生球", "n": "胖驼鹿", "t": "胖驼鹿用鹿角给你顶一顶,冲!"}, {"g": "野生球", "n": "抹地", "t": "抹地把地都擦亮了,就等你来练!"}, {"g": "野生球", "n": "长尾臭猫球", "t": "尾巴翘起来!长尾臭猫球为你骄傲"}, {"g": "野生球", "n": "圣何塞蛙球", "t": "呱!圣何塞蛙球给你跳一个,再跳一组!"}, {"g": "野生球", "n": "鳄球兽", "t": "鳄球兽张大嘴:把这组重量吃掉!🐊"}, {"g": "食物球", "n": "吐司球", "t": "刚烤好的吐司球,给你补满碳水 🍞"}, {"g": "食物球", "n": "爆米花球", "t": "砰砰砰!爆米花球为你的每一组欢呼 🍿"}, {"g": "食物球", "n": "碱圈球", "t": "碱圈球绕你一圈:今天也是满分!🥨"}, {"g": "兔族", "n": "老婆球", "t": "老婆球亲自监督:动作做完才可以休息哦 💗"}, {"g": "兔族", "n": "迷你dq", "t": "迷你dq小小一只,加油声音超大!"}, {"g": "狗球号土著", "n": "爱心球", "t": "爱心球把爱心都给你,满格电量 ❤️"}, {"g": "狗球号土著", "n": "圣诞球", "t": "每天练都像过圣诞,礼物是更强的你 🎄"}];
function psyEgg(){psyBurst(20);const t=document.createElement("div");t.className="psy-toast";const x=QIU[Math.floor(Math.random()*QIU.length)];t.innerHTML='<small>'+esc(x.g)+'</small><b>'+esc(x.n)+'</b><span>'+esc(x.t)+'</span>';document.body.appendChild(t);setTimeout(()=>t.remove(),5100)}
function celebrate(){if(S.skin==="power")return powerUp();if(S.skin==="psy")return psyBurst();if(S.skin!=="cute")return;try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return}catch(e){}
  const cx=innerWidth/2,cy=innerHeight*0.55;for(let i=0;i<12;i++){const el=document.createElement("i");el.className="petal"+(i%3===1?" b":i%3===2?" c":"");
    const a=Math.random()*Math.PI*2,d=70+Math.random()*90;el.style.left=(cx-11)+"px";el.style.top=(cy-11)+"px";el.style.setProperty("--dx",Math.cos(a)*d+"px");el.style.setProperty("--dy",(Math.sin(a)*d-60)+"px");el.style.setProperty("--r",(Math.random()*360-180)+"deg");
    document.body.appendChild(el);setTimeout(()=>el.remove(),1200)}}
/* 颜色模式:跟随系统 / 暗色 / 亮色(只存在这台设备上) */
const HOST_THEME=document.documentElement.getAttribute("data-theme");
function applyTheme(){const r=document.documentElement,t=S.theme;
  if(t==="dark"||t==="light"){if(r.getAttribute("data-theme")!==t)r.setAttribute("data-theme",t)}
  else{if(HOST_THEME)r.setAttribute("data-theme",HOST_THEME);else r.removeAttribute("data-theme")}}
try{const t=localStorage.getItem("tl_theme");if(t==="dark"||t==="light")S.theme=t}catch(e){}
applyTheme();
new MutationObserver(()=>{if(S.theme!=="auto"&&document.documentElement.getAttribute("data-theme")!==S.theme)applyTheme()}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
try{const v=localStorage.getItem("tl_hview");if(v==="group")S.homeView="group"}catch(e){}
try{const g=localStorage.getItem("tl_group");if(GROUPS.some(x=>x.k===g))S.group=g}catch(e){}
boot();
/* iPhone 上需要这个空监听,按钮的按下效果才会显示 */
document.addEventListener("touchstart",function(){},{passive:true});
