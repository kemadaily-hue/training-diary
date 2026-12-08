/* 训练日记 · muscles.js — 肌肉图、动作演示动画、动作库 LIB
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */

/* ---------- 按压反馈:手指一碰就亮,松手立即跳转 ---------- */
let pressedBtn=null;
const unpress=()=>{if(pressedBtn){pressedBtn.classList.remove("pressed");pressedBtn=null}};
document.addEventListener("pointerdown",ev=>{
  const btn=ev.target.closest("button");if(!btn||btn.disabled)return;
  unpress();pressedBtn=btn;btn.classList.add("pressed");
},{passive:true});
["pointerup","pointercancel","scroll"].forEach(t=>document.addEventListener(t,unpress,{passive:true,capture:true}));


/* ---------- 肌肉图 ---------- */
// 左半身的肌肉轮廓(画布 200×430,中线 x=100),右半身镜像得到
const MU_FRONT=[
 ["traps","M89,60 C84,66 76,70 66,73 C74,74 82,75 89,74 Z"],
 ["delt_m","M60,73 C52,74 47,82 47,94 C47,102 50,108 54,111 C53,100 54,88 60,80 C62,77 63,75 60,73 Z"],
 ["delt_f","M66,74 C60,76 56,84 56,94 C57,100 59,104 62,107 C64,97 68,88 74,82 C76,79 73,76 66,74 Z"],
 ["chest_u","M99,76 L99,91 C90,92 81,91 73,89 C75,83 80,79 88,77 C92,76 96,76 99,76 Z"],
 ["chest","M99,93 L99,116 C92,121 80,121 73,115 C68,109 69,99 72,92 C81,94 90,94 99,93 Z"],
 ["serratus","M70,118 C75,121 80,123 85,124 L85,136 C80,137 75,138 72,140 C70,132 70,125 70,118 Z"],
 ["obliques","M72,143 C76,140 80,139 85,139 C85,158 86,177 88,196 C80,194 74,189 70,181 C72,168 72,155 72,143 Z"],
 ["abs","M89,124 L99,124 L99,140 L88,140 C88,134 88,129 89,124 Z"],
 ["abs","M88,143 L99,143 L99,160 L88,160 Z"],
 ["abs","M88,163 L99,163 L99,180 L88.5,180 Z"],
 ["abs","M88.5,183 L99,183 L99,205 C95,204 92,201 90,197 C89,192 88.5,188 88.5,183 Z"],
 ["biceps","M57,112 C53,122 52,138 55,152 C59,156 64,156 67,150 C69,138 69,124 66,112 C63,110 60,110 57,112 Z"],
 ["forearms","M54,158 C50,172 48,190 50,208 L60,210 C63,194 66,176 68,158 C64,162 58,162 54,158 Z"],
 ["hipflex","M73,200 C80,205 87,209 94,211 L90,220 C83,217 77,212 71,205 Z"],
 ["quads","M64,208 C58,236 58,272 64,300 C67,304 70,305 72,303 C70,276 70,246 71,218 C69,213 67,210 64,208 Z"],
 ["quads","M74,219 C72,245 72,274 75,300 C79,305 84,305 86,300 C88,274 88,248 87,226 C83,222 78,220 74,219 Z"],
 ["quads","M89,268 C93,281 93,296 89,307 C84,311 78,311 75,307 C82,302 87,292 89,268 Z"],
 ["adductors","M99,219 L92,223 C90,240 89,254 90,264 C95,256 99,245 99,232 Z"],
 ["tibialis","M67,333 C62,350 62,374 67,395 L75,395 C76,374 77,352 76,333 C73,331 70,331 67,333 Z"],
 ["calves","M78,333 C86,342 90,362 87,388 C85,392 81,394 77,395 C78,374 79,352 78,333 Z"]
];
const NT_FRONT=[
 "M66,312 C70,322 76,328 84,328 C90,326 92,318 92,310 C84,316 72,316 66,312 Z"
];
const MU_BACK=[
 ["traps","M100,58 L100,96 C94,92 86,86 78,80 C72,77 66,75 60,74 C74,70 88,64 100,58 Z"],
 ["rhomboids","M99,99 L99,132 C95,124 90,112 86,102 C83,95 81,89 80,84 C87,89 93,94 99,99 Z"],
 ["delt_m","M60,73 C52,74 47,82 47,94 C47,102 50,108 54,111 C53,100 54,88 60,80 C62,77 63,75 60,73 Z"],
 ["delt_r","M63,76 C58,80 56,88 56,98 C58,104 61,107 65,106 C67,96 71,88 77,82 C73,78 68,76 63,76 Z"],
 ["rotator","M79,86 C83,96 85,106 84,114 C78,115 73,112 68,107 C70,99 74,91 79,86 Z"],
 ["lats","M85,105 C90,116 95,127 99,134 L99,152 C94,166 86,178 79,184 C73,168 69,146 68,124 C70,118 76,118 84,117 Z"],
 ["lowerback","M99,155 L99,200 L91,200 C88,192 84,187 81,186 C88,178 95,167 99,155 Z"],
 ["triceps","M52,110 C49,124 50,140 54,154 C57,156 59,155 60,152 C60,138 59,124 57,112 Z"],
 ["triceps","M59,111 C62,124 63,140 62,154 C65,157 68,154 69,150 C70,136 69,122 67,109 C64,111 61,112 59,111 Z"],
 ["forearms","M55,158 C51,176 49,195 51,212 L62,212 C65,195 68,176 68,156 C64,160 59,160 55,158 Z"],
 ["glute_med","M68,201 C72,194 80,191 89,193 C85,198 79,204 72,211 C69,208 68,204 68,201 Z"],
 ["glutes","M99,205 L99,248 C88,254 73,250 67,238 C64,227 66,218 73,212 C81,206 90,204 99,205 Z"],
 ["hams","M66,244 C62,266 63,290 69,310 C73,313 77,313 79,310 C77,290 77,266 79,252 C74,251 70,249 66,244 Z"],
 ["hams","M81,253 C80,271 80,292 82,310 C87,314 92,311 95,305 C98,286 98,266 98,253 C92,255 86,255 81,253 Z"],
 ["calves","M68,330 C61,346 62,366 68,382 C72,386 76,385 78,380 C78,362 78,344 77,330 Z"],
 ["calves","M80,330 C80,346 80,364 82,382 C86,387 90,385 92,378 C95,362 94,344 90,330 Z"]
];
const NT_BACK=[
 "M70,313 C74,320 80,324 86,324 C90,322 92,316 93,310 C86,316 76,317 70,313 Z",
 "M70,389 C72,398 76,402 82,402 C86,400 88,394 89,386 C82,391 76,392 70,389 Z"
];
const MU_NAME={chest_u:"上胸",delt_m:"中三角",serratus:"前锯肌",forearms:"前臂",hipflex:"屈髋肌",tibialis:"胫骨前肌",rhomboids:"菱形肌/中斜方",rotator:"冈下肌/小圆肌",glute_med:"臀中肌",chest:"胸大肌",delt_f:"前三角",delt_r:"后三角",biceps:"二头",triceps:"三头",abs:"腹直肌",obliques:"腹斜肌",quads:"股四头",adductors:"内收肌",hams:"腘绳肌",glutes:"臀",calves:"小腿",traps:"斜方肌",lats:"背阔肌",lowerback:"下背"};
const MU_BY_ID={chest_press:["chest"],pec_fly:["chest"],lateral_raise:["delt_m"],shoulder_press:["delt_f","delt_m"],rear_fly:["delt_r"],
 seated_row:["lats","traps"],lat_pulldown:["lats"],pull_up:["lats","biceps"],tricep_pushdown:["triceps"],bicep_curl:["biceps"],overhead_ext:["triceps"],
 leg_press:["quads","glutes"],leg_curl:["hams"],leg_ext:["quads"],hip_add:["adductors"],glute_kick:["glutes"],hip_abd:["glutes"],calf_raise:["calves"],
 plank:["abs","obliques"],ab_crunch:["abs"],torso_rot:["obliques"]};
const MU_BY_BASE={胸:["chest"],肩:["delt_f","delt_m","delt_r"],背:["lats","traps"],手臂:["biceps","triceps"],核心:["abs","obliques"],臀:["glutes"],腿:["quads","hams","calves"],有氧:[]};
const MU_BY_PART={"胸肩":["chest","delt_f","delt_r"],"背·手臂":["lats","traps","biceps","triceps"],"胸":["chest"],"肩":["delt_f","delt_r"],"背":["lats","traps"],"手臂":["biceps","triceps"],"大腿":["quads","hams"],"臀腿":["quads","hams","glutes"],"臀":["glutes"],"小腿":["calves"],"核心":["abs","obliques"],"腹":["abs","obliques"]};
function exMuscles(ex){if(MU_BY_ID[ex.id])return MU_BY_ID[ex.id];const n=ex.name||"";
  if(/二头|弯举/.test(n))return["biceps"];if(/三头|下压|臂屈伸/.test(n))return["triceps"];if(/后束|反向飞鸟|面拉/.test(n))return["delt_r"];
  if(/腿弯举|硬拉/.test(n))return["hams","glutes"];if(/深蹲|腿举|弓步/.test(n))return["quads","glutes"];if(/下背|山羊挺身/.test(n))return["lowerback"];
  return MU_BY_BASE[baseOf(ex)]||MU_BY_PART[ex.part]||[]}
