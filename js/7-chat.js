/* 训练日记 · chat.js — 一起练:加密聊天、好友邀请、群聊、一起练计划、长按安排训练日、受伤标记
   注意:所有 js 文件按编号顺序加载,共享同一个全局作用域(S、$、esc 等在 1-core.js 里定义)。 */
S.names={};
function cheerAgo(t){const m=Math.floor((Date.now()-t)/60000);if(m<1)return"刚刚";if(m<60)return m+" 分钟前";const h=Math.floor(m/60);if(h<24)return h+" 小时前";const d=new Date(t);return (d.getMonth()+1)+"月"+d.getDate()+"日"}
/* 聊天:私聊 + 群聊,端到端加密。
   每人一把 ECDH 密钥:私钥在自己的私有空间 data/users/<id>/ckey,公钥公开在 keys/<id>。
   私聊:消息写在发送者自己的 dm/<id>/m 下(to=对方),用两人的共享密钥加密。
   群聊:创建者在 gm/<id>/g/<gid> 放群信息,群密钥分别用"创建者↔每个成员"的共享密钥加密后存进去;
        群消息也写在发送者自己的 dm/<id>/m 下(g=群,gto=成员),用群密钥加密。第三个人读到的只有密文。
   会话 id:私聊 "u:<对方id>",群聊 "g:<创建者id>/<gid>"。 */
S.chatSeen={};S.pubs={};S.sent=[];S.recv={};S.recvG={};S.plain={};S.aes={};S.subs={};S.migrating={};S.chatWith=null;
S.groups={};S.gkeys={};S.gname={};S.npSel=[];
const EC={name:"ECDH",namedCurve:"P-256"};
const b64=u=>{let s="";new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function rid(){return b64(crypto.getRandomValues(new Uint8Array(12))).replace(/[^A-Za-z0-9]/g,"").slice(0,14)||String(Date.now())}
async function initChat(db){
  if(!(window.crypto&&crypto.subtle)){S.chatErr="这个浏览器不支持加密聊天。";return}
  /* 聊天私钥一旦换掉,以前的消息就再也解不开了。所以必须由云端确认「确实没有」才生成新的;连不上云端就等一会再试,绝不用本机缓存判断 */
  const ref=db.doc(S.base+"/ckey");let sn=null;
  for(let i=0;i<6&&!sn;i++){try{sn=await ref.get({source:"server"})}catch(e){await new Promise(r=>setTimeout(r,2000*(i+1)))}}
  if(!sn){S.chatErr="网络不好,聊天暂时连不上。请联网后重新打开 App。";if(S.tab==="cheer")renderCheer();return}
  let v=sn.exists?sn.data():null;
  if(!v||!v.priv||!v.pub){const kp=await crypto.subtle.generateKey(EC,true,["deriveKey"]);
    v={priv:await crypto.subtle.exportKey("jwk",kp.privateKey),pub:await crypto.subtle.exportKey("jwk",kp.publicKey)};await ref.set(v)}
  S.myPriv=await crypto.subtle.importKey("jwk",v.priv,EC,false,["deriveKey"]);S.myPub=v.pub;
  const kr=db.doc("keys/"+S.uid);let ks=null;try{ks=await kr.get({source:"server"})}catch(e){ks=await kr.get()}const kv=ks.exists?ks.data():null;
  if(!kv||stableStr(kv.pub)!==stableStr(v.pub)){const old=((kv&&kv.old)||[]).filter(x=>stableStr(x)!==stableStr(v.pub));if(kv&&kv.pub&&stableStr(kv.pub)!==stableStr(v.pub))old.push(kv.pub);
    await kr.set(old.length?{pub:v.pub,old:old.slice(-5)}:{pub:v.pub})}
  db.collection("dm/"+S.uid+"/m").limit(1000).onSnapshot(snap=>{S.sent=snap.docs.map(d=>Object.assign({id:d.id,from:S.uid},d.data()));chatChanged()},()=>{});
  subGroups(db,S.uid);
  db.collection("friends/"+S.uid+"/f").limit(500).onSnapshot(fs=>{S.friends=new Set(fs.docs.map(d=>d.id));fs.docs.forEach(d=>{watchKey(db,d.id);watchShare(db,d.id)});watchShare(db,S.uid);S.friendsReady=true;chatChanged();if(!$("np").hidden)renderNp()},()=>{S.friendsReady=true;chatChanged()});
  ensureInvite().then(()=>{if(S.tab==="cheer")renderCheer();if(!$("np").hidden)renderNp()});acceptInvite();
  S.chatReady=true;render();chatChanged();runMigrate()}
/* 兜底:手机切到后台再回来时,实时连接可能已经断了。回到前台、以及停在聊天页时每 20 秒,主动重新拉一次消息 */
let chatPulling=false;
async function chatPull(){const db=S.db;if(!db||!S.chatReady||chatPulling)return;chatPulling=true;
  try{const sp=await db.collection("dm/"+S.uid+"/m").limit(1000).get();S.sent=sp.docs.map(d=>Object.assign({id:d.id,from:S.uid},d.data()));
    const us=Object.keys(S.subs);
    await Promise.all(us.map(async u=>{const [a,b,g]=await Promise.all([db.collection("dm/"+u+"/m").where("to","==",S.uid).limit(1000).get(),db.collection("dm/"+u+"/m").where("gto","array-contains",S.uid).limit(1000).get(),db.collection("gm/"+u+"/g").where("members","array-contains",S.uid).limit(200).get()]);
      S.recv[u]=a.docs.map(x=>Object.assign({id:x.id,from:u},x.data()));S.recvG[u]=b.docs.map(x=>Object.assign({id:x.id,from:u},x.data()));g.docs.forEach(x=>{S.groups[u+"/"+x.id]=Object.assign({gk:u+"/"+x.id,creator:u},x.data())})}));
    loadGroupKeys();chatChanged()}catch(e){}finally{chatPulling=false}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")chatPull()});
addEventListener("focus",()=>chatPull());
setInterval(()=>{if(document.visibilityState==="visible"&&S.tab==="cheer")chatPull()},20000);
function subGroups(db,u){db.collection("gm/"+u+"/g").where("members","array-contains",S.uid).limit(200).onSnapshot(sp=>{
  sp.docs.forEach(x=>{S.groups[u+"/"+x.id]=Object.assign({gk:u+"/"+x.id,creator:u},x.data())});loadGroupKeys();chatChanged()},()=>{})}
async function aesFor(u){const p=u===S.uid?(S.myPub?{pub:S.myPub}:null):S.pubs[u];if(!p||!S.myPriv)return null;
  if(!S.aes[u])S.aes[u]=crypto.subtle.importKey("jwk",p.pub,EC,false,[]).then(pk=>crypto.subtle.deriveKey({name:"ECDH",public:pk},S.myPriv,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]));
  return S.aes[u]}
async function encWith(k,text){const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},k,typeof text==="string"?new TextEncoder().encode(text):text);return{iv:b64(iv),ct:b64(ct)}}
async function decWith(k,e){return crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(e.iv)},k,unb64(e.ct))}
async function enc(u,text){const k=await aesFor(u);if(!k)throw new Error("nokey");return encWith(k,text)}
S.aesOld={};S.gksrc={};S.gfail={};
/* 对方以前用过的公钥(换过密钥时留下的),用来解开换钥匙之前的消息 */
function aesOldFor(u){if(!S.myPriv||!S.pubs[u])return Promise.resolve([]);const olds=S.pubs[u].old||[];if(!olds.length)return Promise.resolve([]);
  if(!S.aesOld[u])S.aesOld[u]=Promise.all(olds.map(pb=>crypto.subtle.importKey("jwk",pb,EC,false,[]).then(pk=>crypto.subtle.deriveKey({name:"ECDH",public:pk},S.myPriv,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])).catch(()=>null))).then(a=>a.filter(Boolean));
  return S.aesOld[u]}
