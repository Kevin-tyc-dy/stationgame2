"use strict";
// 教師專區。每一次報到用獨立的紀錄編號，同一輪的重試更新同一筆。
// 教室分享用 http://區網IP 開啟時不是安全連線，瀏覽器不提供 crypto.subtle。
// 這時改用下面的純 JavaScript PBKDF2-HMAC-SHA256，參數和輸出與原生版相同。
const stationPbkdf2=(()=>{
 const K=new Int32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
 const IV=new Int32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
 const w=new Int32Array(64);
 // 處理一個 64 位元組的區塊（16 個大端序 32 位元字），結果寫回 h。
 function compress(h,block){
  for(let i=0;i<16;i++)w[i]=block[i];
  for(let i=16;i<64;i++){
   const x=w[i-15],y=w[i-2];
   const s0=(x>>>7|x<<25)^(x>>>18|x<<14)^(x>>>3), s1=(y>>>17|y<<15)^(y>>>19|y<<13)^(y>>>10);
   w[i]=(w[i-16]+s0+w[i-7]+s1)|0;
  }
  let a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],k=h[7];
  for(let i=0;i<64;i++){
   const S1=(e>>>6|e<<26)^(e>>>11|e<<21)^(e>>>25|e<<7), t1=(k+S1+((e&f)^(~e&g))+K[i]+w[i])|0;
   const S0=(a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10), t2=(S0+((a&b)^(a&c)^(b&c)))|0;
   k=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
  }
  h[0]=h[0]+a|0;h[1]=h[1]+b|0;h[2]=h[2]+c|0;h[3]=h[3]+d|0;h[4]=h[4]+e|0;h[5]=h[5]+f|0;h[6]=h[6]+g|0;h[7]=h[7]+k|0;
 }
 // 從 start 狀態接著雜湊 data；prefix 是先前已處理的位元組數，用來計算總長度。
 function hash(start,data,prefix=0){
  const h=start.slice(), total=prefix+data.length, len=(data.length+9+63)&~63, buf=new Uint8Array(len);
  buf.set(data);buf[data.length]=0x80;
  const bits=total*8, view=new DataView(buf.buffer);
  view.setUint32(len-8,Math.floor(bits/0x100000000));view.setUint32(len-4,bits>>>0);
  const block=new Int32Array(16);
  for(let o=0;o<len;o+=64){for(let i=0;i<16;i++)block[i]=view.getInt32(o+i*4);compress(h,block)}
  return h;
 }
 const toBytes=words=>{const out=new Uint8Array(words.length*4),v=new DataView(out.buffer);words.forEach((x,i)=>v.setInt32(i*4,x));return out};
 const toWords=bytes=>{const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),out=new Int32Array(bytes.length/4);for(let i=0;i<out.length;i++)out[i]=v.getInt32(i*4);return out};
 // 回傳 Uint8Array（bits/8 位元組）。每算一段就讓出一次，畫面才能顯示「驗證中…」。
 return async function pbkdf2(password,salt,iterations,bits){
  let key=password.length>64?toBytes(hash(IV,password)):password;
  const pad=new Uint8Array(64);pad.set(key);
  const inner=IV.slice(),outer=IV.slice();
  compress(inner,toWords(pad.map(x=>x^0x36)));compress(outer,toWords(pad.map(x=>x^0x5c)));
  const blocks=Math.ceil(bits/256), out=new Uint8Array(blocks*32);
  const msg=new Int32Array(16);msg[8]=0x80000000|0;msg[15]=(64+32)*8;
  const st=new Int32Array(8);
  for(let n=1;n<=blocks;n++){
   const first=new Uint8Array(salt.length+4);first.set(salt);new DataView(first.buffer).setUint32(salt.length,n);
   msg.set(hash(inner,first,64));st.set(outer);compress(st,msg);
   const u=st.slice(),t=st.slice();
   for(let i=1;i<iterations;i++){
    msg.set(u);st.set(inner);compress(st,msg);
    msg.set(st);st.set(outer);compress(st,msg);
    for(let j=0;j<8;j++){u[j]=st[j];t[j]^=st[j]}
    if(i%10000===0)await new Promise(r=>setTimeout(r,0));
   }
   out.set(toBytes(t),(n-1)*32);
  }
  return out.slice(0,bits/8);
 };
})();
// 請瀏覽器把這個網站的資料列為持久儲存，降低空間不足時被自動清除的機會。失敗不影響遊戲。
try{const asked=navigator.storage?.persist?.();if(asked&&asked.catch)asked.catch(()=>{})}catch{}
window.createClassroom=function({levels,stations,hasSound}){
 const bank=window.StationPractice, esc=window.StationJournal.escape;
 const root=document.createElement("dialog");
 root.id="classroom";root.setAttribute("aria-labelledby","class-heading");document.body.append(root);
 const $=s=>root.querySelector(s);
 const configKey="tpe_class_settings_7", lockKey="tpe_teacher_7";
 const read=(key,otherwise=null)=>{try{return JSON.parse(localStorage.getItem(key))??otherwise}catch{return otherwise}};
 const config=()=>read(configKey,{classes:[],classroom:false,mode:"random",route:"random",custom:[]});
 const key=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,"0")).join("");
 const label=r=>r.student?[r.student.room,r.student.seat+" 號",r.student.code].join("　"):"自由練習";
 const fmt=date=>new Date(date).toLocaleString("zh-TW",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
 const activity=r=>r.activity||"月臺值勤";
 const activityLabel=r=>activity(r)+(r.patrolSet?" · "+r.patrolSet:"");
 const done=r=>r.tasks.every(t=>t.completed);
 const status=r=>!done(r)?"未完成":r.journal?.open?(r.journal.review?"已評閱":"待評閱"):"已完成";
 const allQuestions=r=>r.tasks.flatMap(t=>t.questions);
 const attempted=r=>allQuestions(r).filter(q=>q.attempts);
 const wrong=q=>q.firstTry===false;
 const first=r=>attempted(r).filter(q=>q.firstTry).length;
 const rate=r=>attempted(r).length?Math.round(100*first(r)/attempted(r).length)+"%":"—";
 const hints=r=>r.tasks.reduce((n,t)=>n+t.hints,0);
 const score=r=>[first(r),attempted(r).length].join(" / ");
 const textField=(id,title,def="",attrs="")=>'<label>'+title+'<input id="'+id+'" value="'+esc(def).replaceAll('"',"&quot;")+'" '+attrs+' autocomplete="off"></label>';
 const option=(v,t,current)=>'<option value="'+esc(v).replaceAll('"',"&quot;")+'" '+(String(current)===String(v)?"selected":"")+'>'+esc(t)+'</option>';
 const select=(id,title,items,current="")=>'<label>'+title+'<select id="'+id+'">'+items.map(([v,t])=>option(v,t,current)).join("")+'</select></label>';
 const button=(cmd,text,kind="")=>'<button type="button" data-cmd="'+cmd+'" class="'+kind+'">'+text+'</button>';
 const grades=levels.map((l,i)=>[i,l]), stops=stations.map(([s],i)=>[i,i+1+"　"+s]);
 const empty=t=>'<p class="empty">'+t+'</p>';
 const warning=()=>'<p role="status" id="class-note"></p>';
 function message(t,good=false){
   const note=$("#class-note");if(!note)return;
   note.textContent=t;note.classList.toggle("positive",good);note.scrollIntoView({block:"nearest"});
 }
 let connection, pending=Promise.resolve(), student=null, latest=null, lastPatrol=null, data=[], settings, signed=false, stage="", afterLogin, edit=-1, selected, activeClass=-1, run, filter={}, listTab="records";
 function db(){
   if(!connection)connection=new Promise((resolve,reject)=>{
     const req=indexedDB.open("tpe_station_records",1);
     req.onupgradeneeded=()=>req.result.createObjectStore("runs",{keyPath:"id"});
     req.onsuccess=()=>resolve(req.result);
     req.onerror=()=>reject(req.error);
   });
   return connection;
 }
 async function put(r){
   const database=await db();
   return new Promise((resolve,reject)=>{
     const tx=database.transaction("runs","readwrite");tx.oncomplete=()=>resolve();
     tx.onabort=()=>reject(tx.error);tx.objectStore("runs").put(r);
   });
 }
 async function records(){
   await pending;
   const database=await db();
   const rows=await new Promise((resolve,reject)=>{
     const req=database.transaction("runs").objectStore("runs").getAll();
     req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
   });
   levels.forEach((grade,i)=>{
     const old=read("tpe_school_finished_"+i);
     if(old&&!old.id&&old.grade===grade&&old.journal?.submitted&&old.tasks?.length===6&&!rows.some(r=>r.id==="legacy-"+i))
       rows.push({...old,id:"legacy-"+i});
   });
   return rows.sort((a,b)=>(b.started||b.date).localeCompare(a.started||a.date));
 }
 // ---- 教室分享（Python）：紀錄送回教師電腦、名冊從教師電腦讀取 ----
 // file://、GitHub Pages 和 PowerShell 分享都沒有這些 API，偵測不到就不顯示按鈕、不送出，也不顯示錯誤。
 const isWeb=/^https?:$/.test(location.protocol);
 const onTeacherPC=/^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(location.hostname);
 const outboxKey="tpe_records_outbox", apiKey="tpe_records_api";
 let serverApi=false, serverRoster=null, flushing=false, flushTimer=0;
 const dirty=new Set();
 async function probe(){
   if(!isWeb)return false;
   try{
     const r=await fetch("/api/health",{cache:"no-store"});
     const d=r.ok?await r.json():null;
     serverApi=!!(d&&d.records===true);
     try{if(serverApi)localStorage.setItem(apiKey,location.origin);else localStorage.removeItem(apiKey)}catch{}
   }catch{}
   return serverApi;
 }
 // 這個網址曾經確認有回傳 API，就算暫時斷線也先把紀錄排進待送出佇列。
 const apiKnown=()=>{try{return serverApi||localStorage.getItem(apiKey)===location.origin}catch{return serverApi}};
 const outbox=()=>{try{const v=JSON.parse(localStorage.getItem(outboxKey));return Array.isArray(v)?v:[]}catch{return []}};
 const setOutbox=ids=>{try{localStorage.setItem(outboxKey,JSON.stringify(ids.slice(-500)))}catch{}};
 function queue(id){
   if(!isWeb||!apiKnown())return;
   dirty.add(id);
   const ids=outbox();if(!ids.includes(id)){ids.push(id);setOutbox(ids)}
   schedule(1200);
 }
 function schedule(ms){clearTimeout(flushTimer);flushTimer=setTimeout(flush,ms)}
 async function getRecord(id){
   const database=await db();
   return new Promise((resolve,reject)=>{
     const req=database.transaction("runs").objectStore("runs").get(id);
     req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
   });
 }
 async function flush(){
   if(flushing||!isWeb||!outbox().length)return;
   flushing=true;
   try{
     if(!serverApi&&!(await probe()))return;
     for(const id of outbox()){
       const r=await getRecord(id);
       dirty.delete(id);
       let ok=!r;
       if(r){
         const res=await fetch("/api/records",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(r)});
         // 400／413 表示這筆紀錄本身不合格，重送也不會成功，就不再排隊。
         ok=res.ok||res.status===400||res.status===413;
         if(!ok)break;
       }
       if(!dirty.has(id))setOutbox(outbox().filter(x=>x!==id));
     }
   }catch{serverApi=false}
   finally{flushing=false;if(outbox().length)schedule(dirty.size?1200:30000)}
 }
 async function fetchRoster(){
   if(!isWeb)return null;
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),2500);
   try{
     const r=await fetch("/api/roster",{cache:"no-store",signal:ctl.signal});
     const d=r.ok?await r.json():null;
     if(d&&Array.isArray(d.classes))serverRoster=d;
     return serverRoster;
   }catch{return null}
   finally{clearTimeout(timer)}
 }
 if(isWeb){
   probe().then(ok=>{if(ok)fetchRoster();if(outbox().length)schedule(1500)});
   window.addEventListener("online",()=>schedule(500));
   document.addEventListener("visibilitychange",()=>{if(!document.hidden&&outbox().length)schedule(800)});
 }
 // 讀回的紀錄來自其他裝置，先整理成教師專區能安全顯示的格式。
 const num=v=>Number.isFinite(Number(v))?Number(v):0;
 const text=(v,n=400)=>v==null?v:String(v).slice(0,n);
 function cleanRecord(r){
   if(!r||typeof r!=="object"||typeof r.id!=="string"||!/^[\w-]{1,64}$/.test(r.id)||!Array.isArray(r.tasks))return null;
   const out=structuredClone(r);
   out.started=text(out.started,40);out.date=text(out.date,40);out.grade=text(out.grade,10);
   if(!out.started&&!out.date)return null;
   if(out.student&&typeof out.student==="object")
     out.student={...out.student,room:text(out.student.room,16),seat:text(out.student.seat,4),code:text(out.student.code??"",20),id:text(out.student.id,64)};
   else out.student=null;
   const flag=v=>typeof v==="boolean"?v:undefined;
   out.tasks=out.tasks.filter(t=>t&&typeof t==="object").map(t=>({...t,title:text(t.title,80),hints:num(t.hints),completed:!!t.completed,
     questions:(Array.isArray(t.questions)?t.questions:[]).filter(q=>q&&typeof q==="object").map(q=>({...q,attempts:num(q.attempts),hints:num(q.hints),completed:!!q.completed,firstTry:flag(q.firstTry)}))}));
   return out;
 }
 async function pullRecords(){
   const res=await fetch("/api/records",{cache:"no-store"});
   if(!res.ok)return message("讀不到全班紀錄。請確認是用教師電腦的 127.0.0.1 網址開啟。");
   const rows=await res.json(),mine=new Map(data.map(r=>[r.id,r]));
   let added=0,updated=0;
   for(const raw of Array.isArray(rows)?rows:[]){
     const r=cleanRecord(raw);if(!r)continue;
     const old=mine.get(r.id);
     // 老師在這臺電腦寫的評語要保留。
     if(old?.journal?.review&&r.journal&&!r.journal.review)r.journal={...r.journal,review:old.journal.review,reviewedAt:old.journal.reviewedAt};
     if(old&&JSON.stringify(old)===JSON.stringify(r))continue;
     await put(r);old?updated++:added++;
   }
   data=await records();list(listTab==="mistakes"?"mistakes":"records");
   message("讀到全班紀錄：新增 "+added+" 筆，更新 "+updated+" 筆。可以用上面的篩選和 CSV 匯出。",true);
 }
 async function pushRoster(){
   const roster={classroom:!!settings.classroom,classes:settings.classes.map(c=>({name:c.name,g:c.g,people:c.people.map(p=>({seat:p.seat,code:p.code,id:p.id}))}))};
   const res=await fetch("/api/roster",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(roster)});
   if(!res.ok)return message("名冊沒有上傳成功。請確認是用教師電腦的 127.0.0.1 網址開啟，分享視窗也還開著。");
   message("已上傳 "+roster.classes.length+" 個班級的名冊。學生報到時會使用這份名冊"+(roster.classroom?"。":"，目前為自由練習。"),true);
 }
 const teacherApi=()=>serverApi&&onTeacherPC;
 function identity(g){
   return student?"class_"+student.id:"free_"+g;
 }
 function begin(g,resumeRoute){
   const k="tpe_last_draw_"+identity(g);
   const options=config();
   if(resumeRoute!==undefined)options.route=resumeRoute;
   const plan=bank.plan(g,options,read(k));
   const selection={route:plan.routeIndex,picks:plan.picks.map(q=>q?.[9].id||null)};
   try{localStorage.setItem(k,JSON.stringify(selection))}catch{}
   run={id:key(),student,started:new Date().toISOString(),selection,mode:options.mode,service:plan.route};
   return plan;
 }
 function beginPatrol(){
   run={id:key(),student,started:new Date().toISOString(),mode:"patrol",activity:"站內巡檢"};
 }
 // 中途離開保留進度：依班級、座號、代號、活動、年級、題組分開存在這臺裝置；自由練習依瀏覽器、活動和年級。
 // 繼續時沿用同一筆紀錄編號，教師專區和 CSV 只會更新原來那一筆。
 const progressKey=(activity,g,set)=>"tpe_progress_v1|"+(student?["class",student.room,student.seat,student.code??""].join("|"):"free")+"|"+activity+"|"+g+"|"+(set||"");
 function loadProgress(activity,g,set){
   try{const v=JSON.parse(localStorage.getItem(progressKey(activity,g,set)));return v&&v.v===1&&v.run&&typeof v.run.id==="string"?v:null}catch{return null}
 }
 function saveProgress(activity,g,set,data){
   if(!run)return false;
   const {student:_,...info}=run;
   try{localStorage.setItem(progressKey(activity,g,set),JSON.stringify({...data,v:1,run:info,saved:new Date().toISOString()}));return true}catch{return false}
 }
 function clearProgress(activity,g,set){try{localStorage.removeItem(progressKey(activity,g,set))}catch{}}
 function resumeRun(info){run={...info,student}}
 // 四方探索和六站巡檢可交錯進行，各用獨立的紀錄，首次作答才建立。
 function saveTour(report,onError){
   if(!report.id)Object.assign(report,{id:key(),student,started:new Date().toISOString(),mode:"tour",activity:"四方探索"});
   report.date=new Date().toISOString();
   const snapshot=structuredClone(report);
   pending=pending.then(()=>put(snapshot)).then(()=>queue(snapshot.id)).catch(onError);
 }
 function save(report,onError){
   Object.assign(report,run);
   if(done(report)){
     if(report.activity==="站內巡檢")lastPatrol=report;
     else latest=report;
   }
   const snapshot=structuredClone(report);
   pending=pending.then(()=>put(snapshot)).then(()=>queue(snapshot.id)).catch(()=>onError(snapshot.id));
 }
 function write(next){
   localStorage.setItem(configKey,JSON.stringify(next));settings=next;
 }
 function exit(){
   signed=false;data=[];selected=null;root.close();root.replaceChildren();stage="";
 }
 // 超過 14 天沒有匯出成績 CSV，而且有之後的新紀錄時，在教師工作區上方提醒。
 const exportKey="tpe_last_csv_export", REMIND_DAYS=14;
 function backupNote(){
   if(!signed||!data.length)return "";
   let last=null;try{last=localStorage.getItem(exportKey)}catch{}
   const when=r=>Date.parse(r.started||r.date)||0;
   const since=last?Date.parse(last)||0:Math.min(...data.map(when));
   const fresh=data.filter(r=>when(r)>(last?since:0)).length;
   const days=Math.floor((Date.now()-since)/864e5);
   if(!fresh||days<REMIND_DAYS)return "";
   return '<p class="backup-note" role="status">'+(last?"已經 "+days+" 天沒有匯出成績 CSV":"還沒有匯出過成績 CSV")+"，有 "+fresh+" 筆紀錄只存在這臺裝置。建議到「值勤紀錄」按「成績 CSV」匯出備份。</p>";
 }
 function page(name,title,body,foot="",tab=name){
   stage=name;
   const tabs=signed?'<nav>'+[["records","值勤紀錄"],["mistakes","錯題追蹤"],["classes","班級名冊"],["bank","分級題庫"],["settings","教學設定"]].map(([cmd,text])=>button(cmd,text,tab===cmd?"current":"")).join("")+'</nav>':"";
   root.className=signed?"desk":"gate";
   root.innerHTML='<header><div><small>臺北車站　/　'+(name==="login"?"學生報到":"教師工作區")+'</small><h2 tabindex="-1" id="class-heading">'+title+'</h2></div>'+button("close",signed?"鎖定並離開":"返回首頁","leave")+'</header>'+backupNote()+tabs+'<section>'+body+warning()+'</section>'+(foot?'<footer>'+foot+'</footer>':"");
   if(!root.open)root.showModal();
   root.scrollTop=0;$("#class-heading").focus({preventScroll:true});
 }
 async function login(callback){
   afterLogin=callback;settings=config();student=latest=lastPatrol=null;
   // 教室分享時先向教師電腦取名冊，取不到就沿用本機名冊。
   const remote=await fetchRoster();
   if(remote&&remote.classes.length)settings={...settings,classes:remote.classes};
   page("login","今天誰來值勤？",select("room","班級",settings.classes.map((c,i)=>[i,c.name+"　"+levels[c.g]]))+
     '<div class="fields">'+textField("seat","座號","","inputmode=numeric maxlength=3")+textField("code","學生代號","","type=password maxlength=20")+'</div><p>請輸入老師給你的代號。練習結束後記得返回首頁。</p>',button("join","確認報到　→","main"));
 }
 async function join(){
   const c=settings.classes[Number($("#room").value)];
   const who=c?.people.find(p=>p.seat===normalizeSeat($("#seat").value)&&p.code===$("#code").value.trim());
   if(!who)return message("找不到相符的資料，請核對班級、座號和代號。");
   const r=await records();if(stage!=="login")return;
   student={...who,room:c.name,g:c.g};
   const finished=r.filter(x=>x.student?.id===who.id&&x.student.g===c.g&&done(x));
   latest=finished.find(x=>activity(x)==="月臺值勤")||null;
   lastPatrol=finished.find(x=>activity(x)==="站內巡檢")||null;
   exit();afterLogin(c.g);
 }
 const pin=(id,label)=>textField(id,label,"","inputmode=numeric type=password maxlength=8");
 async function digest(value,salt){
   const enc=new TextEncoder();
   if(!globalThis.crypto?.subtle){
     const hash=await stationPbkdf2(enc.encode(value),enc.encode(salt),120000,256);
     return Array.from(hash).join(".");
   }
   const base=await crypto.subtle.importKey("raw",enc.encode(value),"PBKDF2",false,["deriveBits"]);
   const hash=await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:120000,hash:"SHA-256"},base,256);
   return Array.from(new Uint8Array(hash)).join(".");
 }
 // 計算教師碼時停用按鈕並顯示「驗證中…」，算完再恢復。
 async function verifying(cmd,work){
   const b=root.querySelector('[data-cmd="'+cmd+'"]'),text=b?.textContent;
   if(b){b.disabled=true;b.textContent="驗證中…"}
   await new Promise(r=>setTimeout(r,30));
   try{return await work()}finally{if(b&&b.isConnected){b.disabled=false;b.textContent=text}}
 }
 function teacher(){
   signed=false;settings=config();filter={};activeClass=-1;
   const fresh=!read(lockKey);
   page("gate",fresh?"建立本機教師碼":"教師登入",'<p>'+(fresh?"請由老師先設定 4～8 位數字，並自行保管。教師碼用來避免學生誤入，沒有線上重設或資料加密功能。":"請輸入這臺裝置的教師碼，查看班級學習紀錄。")+'</p>'+pin("pin","教師碼")+(fresh?pin("confirm","再輸入一次"):""),button("unlock",fresh?"設定並進入":"進入工作區","main"));
   $("#pin").focus();
 }
 async function unlock(){
   const secret=$("#pin").value, lock=read(lockKey);
   if(!/^\d{4,8}$/.test(secret))return message("教師碼請用 4～8 位數字。");
   if(!lock&&secret!==$("#confirm")?.value)return message("兩次輸入不同。");
   const salt=lock?.salt||key(),hash=await verifying("unlock",()=>digest(secret,salt));
   if(stage!=="gate")return;
   if(lock&&hash!==lock.hash)return message("教師碼不正確。");
   const items=await records();if(stage!=="gate")return;
   if(!lock)localStorage.setItem(lockKey,JSON.stringify({salt,hash}));
   data=items;signed=true;
   if(!settings.classes.length&&!data.length)classes();else list("records");
 }
 function options(){
   page("settings","教學設定",
    '<div class="panel"><h3>下次報到時套用</h3>'+select("class-mode","學生報到",[["off","自由練習　·　自行選擇年級"],["on","班級模式　·　依名冊核對身分"]],settings.classroom?"on":"off")+
    select("mix","月臺值勤出題方式",[["random","分級抽題　·　每站加一題"],["custom","教師題優先　·　未指定的站使用分級抽題"],["basic","只玩六站原有題目"]],settings.mode)+
    select("route","月臺故事路線",[["random","隨機輪換　·　避開上次路線"],...bank.routes.map((r,i)=>[i,r.train+" 次　臺北 → "+r.to+"　探望"+r.family])],settings.route)+
    '<p>站內巡檢的中、高年級各有三組告示，可在報到後選擇題組。月臺值勤重玩時，每站會避開上一題。只有一道啟用的教師題時會保留它。班次與情境為遊戲模擬。</p></div>'+
    '<div class="panel"><h3>更換本機教師碼（選填）</h3><div class="fields">'+pin("new-pin","新教師碼")+pin("confirm","再輸入一次")+'</div><p>資料只存在本機的瀏覽器中。請保留遊戲路徑，清除網站資料前先匯出成績。</p></div>',button("apply","儲存設定","main"));
 }
 async function apply(){
   const classroom=$("#class-mode").value==="on", mode=$("#mix").value,route=$("#route").value;
   if(classroom&&!settings.classes.length)return message("請先在「班級名冊」建立班級。");
   const secret=$("#new-pin").value;
   if(secret||$("#confirm").value){
     if(!/^\d{4,8}$/.test(secret)||secret!==$("#confirm").value)return message("新教師碼請輸入相同的 4～8 位數字。");
     const salt=key(),hash=await verifying("apply",()=>digest(secret,salt));
     if(stage!=="settings")return;
     localStorage.setItem(lockKey,JSON.stringify({salt,hash}));
   }
   write({...settings,classroom,mode,route});options();message("設定已儲存，下次報到時生效。",true);
 }
 const normalizeSeat=s=>/^\d{1,3}$/.test(s.trim())&&Number(s)>0?String(Number(s)):"";
 function classes(){
   const c=settings.classes[activeClass];
   page("classes","班級名冊",'<div class="two-col"><div class="panel"><h3>本機班級</h3>'+
     (settings.classes.map((r,i)=>button("class:"+i,esc(r.name)+"　"+levels[r.g]+"　"+r.people.length+" 人","classrow "+(activeClass===i?"current":""))).join("")||empty("先建立班級，再讓學生用代號報到。"))+
     button("addclass","＋ 新增班級")+'<p>報到方式　'+(settings.classroom?"班級模式":"自由練習")+'</p></div><div class="panel"><h3>'+(c?"編輯名冊":"新班級")+'</h3><div class="fields">'+
     textField("class-name","班級",c?.name,"maxlength=16 placeholder=三年甲班")+select("class-grade","學習年級",grades,c?.g??1)+'</div>'+
     '<label>每行一位學生，填寫座號和代號<textarea id="roster" rows="6" placeholder="1, A01&#10;2, A02&#10;3, A03">'+(c?c.people.map(p=>p.seat+", "+esc(p.code)).join("\n"):"")+'</textarea></label>'+
     '<p>可以從試算表貼上兩欄，或用空格、逗號分開。請用代號，避免輸入姓名。移除或更換代號後，舊紀錄只供老師查詢。</p>'+
     '<label class="tick"><input id="enable-class" type="checkbox" '+(settings.classroom||!settings.classes.length?"checked":"")+'> 啟用班級報到</label></div></div>',(teacherApi()?button("pushroster","上傳名冊到分享伺服器"):"")+button("saveclass","儲存名冊","main"));
 }
 function saveClass(){
   const name=$("#class-name").value.trim(),g=Number($("#class-grade").value);
   const old=settings.classes[activeClass],people=[];
   if(!name||name==="自由練習"||/[<>&]/.test(name)||settings.classes.some((r,i)=>r.name===name&&i!==activeClass))return message("請填寫不重複的班級名稱，避免特殊符號。");
   for(const line of $("#roster").value.split(/\r?\n/)){
     if(!line.trim())continue;
     const [num,code,extra]=line.trim().split(/[,，\s]+/),seat=normalizeSeat(num);
     if(!seat||!code||code.length>20||/[<>&]/.test(code)||extra)return message("請檢查第 "+(people.length+1)+" 列。座號為 1～999，代號最多 20 字且不可含空格。");
     if(people.some(p=>p.seat===seat||p.code===code))return message("同班座號和代號不可重複，請檢查 "+seat+" 號。");
     const id=old?.people.find(p=>p.seat===seat&&p.code===code)?.id||key();
     people.push({seat,code,id});
   }
   if(!people.length)return message("請至少填寫一位學生。");
   const next=[...settings.classes],idx=old?activeClass:next.length;
   next[idx]={name,g,people};
   write({...settings,classes:next,classroom:$("#enable-class").checked});activeClass=idx;classes();
   message("已儲存 "+name+" 共 "+people.length+" 人。"+(settings.classroom?"學生開啟遊戲時須報到。":"目前為自由練習。"),true);
 }
 function matches(exact=false){
   // 篩選「站內巡檢」時，畫面上六站巡檢和四方探索的紀錄一起列出（統計分開並排）；CSV 照舊只匯出所選活動。
   const fits=r=>!filter.activity||activity(r)===filter.activity||!exact&&filter.activity==="站內巡檢"&&activity(r)==="四方探索";
   return data.filter(r=>fits(r)&&(!filter.group||(r.student?.room||"自由練習")===filter.group)&&(!filter.grade||r.grade===filter.grade)&&
     (!filter.term||r.student?.seat===normalizeSeat(filter.term)||r.student?.code.toLowerCase().includes(filter.term.toLowerCase()))&&
     (!filter.status||(filter.status==="已完成"?done(r):filter.status===status(r))));
 }
 function missed(rows){
   return rows.flatMap(r=>r.tasks.flatMap((t,i)=>t.questions.filter(wrong).map(q=>({r,t,i,q}))));
 }
 function list(tab){
   listTab=tab;
   const groups=[...new Set([...settings.classes.map(c=>c.name),...data.map(r=>r.student?.room||"自由練習")])];
   const pick=(id,name,choices)=>select(id,name,[["","全部"],...choices.map(l=>[l,l])],filter[id]);
   const mistakes=tab==="mistakes";
   page(tab,mistakes?"錯題追蹤":"班級學習紀錄",
     '<div class="filters">'+pick("group","班級",groups)+pick("grade","年級",levels)+pick("activity","活動",["月臺值勤","站內巡檢","四方探索"])+pick("status","進度",["已完成","未完成","待評閱","已評閱"])+
     textField("term","搜尋",filter.term,"placeholder=座號或代號")+button("clear","清除篩選")+'</div><div id="filtered"></div>',
     '<span>匯出目前篩選的紀錄</span>'+(teacherApi()?button("pullrecords","讀取全班紀錄"):"")+button("csvErrors","錯題 CSV")+button("csv","成績 CSV","main"));
   filterView();
 }
 function filterView(){
   filter={activity:$("#activity").value,group:$("#group").value,grade:$("#grade").value,status:$("#status").value,term:$("#term").value.trim()};
   const rows=matches(),errors=missed(rows),bad=listTab==="mistakes";
   const total=rows.reduce((n,r)=>n+attempted(r).length,0);
   const stat=(n,t)=>'<div><b>'+n+'</b><span>'+t+'</span></div>';
   const cells=(r,values)=>'<tr>'+values.map((s,i)=>'<td data-col="'+headings[i]+'">'+esc(s)+'</td>').join("")+'<td>'+button("detail:"+data.indexOf(r),"查看")+'</td></tr>';
   const statBlock=(rs,err,all)=>'<div class="stats">'+stat(rs.length,"值勤次數")+stat(rs.filter(done).length,"完成活動")+stat(all?Math.round((all-err.length)*100/all)+"%":"—","首次答對率")+stat(err.length,"曾答錯的題次")+stat(rs.filter(r=>status(r)==="待評閱").length,"待評閱")+'</div>';
   const part=name=>{const rs=rows.filter(r=>activity(r)===name);return '<div><h4>'+(name==="站內巡檢"?"六站巡檢":name)+'</h4>'+statBlock(rs,missed(rs),rs.reduce((n,r)=>n+attempted(r).length,0))+'</div>'};
   const stats=filter.activity==="站內巡檢"?'<div class="stats-pair">'+part("站內巡檢")+part("四方探索")+'</div>':statBlock(rows,errors,total);
   const headings=bad?["學生","活動","任務","題目","第一次回答","正解",""]:["學生","活動","報到時間","年級","完成","首次答對","提示","狀態",""];
   const body=bad?errors.map(({r,i,q})=>cells(r,[label(r),activityLabel(r),i+1+" · "+q.skill,q.prompt||"舊版未記錄",q.errors?.[0]||"未記錄",q.solution||"未記錄"])):
     rows.map(r=>cells(r,[label(r),activityLabel(r),fmt(r.started||r.date),r.grade,r.tasks.filter(t=>t.completed).length+"/"+r.tasks.length,score(r)+"　"+rate(r),hints(r),status(r)]));
   $("#filtered").innerHTML=stats+(body.length?'<div class="scroll"><table><thead><tr>'+headings.map(t=>'<th>'+t+'</th>').join("")+'</tr></thead><tbody>'+body.join("")+'</tbody></table></div>':
     empty(data.length?(bad&&rows.length?"這些練習沒有錯題。":"沒有符合條件的紀錄。"):"學生開始值勤後，這裡會依報到順序列出每一次練習。"))+
     '<p>答對率只計已作答的客觀題。每題首次選錯只計一次，進入「查看」可讀取每次錯答和日誌。</p>';
   const exported=matches(true);
   root.querySelectorAll('[data-cmd="csv"]').forEach(b=>b.disabled=!exported.length);
   $('[data-cmd="csvErrors"]').disabled=!missed(exported).length;
 }
 function detail(r){
   selected=r;
   const j=r.journal,canMark=done(r)&&j?.open&&!j.review;
   const notebook=done(r)&&j?.submitted?'<div class="panel"><h3>交班日誌　·　'+status(r)+'</h3><div class="essay">'+esc(j.text)+'</div>'+
    (j.review?'<h4>老師的回饋</h4>'+esc(j.review):canMark?'<label>閱讀後，請寫下評語<textarea id="review-text" rows="2" maxlength="240" placeholder="請寫下具體的鼓勵與建議"></textarea></label>':"")+'</div>':"";
   page("detail","個人值勤紀錄",'<h3>'+esc(label(r))+'　'+esc(r.grade)+'　'+esc(activityLabel(r))+'</h3><p>'+esc(new Date(r.started||r.date).toLocaleString("zh-TW"))+"　"+esc(r.ticket?.to||r.service?.to)+"　首次答對 "+score(r)+"　提示 "+hints(r)+" 次</p>"+notebook+
    r.tasks.map((t,i)=>'<details '+(t.questions.some(wrong)?"open":"")+'><summary>'+ (i+1)+"　"+esc(t.title)+'　·　'+(t.completed?"已完成":"未完成")+'　·　錯 '+t.questions.filter(wrong).length+' 題</summary>'+
      t.questions.map(q=>'<div class="answer'+(wrong(q)?" missed":"")+'"><b>'+esc(q.skill)+'</b>　'+(q.attempts?q.completed?"已答對":"練習中":"未作答")+'　作答 '+q.attempts+' 次　提示 '+q.hints+' 次'+(q.support?"　"+(q.support==="heard"?"聆聽":"文字輔助"):"")+
      '<p>'+esc(q.clue||"")+' '+esc(q.prompt||"")+'</p>'+
      (wrong(q)?'<strong>錯答順序　'+esc(q.errors?.join(" → ")||"舊版未記錄")+'</strong>':"")+
      (q.solution?'<div>正解　'+esc(q.solution)+'</div>':"")+(wrong(q)?'<p>'+esc(q.explain)+'</p>':"")+'</div>').join("")+'</details>').join(""),
      button(listTab,"回到清單")+(canMark?button("mark","儲存教師回饋","main"):""),listTab);
 }
 async function mark(){
   const r=selected, review=$("#review-text").value.trim();
   if(!review)return message("請先閱讀短文，寫下回饋。");
   const next={...r,journal:{...r.journal,review,reviewedAt:new Date().toISOString()}};
   await put(next);
   const i=levels.indexOf(r.grade),prev=read("tpe_school_finished_"+i);
   if(!r.student&&prev?.date===r.date)localStorage.setItem("tpe_school_finished_"+i,JSON.stringify(next));
   if(selected!==r||!signed)return;
   data[data.indexOf(r)]=next;detail(next);message("已儲存。學生可從「查看上次成果」閱讀這次回饋。",true);
 }
 function exportCSV(bad){
   const rows=matches(true);
   const head=["班級","座號","代號","年級","報到時間","紀錄編號","目的地","車次","活動","巡檢題組"];
   const fields=r=>[r.student?.room||"自由練習",r.student?.seat,r.student?.code,r.grade,new Date(r.started||r.date).toLocaleString("zh-TW"),r.id,r.service?.to||r.ticket?.to,r.service?.train||r.ticket?.train,activity(r),r.patrolSet];
   const table=bad?[[...head,"任務","能力","題號","線索","題目","錯答順序","正解","解析","嘗試次數","提示次數","已答對"],
    ...missed(rows).map(({r,t,q})=>[...fields(r),t.title,q.skill,q.id,q.clue,q.prompt,q.errors?.join(" → "),q.solution,q.explain,q.attempts,q.hints,q.completed?"是":"否"])]:
    [[...head,"完成任務數","首次答對題數","已答題數","首次答對率","提示次數","錯題數","聆聽題數","文字輔助題數",...stations.map((_,i)=>"第"+(i+1)+"站 首次答對率"),...stations.map((_,i)=>"第"+(i+1)+"站 任務"),"狀態","交班日誌","教師回饋"],
    ...rows.map(r=>[...fields(r),r.tasks.filter(t=>t.completed).length,first(r),attempted(r).length,rate(r),hints(r),attempted(r).filter(wrong).length,
     ...["heard","read"].map(k=>attempted(r).filter(q=>q.support===k).length),...stations.map((_,i)=>r.tasks[i]?rate({tasks:[r.tasks[i]]}):""),...stations.map((_,i)=>r.tasks[i]?.title),status(r),r.journal?.submitted?r.journal.text:"",r.journal?.review])];
   if(table.length<2)return;
   const quote=v=>{
     const s=String(v??"");return '"'+(/^[\s\uFEFF]*[=+@\-＝＋＠－]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
   };
   const url=URL.createObjectURL(new Blob(["\ufeff",table.map(row=>row.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
   const a=document.createElement("a");a.href=url;a.download="小小站務員-"+(bad?"錯題":"成績")+"-"+new Date().toLocaleDateString("sv-SE")+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
   try{localStorage.setItem(exportKey,new Date().toISOString())}catch{}
   root.querySelector(".backup-note")?.remove();
 }
 let source, bankGrade=0, bankStation=0;
 function audit(q){
   const missing=[...new Set([q.context,q.prompt,...q.choices,q.hint||"",q.explain].join("").match(/[\u3400-\u9fff]/g)||[])].filter(c=>!hasSound(c));
   return missing.length?"未標注音的字　"+missing.join("、"):"";
 }
 function bankPage(){
   const custom=settings.custom, count=bank.pool.flat().length;
   const invalid=bank.pool.flat().filter(q=>bank.validate(q).length).length;
   page("bank","分級題庫",'<div class="panel"><h3>內建 '+count+' 組　·　格式檢查 '+(invalid?"需修正 "+invalid+" 組":"通過")+'</h3><p>每個年級前五站各 10 組，第六站 5 組。檢查項目有缺漏、選項重複、正解與標點配對。語意及字詞用法請再由老師確認。</p>'+
    '<div class="fields">'+select("bank-grade","年級",grades,bankGrade)+select("bank-stop","任務",stops,bankStation)+'</div><details><summary>查看這一站的分級練習</summary><div id="builtin"></div></details></div>'+
    '<h3>教師題　·　已啟用 '+custom.filter(q=>q.enabled).length+' 題</h3><p>目前使用'+({basic:"原有題目",random:"分級抽題",custom:"教師題優先"})[settings.mode]+'。同年級、同一站有多題時會輪換。</p>'+
    (custom.length?custom.map((q,i)=>'<div class="panel"><b>'+levels[q.g]+"　"+(q.station+1)+" 站　"+(q.enabled?"使用中":"已停用")+'</b><p>'+esc(q.context)+"　"+esc(q.prompt)+'</p>'+button("edit:"+i,"編輯")+button("toggle:"+i,q.enabled?"停用":"啟用")+button("remove:"+i,"移除")+'</div>').join(""):empty("可建立選擇題，也能取用「站內巡檢」已儲存的錯字題。")),
    button("import","取用巡檢題庫")+button("new","＋ 新增教師題","main"));
   previewBank();
 }
 function previewBank(){
   bankGrade=Number($("#bank-grade").value);bankStation=Number($("#bank-stop").value);
   $("#builtin").innerHTML=bank.pool[bankStation].filter(q=>q.g===bankGrade).map(q=>'<div class="answer"><b>'+esc(q.skill)+'</b>　'+esc(q.context)+'<br>'+esc(q.prompt)+'<br>正解　'+esc(q.choices[0])+'<p>'+esc(q.explain)+'</p>'+esc(audit(q))+'</div>').join("").replaceAll("{站}","〔目的地〕").replaceAll("{車}","〔車次〕");
 }
 function importPage(){
   const old=read("tms_custom_questions_v7",[]);
   source=[];
   if(Array.isArray(old))for(const s of old){
     if(typeof s?.rawText!=="string"||!Array.isArray(s.typos))continue;
     const matches=[...s.rawText.matchAll(/\[([^\]]+)\]/g)];
     matches.forEach((match,index)=>{
       const typo=s.typos[index];if(!typo?.correctChar||!Array.isArray(typo.options))return;
       let n=0;
       const context=s.rawText.replace(/\[([^\]]+)\]/g,(_,w)=>n++===index?"＿＿":s.typos[n-1]?.correctChar||w);
       source.push({context,prompt:"空格裡應該填入哪個字？",choices:[...new Set([typo.correctChar,match[1],...typo.options].map(String))].slice(0,4),answer:0,hint:String(typo.hint||""),explain:String(typo.explanation||""),g:bankGrade,station:bankStation});
     });
   }
   page("import","取用巡檢題庫",source.length?source.map((q,i)=>'<div class="panel">'+esc(q.context)+"　"+button("use:"+i,"編輯後加入")+'</div>').join(""):empty("目前沒有可取用的錯字題。請先在「站內巡檢」的「老師自訂題庫」建立含有 [錯字] 的題目。"),button("bank","返回題庫"),"bank");
 }
 function editor(i,q){
   edit=i;
   q=q||settings.custom[i]||{g:bankGrade,station:bankStation,choices:[],answer:0};
   page("editor",i<0?"新增教師題":"編輯教師題",'<div class="fields">'+select("q-grade","年級",grades,q.g)+select("q-stop","加入哪一站",stops,q.station)+'</div>'+
    '<p>第二站的情境由旅客說出。可用 {站} 代表當次目的地，{車} 代表車次。請避免與當次旅程衝突。</p>'+
    textField("q-context","情境或旅客的話",q.context,'maxlength="220" placeholder="例如　車票上寫著開往{站}。"')+
    textField("q-prompt","提問",q.prompt,'maxlength="220" placeholder="例如　旅客要去哪裡？"')+
    '<div class="fields">'+["A","B","C","D"].map((l,n)=>textField("choice-"+n,"選項 "+l+(n>1?"（選填）":""),q.choices[n],"maxlength=80")).join("")+'</div>'+
    select("q-answer","正解（出題時會重新排列）",["A","B","C","D"].map((l,n)=>[n,l]),q.answer)+
    textField("q-hint","提示（選填）",q.hint,"maxlength=220")+textField("q-explain","答案解析",q.explain,"maxlength=220")+
    '<label class="tick"><input type="checkbox" id="q-enabled" '+(q.enabled!==false?"checked":"")+'> 啟用此題，切換為教師題優先</label>',
    button("bank","取消")+button("verify","檢查文字")+button("saveq","儲存題目","main"),"bank");
 }
 function verify(save){
   const choices=[0,1,2,3].map(n=>$("#choice-"+n).value.trim());
   while(choices.length&&!choices.at(-1))choices.pop();
   const q={id:settings.custom[edit]?.id||key(),custom:true,skill:"教師練習",context:$("#q-context").value.trim(),prompt:$("#q-prompt").value.trim(),choices,
    g:Number($("#q-grade").value),station:Number($("#q-stop").value),enabled:$("#q-enabled").checked,answer:Number($("#q-answer").value),hint:$("#q-hint").value.trim(),explain:$("#q-explain").value.trim()};
   const err=bank.validate(q);
   if(settings.custom.some((t,i)=>i!==edit&&t.g===q.g&&t.station===q.station&&t.prompt===q.prompt&&t.context===q.context))err.push("這一站已有相同題目");
   if(bank.routes.some(r=>{
     const options=bank.materialize(q,r)[3];
     return new Set(options.map(w=>w.normalize("NFKC").replace(/[\s。，！？、]/g,""))).size!==q.choices.length;
   }))err.push("套入目的地或車次後選項重複");
   if(err.length)return message(err.join("。"));
   const missing=audit(q);
   if(!save)return message("格式通過。正解為「"+q.choices[q.answer]+"」。"+missing,!missing);
   const custom=[...settings.custom];custom[edit<0?custom.length:edit]=q;
   write({...settings,mode:q.enabled?"custom":settings.mode,custom});bankPage();message("已儲存。"+missing,true);
 }
 function act(cmd){
   const [action,raw]=cmd.split(":"),i=Number(raw);
   if(action==="close")return exit();
   if(!signed){
     if(action==="unlock"&&stage==="gate")return unlock();
     if(action==="join"&&stage==="login")return join();
     return;
   }
   switch(action){
    case "records":case "mistakes":return list(action);
    case "clear":filter={};return list(listTab);
    case "classes":return classes();
    case "class":activeClass=i;return classes();
    case "addclass":activeClass=-1;return classes();
    case "saveclass":return saveClass();
    case "settings":return options();
    case "apply":return apply();
    case "detail":return detail(data[i]);
    case "mark":return mark();
    case "csv":case "csvErrors":return exportCSV(action==="csvErrors");
    case "pullrecords":return teacherApi()&&pullRecords();
    case "pushroster":return teacherApi()&&pushRoster();
    case "bank":return bankPage();
    case "import":return importPage();
    case "use":return editor(-1,source[i]);
    case "new":return editor(-1);
    case "edit":return editor(i);
    case "saveq":case "verify":return verify(action==="saveq");
    case "remove":case "toggle":{
      const custom=structuredClone(settings.custom);
      if(action==="remove"){
        if(!confirm("要移除這道教師題嗎？過去的作答紀錄會保留。"))return;
        custom.splice(i,1);
      }else custom[i].enabled=!custom[i].enabled;
      write({...settings,custom,mode:action==="toggle"&&custom[i].enabled?"custom":settings.mode});return bankPage();
    }
   }
 }
 let busy=false;
 async function engage(cmd){
   if(busy&&cmd!=="close")return;
   busy=true;
   try{await act(cmd)}catch(e){console.error(e);message("操作未完成。請確認瀏覽器允許本機儲存，並使用 Edge 或 Chrome 開啟單機版。")}
   finally{busy=false}
 }
 root.addEventListener("click",e=>{const b=e.target.closest("[data-cmd]");if(b&&!b.disabled)engage(b.dataset.cmd)});
 root.addEventListener("input",e=>{if(e.target.closest(".filters"))filterView()});
 root.addEventListener("change",e=>{if(e.target.id.startsWith("bank-"))previewBank()});
 root.addEventListener("keydown",e=>{
   e.stopPropagation();
   if(e.key==="Enter"&&!e.isComposing&&e.target.tagName==="INPUT"&&["gate","login"].includes(stage)){
     e.preventDefault();engage(stage==="gate"?"unlock":"join");
   }
 });
 root.addEventListener("cancel",e=>{e.preventDefault();exit()});
 const hub=document.getElementById("teacher-hub");if(hub)hub.onclick=teacher;
 return {login,begin,beginPatrol,save,saveTour,identity,teacher,loadProgress,saveProgress,clearProgress,resumeRun,
   // 教師電腦上傳過名冊時，是否要報到依教師電腦的設定。
   get needsLogin(){return (serverRoster?serverRoster.classroom===true:config().classroom)&&!student},
   get student(){return student},
   get latest(){return latest},
   get lastPatrol(){return lastPatrol},
   get runId(){return run?.id},
   logout(){student=latest=lastPatrol=run=null}
 };
};
