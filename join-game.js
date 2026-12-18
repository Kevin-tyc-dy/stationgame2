// 全站共用遊戲入口。QR 只編入目前的網頁路徑，憑證、參數、錨點都留在本機。
(()=>{
  "use strict";
  const byId=id=>document.getElementById("join-"+id);
  const ticket=byId("ticket"),dialog=byId("dialog"),networks=byId("network");
  const small=byId("small"),large=byId("large"),result=byId("result");
  const page=()=>new URL(location.href);
  const isWeb=u=>u.protocol==="http:"||u.protocol==="https:";
  const localOnly=u=>/^(?:localhost|.*\.localhost|127\..*|0\.0\.0\.0|\[::(?:1|ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4})?\])$/i.test(u.hostname.replace(/\.$/,""));
  const privateIP=host=>/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.|\[(?:f[cd]|fe[89ab]))/i.test(host);
  const usableIP=ip=>typeof ip==="string"&&ip.split(".").length===4&&
    ip.split(".").every(n=>/^(0|[1-9]\d{0,2})$/.test(n)&&Number(n)<256)&&privateIP(ip);
  let address="",source="",candidates=[];

  function entry(u,ip){
    const target=new URL(u.href);
    if(ip)target.hostname=ip;
    if(!isWeb(target)||localOnly(target))return "";
    target.search=target.hash=target.username=target.password="";
    return target.href;
  }
  // Black modules, four-module quiet zone and integer source pixels at both sizes.
  function draw(url){
    const code=window.qrcode(0,url.length<180?"Q":"M");
    code.addData(url,"Byte");
    code.make();
    const size=code.getModuleCount(),scale=12;
    large.height=large.width=(size+8)*scale;
    const ctx=large.getContext("2d");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,large.width,large.height);
    ctx.fillStyle="#061924";
    for(let row=0;row<size;row++)for(let col=0;col<size;col++){
      if(code.isDark(row,col))ctx.fillRect((col+4)*scale,(row+4)*scale,scale,scale);
    }
    small.width=small.height=large.width;
    small.getContext("2d").drawImage(large,0,0);
  }

  function show(url){
    const live=!!url;
    let hasCode=false;
    if(live){
      try{draw(url);hasCode=true}
      catch{small.width=large.width=0}
    }
    address=url;
    const classroom=live&&privateIP(new URL(url).hostname);
    byId("title").textContent=live?(hasCode?"掃碼遊玩":"分享遊戲網址"):"目前為本機遊玩";
    byId("caption").textContent=live?(classroom?"連上教室網路，用相機掃描":"用手機或平板相機掃描"):"讓學生用手機或平板掃碼加入";
    byId("open").textContent=live?(hasCode?"放大":"查看"):"教室分享";
    byId("heading").textContent=live?(hasCode?"掃碼遊玩":"分享遊戲網址"):"如何開啟掃碼遊玩";
    byId("address").textContent=byId("url").textContent=url;
    byId("address").hidden=!live;
    byId("live").hidden=!live;
    byId("offline").hidden=live;
    byId("networks").hidden=candidates.length<2;
    small.hidden=!hasCode;
    large.parentElement.hidden=!hasCode;
    ticket.classList.toggle("with-code",hasCode);
    dialog.classList.toggle("with-code",hasCode);
    byId("hint").textContent=hasCode?
      (classroom?"連上教室網路，用相機掃描。":"用手機或平板相機掃描，進入遊戲。"):
      "這個網址無法產生 QR Code，請複製下方網址分享。";
    result.textContent="";
    if(!live){
      byId("refresh").hidden=!isWeb(page());
      byId("reason").textContent=isWeb(page())?
        "目前的網址只能在這臺電腦開啟，請改用教室網路網址。":
        "目前為本機遊玩，手機無法開啟這臺電腦的檔案。";
    }
    ticket.hidden=false;
  }
  function refresh(){
    const u=page();
    if(u.href===source)return;
    source=u.href;candidates=[];networks.replaceChildren();
    show(entry(u));
  }
  // 只接受本機遊戲伺服器回報的區網位址，不自行猜測網段，也不連到外部產碼網站。
  function health(data){
    const u=page();
    if(!isWeb(u)||!localOnly(u)||!["/","/index.html"].includes(u.pathname))return;
    if(data?.ok!==true||(data.lanBattle!==true&&data.share!==true)||!Array.isArray(data.ips))return;
    candidates=Array.from(new Set(data.ips.filter(usableIP)));
    if(!candidates.length)return;
    const previous=networks.value;
    networks.replaceChildren(...candidates.map(ip=>new Option(ip,ip)));
    if(candidates.includes(previous))networks.value=previous;
    show(entry(u,networks.value));
  }
  networks.onchange=()=>show(entry(page(),networks.value));
  window.stationJoin={health};
  window.addEventListener("pageshow",refresh);
  window.addEventListener("popstate",refresh);
  window.addEventListener("focus",refresh);
  new MutationObserver(()=>{if(!ticket.closest("main").hidden)refresh()})
    .observe(ticket.closest("main"),{attributes:true,attributeFilter:["hidden"]});
  byId("refresh").onclick=async()=>{
    const b=byId("refresh");
    b.disabled=true;b.textContent="正在確認…";
    try{
      const response=await fetch("/api/health",{cache:"no-store",signal:AbortSignal.timeout(3500)});
      if(response.ok)health(await response.json());
    }catch{}
    b.disabled=false;b.textContent=address?"重新取得網址":"尚未取得，再試一次";
  };
  ticket.onclick=()=>{
    refresh();result.textContent="";
    dialog.showModal();dialog.scrollTop=0;
  };
  byId("close").onclick=()=>dialog.close();
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
  });
  byId("copy").onclick=async()=>{
    if(!address)return;
    let copied=false;
    try{await navigator.clipboard.writeText(address);copied=true}
    catch{
      const selection=window.getSelection(),range=document.createRange();
      range.selectNodeContents(byId("url"));selection.removeAllRanges();selection.addRange(range);
      try{copied=document.execCommand("copy")}catch{}
      if(copied)selection.removeAllRanges();
    }
    result.textContent=copied?"已複製":"請長按網址或按 Ctrl+C 複製";
  };
  refresh();
})();