function muscFig(defs,nts,hit,back,inner){const mir=(inner)=>inner+'<g transform="translate(200,0) scale(-1,1)">'+inner+'</g>';
  let half=nts.map(d=>'<path class="nt" d="'+d+'"/>').join("")+defs.map(([k,d])=>'<path class="mu'+(hit[k]!=null?" t"+hit[k]:"")+'" d="'+d+'"><title>'+MU_NAME[k]+'</title></path>').join("");
  let lines="";
  const body='<ellipse class="nt" cx="100" cy="30" rx="19" ry="23"/><path class="nt" d="M90,50 L110,50 L112,66 L88,66 Z"/>'
   +mir(half)+lines
   +'<ellipse class="nt" cx="55" cy="222" rx="7" ry="11"/><ellipse class="nt" cx="145" cy="222" rx="7" ry="11"/>'
   +(back?'':'<ellipse class="nt" cx="77" cy="408" rx="11" ry="7"/><ellipse class="nt" cx="123" cy="408" rx="11" ry="7"/>');
  if(inner)return body;
  return '<svg viewBox="0 0 200 425" role="img" aria-label="'+(back?"背面":"正面")+'肌肉示意图">'+body+'</svg>'}
/* 每个动作:[主要发力, 辅助] */
const EX_MU={chest_press:["chest","chest_u delt_f triceps"],pec_fly:["chest chest_u","delt_f"],incline_press:["chest_u delt_f","chest triceps"],bench_press:["chest","chest_u delt_f triceps"],db_press:["chest","chest_u delt_f triceps"],cable_cross:["chest","chest_u delt_f"],push_up:["chest triceps","chest_u delt_f abs serratus"],
 shoulder_press:["delt_f delt_m","triceps traps chest_u"],db_shoulder_press:["delt_f delt_m","triceps traps"],lateral_raise:["delt_m","delt_f traps"],front_raise:["delt_f","chest_u delt_m"],rear_fly:["delt_r","rhomboids rotator traps"],face_pull:["delt_r rotator","rhomboids traps biceps"],
 lat_pulldown:["lats","biceps rhomboids delt_r"],seated_row:["lats rhomboids","biceps delt_r traps"],pull_up:["lats","biceps rhomboids forearms"],assisted_pullup:["lats","biceps rhomboids"],db_row:["lats rhomboids","biceps delt_r"],bb_row:["lats rhomboids","biceps lowerback delt_r"],straight_pulldown:["lats","triceps rotator"],v_pulldown:["lats","biceps rhomboids"],close_pulldown:["lats","biceps rhomboids"],reverse_row:["lats rhomboids","biceps"],bent_raise:["delt_r rhomboids","traps rotator"],
 bicep_curl:["biceps","forearms"],hammer_curl:["biceps forearms",""],preacher_curl:["biceps","forearms"],tricep_pushdown:["triceps","forearms"],tricep_ext:["triceps",""],overhead_ext:["triceps",""],dips:["triceps chest","delt_f"],
 hip_thrust:["glutes","hams glute_med"],rdl:["hams glutes","lowerback forearms"],bulgarian:["quads glutes","adductors glute_med"],squat:["quads glutes","adductors lowerback"],smith_squat:["quads glutes","adductors"],hack_squat:["quads","glutes adductors"],deadlift:["glutes hams lowerback","traps quads lats forearms"],lunge:["quads glutes","glute_med adductors"],leg_press:["quads glutes","hams adductors"],leg_ext:["quads",""],leg_curl:["hams","calves"],hip_abd:["glute_med","glutes"],hip_add:["adductors",""],glute_bridge:["glutes","hams"],glute_kick:["glutes","hams"],rotary_hip:["glute_med glutes",""],cable_kickback:["glutes","hams glute_med"],calf_raise:["calves",""],seated_calf:["calves",""],
 str_quad:["quads","hipflex"],str_ham:["hams","lowerback calves"],str_hipflex:["hipflex","quads"],str_pigeon:["glutes glute_med",""],str_fig4:["glutes glute_med",""],str_butterfly:["adductors",""],str_calf:["calves",""],str_catcow:["lowerback","abs"],str_child:["lowerback lats","glutes"],str_cobra:["abs","hipflex chest"],str_dog:["hams calves","lats delt_f"],str_twist:["obliques lowerback","glutes"],str_chest:["chest chest_u","delt_f"],str_shoulder:["delt_r delt_m","rotator"],str_tricep:["triceps","lats"],str_neck:["traps",""],str_wgs:["hipflex hams glutes","obliques"],
 treadmill:["quads hams calves","glutes tibialis hipflex"],stairmaster:["glutes quads","calves hams"],elliptical:["quads glutes","hams calves"],spin_bike:["quads","glutes hams calves"],rower:["lats quads","hams biceps rhomboids"],outdoor_run:["quads hams calves","glutes tibialis hipflex"],hike:["glutes quads","calves hams tibialis"],swim:["lats delt_f","triceps chest"],jump_rope:["calves","tibialis quads delt_m"],
 plank:["abs","obliques serratus delt_f"],side_plank:["obliques","abs glute_med"],ab_crunch:["abs",""],cable_crunch:["abs","obliques"],leg_raise:["abs hipflex","obliques forearms"],russian_twist:["obliques","abs hipflex"],torso_rot:["obliques","abs"],ab_wheel:["abs","lats serratus delt_f"],dead_bug:["abs","obliques hipflex"]};
function exMuscles2(ex){const m=EX_MU[ex.id];if(m)return [m[0].split(" ").filter(Boolean),m[1].split(" ").filter(Boolean)];return [exMuscles(ex),[]]}
function exMuscHtml(ex){const [pr,se]=exMuscles2(ex),hit={};se.forEach(k=>hit[k]=1);pr.forEach(k=>hit[k]=0);
  if(!pr.length)return '<p class="mi-p">这个动作还没有对应的肌肉信息。</p>';
  const nm=a=>a.map(k=>MU_NAME[k]||k).join("、");
  return '<div class="musc-legend"><span><i class="k0"></i>主要发力</span>'+(se.length?'<span><i class="k1"></i>辅助</span>':'')+'</div>'
   +'<div class="musc-figs"><figure>'+muscFig(MU_FRONT,NT_FRONT,hit,false)+'<figcaption>正面</figcaption></figure><figure>'+muscFig(MU_BACK,NT_BACK,hit,true)+'<figcaption>背面</figcaption></figure></div>'
   +'<div class="exmu-l"><div><b>主要</b>'+esc(nm(pr))+'</div>'+(se.length?'<div><b>辅助</b>'+esc(nm(se))+'</div>':'')+'</div>'}
/* ---------- 动作示范:简笔小人动画 ---------- */
const AL={tor:52,neck:8,head:10,ua:30,fa:28,th:40,sn:40,ft:13},FLOOR=186;
function adir(a){const r=a*Math.PI/180;return[Math.sin(r),Math.cos(r)]}
function aadd(p,v,l){return[p[0]+v[0]*l,p[1]+v[1]*l]}
function aik(S,T,l1,l2,b){let dx=T[0]-S[0],dy=T[1]-S[1],d=Math.hypot(dx,dy)||0.01;const mx=l1+l2-0.05,mn=Math.abs(l1-l2)+0.05;
  if(d>mx){dx*=mx/d;dy*=mx/d;d=mx}else if(d<mn){dx*=mn/d;dy*=mn/d;d=mn}
  const ang=Math.atan2(dy,dx),A=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))));
  const j=[S[0]+l1*Math.cos(ang+b*A),S[1]+l1*Math.sin(ang+b*A)];return[j,[S[0]+dx,S[1]+dy]]}
function alerp(a,b,k){if(a==null)return b;if(b==null)return a;if(typeof a==="number"&&typeof b==="number")return a+(b-a)*k;
  if(Array.isArray(a)&&Array.isArray(b))return a.map((x,i)=>alerp(x,b[i],k));return k<.5?a:b}
