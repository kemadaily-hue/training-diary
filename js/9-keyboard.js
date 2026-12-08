/* 训练日记 · keyboard.js — 聊天输入时键盘弹出的处理 */

/* 聊天输入时:键盘弹出后把页面缩到键盘上方,隐藏底部 tab,并滚到最新消息 */
(function(){function inChat(){var v=document.getElementById("v-cheer");return v&&!v.hidden&&!v.classList.contains("chlist")}
  function toBottom(){requestAnimationFrame(function(){window.scrollTo(0,document.body.scrollHeight);setTimeout(function(){window.scrollTo(0,document.body.scrollHeight)},120)})}
  document.addEventListener("focusin",function(e){if(e.target&&e.target.id==="cheerText"){document.body.classList.add("kb");toBottom();setTimeout(toBottom,300)}});
  document.addEventListener("focusout",function(e){if(e.target&&e.target.id==="cheerText")setTimeout(function(){if(document.activeElement&&document.activeElement.id==="cheerText")return;document.body.classList.remove("kb")},150)});
  var lastH=0;function onRs(){var h=window.visualViewport?window.visualViewport.height:window.innerHeight;if(h!==lastH){var shrink=h<lastH;lastH=h;if(inChat()&&document.body.classList.contains("kb")&&shrink)toBottom()}}
  (window.visualViewport||window).addEventListener("resize",onRs);
  var mo=new MutationObserver(function(){if(inChat()&&document.body.classList.contains("kb"))toBottom()});
  document.addEventListener("DOMContentLoaded",function(){var l=document.getElementById("cheerList");if(l)mo.observe(l,{childList:true,subtree:true})});
})();