async function decAny(keys,e){for(const k of keys){try{return await decWith(k,e)}catch(_){}}throw new Error("nodec")}
/* 自己建的群:如果某个成员换过密钥、解不开群钥匙了,就用他现在的公钥重新给他一份,他就能看回全部群消息 */
S.healing={};
async function healGroups(){if(!S.db||!S.myPriv)return;for(const g of Object.values(S.groups)){if(g.creator!==S.uid||!g.keys||!g.keys[S.uid]||S.healing[g.gk])continue;
  S.healing[g.gk]=1;try{const self=await aesFor(S.uid);if(!self)continue;let raw;try{raw=await decWith(self,g.keys[S.uid])}catch(e){continue}
    const fix={};for(const u of (g.members||[])){if(u===S.uid)continue;const pk=await aesFor(u);if(!pk)continue;
      let ok=false;if(g.keys[u]){try{await decWith(pk,g.keys[u]);ok=true}catch(e){}}
      if(!ok)fix[u]=await encWith(pk,raw)}
    if(Object.keys(fix).length)await S.db.doc("gm/"+S.uid+"/g/"+g.gk.split("/")[1]).set({keys:fix},{merge:true})}
  catch(e){}finally{setTimeout(()=>{delete S.healing[g.gk]},30000)}}}
function loadGroupKeys(){setTimeout(healGroups,500);Object.values(S.groups).forEach(g=>{if(!g.keys||!g.keys[S.uid])return;
  const src=stableStr([g.keys[S.uid],(S.pubs[g.creator]||{}).k||(g.creator===S.uid?"me":""),((S.pubs[g.creator]||{}).old||[]).length]);if(S.gkeys[g.gk]&&S.gksrc[g.gk]===src)return;S.gksrc[g.gk]=src;
  S.gkeys[g.gk]=aesFor(g.creator).then(async pk=>{if(!pk){delete S.gkeys[g.gk];delete S.gksrc[g.gk];return null}
      try{return await decWith(pk,g.keys[S.uid])}catch(e){const olds=g.creator===S.uid?[]:await aesOldFor(g.creator);try{return await decAny(olds,g.keys[S.uid])}catch(_){S.gfail[g.gk]=true;setTimeout(chatChanged,0);return null}}})
    .then(raw=>raw&&crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,["encrypt","decrypt"]))
    .then(k=>{if(!k){if(!S.gfail[g.gk]){delete S.gkeys[g.gk];delete S.gksrc[g.gk]}return null}delete S.gfail[g.gk];if(g.nm)decWith(k,g.nm).then(b=>{S.gname[g.gk]=new TextDecoder().decode(b);render()},()=>{});setTimeout(chatChanged,0);return k})
    .catch(()=>null)})}
function keyForMsg(m){return m.g?(S.gkeys[m.g]||Promise.resolve(null)):aesFor(m.from===S.uid?m.to:m.from)}
function allMsgs(){const a=S.sent.slice();Object.keys(S.recv).forEach(u=>a.push(...S.recv[u]));Object.keys(S.recvG).forEach(u=>a.push(...S.recvG[u]));return a}
function decryptAll(){allMsgs().forEach(m=>{const key=m.from+"/"+m.id+"/"+m.iv;if(key in S.plain||!m.iv||!m.ct)return;if(m.g&&!S.gkeys[m.g])return;S.plain[key]=null;
    keyForMsg(m).then(k=>{if(!k){delete S.plain[key];return}return decWith(k,m).catch(async e=>{if(m.g)throw e;return decAny(await aesOldFor(m.from===S.uid?m.to:m.from),m)}).then(b=>{S.plain[key]=new TextDecoder().decode(b)})})
      .catch(()=>{S.plain[key]="(这条消息无法解密)"}).then(()=>{if(S.tab==="cheer")renderCheer();updDot();if(m.from===S.uid)syncPlans();trainSoon()})})}
function trainSoon(){clearTimeout(S.trT);S.trT=setTimeout(()=>{if(S.tab==="train"&&S.part)renderTrain()},300)}

/* ---------- 好友:只有互为好友才能看到对方、发起聊天 ----------
   邀请码存在 invites/<码>(只能按码读取,不能列出);好友关系存在 friends/<我>/f/<对方>。 */
S.friends=new Set();S.keyW={};S.myInv=null;
function watchKey(db,u){if(!db||!u||u===S.uid||S.keyW[u])return;S.keyW[u]=1;
  db.doc("keys/"+u).onSnapshot(d=>{const pub=d.exists?(d.data()||{}).pub:null;if(!pub)return;
    const k=stableStr(pub);if(!S.pubs[u]||S.pubs[u].k!==k){S.pubs[u]={k,pub};delete S.aes[u];delete S.aesOld[u]}S.pubs[u].old=(d.data()||{}).old||[];
    if(!S.subs[u]){S.subs[u]=1;
      db.collection("dm/"+u+"/m").where("to","==",S.uid).limit(1000).onSnapshot(sp=>{S.recv[u]=sp.docs.map(x=>Object.assign({id:x.id,from:u},x.data()));chatChanged()},()=>{});
      db.collection("dm/"+u+"/m").where("gto","array-contains",S.uid).limit(1000).onSnapshot(sp=>{S.recvG[u]=sp.docs.map(x=>Object.assign({id:x.id,from:u},x.data()));chatChanged()},()=>{});
      subGroups(db,u)}
    loadGroupKeys();chatChanged();runMigrate()},()=>{})}