function amix(A,B,k){const o={};new Set([...Object.keys(A),...Object.keys(B)]).forEach(key=>o[key]=alerp(A[key],B[key],k));return o}
const AF=n=>n.toFixed(1);
function aseg(p,q,cls,w){return '<line class="'+cls+'" x1="'+AF(p[0])+'" y1="'+AF(p[1])+'" x2="'+AF(q[0])+'" y2="'+AF(q[1])+'" stroke-width="'+w+'"/>'}
/* 侧面:人朝右。角度:0=向下,90=向前(右),180=向上,-90=向后(左) */
function aSide(P){const J={};
  let hip=P.hip,sh=P.sh;if(!hip)hip=aadd(sh,adir(P.tor),-AL.tor);if(!sh)sh=aadd(hip,adir(P.tor),AL.tor);J.hip=hip;J.sh=sh;
  const tv=[sh[0]-hip[0],sh[1]-hip[1]],tl=Math.hypot(tv[0],tv[1])||1,tu=[tv[0]/tl,tv[1]/tl];
  const hu=P.hd!=null?adir(P.hd):tu;J.head=aadd(sh,hu,AL.neck+AL.head);J.chest=[hip[0]+tv[0]*.72,hip[1]+tv[1]*.72];
  const own=(k,s)=>P[k+s]!==undefined;
  const leg=s=>{let mode=s&&(own("ft",s)||own("ftr",s))?"ik2":s&&own("th",s)?"ang2":(P.ft||P.ftr)?"ik":"ang";let k,a;
    if(mode==="ik"||mode==="ik2"){const sf=mode==="ik2"?s:"",ft=P["ft"+sf],ftr=P["ftr"+sf],T=ft||[hip[0]+ftr[0],hip[1]+ftr[1]];
      [k,a]=aik(hip,T,AL.th,AL.sn,P["kb"+s]!=null?P["kb"+s]:(P.kb!=null?P.kb:-1))}
    else{const sf=mode==="ang2"?s:"";k=aadd(hip,adir(P["th"+sf]||0),AL.th);a=aadd(k,adir(P["sn"+sf]||0),AL.sn)}
    const tf=P["tf"+s]!=null?P["tf"+s]:(P.tf!=null?P.tf:90);return{k,a,t:aadd(a,adir(tf),AL.ft)}};
  const L1=leg(""),L2=leg("2");J.knee=L1.k;J.ankle=L1.a;J.toe=L1.t;J.knee2=L2.k;J.ankle2=L2.a;
  const arm=s=>{const sf=s&&(own("ha",s)||own("har",s)||own("ua",s))?s:"";let ha=P["ha"+sf],har=P["har"+sf],ua=P["ua"+sf],fa=P["fa"+sf];
    if(own("ua",sf)&&!own("ha",sf)&&!own("har",sf))ha=null;
    if(typeof ha==="string")ha=ha==="chest"?J.chest:ha==="head"?aadd(J.head,[-.5,.3],4):ha==="ankle"?J.ankle:J.chest;
    if(!ha&&har)ha=[sh[0]+har[0],sh[1]+har[1]];
    if(ha){const[e,h]=aik(sh,ha,AL.ua,AL.fa,P["eb"+s]!=null?P["eb"+s]:(P.eb!=null?P.eb:1));return{e,h}}
    const e=aadd(sh,adir(ua!=null?ua:0),AL.ua);return{e,h:aadd(e,adir(fa!=null?fa:0),AL.fa)}};
  const A2=arm("2"),A1=arm("");J.elbow=A1.e;J.hand=A1.h;J.hand2=A2.h;
  let g='<g class="af">'+aseg(hip,L2.k,"al",7)+aseg(L2.k,L2.a,"al",7)+aseg(L2.a,L2.t,"al",5)+aseg(sh,A2.e,"al",6)+aseg(A2.e,A2.h,"al",6)+'</g>';
  const arch=P.arch||0,mid=[(hip[0]+sh[0])/2-tu[1]*arch,(hip[1]+sh[1])/2+tu[0]*arch];
  g+='<g class="an"><path class="al" d="M'+AF(hip[0])+','+AF(hip[1])+' Q'+AF(mid[0])+','+AF(mid[1])+' '+AF(sh[0])+','+AF(sh[1])+'" stroke-width="10" fill="none"/>'
    +aseg(sh,J.head,"al",5)+'<circle class="ah" cx="'+AF(J.head[0])+'" cy="'+AF(J.head[1])+'" r="'+AL.head+'"/>'
    +aseg(hip,L1.k,"al",7)+aseg(L1.k,L1.a,"al",7)+aseg(L1.a,L1.t,"al",5)+aseg(sh,A1.e,"al",6)+aseg(A1.e,A1.h,"al",6)+'</g>';
  return{g,J}}
/* 正面:左右对称 */
function aFront(P){const J={},cx=120,hy=P.hy,shy=hy-AL.tor+(P.shd||0),tilt=P.ht||0;
  const head=aadd([cx,shy],adir(180-tilt),AL.neck+AL.head);J.head=head;J.chest=[cx,shy+16];J.shy=shy;J.hy=hy;
  let g='<g class="an"><path class="atb" d="M'+(cx-21)+','+AF(shy)+' L'+(cx+21)+','+AF(shy)+' L'+(cx+12)+','+AF(hy)+' L'+(cx-12)+','+AF(hy)+' Z"/>'
    +aseg([cx,shy],head,"al",5)+'<circle class="ah" cx="'+AF(head[0])+'" cy="'+AF(head[1])+'" r="'+AL.head+'"/>';
  [1,-1].forEach(s=>{const sd=s>0?"R":"L",H=[cx+s*11,hy];let k,a;
    const ft=P["ft"+sd]||P.ft,ftr=P.ftr;const th=AL.th*(P.thS||1);
    const T=ft?[cx+s*ft[0],ft[1]]:[H[0]+s*ftr[0],hy+ftr[1]];[k,a]=aik(H,T,th,AL.sn,s*(P.kb!=null?P.kb:1));
    g+=aseg(H,k,"al",7)+aseg(k,a,"al",7)+aseg(a,[a[0]+s*9,a[1]+2],"al",5);J["ankle"+sd]=a;J["knee"+sd]=k;
    const S=[cx+s*20,shy];let ha=P["ha"+sd]||P.ha,T2;
    if(P["ha"+sd])T2=[cx+ha[0],ha[1]];else T2=[cx+s*ha[0]+(P.sway||0),ha[1]];
    const[e,h]=aik(S,T2,AL.ua,AL.fa,-s*(P.eb!=null?P.eb:1));g+=aseg(S,e,"al",6)+aseg(e,h,"al",6);J["hand"+sd]=h;J["elbow"+sd]=e});
  return{g:g+'</g>',J}}
function aProp(p,J){const t=p[0],pt=v=>typeof v==="string"?J[v]:v;
  if(t==="rect")return '<rect class="ap" x="'+p[1]+'" y="'+p[2]+'" width="'+p[3]+'" height="'+p[4]+'" rx="'+(p[5]!=null?p[5]:3)+'"/>';
  if(t==="poly")return '<polygon class="ap" points="'+p[1]+'"/>';
  if(t==="line"){const a=pt(p[1]),b=pt(p[2]);return '<line class="apl" x1="'+AF(a[0])+'" y1="'+AF(a[1])+'" x2="'+AF(b[0])+'" y2="'+AF(b[1])+'" stroke-width="'+(p[3]||3)+'"/>'}
  if(t==="cable"){const a=pt(p[1]),b=pt(p[2]);return '<line class="apc" x1="'+AF(a[0])+'" y1="'+AF(a[1])+'" x2="'+AF(b[0])+'" y2="'+AF(b[1])+'"/><circle class="ap" cx="'+AF(a[0])+'" cy="'+AF(a[1])+'" r="4"/>'}
  if(t==="db"){const c=pt(p[1]);return '<g class="adb"><rect x="'+AF(c[0]-9)+'" y="'+AF(c[1]-2)+'" width="18" height="4" rx="1"/><rect x="'+AF(c[0]-11)+'" y="'+AF(c[1]-5)+'" width="5" height="10" rx="1.5"/><rect x="'+AF(c[0]+6)+'" y="'+AF(c[1]-5)+'" width="5" height="10" rx="1.5"/></g>'}
  if(t==="plate"){const c=pt(p[1]);return '<circle class="apt" cx="'+AF(c[0])+'" cy="'+AF(c[1])+'" r="'+(p[2]||11)+'"/><circle class="ap" cx="'+AF(c[0])+'" cy="'+AF(c[1])+'" r="2.5"/>'}
  if(t==="hbar"){const a=pt(p[1]),b=pt(p[2]),y=(a[1]+b[1])/2,e=p[3]||14;return '<line class="apl" x1="'+AF(Math.min(a[0],b[0])-e)+'" y1="'+AF(y)+'" x2="'+AF(Math.max(a[0],b[0])+e)+'" y2="'+AF(y)+'" stroke-width="4"/>'}
  if(t==="dot"){const c=pt(p[1]);return '<circle class="ap" cx="'+AF(c[0])+'" cy="'+AF(c[1])+'" r="'+(p[2]||5)+'"/>'}
  if(t==="rope"){const a=J.handR,b=J.handL,up=p[1];const y=up?J.head[1]-26:FLOOR+2;return '<path class="apc" fill="none" d="M'+AF(b[0])+','+AF(b[1])+' C'+AF(b[0]-14)+','+AF(y)+' '+AF(a[0]+14)+','+AF(y)+' '+AF(a[0])+','+AF(a[1])+'"/>'}
  return ""}
function aFrame(D,t){const per=D.dur||2600;let P;
  if(D.cyc)P=D.cyc((t%per)/per);
  else{let k=(1-Math.cos(2*Math.PI*(t%per)/per))/2;if(D.hold)k=k*.25;P=amix(D.A,D.B||D.A,k)}
  const R=D.v==="f"?aFront(P):aSide(P);
  const bg=(D.bg||[]).concat(P.bg||[]).map(p=>aProp(p,R.J)).join(""),fg=(D.fg||[]).concat(P.fg||[]).map(p=>aProp(p,R.J)).join("");
  return (D.noFloor?'':'<line class="afl" x1="8" y1="'+FLOOR+'" x2="232" y2="'+FLOOR+'"/>')+bg+R.g+fg}
