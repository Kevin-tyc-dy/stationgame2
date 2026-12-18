"use strict";
// 老師頁：教師專區、拍照挑戰出題、產生分享連結和 QR code。題目只存在這臺裝置和分享連結裡。
(()=>{
  const share=window.StationShare, data=window.StationData;
  const $=id=>document.getElementById(id);
  const sizeLabel={large:"大型看板",medium:"中型立牌",small:"小型告示",mini:"垃圾桶標語"};

  // 1 教師專區：沿用遊戲原本的教師工作區。
  const room=window.createClassroom({levels:["低年級","中年級","高年級"],stations:data.stations,hasSound:c=>!!data.phonetic[c]});
  $("open-hub").onclick=()=>room.teacher();
  document.getElementById("classroom").addEventListener("close",()=>{counts();clearShare()});

  // 2 拍照挑戰出題
  const photos=()=>share.read(share.PHOTO_KEY,[]);
  function note(id,text,good=false){const n=$(id);n.textContent=text;n.classList.toggle("good",good)}
  function renderList(){
    const list=photos(), box=$("cq-list");
    $("cq-count").textContent=list.length;
    box.replaceChildren();
    if(!list.length){
      const li=document.createElement("li");li.className="empty";li.textContent="還沒有題目。可以先按「填入範例」看看格式。";box.append(li);return;
    }
    list.forEach((item,i)=>{
      const li=document.createElement("li"), row=document.createElement("div"), text=document.createElement("span");
      const n=(item.typos||[]).length;
      const strong=document.createElement("strong");strong.textContent=item.signTitle||"老師的告示";
      const meta=document.createElement("small");meta.textContent=(sizeLabel[item.sizeTier]||"中型立牌")+"・"+(n?"錯字 "+n+" 個":"完全正確的告示");
      const sentence=document.createElement("small");sentence.textContent=item.rawText;
      text.append(strong,meta,sentence);
      const del=document.createElement("button");del.type="button";del.textContent="刪除";
      del.onclick=()=>{
        if(!confirm("要刪除「"+(item.signTitle||"這一題")+"」嗎？"))return;
        const cur=photos();cur.splice(i,1);share.write(share.PHOTO_KEY,cur);renderList();counts();clearShare();
      };
      row.append(text,del);li.append(row);box.append(li);
    });
  }
  $("cq-sample").onclick=()=>{
    $("cq-title").value="第六課生字公告";$("cq-size").value="medium";
    $("cq-raw").value="期中考將近，大家要專心[置]志複習功課！";
    $("cq-correct").value="致";$("cq-options").value="致, 置, 志, 治";
    $("cq-hint").value="集中心志，不是放置的「置」喔！";$("cq-explain").value="「專心致志」的「致」是集中、盡力的意思。";
  };
  $("cq-add").onclick=()=>{
    const title=$("cq-title").value.trim()||"老師的告示", sizeTier=$("cq-size").value, rawText=$("cq-raw").value.trim();
    const correct=$("cq-correct").value.trim(), hint=$("cq-hint").value.trim()||"仔細想想這個詞的正確寫法。";
    const explain=$("cq-explain").value.trim()||(correct?"正確寫法是「"+correct+"」。":"");
    if(!rawText)return note("cq-note","請先輸入完整句子。");
    const marks=[...rawText.matchAll(/\[([^\]]+)\]/g)];
    let typos=[];
    if(marks.length){
      if(!correct)return note("cq-note","句子裡有標出錯字，請填寫正確的字。");
      let opts=$("cq-options").value.split(/[,，、\s]+/).map(s=>s.trim()).filter(Boolean);
      if(!opts.includes(correct))opts.unshift(correct);
      const wrong=marks[0][1];if(!opts.includes(wrong))opts.push(wrong);
      for(const extra of ["的","得","在","再","以","已"]){if(opts.length>=4)break;if(!opts.includes(extra))opts.push(extra)}
      opts=opts.slice(0,4);
      typos=marks.map(()=>({correctChar:correct,options:opts,hint,explanation:explain}));
    }
    const list=photos();list.push({signTitle:title,sizeTier,rawText,typos});
    if(!share.write(share.PHOTO_KEY,list))return note("cq-note","存不進這臺裝置，請確認瀏覽器沒有使用私密瀏覽。");
    ["cq-raw","cq-correct","cq-options"].forEach(id=>$(id).value="");
    note("cq-note","已新增。",true);renderList();counts();clearShare();
  };
  $("cq-export").onclick=()=>{
    const list=photos();
    if(!list.length)return note("cq-note","目前沒有題目可以下載。");
    const url=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="臺北車站_拍照挑戰題.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  $("cq-import").onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const add=JSON.parse(reader.result);
        if(!Array.isArray(add))throw 0;
        const ok=add.filter(q=>q&&typeof q.rawText==="string").map(q=>({signTitle:String(q.signTitle||"老師的告示"),sizeTier:sizeLabel[q.sizeTier]?q.sizeTier:"medium",rawText:q.rawText,typos:Array.isArray(q.typos)?q.typos:[]}));
        share.write(share.PHOTO_KEY,photos().concat(ok));renderList();counts();clearShare();
        note("cq-note","讀入 "+ok.length+" 題。",true);
      }catch{note("cq-note","這個檔案的格式不對，沒有讀入。")}
    };
    reader.readAsText(file,"UTF-8");e.target.value="";
  };

  // 3 分享給學生
  function counts(){
    const cfg=share.read(share.CLASS_KEY,{custom:[]});
    $("n-duty").textContent=(cfg.custom||[]).length;$("n-photo").textContent=photos().length;
  }
  function clearShare(){$("share-out").hidden=true;note("share-note","")}
  function drawQR(canvas,url,scale){
    const code=window.qrcode(0,url.length<900?"M":"L");
    code.addData(url,"Byte");code.make();
    const size=code.getModuleCount();
    canvas.width=canvas.height=(size+8)*scale;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#061924";
    for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(code.isDark(r,c))ctx.fillRect((c+4)*scale,(r+4)*scale,scale,scale);
    return size;
  }
  // 教師電腦用 127.0.0.1 開啟教室分享時，連結要換成學生連得到的區網位址。
  const onlyHere=()=>/^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(location.hostname);
  async function gameBase(){
    const base=new URL(location.protocol==="file:"?"./index.html":"./",location.href);
    if(/^https?:$/.test(location.protocol)&&onlyHere()){
      try{
        const data=await (await fetch("/api/health",{cache:"no-store"})).json();
        const ip=Array.isArray(data?.ips)?data.ips.find(x=>/^(10|172|192)\.\d+\.\d+\.\d+$/.test(x)):null;
        if(ip)base.hostname=ip;
      }catch{}
    }
    return base.href;
  }
  let lastUrl="";
  $("make-share").onclick=async()=>{
    const set=share.collect({title:$("share-title").value.trim(),duty:$("share-duty").checked,photo:$("share-photo").checked});
    const n=share.counts(set);
    if(!n.duty&&!n.photo)return note("share-note","目前沒有勾選到任何題目。請先出題，或勾選要分享的題目。");
    const url=await gameBase()+"#set="+await share.encode(set);
    let size;
    try{size=drawQR($("qr"),url,8)}catch{
      $("share-out").hidden=true;
      return note("share-note","題目太多，一個 QR code 放不下。可以把月臺值勤題和拍照挑戰題分開，各產生一次（學生兩個都掃，題目會一起保留），或刪掉這次用不到的題目。");
    }
    lastUrl=url;$("share-url").value=url;$("share-out").hidden=false;
    const parts=[];if(n.duty)parts.push("教師題 "+n.duty+" 題");if(n.photo)parts.push("拍照挑戰題 "+n.photo+" 題");
    let msg="已產生："+parts.join("、")+"。";
    if(size>105)msg+="這個 QR code 很密，請按「全螢幕投影」再掃；掃不到時，可以把兩種題目分開各產生一次。";
    const local=location.protocol==="file:"||onlyHere()&&/\/\/(localhost|127\.|\[::1\])/i.test(url);
    if(location.protocol==="file:")msg+="現在是從電腦檔案開啟，學生的平板打不開這種連結。請改用網址版或教室分享版的老師頁。";
    else if(local)msg+="這個連結只能在這臺電腦開啟，學生的平板打不開。請用「啟動教室分享」開啟老師頁再產生。";
    note("share-note",msg,size<=105&&!local);
  };
  $("copy-url").onclick=async()=>{
    try{await navigator.clipboard.writeText(lastUrl);note("share-note","連結已複製。",true)}
    catch{$("share-url").select();note("share-note","請長按連結後選「拷貝」。")}
  };
  $("save-qr").onclick=()=>{
    const a=document.createElement("a");a.href=$("qr").toDataURL("image/png");
    a.download="臺北車站題組"+($("share-title").value.trim()?"_"+$("share-title").value.trim().replace(/[\\/:*?"<>|]/g,""):"")+".png";a.click();
  };
  $("big-qr").onclick=()=>{
    drawQR($("qr-big"),lastUrl,12);
    $("qr-full-title").textContent=($("share-title").value.trim()||"老師的題組")+"　請用相機掃描";
    $("qr-full").showModal();
  };
  $("qr-close").onclick=()=>$("qr-full").close();
  ["share-duty","share-photo","share-title"].forEach(id=>$(id).addEventListener("input",clearShare));

  renderList();counts();
})();
