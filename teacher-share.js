"use strict";
// 老師題組的分享格式。老師頁把題目壓縮後放進網址的 #set= 後面，學生掃 QR code 開啟遊戲時讀回來。
// 題目不經過任何伺服器，只存在網址和學生這臺裝置的瀏覽器裡。
window.StationShare=(()=>{
  const CLASS_KEY="tpe_class_settings_7", PHOTO_KEY="tms_custom_questions_v7", META_KEY="tpe_shared_set";
  const MAX_ITEMS=80;
  const read=(key,otherwise)=>{try{return JSON.parse(localStorage.getItem(key))??otherwise}catch{return otherwise}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
  const classDefaults=()=>({classes:[],classroom:false,mode:"random",route:"random",custom:[]});

  // 網址裡的文字一律當資料，換掉可能被當成網頁標籤或屬性的符號。
  const SAFE={"<":"＜",">":"＞",'"':"＂","`":"｀","\\":"＼"};
  function clean(value,depth=0){
    if(typeof value==="string")return value.slice(0,400).replace(/[<>"`\\]/g,c=>SAFE[c]);
    if(typeof value==="number")return Number.isFinite(value)?value:0;
    if(typeof value==="boolean")return value;
    if(depth>6||value==null)return undefined;
    if(Array.isArray(value))return value.slice(0,MAX_ITEMS).map(v=>clean(v,depth+1)).filter(v=>v!==undefined);
    if(typeof value==="object"){
      const out={};
      for(const [k,v] of Object.entries(value).slice(0,24)){
        if(!/^[A-Za-z][A-Za-z0-9_]{0,23}$/.test(k))continue;
        const c=clean(v,depth+1);if(c!==undefined)out[k]=c;
      }
      return out;
    }
    return undefined;
  }

  function toBase64Url(bytes){
    let s="";for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
    return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  }
  function fromBase64Url(text){
    const s=atob(text.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((text.length+3)%4));
    const bytes=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);return bytes;
  }
  async function pipe(bytes,stream){
    const out=await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
    return new Uint8Array(out);
  }
  // 支援壓縮的瀏覽器用 z 開頭（較短），否則用 p 開頭（不壓縮）。
  async function encode(set){
    const bytes=new TextEncoder().encode(JSON.stringify(set));
    if(typeof CompressionStream==="function"){
      try{return "z"+toBase64Url(await pipe(bytes,new CompressionStream("deflate-raw")))}catch{}
    }
    return "p"+toBase64Url(bytes);
  }
  async function decode(code){
    const kind=code[0],body=code.slice(1);
    let bytes=fromBase64Url(body);
    if(kind==="z"){
      if(typeof DecompressionStream!=="function")throw new Error("old-browser");
      bytes=await pipe(bytes,new DecompressionStream("deflate-raw"));
    }else if(kind!=="p")throw new Error("format");
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  // 老師頁：把本機的教師題和拍照挑戰題整理成題組。
  function collect({title="",duty=true,photo=true}={}){
    const cfg=read(CLASS_KEY,classDefaults());
    const set={v:1,t:String(title).slice(0,40),at:new Date().toISOString().slice(0,10)};
    if(duty){
      set.duty={mode:cfg.mode||"random",route:cfg.route??"random",
        custom:(cfg.custom||[]).map(q=>({id:String(q.id||"").slice(0,10),context:q.context,prompt:q.prompt,choices:q.choices,
          g:q.g,station:q.station,enabled:q.enabled!==false,answer:q.answer,hint:q.hint||undefined,explain:q.explain}))};
    }
    if(photo)set.photo=read(PHOTO_KEY,[]).map(q=>({signTitle:q.signTitle,sizeTier:q.sizeTier,rawText:q.rawText,typos:q.typos||[]}));
    return set;
  }
  const counts=set=>({duty:set.duty?set.duty.custom.length:0,photo:set.photo?set.photo.length:0});

  // 學生頁：把題組存進這臺裝置，取代原本的教師題與拍照挑戰題。
  function apply(raw){
    const set=clean(raw);
    if(!set||set.v!==1)throw new Error("format");
    const result={title:set.t||"",duty:0,photo:0};
    if(set.duty&&Array.isArray(set.duty.custom)){
      const cfg={...classDefaults(),...read(CLASS_KEY,{})};
      cfg.custom=set.duty.custom.filter(q=>q&&Array.isArray(q.choices)&&q.choices.every(c=>typeof c==="string")&&
        typeof q.prompt==="string"&&typeof q.context==="string"&&typeof q.explain==="string").map((q,i)=>({
        ...q,id:"s"+(q.id||i),custom:true,skill:"教師練習",
        g:Math.max(0,Math.min(2,Math.round(q.g)||0)),station:Math.max(0,Math.min(5,Math.round(q.station)||0)),
        answer:Math.max(0,Math.min(q.choices.length-1,Math.round(q.answer)||0))}));
      if(["random","custom","basic"].includes(set.duty.mode))cfg.mode=set.duty.mode;
      if(set.duty.route!==undefined)cfg.route=set.duty.route;
      if(cfg.custom.some(q=>q.enabled)&&cfg.mode==="random")cfg.mode="custom";
      write(CLASS_KEY,cfg);result.duty=cfg.custom.length;
    }
    if(Array.isArray(set.photo)){
      const list=set.photo.filter(q=>q&&q.rawText).map(q=>({signTitle:q.signTitle||"老師的告示",
        sizeTier:["large","medium","small","mini"].includes(q.sizeTier)?q.sizeTier:"medium",rawText:q.rawText,
        typos:Array.isArray(q.typos)?q.typos.filter(t=>t&&t.correctChar&&Array.isArray(t.options)):[]}))
        .filter(q=>(q.rawText.match(/\[[^\]]+\]/g)||[]).length<=q.typos.length);
      write(PHOTO_KEY,list);result.photo=list.length;
    }
    write(META_KEY,{...result,at:set.at||""});
    return result;
  }

  function banner(text,good){
    const box=document.createElement("div");
    box.setAttribute("role","status");
    box.style.cssText="position:fixed;z-index:2147483000;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);"+
      "max-width:min(560px,92vw);padding:14px 18px;border-radius:14px;font:700 17px/1.55 'Microsoft JhengHei','Noto Sans TC',sans-serif;"+
      "box-shadow:0 10px 30px #0006;display:flex;gap:12px;align-items:center;color:#fff;background:"+(good?"#0f766e":"#9a3412");
    const span=document.createElement("span");span.textContent=text;
    const ok=document.createElement("button");ok.type="button";ok.textContent="知道了";
    ok.style.cssText="flex:none;font:inherit;font-size:15px;padding:6px 12px;border-radius:9px;border:0;background:#fff;color:#0f3d4a;cursor:pointer";
    ok.onclick=()=>box.remove();
    box.append(span,ok);document.body.append(box);
    setTimeout(()=>box.remove(),12000);
  }

  // 遊戲頁一開啟就檢查網址；讀完後把 #set= 從網址拿掉，重新整理不會再匯入一次。
  async function applyFromHash(){
    const m=/^#set=([A-Za-z0-9_-]+)$/.exec(location.hash||"");
    if(!m)return null;
    try{history.replaceState(null,"",location.pathname+location.search)}catch{}
    try{
      const r=apply(await decode(m[1]));
      const parts=[];
      if(r.duty)parts.push("月臺值勤教師題 "+r.duty+" 題");
      if(r.photo)parts.push("拍照挑戰題 "+r.photo+" 題");
      banner("已載入老師的題組"+(r.title?"「"+r.title+"」":"")+"："+(parts.join("、")||"沒有題目")+"。",true);
      return r;
    }catch(e){
      banner(e&&e.message==="old-browser"?"這臺裝置的瀏覽器太舊，讀不到老師的題組。請更新 iPadOS 或 Safari 後再掃一次。":"老師的題組讀不到，請再掃一次 QR code，或請老師重新產生。",false);
      return null;
    }
  }

  return {encode,decode,collect,counts,apply,applyFromHash,read,write,CLASS_KEY,PHOTO_KEY,META_KEY};
})();