/* 常用的站姿腿 */
const STAND={hip:[120,100],tor:180,ft:[121,180],ft2:[117,180]};
const SEAT_SIDE=[["rect",78,130,46,7],["rect",76,74,7,62]];
const AD={
 chestPress:{v:"s",A:{hip:[96,128],tor:180,ua:-62,fa:84,ft:[140,180],ft2:[136,180]},B:{ua:86,fa:90},bg:SEAT_SIDE,fg:[["dot","hand",4],["dot","hand2",4]]},
 bench:{v:"s",A:{hip:[142,112],sh:[92,112],hd:-90,ua:58,fa:172,ft:[178,180],ft2:[172,180]},B:{ua:176,fa:178},bg:[["rect",56,116,120,8],["rect",70,124,6,62,1],["rect",156,124,6,62,1]],fg:[["plate","hand",12]]},
 benchDb:{v:"s",A:{hip:[142,112],sh:[92,112],hd:-90,ua:58,fa:172,ft:[178,180],ft2:[172,180]},B:{ua:176,fa:178},bg:[["rect",56,116,120,8],["rect",70,124,6,62,1],["rect",156,124,6,62,1]],fg:[["db","hand"]]},
 incline:{v:"s",A:{hip:[132,130],sh:[98,94],hd:-135,ua:44,fa:160,ft:[176,180],ft2:[170,180]},B:{ua:150,fa:152},bg:[["poly","78,96 88,86 140,134 140,142 128,142"],["rect",120,140,22,8],["rect",126,148,6,38,1]],fg:[["plate","hand",12]]},
 pushUp:{v:"s",A:{sh:[82,128],hip:[140,142],hd:-80,ha:[86,182],eb:1,ft:[214,180],kb:1},B:{sh:[80,160],hip:[140,166],hd:-85}},
 dips:{v:"s",A:{sh:[128,42],tor:178,ha:[130,98],eb:1,ftr:[-14,62],kb:1},B:{sh:[126,76],tor:172},bg:[["line",[112,98],[150,98],5],["line",[146,98],[146,186],4]]},
 fly:{v:"f",A:{hy:128,thS:.35,ft:[22,182],ha:[66,86],eb:-1},B:{ha:[8,108]},bg:[["rect",96,128,48,8]]},
 rearFly:{v:"f",A:{hy:128,thS:.35,ft:[22,182],ha:[10,100],eb:-1},B:{ha:[70,80]},bg:[["rect",96,128,48,8]]},
 cableCross:{v:"f",A:{hy:100,ft:[16,180],ha:[70,58],eb:-1},B:{ha:[12,112]},fg:[["cable",[218,10],"handR"],["cable",[22,10],"handL"]]},
 shoulderPress:{v:"f",A:{hy:128,thS:.35,ft:[22,182],ha:[34,70],eb:-1},B:{ha:[22,18]},bg:[["rect",96,128,48,8]],fg:[["db","handR"],["db","handL"]]},
 latRaise:{v:"f",A:{hy:100,ft:[14,180],ha:[24,104],eb:-.3},B:{ha:[74,52]},fg:[["db","handR"],["db","handL"]]},
 frontRaise:{v:"s",A:Object.assign({},STAND,{ua:4,fa:6}),B:{ua:88,fa:90},fg:[["db","hand"]]},
 facePull:{v:"s",A:Object.assign({},STAND,{ha:[176,50],eb:1}),B:{ha:[132,36],eb:1},fg:[["cable",[226,44],"hand"]]},
 pulldown:{v:"f",A:{hy:132,thS:.35,ft:[22,182],ha:[40,24],eb:-1},B:{ha:[38,82]},bg:[["rect",96,132,48,8]],fg:[["hbar","handR","handL",12],["cable",[120,4],[120,14]]]},
 pullUp:{v:"f",noFloor:1,A:{hy:132,ftr:[4,76],kb:-1,ha:[36,26],eb:-1},B:{hy:104},bg:[["line",[52,26],[188,26],5]]},
 seatedRow:{v:"s",A:{hip:[92,138],tor:158,ha:[178,104],eb:1,ft:[170,150],ft2:[166,152],kb:-1},B:{tor:186,ha:[116,112]},bg:[["rect",62,140,52,7],["rect",176,128,7,32]],fg:[["cable",[230,108],"hand"]]},
 dbRow:{v:"s",A:{hip:[96,104],tor:104,ft:[104,180],ft2:[72,180],ha2:[160,128],eb2:1,ha:[150,150],eb:-1},B:{ha:[116,112]},bg:[["rect",150,128,64,7],["rect",204,135,6,51,1]],fg:[["db","hand"]]},
 bbRow:{v:"s",A:{hip:[100,104],tor:126,ft:[118,180],ft2:[114,180],ua:2,fa:0},B:{ua:-40,fa:20},fg:[["plate","hand",11]]},
 straightPd:{v:"s",A:Object.assign({},STAND,{tor:172,ua:150,fa:150}),B:{ua:12,fa:12},fg:[["cable",[214,14],"hand"]]},
 curl:{v:"s",A:Object.assign({},STAND,{ua:4,fa:4}),B:{fa:150},fg:[["db","hand"]]},
 preacher:{v:"s",A:{hip:[98,130],tor:176,ft:[138,180],ft2:[134,180],ua:42,fa:46},B:{fa:165},bg:[["poly","112,92 142,118 140,126 106,100"],["rect",80,132,40,7]],fg:[["db","hand"]]},
 pushdown:{v:"s",A:Object.assign({},STAND,{tor:174,ua:6,fa:140}),B:{fa:6},fg:[["cable",[150,8],"hand"]]},
 ohExt:{v:"s",A:Object.assign({},STAND,{ua:172,fa:-8}),B:{fa:176},fg:[["db","hand"]]},
 hipThrust:{v:"s",A:{sh:[72,114],hip:[118,152],hd:-90,ft:[166,180],ft2:[162,180],kb:-1,ha:"chest"},B:{hip:[124,114]},bg:[["rect",28,114,46,26]],fg:[["plate","hip",11]]},
 bridge:{v:"s",A:{sh:[70,176],hip:[124,178],hd:-90,ft:[160,180],ft2:[156,180],kb:-1,ua:60,fa:90},B:{hip:[126,140]}},
 rdl:{v:"s",A:{hip:[118,100],tor:178,ft:[124,180],ft2:[120,180],ua:0,fa:0},B:{hip:[98,104],tor:110,ua:-4,fa:-4},fg:[["plate","hand",11]]},
 deadlift:{v:"s",A:{hip:[118,100],tor:178,ft:[124,180],ft2:[120,180],ua:0,fa:0},B:{hip:[96,130],tor:122,ua:-4,fa:-4},fg:[["plate","hand",11]]},
 squat:{v:"s",A:{hip:[120,100],tor:180,ft:[124,180],ft2:[120,180],ua:-50,fa:170},B:{hip:[94,138],tor:148,ua:-82,fa:138},fg:[["plate","sh",12]]},
 smith:{v:"s",A:{hip:[120,100],tor:180,ft:[124,180],ft2:[120,180],ua:-50,fa:170},B:{hip:[94,138],tor:148,ua:-82,fa:138},bg:[["line",[150,6],[150,186],3]],fg:[["plate","sh",12]]},
 hack:{v:"s",A:{hip:[118,96],tor:196,ft:[142,180],ft2:[138,180],ua:-10,fa:170},B:{hip:[96,138],tor:204,ua:-20,fa:160},bg:[["poly","92,30 100,26 130,170 122,174"]]},
 legPress:{v:"s",A:{hip:[100,150],tor:-128,hd:-128,ft:[126,108],ft2:[122,110],kb:-1,ha:"chest"},B:{ft:[168,74],ft2:[164,76]},bg:[["poly","48,112 58,104 112,150 104,160"]],fg:[["line",[-1,0],[-1,0],0]]},
 legExt:{v:"s",A:{hip:[96,132],tor:180,th:90,sn:8,th2:90,sn2:8,ua:20,fa:40},B:{sn:88,sn2:88},bg:SEAT_SIDE,fg:[["dot","ankle",6]]},
 legCurl:{v:"s",A:{hip:[124,118],tor:-90,hd:-80,th:90,sn:92,th2:90,sn2:92,ha:[72,120],eb:1},B:{sn:172,sn2:172},bg:[["rect",50,122,120,8],["rect",62,130,6,56,1],["rect",150,130,6,56,1]],fg:[["dot","ankle",6]]},
 lunge:{v:"s",A:{hip:[114,100],tor:180,ft:[146,180],ft2:[86,182],kb2:-1,tf2:60,ua:0,fa:0},B:{hip:[114,134]},fg:[["db","hand"]]},
 bulgarian:{v:"s",A:{hip:[122,100],tor:176,ft:[150,180],ft2:[70,136],kb2:-1,tf2:-60,ua:0,fa:0},B:{hip:[118,130]},bg:[["rect",40,138,46,8],["rect",58,146,6,40,1]],fg:[["db","hand"]]},
 kickback:{v:"s",A:{hip:[112,100],tor:156,ft2:[118,180],th:6,sn:0,ha:[170,96],eb:1},B:{th:-56,sn:-34},bg:[["line",[176,70],[176,186],4]]},
 cableKick:{v:"s",A:{hip:[112,100],tor:156,ft2:[118,180],th:6,sn:0,ha:[170,96],eb:1},B:{th:-56,sn:-34},bg:[["line",[176,70],[176,186],4]],fg:[["cable",[30,178],"ankle"]]},
 hipAbd:{v:"f",A:{hy:128,thS:.35,ft:[14,182],kb:1,ha:[30,130]},B:{ft:[34,180]},bg:[["rect",96,128,48,8]]},
 hipAdd:{v:"f",A:{hy:128,thS:.35,ft:[34,180],kb:1,ha:[30,130]},B:{ft:[12,182]},bg:[["rect",96,128,48,8]]},
 calfRaise:{v:"s",A:Object.assign({},STAND,{ft:[121,180],ft2:[117,180],tf:90,tf2:90,ua:0,fa:0}),B:{hip:[120,90],ft:[121,170],ft2:[117,170],tf:40,tf2:40},fg:[["db","hand"]]},
 seatedCalf:{v:"s",A:{hip:[96,132],tor:180,ft:[140,172],ft2:[136,172],tf:90,ha:[140,132]},B:{ft:[140,164],ft2:[136,164],tf:42},bg:SEAT_SIDE,fg:[["rect",128,126,26,7]]},
 plank:{v:"s",hold:1,A:{sh:[80,150],hip:[140,156],hd:-84,ft:[218,182],kb:1,ua:4,fa:90},B:{hip:[140,152]}},
 sidePlank:{v:"s",hold:1,A:{sh:[82,128],hip:[134,152],hd:-110,ft:[196,180],kb:1,ha:[80,182],eb:1,ua2:180,fa2:180,ha2:null},B:{hip:[134,148]}},
 crunch:{v:"s",A:{hip:[124,176],tor:-90,hd:-90,ft:[160,180],ft2:[156,180],kb:-1,ha:"head",eb:-1},B:{tor:-124,hd:-124}},
 abMachine:{v:"s",A:{hip:[100,130],tor:180,ft:[140,180],ft2:[136,180],ua:-20,fa:165},B:{tor:140,ua:20,fa:150},bg:SEAT_SIDE},
 cableCrunch:{v:"s",A:{hip:[118,132],tor:172,th:0,sn:-90,th2:0,sn2:-90,tf:-90,tf2:-90,ha:"head",eb:-1},B:{tor:108}},
 legRaise:{v:"s",noFloor:1,A:{sh:[124,66],tor:180,ha:[126,12],eb:1,th:2,sn:-14,th2:2,sn2:-14},B:{th:96,sn:96,th2:96,sn2:96},bg:[["line",[96,12],[170,12],5]]},
 twist:{v:"f",A:{hy:170,thS:.35,ft:[20,182],kb:1,ha:[-34,140],haR:[-30,136],haL:[-40,138]},B:{haR:[40,138],haL:[30,136]}},
 torsoRot:{v:"f",A:{hy:128,thS:.35,ft:[22,182],haR:[-26,90],haL:[-36,92]},B:{haR:[36,92],haL:[26,90]},bg:[["rect",96,128,48,8]]},
 abWheel:{v:"s",A:{hip:[104,140],tor:128,ft:[64,178],ft2:[60,178],kb:1,tf:-90,tf2:-90,ha:[150,176],eb:-1},B:{hip:[120,158],tor:100,ha:[200,176]},fg:[["dot","hand",8]]},
 deadBug:{v:"s",A:{hip:[132,176],sh:[80,176],hd:-90,th:180,sn:90,th2:180,sn2:90,ua:180,fa:180,ua2:180,fa2:180},B:{ua:266,fa:266,th2:96,sn2:94}},
 /* 拉伸 */
 sQuad:{v:"s",hold:1,A:{hip:[120,100],tor:180,ft2:[118,180],th:4,sn:-176,tf:-150,ha:"ankle",eb:1,ua2:90,fa2:90},B:{th:-4}},
 sHam:{v:"s",A:{hip:[96,176],tor:150,th:90,sn:90,th2:90,sn2:90,tf:180,tf2:180,ha:[176,172]},B:{tor:118,ha:[188,174]}},
 sHipflex:{v:"s",hold:1,A:{hip:[112,150],tor:186,ft:[152,180],ft2:[50,180],kb2:1,tf2:90,ha:"chest"},B:{hip:[116,154]}},
 sPigeon:{v:"s",hold:1,A:{hip:[110,166],tor:132,th:80,sn:-100,th2:-80,sn2:-90,ha:[166,180],eb:-1},B:{tor:122}},
 sFig4:{v:"s",hold:1,A:{hip:[132,176],sh:[80,176],hd:-90,ft:[160,140],kb:-1,th2:150,sn2:96,ha:[150,140],eb:-1},B:{ft:[164,136]}},
 sButterfly:{v:"f",hold:1,A:{hy:172,thS:.8,ft:[6,182],kb:1,ha:[10,170]},B:{shd:4}},
 sCalf:{v:"s",hold:1,A:{hip:[118,104],tor:154,ft:[150,180],ft2:[72,180],kb2:1,ha:[196,62],eb:1},B:{hip:[122,106]},bg:[["rect",200,10,8,176,0]]},
 sCatCow:{v:"s",A:{hip:[96,130],sh:[158,130],hd:120,th:0,sn:-90,th2:0,sn2:-90,tf:-90,tf2:-90,ha:[160,180],eb:-1,arch:12},B:{hd:30,arch:-12}},
 sChild:{v:"s",hold:1,A:{hip:[96,166],tor:104,hd:96,th:70,sn:-90,th2:70,sn2:-90,ha:[210,180],eb:-1},B:{tor:100,ha:[214,180]}},
 sCobra:{v:"s",A:{hip:[146,176],tor:-100,hd:-110,th:90,sn:90,th2:90,sn2:90,tf:150,tf2:150,ha:[98,182],eb:1},B:{tor:-126,hd:-150}},
 sDog:{v:"s",hold:1,A:{hip:[136,90],sh:[98,140],hd:-30,ft:[192,180],kb:1,tf:60,ha:[76,182],eb:1},B:{hip:[140,86]}},
 sTwist:{v:"s",hold:1,A:{hip:[132,176],sh:[80,176],hd:-90,ft:[168,168],kb:-1,ft2:[168,172],ua:-90,fa:-90,ua2:-90,fa2:-90},B:{ft:[170,172],ft2:[170,176]}},
 sChest:{v:"s",hold:1,A:Object.assign({},STAND,{tor:172,ua:-90,fa:-176}),B:{tor:168},bg:[["rect",86,6,8,180,0]]},
 sShoulder:{v:"f",hold:1,A:{hy:100,ft:[14,180],haR:[-44,80],haL:[-6,82]},B:{haR:[-48,80]}},
 sTricep:{v:"s",hold:1,A:Object.assign({},STAND,{ua:176,fa:-30,ha2:[108,30],eb2:1}),B:{ua:-178}},
 sNeck:{v:"f",hold:1,A:{hy:100,ft:[14,180],ha:[24,104],haR:[20,6],ht:0},B:{ht:-24,haR:[14,8]}},
 sWgs:{v:"s",A:{hip:[112,150],tor:160,ft:[152,180],ft2:[50,180],kb2:1,ha:[150,180],eb:1,ua2:150,fa2:150},B:{tor:178,ua2:182,fa2:182}},
 /* 有氧:循环动作 */
 run:{v:"s",dur:900,cyc:t=>{const a=Math.sin(2*Math.PI*t),c=Math.cos(2*Math.PI*t);return{hip:[120,100-Math.abs(c)*3],tor:170,th:a*34,sn:a*34-30-Math.max(0,-c)*40,th2:-a*34,sn2:-a*34-30-Math.max(0,c)*40,ua:-a*40,fa:-a*40+80,ua2:a*40,fa2:a*40+80}}},
 tread:{v:"s",dur:900,cyc:t=>{const a=Math.sin(2*Math.PI*t),c=Math.cos(2*Math.PI*t);return{hip:[120,100-Math.abs(c)*3],tor:170,th:a*34,sn:a*34-30-Math.max(0,-c)*40,th2:-a*34,sn2:-a*34-30-Math.max(0,c)*40,ua:-a*40,fa:-a*40+80,ua2:a*40,fa2:a*40+80,bg:[["rect",50,182,150,6,3],["line",[186,182],[192,80],4],["line",[180,82],[196,78],4]]}}},
 walk:{v:"s",dur:1500,cyc:t=>{const a=Math.sin(2*Math.PI*t);return{hip:[120,100],tor:174,th:a*22,sn:a*22-8,th2:-a*22,sn2:-a*22-8,ua:-a*20,fa:-a*20+20,ua2:a*20,fa2:a*20+20}}},
 stair:{v:"s",dur:1600,cyc:t=>{const a=Math.sin(2*Math.PI*t),b=Math.max(0,a),c=Math.max(0,-a);return{hip:[116,96],tor:170,th:20+b*50,sn:-10+b*20,th2:20+c*50,sn2:-10+c*20,ha:[160,86],eb:1,bg:[["rect",120,170,90,16,2],["rect",150,154,60,16,2],["rect",180,138,30,16,2],["line",[166,60],[166,186],3]]}}},
 ellip:{v:"s",dur:1600,cyc:t=>{const r=2*Math.PI*t;return{hip:[112,96],tor:174,ft:[134+Math.cos(r)*18,170+Math.sin(r)*7],ft2:[134-Math.cos(r)*18,170-Math.sin(r)*7],ha:[156+Math.sin(r)*14,70],ha2:[156-Math.sin(r)*14,70],eb:1,bg:[["line",[150,40],[176,186],4]]}}},
 bike:{v:"s",dur:1100,cyc:t=>{const r=2*Math.PI*t,C=[150,160];return{hip:[112,112],tor:146,ha:[184,96],eb:1,kb:-1,ft:[C[0]+Math.cos(r)*16,C[1]+Math.sin(r)*16],ft2:[C[0]-Math.cos(r)*16,C[1]-Math.sin(r)*16],bg:[["line",[112,118],[150,160],5],["line",[150,160],[184,98],5],["rect",98,112,24,6],["dot",[150,160],4]]}}},
 rower:{v:"s",dur:2400,A:{hip:[124,164],tor:150,ft:[180,168],ft2:[176,170],kb:-1,ha:[192,140],eb:-1},B:{hip:[86,164],tor:196,ha:[120,138]},bg:[["rect",40,170,170,5],["rect",184,150,6,22]],fg:[["cable",[214,146],"hand"]]},
 swim:{v:"s",noFloor:1,dur:1800,cyc:t=>{const r=360*t;return{hip:[140,120],tor:-90,hd:-90,ua:-90+r,fa:-90+r,ua2:90+r,fa2:90+r,th:90+Math.sin(2*Math.PI*t*2)*10,sn:90+Math.sin(2*Math.PI*t*2)*10,th2:90-Math.sin(2*Math.PI*t*2)*10,sn2:90-Math.sin(2*Math.PI*t*2)*10}}},
 rope:{v:"f",dur:700,cyc:t=>{const h=Math.abs(Math.sin(Math.PI*t))*10;return{hy:100-h,ft:[8,180-h],ha:[28,108-h],eb:-1,fg:[["rope",t<.5?1:0]]}}}
};
/* 每个动作用哪个动画 + 动作要点 */
const EX_DEMO={chest_press:["chestPress","背贴紧靠背,肩胛往后收;推出时呼气,手臂不要完全锁死;回来慢一点,感觉胸部被拉开。"],
 pec_fly:["fly","手肘微屈固定角度,用胸部发力把手合拢;合拢时停一下挤压胸部,打开时控制速度。"],
 incline_press:["incline","凳子调到 30–45°;杠铃落到锁骨下方上胸位置;手肘约 45° 夹角,不要外展到 90°。"],
 bench_press:["bench","肩胛后收下沉,脚踩稳地面;杠铃下放到乳头连线附近,轻触胸口再推起;全程手腕保持中立。"],
 db_press:["benchDb","下放时哑铃落到胸部两侧,手肘略低于凳面;推起时两只哑铃向中间靠拢。"],
 cable_cross:["cableCross","身体微前倾,手肘微屈;像抱大树一样把手向身前下方合拢;回程控制,感受胸部拉伸。"],
 push_up:["pushUp","身体从头到脚一条直线,核心收紧;手略宽于肩,下放到胸口接近地面;别塌腰、别撅屁股。"],
 shoulder_press:["shoulderPress","背靠紧,核心收紧不要拱腰;从耳朵高度推到头顶,手臂接近伸直但不锁死。"],
 db_shoulder_press:["shoulderPress","哑铃从耳侧推到头顶,两只哑铃在上方靠近;下放到大约耳朵高度,控制速度。"],
 lateral_raise:["latRaise","手肘微屈,用肩膀把手臂向两侧抬起,到肩膀高度就停;不要耸肩、不要借身体甩;下放慢一点。"],
 front_raise:["frontRaise","手臂微屈向前抬到肩膀高度;身体不要后仰借力;下放控制 2 秒。"],
 rear_fly:["rearFly","胸口贴紧靠垫,手肘微屈;用肩膀后侧把手向两侧打开,想象把肩胛往中间夹;别耸肩。"],
 face_pull:["facePull","绳索调到脸的高度;往脸的方向拉,手肘抬高向外打开;拉到最后双手在耳朵两侧,停一下。"],
 lat_pulldown:["pulldown","握距略宽于肩;先沉肩,再用手肘往下、往身体两侧拉;拉到上胸位置,别后仰太多。"],
 seated_row:["seatedRow","背挺直,先把肩胛往后收再拉;把手柄拉到肚脐附近,手肘贴着身体往后走;回程让手臂伸直,背部被拉开。"],
 pull_up:["pullUp","先沉肩,再把胸口拉向横杠;下巴过杠即可,下放到手臂接近伸直;身体不要摆动借力。"],
 assisted_pullup:["pullUp","膝盖跪在助力垫上;动作同引体向上:沉肩、拉胸口向杠;助力越小越难。"],
 db_row:["dbRow","一手一膝撑在凳上,背部平直;把哑铃拉向髋部方向,手肘贴着身体;顶端停一下,下放到手臂伸直。"],
 bb_row:["bbRow","屈髋让上身前倾约 45°,背部平直;把杠铃拉到肚脐位置,肩胛往后夹;膝盖微屈,别用腰甩。"],
 straight_pulldown:["straightPd","手臂几乎伸直,用背阔肌把绳索/杆往下压到大腿前侧;身体略前倾保持不动。"],
 v_pulldown:["pulldown","窄握 V 把,拉到上胸,手肘贴近身体往下拉;顶端让背部充分伸展。"],
 close_pulldown:["pulldown","窄握距,拉到上胸;重点感受背阔肌下部收缩,别用手臂硬拉。"],
 reverse_row:["seatedRow","反握(掌心朝上),手肘贴紧身体往后拉;更多练到背阔肌下部和二头。"],
 bent_raise:["bbRow","俯身背部平直,把重量往胸口方向拉起,手肘向外;感受上背部和后肩发力。"],
 bicep_curl:["curl","大臂贴住身体不动,只动小臂;弯举到顶端挤压二头,下放慢一点,不要甩。"],
 hammer_curl:["curl","掌心相对(像握锤子),大臂贴身;同时练到二头和前臂。"],
 preacher_curl:["preacher","大臂完全贴在斜板上;下放到手臂接近伸直,底部别弹;顶端挤压二头。"],
 tricep_pushdown:["pushdown","大臂贴住身体两侧不动,只动小臂往下压到伸直;回程到小臂约水平即可。"],
 tricep_ext:["ohExt","大臂指向上方并尽量不动;小臂往头后放下,再伸直推起;手肘别向外打开太多。"],
 overhead_ext:["ohExt","双手握一只哑铃举过头顶;大臂贴近耳朵不动,小臂往头后放下再伸直。"],
 dips:["dips","身体微前倾练胸、直立练三头;下放到大臂约与地面平行,再撑起;肩膀别耸到耳朵。"],
 hip_thrust:["hipThrust","上背靠在凳边,杠铃放髋部;脚跟发力把髋顶起到身体成一条直线;顶端夹紧臀部停 1 秒,下巴微收。"],
 rdl:["rdl","膝盖微屈固定;臀部往后推,杠铃贴着大腿下滑到小腿中段;背部始终平直,感受大腿后侧拉伸,再用臀部把髋推回来。"],
 bulgarian:["bulgarian","后脚脚背放在凳上,前脚离凳子一大步;身体垂直往下蹲,前膝对准脚尖;用前腿脚跟发力站起。"],
 squat:["squat","双脚与肩同宽,脚尖略外八;臀部往后往下坐,膝盖对准脚尖;蹲到大腿约水平,用脚跟发力站起,背部保持挺直。"],
 smith_squat:["smith","脚可以略往前放;臀部往下坐,膝盖对准脚尖;杠铃沿轨道垂直上下。"],
 hack_squat:["hack","背和臀部贴紧靠垫;蹲到大腿约水平再推起;膝盖不要内扣。"],
 deadlift:["deadlift","杠铃贴近小腿,背部平直;腿和髋同时发力把杠铃拉起,杠铃贴着腿走;顶端站直不要后仰。"],
 lunge:["lunge","向前跨一步,两膝都弯到约 90°;前膝不超过脚尖太多,后膝接近地面;前脚脚跟发力站起。"],
 leg_press:["legPress","脚放在踏板中间,与肩同宽;下放到膝盖约 90°,臀部不要离开座垫;推起时膝盖不要完全锁死。"],
 leg_ext:["legExt","背靠紧,用股四头把小腿踢到伸直;顶端停一下挤压,下放慢一点。"],
 leg_curl:["legCurl","髋部贴紧垫子不要翘起;用大腿后侧把小腿往臀部方向勾;下放控制速度。"],
 hip_abd:["hipAbd","背靠紧,用臀部外侧把双腿向外推开;外展到底停一下,回来别让重量砸下。"],
 hip_add:["hipAdd","用大腿内侧把双腿向中间夹拢;夹紧停一下,打开时控制速度。"],
 glute_bridge:["bridge","仰卧屈膝,脚跟靠近臀部;脚跟发力把髋顶起到肩膝成一线,顶端夹紧臀部。"],
 glute_kick:["kickback","上身保持稳定,核心收紧;用臀部把腿往后上方蹬,别塌腰借力。"],
 rotary_hip:["kickback","骨盆保持稳定,只让腿在髋关节处转动;用臀部发力推动,回程控制。"],
 cable_kickback:["cableKick","脚踝绑带固定;身体微前倾扶稳,用臀部把腿往后蹬;顶端夹紧臀部。"],
 calf_raise:["calfRaise","前脚掌踩稳,脚跟尽量抬高,顶端停一下;下放到脚跟略低于前脚掌,充分拉伸小腿。"],
 seated_calf:["seatedCalf","膝盖压在垫子下,用小腿把脚跟抬起;动作幅度做满,顶端停一下。"],
 plank:["plank","手肘在肩膀正下方;身体从头到脚一条直线,收紧腹部和臀部;别塌腰、别憋气。"],
 side_plank:["sidePlank","手肘在肩膀正下方,身体侧向成一条直线;髋部往上顶,不要往下掉。"],
 ab_crunch:["abMachine","用腹部把上身往下卷,不要用手拉;卷到底停一下挤压腹部,回程控制。"],
 cable_crunch:["cableCrunch","跪姿,绳索握在头两侧;用腹部把上身往下卷,髋部保持不动。"],
 leg_raise:["legRaise","悬挂时先收紧核心,身体不要摆;用腹部把腿抬到水平或更高,下放慢一点。"],
 russian_twist:["twist","坐姿上身后倾约 45°,背部挺直;用腹部带动上身左右转,手跟着身体走。"],
 torso_rot:["torsoRot","髋部固定,用腹斜肌带动上身转动;动作慢,别借惯性。"],
 ab_wheel:["abWheel","跪姿,收紧腹部和臀部;慢慢把轮子往前推,腰不要塌;能控制的最远处再拉回来。"],
 dead_bug:["deadBug","仰卧,腰贴紧地面;对侧手和脚同时慢慢伸远,再收回;全程腰不离地。"],
 str_quad:["sQuad","单脚站稳,一手抓住同侧脚踝把脚跟拉向臀部;两膝靠拢,骨盆微微前推。"],
 str_ham:["sHam","坐姿双腿伸直,背部挺直从髋部往前折;手往脚尖方向够,感受大腿后侧拉伸。"],
 str_hipflex:["sHipflex","弓步跪姿,后膝着地;骨盆往前推、臀部收紧,感受后腿髋部前侧拉伸。"],
 str_pigeon:["sPigeon","前腿弯曲横在身前,后腿往后伸直;髋部往下沉,上身可以往前趴。"],
 str_fig4:["sFig4","仰卧,一只脚踝搭在另一侧膝盖上;抱住下方的大腿往胸口拉,感受臀部拉伸。"],
 str_butterfly:["sButterfly","坐姿脚掌相对,脚跟靠近身体;背挺直,手肘轻压膝盖往下。"],
 str_calf:["sCalf","双手扶墙,后腿伸直、脚跟踩地;身体往前倾,感受小腿拉伸。"],
 str_catcow:["sCatCow","四足跪姿;吸气塌腰抬头(牛式),呼气拱背低头(猫式),配合呼吸慢慢做。"],
 str_child:["sChild","跪坐在脚跟上,上身往前趴,手臂往前伸远;放松背部和肩膀。"],
 str_cobra:["sCobra","俯卧,手掌在肩膀下方;慢慢撑起上身,骨盆贴地,感受腹部前侧拉伸。"],
 str_dog:["sDog","手脚撑地,臀部往上顶成倒 V;脚跟往地面踩,背部伸展。"],
 str_twist:["sTwist","仰卧,双膝并拢倒向一侧,手臂往两侧打开;肩膀尽量贴地。"],
 str_chest:["sChest","前臂贴在门框上,大臂与肩同高;身体慢慢往前转/往前走,感受胸部拉伸。"],
 str_shoulder:["sShoulder","一只手臂横过胸前,另一只手扣住手肘往身体方向拉;肩膀别耸起。"],
 str_tricep:["sTricep","一只手举过头顶并弯曲,手放到背后;另一只手轻压手肘往下。"],
 str_neck:["sNeck","坐直,一只手轻轻把头往一侧拉;另一侧肩膀往下沉。"],
 str_wgs:["sWgs","大弓步,同侧手撑地;另一只手往天花板方向转开、伸直,眼睛看手。"],
 treadmill:["tread","身体微前倾,自然摆臂;坡度走时别扶扶手,让腿和臀部发力。"],
 stairmaster:["stair","整个脚掌踩在台阶上,上身挺直;尽量不要扶扶手借力。"],
 elliptical:["ellip","脚跟别离开踏板,手脚配合推拉;保持上身挺直。"],
 spin_bike:["bike","座椅高度:脚踩到最低点时膝盖微屈;踩踏要圆滑,用脚跟和前脚掌一起发力。"],
 rower:["rower","顺序:腿蹬 → 身体后仰 → 手拉;回程反过来:手 → 身体 → 腿。"],
 outdoor_run:["run","步幅自然,落地在身体下方;摆臂前后摆,肩膀放松。"],
 hike:["walk","上坡身体微前倾,小步走;下坡膝盖微屈缓冲。"],
 swim:["swim","身体保持水平,配合呼吸;手臂交替划水,腿部小幅快速打腿。"],
 jump_rope:["rope","用手腕转绳,手肘贴近身体;前脚掌落地,跳得低一点、轻一点。"]};
