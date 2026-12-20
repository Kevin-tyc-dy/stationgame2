// 角色語音：有預錄音檔就播音檔，沒有音檔、載入失敗或瀏覽器不讓播放時，改用裝置內建的中文語音。
// 音檔放在 voice 資料夾，檔名對照 voice-lines.js（由 開發資料/產生語音清單.js 產生）。
window.StationVoice=(function(){
  const lines=window.StationVoiceLines||[];
  // 依說話的人分組，長句優先比對，組合句（例如交班回饋）可以拆成好幾段音檔。
  const bySpeaker=new Map();
  for(const [file,speaker,text] of lines){
    if(!bySpeaker.has(speaker))bySpeaker.set(speaker,[]);
    bySpeaker.get(speaker).push([text,file]);
  }
  for(const list of bySpeaker.values())list.sort((a,b)=>b[0].length-a[0].length);
  const missing=new Set();
  const audio=typeof Audio==="function"?new Audio():null;
  if(audio)audio.preload="auto";
  let token=0,objectUrl="",settle=null;
  const online=location.protocol==="http:"||location.protocol==="https:";

  // 句子邊界：只在開頭或標點後開始比對，結尾也要落在標點上（或音檔本身以標點收尾），
  // 這樣學生自己寫的句子不會被拆成一小段音檔、一小段內建語音。
  const PUNCT=/[\s，。！？、：；「」『』（）,.!?:;()…—]/;
  const edge=(text,i)=>i<=0||i>=text.length||PUNCT.test(text[i-1]);
  function segments(text,speaker){
    const list=bySpeaker.get(speaker)||[],out=[];
    let i=0,rest="";
    const flush=()=>{if(rest.replace(new RegExp(PUNCT.source,"g"),""))out.push({text:rest});rest=""};
    while(i<text.length){
      const hit=edge(text,i)&&list.find(([t,file])=>{
        if(missing.has(file)||!text.startsWith(t,i))return false;
        const end=i+t.length;
        return end>=text.length||PUNCT.test(text[end])||PUNCT.test(t[t.length-1]);
      });
      if(hit){flush();out.push({text:hit[0],file:hit[1]});i+=hit[0].length}
      else rest+=text[i++];
    }
    flush();
    return out;
  }
  function has(text,speaker){return segments(String(text||""),speaker).some(s=>s.file)}
  function release(){if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=""}}
  function stop(){
    token++;
    if(audio){audio.onended=audio.onerror=null;try{audio.pause()}catch(e){}}
    release();
    // 讓正在等待的播放結束，不留下沒完成的工作。
    if(settle){const done=settle;settle=null;done()}
  }
  // 教室分享時先下載成檔案再播放（iPad Safari 播放網路音檔需要伺服器支援分段下載）；直接開檔案時用原本的路徑。
  async function source(file){
    const url="voice/"+file;
    if(!online)return url;
    const res=await fetch(url,{cache:"force-cache"});
    if(!res.ok)throw Object.assign(new Error("missing"),{missing:true});
    release();objectUrl=URL.createObjectURL(await res.blob());
    return objectUrl;
  }
  function playFile(file,rate,id){
    return new Promise(async(resolve,reject)=>{
      if(!audio)return reject(new Error("no audio"));
      let src;
      try{src=await source(file)}catch(e){return reject(e)}
      if(id!==token)return resolve();
      settle=resolve;
      audio.onended=()=>{settle=null;resolve()};
      audio.onerror=()=>{settle=null;reject(Object.assign(new Error("missing"),{missing:true}))};
      audio.src=src;
      try{audio.playbackRate=Math.max(.5,Math.min(2,rate||1))}catch(e){}
      const started=audio.play();
      if(started&&started.catch)started.catch(e=>{settle=null;reject(e)});
    });
  }
  // 依序播放每一段；tts(文字, 完成) 由呼叫的地方提供，用內建語音唸沒有音檔的段落。
  async function play(text,{speaker,rate=1,tts,onstart,onend}={}){
    stop();
    const id=token,parts=segments(String(text||""),speaker);
    let first=true;
    const begin=()=>{if(first){first=false;onstart&&onstart()}};
    const say=part=>new Promise(done=>{begin();tts?tts(part.text,done):done()});
    for(const part of parts){
      if(id!==token)return;
      if(part.file){
        try{begin();await playFile(part.file,rate,id)}
        catch(e){
          if(e&&e.missing)missing.add(part.file);
          if(id!==token)return;
          await say(part);
        }
      }else if(/[\u3400-\u9fffA-Za-z0-9]/.test(part.text))await say(part);
    }
    if(id===token&&onend)onend();
  }
  // iPad 要在使用者第一次點畫面時「解鎖」音效，之後程式才能自己播放（例如車站廣播）。
  let unlocked=false;
  function unlock(){
    if(unlocked||!audio)return;
    unlocked=true;
    if(!audio.paused)return;
    audio.src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
    const p=audio.play();if(p&&p.then)p.then(()=>audio.pause()).catch(()=>{});
  }
  if(typeof document!=="undefined"){
    document.addEventListener("pointerdown",unlock,{once:true,capture:true});
    document.addEventListener("keydown",unlock,{once:true,capture:true});
  }
  return {has,play,stop,segments,get count(){return lines.length}};
})();