async function ensureInvite(){const db=S.db;if(!db||!S.uid)return null;if(S.myInv)return S.myInv;
  try{const sn=await db.doc(S.base+"/invite").get();if(sn.exists&&(sn.data()||{}).code){S.myInv=sn.data().code;return S.myInv}
    const A="ABCDEFGHJKMNPQRSTUVWXYZ23456789",fu=window.FB&&FB.user&&FB.user(),nm=(fu&&fu.displayName)||"";
    for(let t=0;t<6;t++){let c="";crypto.getRandomValues(new Uint8Array(6)).forEach(x=>c+=A[x%A.length]);
      try{await db.doc("invites/"+c).set({uid:S.uid,name:nm,t:Date.now()});await db.doc(S.base+"/invite").set({code:c});S.myInv=c;return c}catch(e){}}}
  catch(e){}return null}
function invLink(){return S.myInv?location.origin+location.pathname+"?i="+S.myInv:""}
function inviteHtml(){const c=S.myInv;
  return '<div class="inv"><div class="inv-t">👋 邀请好友一起练</div><p class="inv-p">把邀请链接发给朋友,对方打开并登录后你们就自动成为好友。只有好友之间才能互相看到、发起聊天。</p>'
    +(c?'<div class="inv-code">我的好友码 <b>'+esc(c)+'</b></div><div class="inv-btns"><button class="primary" data-act="invShare">分享邀请链接</button><button class="ghost" data-act="invCopy">复制链接</button></div>'
       :'<div class="inv-p">'+(S.db?'正在生成邀请链接…':'连上云端后才能邀请好友。')+'</div>')
    +'<div class="inv-add"><input id="invIn" maxlength="8" placeholder="或输入朋友的好友码" autocapitalize="characters" autocomplete="off"><button class="ghost" data-act="invAdd">添加</button></div><div class="sync" id="invMsg" style="white-space:normal;margin-top:6px"></div></div>'}
function invSay(t){const m=$("invMsg");if(m)m.textContent=t}
async function invCopy(){const u=invLink();if(!u)return;try{await navigator.clipboard.writeText(u);invSay("已复制邀请链接,发给朋友吧。")}catch(e){invSay(u)}}
async function invShare(){const u=invLink();if(!u)return;
  if(navigator.share){try{await navigator.share({title:"训练日记",text:"来训练日记和我一起练吧!打开链接用 Google 登录,我们就是好友了。",url:u});return}catch(e){if(e&&e.name==="AbortError")return}}
  invCopy()}
async function addFriendByCode(code){code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(code.length<4){invSay("好友码不对,请检查一下。");return null}
  if(!S.db||!S.uid){invSay("连上云端后再试。");return null}
  try{const sn=await S.db.doc("invites/"+code).get();if(!sn.exists){invSay("没找到这个好友码。");return null}
    const v=sn.data()||{};if(v.uid===S.uid){invSay("这是你自己的好友码哦。");return null}
    const now=Date.now();await S.db.doc("friends/"+S.uid+"/f/"+v.uid).set({t:now,code});await S.db.doc("friends/"+v.uid+"/f/"+S.uid).set({t:now,code});
    if(v.name&&!S.names[v.uid])S.names[v.uid]=v.name;invSay("已和 "+(v.name||"对方")+" 成为好友 🎉");return v}
  catch(e){invSay("添加失败,请稍后再试。");return null}}
async function invAdd(){const i=$("invIn");const v=await addFriendByCode(i?i.value:"");if(v&&i)i.value=""}
async function acceptInvite(){let c=null;try{c=new URLSearchParams(location.search).get("i")||sessionStorage.getItem("tl_inv")}catch(e){}
  if(!c)return;try{sessionStorage.removeItem("tl_inv")}catch(e){}try{history.replaceState(null,"",location.pathname)}catch(e){}
  const v=await addFriendByCode(c);if(v)tlToast("已和 "+(v.name||"对方")+" 成为好友,去「一起练」打个招呼吧 👋")}
function tlToast(t){const o=document.createElement("div");o.className="tl-toast";o.textContent=t;document.body.appendChild(o);setTimeout(()=>o.classList.add("out"),3200);setTimeout(()=>o.remove(),3800)}
function chatChanged(){try{if(S.db)Object.values(S.groups||{}).forEach(g=>(g.members||[]).forEach(u=>watchKey(S.db,u)))}catch(e){}decryptAll();syncPlans();if(S.tab==="cheer"){renderCheer();markSeen()}updDot();trainSoon()}
/* 旧的打气留言(只有两个人),作为这两个人之间的私聊 */
function legacyPartner(){const us=[...new Set((S.cheers||[]).map(m=>m.uid))];const o=us.filter(u=>u&&u!==S.uid);if(o.length===1)return o[0];if(o.length>1)return null;
  for(const u of Object.keys(S.recv))if(S.recv[u].some(m=>m.legacy))return u;const m=S.sent.find(m=>m.legacy);return m?m.to:null}
function runMigrate(){if(!S.db||!S.myPriv||!S.cheers)return;const lp=legacyPartner();if(!lp||!S.pubs[lp])return;
  S.cheers.filter(m=>m.uid===S.uid&&!S.migrating[m.id]).forEach(m=>{S.migrating[m.id]=1;
    enc(lp,m.text||"").then(e=>S.db.doc("dm/"+S.uid+"/m/"+m.id).set({to:lp,iv:e.iv,ct:e.ct,t:m.t||Date.now(),legacy:1})).then(()=>S.db.doc("cheers/"+m.id).delete()).catch(()=>{delete S.migrating[m.id]})})}
/* 会话 */
const isG=c=>c&&c.slice(0,2)==="g:";
const GNAME_TAG='{"k":"gname"';
function parseGName(t){if(typeof t!=="string"||t.indexOf(GNAME_TAG)!==0)return null;try{const v=JSON.parse(t);return v&&typeof v.n==="string"?v:null}catch(e){return null}}
function grpRenamed(c){let n=null,t=0;try{thread(c).forEach(m=>{const v=parseGName(m.text);if(v&&(m.t||0)>=t){n=v.n;t=m.t||0}})}catch(e){}const L=(S.gnLocal||{})[c];if(L&&L.t>t)n=L.n;return n}
function gRenOpen(){const c=S.chatWith;if(!c||!isG(c))return;$("gnInput").value=convName(c);$("gnErr").textContent="";$("gn").hidden=false;setTimeout(()=>{const i=$("gnInput");i.focus();i.select()},50)}
async function gRenSave(){const c=S.chatWith,v=($("gnInput").value||"").trim();if(!c||!isG(c))return;if(!v){$("gnErr").textContent="群名不能为空。";return}
  if(v===convName(c)){$("gn").hidden=true;return}
  if(!S.db){$("gnErr").textContent="没连上云端,改不了。";return}
  try{const doc=await chatDoc(c,JSON.stringify({k:"gname",n:v.slice(0,20)}));await S.db.collection("dm/"+S.uid+"/m").add(doc);S.gnLocal=S.gnLocal||{};S.gnLocal[c]={n:v.slice(0,20),t:doc.t||Date.now()};$("gn").hidden=true;render();box_scroll()}
  catch(e){$("gnErr").textContent="修改失败,请稍后再试。"}}