function exDemo(ex){const d=EX_DEMO[ex.id];if(d)return{k:d[0],tip:d[1]};
  const n=ex.name||"",b=ex.base||ex.part;const P=[[/卧推/,"bench"],[/推胸/,"chestPress"],[/夹胸|飞鸟/,"fly"],[/推举|肩推/,"shoulderPress"],[/侧平举/,"latRaise"],[/前平举/,"frontRaise"],[/下拉/,"pulldown"],[/引体/,"pullUp"],[/划船/,"seatedRow"],[/弯举/,"curl"],[/下压/,"pushdown"],[/臂屈伸/,"ohExt"],[/臀推/,"hipThrust"],[/臀桥/,"bridge"],[/硬拉/,"rdl"],[/深蹲/,"squat"],[/箭步|弓步/,"lunge"],[/腿举|蹬腿/,"legPress"],[/提踵/,"calfRaise"],[/卷腹/,"crunch"],[/平板/,"plank"],[/后踢/,"kickback"],[/外展/,"hipAbd"],[/内收/,"hipAdd"]];
  for(const[r,k]of P)if(r.test(n))return{k,tip:""};
  if(ex.kind==="cardio")return{k:"walk",tip:""};return null}

const EX_EN={"chest_press":"seated chest press machine","pec_fly":"pec deck fly","incline_press":"incline bench press","bench_press":"barbell bench press","db_press":"dumbbell bench press","cable_cross":"cable crossover","push_up":"push up","shoulder_press":"machine shoulder press","db_shoulder_press":"dumbbell shoulder press","lateral_raise":"lateral raise","front_raise":"front raise","rear_fly":"reverse pec deck rear delt fly","face_pull":"cable face pull","lat_pulldown":"lat pulldown","seated_row":"seated cable row","pull_up":"pull up","assisted_pullup":"assisted pull up machine","db_row":"single arm dumbbell row","bb_row":"barbell bent over row","straight_pulldown":"straight arm pulldown","v_pulldown":"v bar lat pulldown","close_pulldown":"close grip lat pulldown","reverse_row":"reverse grip row","bent_raise":"bent over upright row","bicep_curl":"bicep curl","hammer_curl":"hammer curl","preacher_curl":"preacher curl","tricep_pushdown":"tricep rope pushdown","tricep_ext":"tricep extension","overhead_ext":"overhead dumbbell tricep extension","dips":"parallel bar dips","hip_thrust":"barbell hip thrust","rdl":"romanian deadlift","bulgarian":"bulgarian split squat","squat":"barbell back squat","smith_squat":"smith machine squat","hack_squat":"hack squat","deadlift":"deadlift","lunge":"dumbbell lunge","leg_press":"leg press","leg_ext":"leg extension","leg_curl":"leg curl","hip_abd":"hip abduction machine","hip_add":"hip adduction machine","glute_bridge":"glute bridge","glute_kick":"glute kickback machine","rotary_hip":"rotary hip machine","cable_kickback":"cable glute kickback","calf_raise":"standing calf raise","seated_calf":"seated calf raise","single_leg_ext":"single leg extension","plank":"forearm plank","side_plank":"side plank","ab_crunch":"ab crunch machine","cable_crunch":"cable crunch","leg_raise":"hanging leg raise","russian_twist":"russian twist","torso_rot":"torso rotation machine","ab_wheel":"ab wheel rollout","dead_bug":"dead bug exercise","str_quad":"standing quad stretch","str_ham":"seated hamstring stretch","str_hipflex":"kneeling hip flexor stretch","str_pigeon":"pigeon pose stretch","str_fig4":"figure 4 stretch","str_butterfly":"butterfly stretch","str_calf":"wall calf stretch","str_catcow":"cat cow stretch","str_child":"child's pose","str_cobra":"cobra stretch","str_dog":"downward dog","str_twist":"supine spinal twist","str_chest":"doorway chest stretch","str_shoulder":"cross body shoulder stretch","str_tricep":"overhead tricep stretch","str_neck":"neck side stretch","str_wgs":"world's greatest stretch","treadmill":"incline treadmill walking","stairmaster":"stairmaster","elliptical":"elliptical","spin_bike":"spin bike","rower":"rowing machine","outdoor_run":"running","hike":"hiking","swim":"freestyle swimming","jump_rope":"jump rope"};
function exDemoHtml(ex){const d=exDemo(ex);const q=encodeURIComponent((EX_EN[ex.id]||ex.en||ex.name||"")+" form tutorial");
  let h='<div class="demo-h">动作示范</div>';
  if(d&&AD[d.k])h+='<div class="demo-box"><svg viewBox="0 0 240 200" id="demoSvg" role="img" aria-label="'+esc(ex.name)+'动作示意动画">'+aFrame(AD[d.k],0)+'</svg></div>';
  else h+='<p class="mi-p">这个动作还没有示范动画。</p>';
  const tips=d&&d.tip?d.tip.split(/[;；]/).map(x=>x.trim()).filter(Boolean):[];
  if(tips.length)h+='<ul class="demo-tips">'+tips.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul>';
  h+='<a class="demo-link" href="https://www.youtube.com/results?search_query='+q+'" target="_blank" rel="noopener">▶ 在 YouTube 看教学视频</a>';
  return h}
function demoRun(ex){cancelAnimationFrame(S.demoRaf);const d=exDemo(ex);if(!d||!AD[d.k])return;const D=AD[d.k],t0=performance.now();
  const reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const step=now=>{const el=$("demoSvg");if(!el||$("mm").hidden)return;el.innerHTML=aFrame(D,reduce?(D.dur||2600)/2:now-t0);if(!reduce)S.demoRaf=requestAnimationFrame(step)};S.demoRaf=requestAnimationFrame(step)}
function renderMusc(){$("v-musc").innerHTML=muscHtml()}
/* 肌肉中心点(取左半边路径的外框中心) */
function muCenter(defs,k){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,ok=false;defs.forEach(([kk,d])=>{if(kk!==k)return;const n=d.match(/-?\d+(\.\d+)?/g).map(Number);for(let i=0;i+1<n.length;i+=2){x0=Math.min(x0,n[i]);x1=Math.max(x1,n[i]);y0=Math.min(y0,n[i+1]);y1=Math.max(y1,n[i+1]);ok=true}});return ok?[(x0+x1)/2,(y0+y1)/2]:null}
/* 正背面合在一张图里,左边标正面练到的动作、右边标背面,用线连到主要发力的肌肉 */
function muscLabeled(hit,lists){const L=lists.find(x=>Object.keys(x.byPart).length)||lists[0],cat=catalog(),en=(day(L.d)||{}).entries||{};
  const FX=118,BX=300,W=618,fk=new Set(MU_FRONT.map(d=>d[0])),bk=new Set(MU_BACK.map(d=>d[0]));
  const left=[],right=[];
  cat.forEach(ex=>{if(!en[ex.id])return;const pr=exMuscles2(ex)[0];if(!pr.length)return;
    const nf=pr.filter(k=>fk.has(k)).length,nb=pr.filter(k=>bk.has(k)).length,front=nf>=nb;
    const ts=pr.filter(k=>(front?fk:bk).has(k)).map(k=>{const c=muCenter(front?MU_FRONT:MU_BACK,k);return c?(front?[FX+c[0],c[1]]:[BX+200-c[0],c[1]]):null}).filter(Boolean);
    if(!ts.length)return;(front?left:right).push({n:ex.name,ts,y:ts.reduce((a,t)=>a+t[1],0)/ts.length})});
  const lay=arr=>{arr.sort((a,b)=>a.y-b.y);const gap=34;arr.forEach((o,i)=>{o.ly=Math.max(o.y,i?arr[i-1].ly+gap:16)});
    const over=arr.length?arr[arr.length-1].ly-412:0;if(over>0)arr.forEach(o=>o.ly-=over);for(let i=0;i<arr.length;i++)if(i&&arr[i].ly<arr[i-1].ly+gap)arr[i].ly=arr[i-1].ly+gap};
  lay(left);lay(right);
  const cut=t=>t.length>6?t.slice(0,5)+"…":t;
  let g="";const mk=(o,side)=>{const ax=side<0?FX-6:BX+206,tx=side<0?FX-12:BX+212,col=L.k?"var(--mu-y)":"var(--accent)";
    let s='<text class="ml-t" x="'+tx+'" y="'+(o.ly+5)+'" text-anchor="'+(side<0?"end":"start")+'">'+esc(cut(o.n))+'</text>';
    o.ts.forEach(t=>{s+='<polyline class="ml-l" points="'+ax+','+o.ly+' '+(ax+side*-14)+','+o.ly+' '+t[0].toFixed(1)+','+t[1].toFixed(1)+'"/><circle class="ml-d" cx="'+t[0].toFixed(1)+'" cy="'+t[1].toFixed(1)+'" r="4.5"/>'});return s};
  left.forEach(o=>g+=mk(o,-1));right.forEach(o=>g+=mk(o,1));
  return '<div class="musc-lab"><svg viewBox="0 0 '+W+' 445" role="img" aria-label="'+L.lab+'训练到的肌肉,标出了每个动作对应的肌肉">'
    +'<g transform="translate('+FX+',0)">'+muscFig(MU_FRONT,NT_FRONT,hit,false,1)+'</g><g transform="translate('+BX+',0)">'+muscFig(MU_BACK,NT_BACK,hit,true,1)+'</g>'
    +'<text class="ml-c" x="'+(FX+100)+'" y="440" text-anchor="middle">正面</text><text class="ml-c" x="'+(BX+100)+'" y="440" text-anchor="middle">背面</text>'+g+'</svg>'
    +((left.length||right.length)?'<p class="ml-n">'+L.lab+'练的动作 → 主要发力的肌肉</p>':'')+'</div>'}