function convName(c){if(!c)return"聊天";if(!isG(c))return S.names[c.slice(2)]||"某人";const gk=c.slice(2),g=S.groups[gk];
  return grpRenamed(c)||S.gname[gk]||(g?(g.members||[]).filter(u=>u!==S.uid).map(u=>S.names[u]||"某人").join("、"):"群聊")}
function thread(c){const out=[],seen=new Set();const push=(m,text)=>{const k=m.from+"/"+m.id;if(seen.has(k))return;seen.add(k);out.push({id:m.id,from:m.from,t:m.t||0,text,dm:!m.old})};
  const txt=m=>{const t=S.plain[m.from+"/"+m.id+"/"+m.iv];if(t!=null||!m.g||!S.gfail[m.g])return t;const cr=(S.groups[m.g]||{}).creator;
    return cr===S.uid?"🔒 解不开:你的聊天钥匙换过,这个群以前的消息找不回来了":"🔒 暂时解不开 · 等群主「"+(S.names[cr]||"建群的人")+"」打开一次新版 App 就会自动恢复"};
  if(isG(c)){const gk=c.slice(2);allMsgs().filter(m=>m.g===gk).forEach(m=>push(m,txt(m)))}
  else{const u=c.slice(2);S.sent.filter(m=>m.to===u&&!m.g).forEach(m=>push(m,txt(m)));(S.recv[u]||[]).forEach(m=>push(m,txt(m)));
    if(u===legacyPartner()&&(S.cheers||[]).every(m=>m.uid===u||m.uid===S.uid))(S.cheers||[]).forEach(m=>push({id:m.id,from:m.uid,t:m.t,old:1},m.text||""))}
  return out.sort((a,b)=>a.t-b.t)}
function convs(){const s=new Set();S.sent.forEach(m=>{if(m.to&&!m.g)s.add("u:"+m.to)});Object.keys(S.recv).forEach(u=>{if(S.recv[u].length)s.add("u:"+u)});
  const lp=legacyPartner();if(lp&&(S.cheers||[]).length)s.add("u:"+lp);Object.keys(S.groups).forEach(gk=>s.add("g:"+gk));s.delete("u:"+S.uid);return[...s]}
function seenOf(c){const k=isG(c)?c:c.slice(2);return S.chatSeen[k]||S.seen||0}
function unreadOf(c){return thread(c).some(m=>m.from!==S.uid&&m.t>seenOf(c))}
function markSeen(){if(!S.db||!S.seenReady||!S.chatWith)return;const c=S.chatWith,k=isG(c)?c:c.slice(2);const mx=Math.max(0,...thread(c).filter(m=>m.from!==S.uid).map(m=>m.t));
  if(mx>seenOf(c)){S.chatSeen[k]=mx;S.db.doc(S.base+"/prefs").set({cheerSeen:S.seen||0,chatSeen:Object.assign({},S.chatSeen)}).catch(()=>{})}updDot()}
function updDot(){const b=document.querySelector('.tabs [data-tab="cheer"]');if(!b)return;
  const on=!!S.seenReady&&S.tab!=="cheer"&&convs().some(unreadOf);b.classList.toggle("unread",on);b.setAttribute("aria-label",on?"一起练(有新消息)":"一起练")}
function needNames(ids){const need=ids.filter(u=>u&&u!==S.uid&&!(u in S.names));
  if(need.length&&S.usr){need.forEach(u=>S.names[u]="");S.usr.profiles(need).then(ps=>{need.forEach(u=>{S.names[u]=(ps&&ps[u]&&ps[u].name)||""});render();if(!$("np").hidden)renderNp()},()=>{})}}