function muscHtml(){const cat=catalog(),t=todayStr(),y=shift(t,-1),hit={},days=[[t,"今天",0],[y,"昨天",1]];
  const lists=days.map(([d,lab,k])=>{const en=(day(d)||{}).entries||{},byPart={};
    cat.forEach(ex=>{if(!en[ex.id])return;exMuscles(ex).forEach(m=>{if(hit[m]==null||k<hit[m])hit[m]=k});(byPart[ex.part]=byPart[ex.part]||[]).push(ex.name)});
    return {lab,k,d,byPart}});
  let h='<div class="musc-legend"><span><i class="k0"></i>今天</span><span><i class="k1"></i>昨天</span></div>'
   +muscLabeled(hit,lists)
   +'<div class="musc-days">'+lists.map(L=>{const ks=Object.keys(L.byPart);const dt=toDate(L.d);
     return '<div class="musc-day"><h3><i style="background:'+(L.k?'var(--mu-y)':'var(--mu-t)')+'"></i>'+L.lab+' · '+(dt.getMonth()+1)+'月'+dt.getDate()+'日</h3>'
      +(ks.length?'<ul>'+ks.map(p=>'<li><b>'+esc(p)+'</b><span>'+L.byPart[p].map(esc).join("、")+'</span></li>').join("")+'</ul>':'<div class="none">没有训练记录</div>')+'</div>'}).join("")+'</div>';
  return h}


/* ---------- 设置:动作库 ---------- */
const LIB=[
 ["上肢","胸",[["chest_press","坐姿推胸"],["pec_fly","蝴蝶机夹胸"],["incline_press","上斜推胸"],["bench_press","杠铃卧推"],["db_press","哑铃卧推"],["cable_cross","绳索夹胸"],["push_up","俯卧撑",{variants:["自重"]}]]],
 ["上肢","肩",[["shoulder_press","肩推"],["db_shoulder_press","哑铃推举"],["lateral_raise","侧平举",{variants:["机器","哑铃"]}],["front_raise","前平举"],["rear_fly","反向飞鸟"],["face_pull","面拉"]]],
 ["上肢","背",[["lat_pulldown","高位下拉"],["seated_row","坐姿划船"],["pull_up","引体向上"],["assisted_pullup","辅助引体向上"],["db_row","哑铃划船"],["bb_row","杠铃划船"],["straight_pulldown","直臂下压"],["v_pulldown","V把高位下拉"],["close_pulldown","窄距高位下拉"],["reverse_row","反手划船"],["bent_raise","俯身提拉"]]],
 ["上肢","手臂",[["bicep_curl","二头弯举",{variants:["杠铃","哑铃","机器"]}],["hammer_curl","锤式弯举"],["preacher_curl","牧师凳弯举"],["tricep_pushdown","绳索下压"],["tricep_ext","三头臂屈伸"],["overhead_ext","哑铃颈后臂屈伸"],["dips","双杠臂屈伸"]]],
 ["臀腿","臀腿",[["hip_thrust","臀推"],["rdl","罗马尼亚硬拉"],["bulgarian","保加利亚分腿蹲"],["squat","深蹲"],["smith_squat","史密斯深蹲"],["hack_squat","哈克深蹲"],["deadlift","硬拉"],["lunge","箭步蹲"],["leg_press","腿举机"],["leg_ext","坐姿屈伸"],["leg_curl","腿弯举"],["hip_abd","髋外展"],["hip_add","髋内收"],["glute_bridge","臀桥"],["glute_kick","后踢机"],["rotary_hip","旋转髋部机",{tip:"Rotary Hip · 后摆练臀"}],["cable_kickback","绳索后踢"],["calf_raise","提踵"],["seated_calf","坐姿提踵"]]],
 ["拉伸","拉伸",[["str_quad","站姿股四头肌拉伸",{kind:"time"}],["str_ham","坐姿体前屈",{kind:"time"}],["str_hipflex","弓步髋屈肌拉伸",{kind:"time"}],["str_pigeon","鸽子式",{kind:"time"}],["str_fig4","仰卧4字拉伸",{kind:"time"}],["str_butterfly","蝴蝶式",{kind:"time"}],["str_calf","靠墙小腿拉伸",{kind:"time"}],["str_catcow","猫牛式",{kind:"time"}],["str_child","婴儿式",{kind:"time"}],["str_cobra","眼镜蛇式",{kind:"time"}],["str_dog","下犬式",{kind:"time"}],["str_twist","仰卧脊柱扭转",{kind:"time"}],["str_chest","门框扩胸拉伸",{kind:"time"}],["str_shoulder","手臂交叉肩部拉伸",{kind:"time"}],["str_tricep","过头三头肌拉伸",{kind:"time"}],["str_neck","颈部侧拉",{kind:"time"}],["str_wgs","世界最伟大拉伸",{kind:"time"}]]],
 ["有氧","有氧",[["treadmill","跑步机",{kind:"cardio",fields:["t","spd","inc"]}],["stairmaster","爬楼机",{kind:"cardio",fields:["t","lvl","floors"]}],["elliptical","椭圆机",{kind:"cardio",fields:["t","res"]}],["spin_bike","动感单车",{kind:"cardio",fields:["t","res"]}],["rower","划船机",{kind:"cardio",fields:["t","distm"]}],["outdoor_run","户外跑步",{kind:"cardio",fields:["t","dist"]}],["hike","徒步",{kind:"cardio",fields:["t"]}],["swim","游泳",{kind:"cardio",fields:["t","distm"]}],["jump_rope","跳绳",{kind:"cardio",fields:["t","cnt"]}]]],
 ["核心","核心",[["plank","平板支撑",{kind:"time"}],["side_plank","侧平板",{kind:"time"}],["ab_crunch","卷腹机",{variants:["自重"]}],["cable_crunch","绳索卷腹"],["leg_raise","悬垂举腿"],["russian_twist","俄罗斯转体"],["torso_rot","躯干旋转"],["ab_wheel","健腹轮"],["dead_bug","死虫式",{variants:["自重"]}]]]
];
const LIB_ALL=[];LIB.forEach(([g,p,xs])=>xs.forEach(x=>{const base=(p==="臀腿")?(GLUTE_IDS.includes(x[0])?"臀":"腿"):p;LIB_ALL.push({x,base});BASE_BY_ID[x[0]]=base}));
function rebuildLib(){LIB.splice(0,LIB.length,...GROUPS.map(g=>[g.k,g.k,LIB_ALL.filter(o=>g.bases.includes(o.base)).map(o=>o.x)]))}
rebuildLib();applyGroups(DEF_GROUPS);
function libItems(){const out=[];LIB.forEach(([g,p,xs])=>xs.forEach(([id,name,extra])=>out.push(Object.assign({id,name,group:g,part:p},extra||{}))));return out}