function dayLbl(d){const dk=d.toDateString(),td=new Date().toDateString(),yd=new Date(Date.now()-864e5).toDateString();return dk===td?"今天":dk===yd?"昨天":(d.getMonth()+1)+"月"+d.getDate()+"日"}
function avHtml(c,cls){const g=isG(c);const nm=convName(c);return '<span class="ch-av'+(g?' grp':'')+(cls?' '+cls:'')+'" aria-hidden="true">'+(g?'群':esc((nm||"某").slice(0,1)))+'</span>'}
function renderCheer(){const q=$("cheerQuick");if(!q.childElementCount)q.innerHTML=QUICK.map(x=>'<button class="chip lib" data-act="cheerQuick" data-v="'+esc(x)+'">'+esc(x)+'</button>').join("");
  const box=$("cheerList"),sec=$("v-cheer");sec.classList.toggle("chlist",!S.chatWith);if(!S.chatWith)$("chatPin").hidden=true;
  if(!S.db){box.innerHTML='<div class="empty">连上云端后才能聊天。</div>';return}
  if(S.chatErr){box.innerHTML='<div class="empty">'+esc(S.chatErr)+'</div>';return}
  const cs=convs();const ids=new Set(Object.keys(S.pubs));cs.forEach(c=>{if(!isG(c))ids.add(c.slice(2))});Object.values(S.groups).forEach(g=>(g.members||[]).forEach(u=>ids.add(u)));needNames([...ids]);
  if(!S.chatWith){box.dataset.n="";
    if(!cs.length){box.innerHTML='<div class="empty">'+(S.chatReady?(S.friends.size?'还没有聊天。<br>点右上角「＋」选好友发起私聊或群聊。':'还没有好友。'):'正在连接…')+'</div>'+(S.chatReady?inviteHtml():'');return}
    const rows=cs.map(c=>{const th=thread(c),last=th[th.length-1];return{c,last,t:last?last.t:((S.groups[c.slice(2)]||{}).t||0)}}).sort((a,b)=>b.t-a.t);
    // 一级页面也放一份「今日一起练」进度:今天每个人最新发起的一起练
    const allM=[];cs.forEach(c=>thread(c).forEach(m=>allM.push(m)));allM.sort((a,b)=>a.t-b.t);
    const lat={};allM.forEach(m=>{const p=parsePlan(m.text);if(isTodayPlan(p))lat[m.from]=p});
    let top="";if(Object.keys(lat).length){const others=Object.keys(lat).filter(u=>u!==S.uid).sort((a,b)=>(S.names[a]||"").localeCompare(S.names[b]||""));
      top='<div class="cl-pin"><div class="cl-pin-h"><span>🏋️ 今日一起练</span><small>实时进度</small></div><div class="cpin">'+stripsHtml(others.concat([S.uid]),lat,togetherSet(allM),others.length?"u:"+others[0]:"")+'</div></div>'}
    box.innerHTML=top+'<div class="cl-sec">💬 聊天</div>'+rows.map(r=>{const nm=convName(r.c),l=r.last,d=l?new Date(l.t):null,g=isG(r.c);
      const tm=d?(d.toDateString()===new Date().toDateString()?pad(d.getHours())+":"+pad(d.getMinutes()):dayLbl(d)):"";
      const who=l?(l.from===S.uid?"我:":(g?(S.names[l.from]||"某人")+":":"")):"";
      const pv=l?(who+(l.text==null?"…":plainOf(l.text))):(g?"群聊已创建,说点什么吧":"打个招呼吧");
      return '<button class="cl-row" data-act="chatOpen" data-c="'+esc(r.c)+'">'+avHtml(r.c)+'<span class="cl-mid"><span class="cl-top"><span class="cl-nm">'+esc(nm)+(g?'<small class="cl-cnt">('+((S.groups[r.c.slice(2)]||{}).members||[]).length+')</small>':'')+'</span><span class="cl-tm">'+tm+'</span></span><span class="cl-pv">'+esc(pv.replace(/\n/g," "))+'</span></span>'+(unreadOf(r.c)?'<span class="cl-dot" aria-label="有新消息"></span>':'')+'</button>'}).join("")
      +'<button class="cl-inv" data-act="chatNew">＋ 邀请好友 / 发起聊天</button><div class="cl-lock">🔒 聊天已加密,只有对话里的人能看到</div>';return}
  const c=S.chatWith,g=isG(c),asc=thread(c),tog=togetherSet(threadMsgsAll());renderPin(c,asc,tog);
  const ok=g?!!S.gkeys[c.slice(2)]:!!S.pubs[c.slice(2)];
  $("cheerText").disabled=!ok;$("cheerSend").disabled=!ok;
  $("cheerText").placeholder=ok?"发消息…":(g?"正在载入群…":"等对方打开新版后就能发消息");
  const gm=g?((S.groups[c.slice(2)]||{}).members||[]):[];
  let h='<div class="cl-lock">🔒 '+(g?'只有群里的 '+gm.length+' 个人能看到这里的消息<br><span class="cl-mem">'+gm.map(u=>u===S.uid?"我":esc(S.names[u]||"某人")).join("、")+'</span>':'只有你和'+esc(convName(c))+'能看到这里的消息')+'</div>',lastDay="",prev=null;
  asc.forEach(m=>{const mine=m.from===S.uid,d=new Date(m.t),dk=d.toDateString(),snm=S.names[m.from]||"某人";
    if(dk!==lastDay){lastDay=dk;prev=null;h+='<div class="ch-day"><span>'+dayLbl(d)+'</span></div>'}
    const gnm=parseGName(m.text);if(gnm){prev=null;h+='<div class="ch-sys"><span>✏️ '+(mine?'你':esc(snm))+'把群名改成了「'+esc(gnm.n)+'」</span></div>';return}
    const pp=parsePlan(m.text);
    if(pp){prev=null;const td=isTodayPlan(pp);h+='<div class="ch-sys">'+(td?'<button data-act="pinShow" data-u="'+esc(m.from)+'">':'<span>')+'🏋️ '+(mine?'你':esc(snm))+'发起了一起练'+(td?' · <u>点顶部查看动作进度</u>':' · '+esc(pp.d||""))+(td?'</button>':'</span>')+(mine&&m.dm?'<button class="ch-del" data-act="cheerDel" data-id="'+esc(m.id)+'">撤回</button>':'')+'</div>';return}
    const cont=prev===m.from;prev=m.from;const tm=pad(d.getHours())+":"+pad(d.getMinutes());
    h+='<div class="ch-row2'+(mine?' me':'')+(cont?' cont':'')+'">'+(mine?'':'<span class="ch-av" aria-hidden="true">'+esc(snm.slice(0,1))+'</span>')
      +'<div class="ch-col">'+(g&&!mine&&!cont?'<span class="ch-nm">'+esc(snm)+'</span>':'')+bubHtml(m.text,tog)
      +'<div class="ch-meta"><span>'+tm+'</span>'+(mine&&m.dm?'<button class="ch-del" data-act="cheerDel" data-id="'+esc(m.id)+'">删除</button>':'')+'</div></div></div>'});
  if(!asc.length)h+='<div class="empty">还没有消息,打个招呼吧!</div>';
  const nearBottom=innerHeight+scrollY>=document.body.scrollHeight-160||!box.dataset.n;
  box.innerHTML=h;
  if(asc.length!==+box.dataset.n&&nearBottom)box_scroll();box.dataset.n=asc.length||"0"}
function box_scroll(){requestAnimationFrame(()=>window.scrollTo(0,document.body.scrollHeight))}
/* 发送时不让输入框失去焦点,键盘保持打开 */
document.addEventListener("mousedown",ev=>{if(ev.target.closest("#cheerSend"))ev.preventDefault()});
async function chatDoc(c,txt){if(isG(c)){const gk=c.slice(2),g=S.groups[gk],k=await S.gkeys[gk];if(!k||!g)throw new Error("nokey");const e=await encWith(k,txt);return{g:gk,gto:(g.members||[]).filter(u=>u!==S.uid),iv:e.iv,ct:e.ct,t:Date.now()}}
  const u=c.slice(2),e=await enc(u,txt);return{to:u,iv:e.iv,ct:e.ct,t:Date.now()}}
async function cheerSend(){const ta=$("cheerText"),txt=ta.value.trim(),c=S.chatWith;$("cheerErr").textContent="";ta.focus();if(!txt||!c)return;
  if(!S.db){$("cheerErr").textContent="没连上云端,发送不了。";return}
  const btn=$("cheerSend");btn.disabled=true;
  try{const doc=await chatDoc(c,txt.slice(0,300));
    ta.value="";ta.style.height="auto";ta.focus();await S.db.collection("dm/"+S.uid+"/m").add(doc);box_scroll()}
  catch(e){if(!ta.value)ta.value=txt;$("cheerErr").textContent=e&&e.message==="nokey"?"对方还没打开新版,暂时发不了。":"发送失败。如果你只有查看权限,需要请分享者把你设为可编辑后再试。"}
  btn.disabled=false;if(document.activeElement!==ta)ta.focus()}
/* 在聊天里发送「今天要练的动作」:点选动作 → 发出一张训练卡片 */
function todayKinds(){const date=todayStr(),cat=catalog().filter(e=>!e.hidden),dates=allDates().filter(x=>x<=date).slice().reverse(),out=[];
  HG.forEach(g=>{const xs=cat.filter(e=>groupOfBase(baseOf(e))===g.k);if(!xs.length)return;const n=xs.every(e=>e.kind==="cardio"||baseOf(e)==="拉伸")?1:xs.length;
    const cOn=dt=>{const en=(day(dt)||{}).entries||{};return Math.min(n,xs.filter(e=>en[e.id]).length)};
    const need=partNeed(g.k,xs,n),today=cOn(date);let fp=null;for(const dt of dates){if(dt>=date)continue;if(cOn(dt)>=need){fp=dt;break}}
    const N=restDays(g.k),rg=fp?gap(fp,date):null;out.push({g,xs,kind:today>=need?"done":(!today&&rg!=null&&rg<N)?"rest":"todo"})});return out}
const PLAN_TAG='{"k":"plan"';
function parsePlan(t){if(typeof t!=="string"||t.indexOf(PLAN_TAG)!==0)return null;try{const v=JSON.parse(t);return v&&Array.isArray(v.items)?v:null}catch(e){return null}}
function plainOf(t){const gn=parseGName(t);if(gn)return "✏️ 群名改为「"+gn.n+"」";const p=parsePlan(t);if(!p)return t;return "🏋️ 发起了一起练"}
function bubHtml(t,tog){const p=parsePlan(t);if(!p)return '<div class="ch-bub">'+esc(t==null?"…":t)+'</div>';
  const live=p.day&&p.day===todayStr(),tracked=!!p.day,n=p.items.length,dn=p.items.filter(x=>x.done).length,left=n-dn;
  const gs=[];p.items.forEach(x=>{let g=gs.find(y=>y.g===x.g);if(!g){g={g:x.g,xs:[]};gs.push(g)}g.xs.push(x)});
  const it=x=>{const tg=live&&!x.done&&tog&&tog.has(x.n);return '<div class="pc-i'+(x.done?' done':'')+(tg?' tog':'')+'"><i class="pc-ck" aria-hidden="true">'+(x.done?'✓':'')+'</i><span class="pc-n">'+esc(x.n)+'</span>'+(tg?'<em>可一起练</em>':'')+'</div>'};
  return '<div class="ch-bub plan'+(tracked&&!left?' alldone':'')+'">'
    +'<div class="pc-h"><span class="pc-t">'+(tracked&&!left?'🎉 今日训练完成':'🏋️ 今日训练')+'</span>'+(tracked?'<span class="pc-c num">'+dn+'/'+n+'</span>':'')+'</div>'
    +(tracked?'<div class="pc-bar"><i style="width:'+(n?Math.round(dn/n*100):0)+'%"></i></div>':'')
    +gs.map(g=>'<div class="pc-g"><div class="pc-gn">'+esc(g.g)+'</div>'+g.xs.map(it).join("")+'</div>').join("")
    +'<div class="pc-f">'+(live?'<i class="pc-live"></i>实时更新 · ':'')+esc(p.d||"")+(tracked&&left&&live?' · 还差 '+left+' 个':'')+'</div></div>'}
/* 我今天发出的训练卡片:每练完一个动作就把卡片内容更新(重新加密后覆盖),对方那边实时划掉 */
let planSyncT=null;
function syncPlans(){clearTimeout(planSyncT);planSyncT=setTimeout(syncPlansNow,1200)}
async function syncPlansNow(){if(!S.db||!S.uid||!S.chatReady)return;const t=todayStr(),en=(day(t)||{}).entries||{};
  const td=toDate(t),tlabel=(td.getMonth()+1)+"月"+td.getDate()+"日",cat=catalog();
  for(const m of S.sent){const p=parsePlan(S.plain[m.from+"/"+m.id+"/"+m.iv]);if(!p)continue;
    let ch=false;
    // 旧版卡片(没有记动作编号):如果是今天发的,按动作名补上编号,变成实时卡片
    if(!p.day&&p.d===tlabel){p.day=t;p.items.forEach(x=>{if(!x.id){const e=cat.find(c=>c.name===x.n);if(e)x.id=e.id}});ch=true}
    if(p.day!==t)continue;p.items.forEach(x=>{if(!x.id)return;const d=!!en[x.id];if(d!==!!x.done){x.done=d;ch=true}});if(!ch)continue;
    try{const k=m.g?await S.gkeys[m.g]:await aesFor(m.to);if(!k)continue;const txt=JSON.stringify(p),e=await encWith(k,txt);
      const doc={iv:e.iv,ct:e.ct,t:m.t};if(m.g){doc.g=m.g;doc.gto=m.gto}else doc.to=m.to;
      S.plain[m.from+"/"+m.id+"/"+e.iv]=txt;await S.db.doc("dm/"+S.uid+"/m/"+m.id).set(doc)}catch(err){}}}
/* 聊天顶部吸顶:今天每个人最新的训练卡片,一人一行;折叠时只看完成数,点开看每个动作 */
/* 一起练对所有人可见:不管在哪个聊天里发的,都取每个人今天最新的一张 */
function threadMsgsAll(){const a=[];convs().forEach(c=>thread(c).forEach(m=>a.push(m)));a.sort((x,y)=>x.t-y.t);return a}
function renderPin(c,asc,tog){const el=$("chatPin"),t=todayStr(),latest={};
  threadMsgsAll().forEach(m=>{const p=parsePlan(m.text);if(isTodayPlan(p))latest[m.from]=p});
  const members=isG(c)?(((S.groups[c.slice(2)]||{}).members)||[]):[c.slice(2),S.uid];
  const order=members.filter(u=>u!==S.uid).concat([S.uid]);
  if(!Object.keys(latest).length&&!S.pinShowEmpty){el.hidden=false;el.innerHTML='<button class="cp-empty" data-act="planOpen">🏋️ 发起一起练,双方实时看到动作进度</button>';return}
  el.hidden=false;el.innerHTML=stripsHtml(order,latest,tog)}
function stripsHtml(order,latest,tog,conv){
  S.pinOpen=S.pinOpen&&typeof S.pinOpen==="object"?S.pinOpen:{};let h="";
  order.forEach(u=>{const p=latest[u],me=u===S.uid,nm=me?"我":(S.names[u]||"某人");
    if(!p){h+='<div class="cp-box"><div class="cp-row"><span class="cp-nm">'+esc(nm)+'</span><span class="cp-none">'+(me?'<button class="tbtn" data-act="planOpen"'+(conv?' data-c="'+esc(conv)+'"':'')+'>发起一起练</button>':'今天还没发训练')+'</span></div></div>';return}
    const open=!!S.pinOpen[u],n=p.items.length,dn=p.items.filter(x=>x.done).length,tg=tog?p.items.filter(x=>!x.done&&tog.has(x.n)).length:0;
    h+='<div class="cp-box'+(me?' me':'')+(open?' open':'')+'"><div class="cp-row" data-act="pinToggle" data-u="'+esc(u)+'" role="button" aria-expanded="'+open+'"><span class="cp-nm">'+esc(nm)+'</span><span class="cp-bar"><i style="width:'+(n?Math.round(dn/n*100):0)+'%"></i></span><span class="cp-c num">'+(dn>=n?'🎉 ':'')+dn+'/'+n+'</span>'+(tg&&!open?'<span class="cp-tg">🤝'+tg+'</span>':'')+'<span class="cp-chev" aria-hidden="true">'+(open?'▲':'▼')+'</span></div>';
    if(open){const gs=[];p.items.forEach(x=>{let g=gs.find(y=>y.g===x.g);if(!g){g={g:x.g,xs:[]};gs.push(g)}g.xs.push(x)});
      h+='<div class="cp-det">'+gs.map(g=>'<div class="cp-g"><b>'+esc(g.g)+'</b><span>'+g.xs.map(x=>{const t2=!x.done&&tog&&tog.has(x.n);return '<span class="cp-i'+(x.done?' done':'')+(t2?' tog':'')+'">'+(x.done?'✓':'○')+' '+esc(x.n)+(t2?'<em>一起练</em>':'')+'</span>'}).join("")+'</span></div>').join("")+'</div>'}
    h+='</div>'});
  return h}
/* 同一个对话里,今天双方最新的训练卡片里都还没练的动作 = 可以一起练 */
function todayLabel(){const d=toDate(todayStr());return (d.getMonth()+1)+"月"+d.getDate()+"日"}
function isTodayPlan(p){return !!p&&(p.day?p.day===todayStr():p.d===todayLabel())}
function togetherSet(list){const t=todayStr(),latest={};list.forEach(m=>{const p=parsePlan(m.text);if(isTodayPlan(p))latest[m.from]=p});
  const ps=Object.values(latest);if(ps.length<2)return null;let set=null;
  ps.forEach(p=>{const ids=new Set(p.items.filter(x=>!x.done).map(x=>x.n));set=set?new Set([...set].filter(i=>ids.has(i))):ids});return set&&set.size?set:null}
function planOpen(){S.plSel=[];S.plMore=false;const ks=todayKinds();S.plKinds=ks;
  $("pl").hidden=false;renderPl()}
function renderPl(){const ks=S.plKinds||[];if(!ks.length){$("plBody").innerHTML='<div class="empty">还没有选动作。先去「设置」里挑选要练的动作。</div>';return}
  const chip=e=>'<button class="chip pl-x" data-act="plPick" data-id="'+esc(e.id)+'" aria-pressed="'+S.plSel.includes(e.id)+'">'+esc(e.name)+'</button>';
  const grp=k=>'<div class="pl-g"><button class="pl-gn" data-act="plAll" data-g="'+esc(k.g.k)+'" title="点一下全选/全不选"><i class="dot '+k.g.c+'"></i>'+esc(k.g.k)+'</button><div class="pl-xs">'+k.xs.map(chip).join("")+'</div></div>';
  // 所有部位都直接列出来(要练的排前面),不再把已练/休息的折叠起来
  const todo=ks.filter(k=>k.kind==="todo"),other=ks.filter(k=>k.kind!=="todo");
  let h=todo.concat(other).map(grp).join("");
  const n=S.plSel.length;h+='<button class="primary pl-go" data-act="plSend"'+(n?'':' disabled')+'>发起一起练'+(n?'('+n+')':'')+'</button><div class="sync err" id="plErr"></div>';
  $("plBody").innerHTML=h}
async function planSend(){const c=S.chatWith;if(!c||!S.plSel.length)return;const btn=document.querySelector(".pl-go");btn.disabled=true;
  const order=[];(S.plKinds||[]).forEach(k=>k.xs.forEach(e=>{if(S.plSel.includes(e.id))order.push({id:e.id,n:e.name,g:k.g.k,done:!!(((day(todayStr())||{}).entries||{})[e.id])})}));
  const d=toDate(todayStr()),payload=JSON.stringify({k:"plan",d:(d.getMonth()+1)+"月"+d.getDate()+"日",day:todayStr(),items:order});
  try{const doc=await chatDoc(c,payload);await S.db.collection("dm/"+S.uid+"/m").add(doc);$("pl").hidden=true;box_scroll();
    /* 发起了今天的一起练:把选到的部位放进首页「今天」(已经练过、受伤休息中的不动) */
    {const t=todayStr(),gs=[...new Set(order.map(o=>o.g))];let n=0;gs.forEach(g=>{if(!g||injGet(g)||planGet(g)===t)return;setPlan(g,t,true);n++});if(n){render();try{tlToast("已把 "+gs.filter(g=>!injGet(g)).join("、")+" 加到今天的训练")}catch(e){}}}
    // 发给所有人:当前聊天里没有的人,各自私聊里也发一份,这样每个人都能看到
    const inC=isG(c)?((S.groups[c.slice(2)]||{}).members||[]):[c.slice(2)];
    const rest=Object.keys(S.pubs).filter(u=>u!==S.uid&&S.friends.has(u)&&!inC.includes(u));
    Promise.allSettled(rest.map(async u=>{const d2=await chatDoc("u:"+u,payload);return S.db.collection("dm/"+S.uid+"/m").add(d2)}))}
  catch(e){btn.disabled=false;$("plErr").textContent=e&&e.message==="nokey"?"对方还没打开新版,暂时发不了。":"发送失败,请稍后再试。"}}
/* 发起聊天:选 1 人 = 私聊,选多人 = 群聊 */
function openNp(){S.npSel=[];$("np").hidden=false;renderNp()}
function renderNp(){const us=Object.keys(S.pubs).filter(u=>u!==S.uid&&S.friends.has(u));needNames(us);const nmIn=$("npName"),keep=nmIn?nmIn.value:"";
  us.sort((a,b)=>(S.names[a]||"").localeCompare(S.names[b]||""));
  let h=us.length?'<div class="np-tip">选 1 个人是私聊,选多个人就是群聊</div><div class="np-list">'+us.map(u=>{const on=S.npSel.includes(u),nm=S.names[u]||"某人";
      return '<button class="np-row" data-act="npPick" data-u="'+esc(u)+'" aria-pressed="'+on+'"><span class="ch-av" aria-hidden="true">'+esc(nm.slice(0,1))+'</span><span class="np-nm">'+esc(nm)+'</span><span class="np-ck" aria-hidden="true">'+(on?'✓':'')+'</span></button>'}).join("")+'</div>'
    :'<div class="empty">'+(S.friends.size?'好友正在载入…':'还没有好友。用下面的邀请链接把朋友拉进来吧。')+'</div>';
  const n=S.npSel.length;
  if(n>=2)h+='<input id="npName" class="np-in" maxlength="20" placeholder="群名称(可不填)" value="'+esc(keep)+'">';
  if(us.length)h+='<button class="primary np-go" data-act="npGo"'+(n?'':' disabled')+'>'+(n>=2?'创建群聊('+(n+1)+' 人)':'开始私聊')+'</button><div class="sync err" id="npErr"></div>';
  h+=inviteHtml();$("npBody").innerHTML=h}
async function npGo(){const sel=S.npSel.slice();if(!sel.length)return;
  if(sel.length===1){$("np").hidden=true;S.chatWith="u:"+sel[0];render();box_scroll();return}
  const btn=document.querySelector(".np-go");btn.disabled=true;$("npErr").textContent="";
  try{const members=[S.uid].concat(sel),raw=crypto.getRandomValues(new Uint8Array(32)),keys={};
    for(const u of members){const pk=await aesFor(u);if(!pk)throw new Error("nokey");keys[u]=await encWith(pk,raw)}
    const gkey=await crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,["encrypt","decrypt"]);
    const name=(($("npName")||{}).value||"").trim(),gid=rid(),gk=S.uid+"/"+gid;
    const doc={members,keys,t:Date.now()};if(name)doc.nm=await encWith(gkey,name);
    S.gkeys[gk]=Promise.resolve(gkey);if(name)S.gname[gk]=name;
    await S.db.doc("gm/"+S.uid+"/g/"+gid).set(doc);
    $("np").hidden=true;S.chatWith="g:"+gk;render();box_scroll()}
  catch(e){btn.disabled=false;$("npErr").textContent="创建失败,请稍后再试。"}}

/* ---------- 事件 ---------- */
/* 长按首页的部位格子 → 选哪天练 */
let lpT=null,lpXY=null;
document.addEventListener("pointerdown",ev=>{const m=ev.target.closest('.mod[data-lp]');if(!m||S.tab!=="train"||S.part)return;lpXY=[ev.clientX,ev.clientY];clearTimeout(lpT);
  lpT=setTimeout(()=>{lpT=null;S.lpSkip=true;m.classList.remove("pressed");try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}openLp(m.dataset.g)},520)});
document.addEventListener("pointermove",ev=>{if(lpT&&lpXY&&Math.hypot(ev.clientX-lpXY[0],ev.clientY-lpXY[1])>10){clearTimeout(lpT);lpT=null}});
["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>{if(lpT){clearTimeout(lpT);lpT=null}}));
function openLp(k){S.lpK=k;$("lpTitle").textContent="安排「"+k+"」哪天练";renderLp();$("lp").hidden=false}
function renderLp(){const k=S.lpK,cur=planGet(k),t=todayStr();
  if(injGet(k)){const since=injGet(k),dd=toDate(since);$("lpTitle").textContent="「"+k+"」受伤休息中";
    $("lpBody").innerHTML='<p class="lp-tip" style="margin-top:0">从 '+(dd.getMonth()+1)+'月'+dd.getDate()+'日 开始休息,已经 '+(gap(since,t)+1)+' 天。伤好了再恢复,它会回到正常的训练建议里。</p><button class="primary lp-inj" data-act="injOff">✓ 伤好了,恢复训练</button>';return}
  let h='<div class="lp-days">';
  for(let i=0;i<7;i++){const d=shift(t,i),dd=toDate(d);h+='<button class="lp-d" data-act="lpPick" data-d="'+d+'" aria-pressed="'+(cur===d)+'"><b>'+(i===0?'今天':i===1?'明天':i===2?'后天':WD[dd.getDay()])+'</b><small>'+(dd.getMonth()+1)+'/'+dd.getDate()+(i>2?'':' '+WD[dd.getDay()])+'</small></button>'}
  h+='</div>'+(cur&&cur>=t?'<button class="ghost lp-clear" data-act="lpClear">取消安排</button>':'')+'<p class="lp-tip">选「今天」会放进今天的训练计划;安排到以后的日子,会先放进「已安排」,到那天自动进「今天」。</p><button class="ghost lp-inj" data-act="injOn">🩹 受伤了,先休息</button>';$("lpBody").innerHTML=h}
S.planOv={};
function planGet(k){const o=S.planOv[k];if(o&&Date.now()-o.t<60000)return o.d;return (S.plan||{})[k]||null}
function planAll(){const m=Object.assign({},S.plan||{});Object.keys(S.planOv).forEach(k=>{if(S.planOv[k].d)m[k]=S.planOv[k].d;else delete m[k]});return m}
function planId(k){return "g_"+Array.from(new TextEncoder().encode(k)).map(b=>b.toString(16).padStart(2,"0")).join("")}
function setPlan(k,d,quiet){S.planOv[k]={d:d||null,t:Date.now()};if(S.uid)lsSet("tl_plan_"+S.uid,planAll());
  if(S.db&&S.base){const ref=S.db.doc(S.base+"/plan/g/"+planId(k));(d?ref.set({k,d}):ref.delete()).catch(()=>{if(!quiet)setSync("安排没保存上,请再试一次",true)})}
  if(!quiet)render()}
/* 受伤:标记后这个部位一直放在「受伤休息」区,不出现在要练/休息里,直到手动恢复 */
S.inj=S.inj||{};
function injGet(k){return (S.inj||{})[k]||null}
function setInj(k,on){const m=Object.assign({},S.inj||{});if(on)m[k]=todayStr();else delete m[k];S.inj=m;S.injT=Date.now();if(S.uid)lsSet("tl_inj_"+S.uid,m);
  if(on&&planGet(k))setPlan(k,null,true);
  if(S.db&&S.base)S.db.doc(S.base+"/injury").set({g:m}).catch(()=>setSync("受伤标记没保存上,请再试一次",true));render()}
