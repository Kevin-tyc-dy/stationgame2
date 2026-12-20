// 產生角色語音對照表 voice-lines.js 和錄音清單 CSV。
// 用法：在遊戲資料夾執行  node 開發資料/產生語音清單.js [CSV 輸出路徑] [voice-lines.js 輸出路徑]
// 不加參數時寫入 開發資料/角色語音台詞清單.csv 和遊戲資料夾的 voice-lines.js。
// 台詞直接從遊戲程式讀出，確保音檔對照的文字和遊戲裡一模一樣。
const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const html=read("index.html");
const grab=name=>{const i=html.indexOf("const "+name+" = [");if(i<0)throw Error("找不到 "+name);const j=html.indexOf("];",i);return eval(html.slice(html.indexOf("[",i),j+1))};
const CHATS=grab("CHATS"),SEATED=grab("SEATED"),HELPS=grab("HELPS"),PA=grab("PA_MESSAGES");
const fitSrc=html.slice(html.indexOf("const Y = ["),html.indexOf("const fits ="));
const fit=name=>eval(fitSrc.match(new RegExp(name+" = (\\[.*?\\]);"))[1].replace(/\b([YAE])\b/g,'"$1"'));
const CHAT_FIT=fit("CHAT_FIT"),SEATED_FIT=fit("SEATED_FIT"),HELP_FIT=fit("HELP_FIT");
// 說話的人：程式代號 → 清單上的名稱
const SPEAKERS={"young-m":"大哥哥（年輕男聲）","young-f":"大姊姊（年輕女聲）","adult-m":"叔叔（男性大人）","adult-f":"阿姨（女性大人）",
  "elder-m":"爺爺","elder-f":"奶奶",announcer:"廣播員",master:"站長"};
const AGE={Y:["young-m","young-f"],A:["adult-m","adult-f"],E:["elder-m","elder-f"]};
const ROUTES=[["基隆","keelung"],["桃園","taoyuan"],["南港","nangang"],["板橋","banqiao"],["汐止","xizhi"]];
const rows=[];let n=0;
// routed=true 的句子含 {站}，5 條路線各錄一份
function add(cat,speaker,text,note="",routed=false){
  const id=String(++n).padStart(3,"0");
  if(routed)for(const [to,en] of ROUTES)rows.push({id,cat,speaker,text:text.replace(/\{站\}/g,to),file:id+"-"+en+".mp3",note:(note?note+"，":"")+to});
  else rows.push({id,cat,speaker,text,file:id+".mp3",note});
}
const ageOf=f=>({young:"Y",adult:"A",elder:"E"})[f[0]];
CHATS.forEach((t,i)=>AGE[CHAT_FIT[i]].forEach(s=>add("旅客閒聊",s,t)));
SEATED.forEach((t,i)=>AGE[SEATED_FIT[i]].forEach(s=>add("坐著的旅客",s,t)));
HELPS.forEach((h,i)=>AGE[HELP_FIT[i]].forEach(s=>add("旅客求助",s,h.q)));
const everyone=[...AGE.Y,...AGE.A,...AGE.E];
everyone.forEach(s=>add("旅客道謝",s,"謝謝你，小站務員！你幫了我一個大忙。"));
everyone.forEach(s=>["早安！","午安！","晚安！"].forEach(g=>add("旅客打招呼",s,g,"選錄：第一次聊天時接在台詞前面")));
PA.forEach(t=>add("車站廣播（拍照挑戰大廳）","announcer",t));
["尖峰班次即將發車。請拍下並修正一樓六處告示的錯字，再回南二門服務台交班。","巡檢完畢，請靠近一樓南二門服務台，自動提交巡檢紀錄。",
 "臺北車站廣播：站內廣播系統已開啟，歡迎繼續巡檢！","臺北車站廣播：無盡接力挑戰開始！初始 90 秒，修字 +12 秒、蓋合格章 +10 秒，拚高分上排行榜！",
 "臺北車站廣播：目前無歷史錯題，已為您安排 6 處精選進階難題特訓！"].forEach(t=>add("車站廣播（拍照挑戰大廳）","announcer",t));
add("車站廣播（月臺）","announcer","往{站}的列車進站，請在黃線後方等候。","5 條路線各錄一份",true);
add("車站廣播（月臺）","announcer","請先讓旅客下車。");
add("車站廣播（月臺）","announcer","車門即將關閉。");
const school=read("school.js"),patrol=read("patrol.js"),journal=read("journal.js");
eval(school.match(/const directions=\[[^\]]*\];/)[0].replace("const ","global."));
directions.forEach((t,g)=>add("車站廣播（月臺）","announcer",t,["低","中","高"][g]+"年級的上車引導"));
add("站長開場","master",eval(school.match(/const intro=("[^"]*")/)[1]),"月臺值勤");
add("站長開場","master",eval(patrol.match(/if\(!prefs\(\)\.grade\)return ("[^"]*")/)[1]),"站內巡檢低年級");
for(const k of "ABC")add("站長開場","master",eval(patrol.match(new RegExp(k+':("[^"]*")'))[1]),"站內巡檢題組 "+k);
add("站長開場","master","每站要回答三個問題，才能蓋章。","接在題組開場後（中年級）");
add("站長開場","master","每站要回答四個問題，才能蓋章。","接在題組開場後（高年級）");
add("交班回饋（月臺值勤）","master","你幫旅客搭車去{站}，也找到了紅色短皮夾！","低年級，5 條路線",true);
add("交班回饋（月臺值勤）","master","你幫旅客搭上了往{站}的列車，也找到了暗紅色長皮夾！","中、高年級，5 條路線",true);
global.window={};eval(read("station-data.js"));
window.StationData.stations.forEach(s=>add("交班回饋（月臺值勤）","master","你在「"+s[2]+"」的題目都一次答對。","中、高年級"));
add("交班回饋（月臺值勤）","master","你願意再試，完成了六件任務。","中、高年級");
const tips=eval(journal.match(/const tips=(\[[^\]]*\]);/)[1]);
tips.forEach(t=>add("交班回饋（月臺值勤）","master",t,"低年級"));
add("交班回饋（月臺值勤）","master","你是怎麼找到皮夾的？說給同學聽吧！","低年級");
tips.forEach(t=>add("交班回饋（月臺值勤）","master","下次試試看，"+t,"中、高年級"));
add("交班回饋（月臺值勤）","master","請和同學分享，你是怎麼確認月臺的？","中、高年級");
add("交班回饋（站內巡檢）","master","六張告示都檢查好了！");
add("交班回饋（站內巡檢）","master","你仔細讀完每張告示，也幫旅客解決了問題。");
["臺鐵售票處","高鐵入口","捷運轉乘口","捷運閘門","伴手禮專櫃","旅客服務台"].forEach(s=>add("交班回饋（站內巡檢）","master","再讀一次"+s+"的告示。","後面接的告示句子仍用內建語音"));
// ===== 站長朗讀的固定文字：月臺值勤、站內巡檢、四方探索 =====
// 遊戲用 speak() 把線索、問題、選項、提示、解析接成一長串再朗讀（school.js 的 speechText()、patrol.js 和 wings.js 的 speech），
// voice.js 由左到右找最長的錄音。這裡依遊戲接字串的地方把每一段拆開，長段落再切成以「。！？」結尾的句子，相同文字只錄一次。
// 不錄：學生寫的日誌和廣播、老師自訂的題目、姓名、分數和次數等執行時才知道的文字。
// 少於 3 個字的片段（例如單字選項；以句號等結尾的句子是少於 2 個字）不單獨錄，改和前後固定的字一起錄，避免在其他句子裡被拆成零碎的音檔。
{
  const masterTexts=new Set(rows.filter(r=>r.speaker==="master").map(r=>r.text));
  const fresh=[];
  const meaningful=t=>(String(t).match(/[\u3400-\u9fffA-Za-z0-9]/g)||[]).length;
  const sentences=t=>String(t).match(/[^。！？]+(?:[。！？]+[」』）]*|$)/g)||[];
  // force：連接詞或已經合併好的片段，字數少也要錄。
  function piece(text,cat,note="",force=false){
    text=String(text).trim();
    if(!meaningful(text))return;
    if(!force&&meaningful(text)<(/[。！？][」』）]*$/.test(text)?2:3)){if(process.env.SHOW_DROPPED)console.log("略過：",text);return}
    if(masterTexts.has(text))return;
    masterTexts.add(text);fresh.push({text,cat,note});
  }
  const say=(text,cat,note)=>{for(const s of sentences(text))piece(s,cat,note)};
  // speechText() 的選項唸成「第1個，選項。第2個，選項」。短的選項和「第幾個」一起錄；會洗牌的選項每個位置都錄。
  const options=[];
  function optionList(words,cat,note,shuffledOrder){
    words.forEach((w,i)=>{
      const at=shuffledOrder?words.map((_,k)=>k+1):[i+1];
      options.push({w,at,cat,note});
      if(sentences(w).every(s=>meaningful(s)>=3))return say(w,cat,note);
      for(const k of at)piece("第"+k+"個，"+w,cat,note,true);
    });
  }
  // 「第3個，請」這種合併片段會搶先比對到「第3個，請在黃線後方排隊。」的開頭，讓後面的錄音對不上。
  // 遇到這種情況，把較長的選項也和「第幾個」一起錄（只錄第一句，其餘的句子照常比對）。
  function settleOptions(){
    for(let changed=true;changed;){
      changed=false;
      for(const {w,at,cat,note} of options){
        const first=sentences(w)[0].trim();
        for(const k of at){
          const head="第"+k+"個，",whole=head+first;
          if(masterTexts.has(whole))continue;
          if([...masterTexts].some(t=>t.startsWith(head)&&t.length>head.length&&whole.startsWith(t))){piece(whole,cat,note,true);changed=true}
        }
      }
    }
  }
  const permutations=list=>list.length<2?[list]:list.flatMap((x,i)=>permutations(list.filter((_,k)=>k!==i)).map(p=>[x,...p]));
  // 巡檢和四方探索把選項用「。」接起來（會洗牌）。有短選項時，整串的每種順序都錄。
  function joinedList(list,cat,note){
    if(list.every(w=>sentences(w).every(s=>meaningful(s)>=3)))return list.forEach(w=>say(w,cat,note));
    for(const p of permutations(list))piece(p.join("。"),cat,note,true);
  }
  const between=(src,a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);if(i<0||j<0)throw Error("找不到 "+a);return src.slice(i,j)};
  const levels=["低年級","中年級","高年級"];
  // 共用的連接詞
  const LINK="朗讀連接詞";
  ["答對了！","提示。","再想一想。","再試一次。","第1個，","第2個，","第3個，","第4個，","臨時公告：","臨時公告。","延伸練習","我說：「"].forEach(t=>piece(t,LINK,"",true));
  // 遊戲資料：直接執行遊戲檔案，文字和遊戲裡一模一樣。
  eval(read("practice.js"));eval(read("lost.js"));eval(journal);eval(read("patrol-bank.js"));
  const P=window.StationPractice,L=window.StationLost,B=window.StationJournal,stations=window.StationData.stations;
  const fn=name=>between(school,"function "+name+"(","\nfunction ");
  const S=new Function("window",between(school,"let service=","const {stations,phonetic}")+"let grade=0,ticket=null;"+fn("ticketText")+fn("readBoard")+
    "return {setGrade:g=>{grade=g},setTicket:t=>{ticket=t},get service(){return service},conversation,thanks,stories,boardQuestions,boardingLessons,applyStory,directions,readBoard};")(window);
  const retries=eval(between(school,"const retries=","const retryLine").replace(/^const retries=/,"").replace(/;\s*$/,""));
  // 失物線索：失主的話、檢查皮夾時的說明、拿錯時的提醒
  const LOST="失物線索";
  L.clues.forEach((c,g)=>say(c,LOST,levels[g]));
  say(L.thanks,LOST);
  piece("請問是這一個嗎？",LOST);
  levels.forEach((lv,g)=>L.objects(g).forEach(item=>{
    say(item.letter+" 號在"+item.place+"。",LOST,lv+"：檢查皮夾");
    say(item.name+"，"+item.detail+"。",LOST,lv+"：讀出特徵");
    say(L.mismatch(item,g),LOST,lv+"：拿錯時");
  }));
  // 月臺值勤：六站題目（5 條路線各有站名、車次、親人稱呼不同的版本）
  const DUTY="月臺值勤題目";
  function question(q,cat,note,shuffledOrder){
    const [type,clue,prompt,words,,explain,hints,,retry]=q;
    say(clue,cat,note);
    say(prompt.replace(/＿＿/g,"空格"),cat,note);
    if(type!=="row"&&type!=="search")optionList(words,cat,note,shuffledOrder);
    say(explain,cat,note);
    (hints||[]).forEach(h=>say(h,cat,note));
    if(retry)say(retry,cat,note);
  }
  stations.forEach((s,i)=>piece((i+1)+"　"+s[0]+"。","站務筆記本","筆記本的標題"));
  levels.forEach((lv,g)=>P.routes.forEach((route,r)=>{
    S.setGrade(g);S.applyStory({routeIndex:r,route,picks:[]});
    const ticket={...S.service};S.setTicket(ticket);
    const loc=core=>P.localize(core,route);
    const items=L.objects(g),lostQ=L.lessons(g),item=items[lostQ[1][4]];
    const bag={...item,code:"LF-14"+item.letter,platform:"2A"};
    const story0=loc(S.stories[0][g]),story1=loc(S.stories[1][g]),board=loc(S.boardQuestions(ticket));
    const stop=board.at(-1)[3][board.at(-1)[4]];
    const order=story0.find(q=>q[0]==="order");
    const recordedPA=g===0?"往"+ticket.to+"的火車快要進站了，請大家在黃線後面排好"+story0[0][3][story0[0][4]]+"。":order[4].map(k=>order[3][k]).join("");
    const shift=B.facts(ticket,stop,recordedPA,S.directions[g],bag,loc(S.conversation[g]));
    const journalQ=loc(B.lessons(g,shift));
    const missions=[story0,story1,board,loc(S.boardingLessons[g]),loc(lostQ),journalQ];
    missions.forEach((list,i)=>list.forEach(q=>question([...q.slice(0,8),q[8]||retries[i]?.[g]],DUTY,"第"+(i+1)+"站，"+lv)));
    say(S.readBoard(),"時刻表朗讀",lv);
    // 筆記本（speechText 的 notes 頁）和其他整段朗讀
    const NOTE="站務筆記本";
    say(recordedPA,NOTE,lv+"：修好的廣播稿");
    say(S.thanks,NOTE);
    say("已核對："+stop+" 月臺，"+ticket.coach+"。",NOTE);
    say("發現地點："+bag.place+"。已收進失物保管袋。",NOTE,lv);
    say("引導："+S.directions[g],NOTE,lv);
    const last=story1.at(-1);
    say("我說：「"+last[3][last[4]]+"」",NOTE,lv);
    // 低、中年級的日誌由遊戲依答案組成，交班後「聽一遍」會唸。
    if(g<2)say(B.compose(g,shift,{questions:journalQ,rows:journalQ.map(q=>({selected:q[0]==="order"?q[4]:[q[4]]}))}),"站務日誌",lv);
  }));
  say("寫下今天工作的地點、旅客的困難、你怎麼幫忙，還有自己的心得。","站務日誌","高年級：還沒寫日誌時");
  // 延伸練習題庫（老師沒有自訂題目時從這裡抽題，選項會洗牌）
  P.pool.forEach((list,i)=>list.forEach(q=>P.routes.forEach(route=>
    question(P.materialize(q,route),"月臺值勤延伸練習","第"+(i+1)+"站，"+levels[q.g],true))));
  settleOptions();
  // 站內巡檢：告示（改字前、改到一半、改好後）、找錯字、改字和旅客問答
  const patrolSrc=read("patrol.js");
  const stops=eval(between(patrolSrc,"const stops=[","\n const bank").replace(/^const stops=/,"").replace(/;\s*$/,""));
  const SIGN="站內巡檢告示",HALL="站內巡檢題目";
  ["請點出錯字，或選「沒有錯字」。","再找一個錯字。","每個詞都合適，保留原來的告示。","找到了！想想這裡應該用哪個字。","讀一讀，找出用錯的詞。",
   "把選項放回原句試一試。","再讀一遍告示，找出和問題有關的詞。","還有字不合適，再找一找。","在這裡用得對，再讀一次。","試著讀一讀換字後的詞。",
   "把句子慢慢讀一遍。","逐個詞檢查，看看字和意思能不能配合。","每個詞都說得通，可以選「沒有錯字」。","六張告示都檢查好了，回去向站長交班吧！"].forEach(t=>say(t,HALL,"共用"));
  stops.forEach(s=>{piece(s[2]+"。",HALL,"筆記本的標題");say("還要檢查"+s[2]+"的告示。",HALL,"筆記本")});
  window.StationPatrolBank.forEach((sets,g)=>sets.forEach(set=>set.stops.forEach(([rawText,edits,readings],i)=>{
    const note=levels[g]+(g?" 題組 "+set.id:"")+"，"+stops[i][2];
    const typos=[];let text="";
    rawText.split(/(\[[^\]]+\])/).forEach(part=>{
      if(/^\[.+\]$/.test(part)){typos.push({charIndex:Array.from(text).length,wrongChar:part.slice(1,-1),edit:edits[typos.length]});text+=part.slice(1,-1)}
      else text+=part;
    });
    for(let mask=0;mask<1<<typos.length;mask++){
      const chars=Array.from(text);
      typos.forEach((t,k)=>{if(mask>>k&1)chars[t.charIndex]=t.edit[0]});
      say(chars.join(""),SIGN,note);
    }
    const chars=Array.from(text);
    typos.forEach(t=>{
      const [correctChar,options,hint,explanation]=t.edit;
      say("看看「"+chars.slice(Math.max(t.charIndex-1,0),t.charIndex+2).join("")+"」。",HALL,note);
      say(hint,HALL,note);
      say("請檢查「"+t.wrongChar+"」這個字。",HALL,note);
      say("把「"+t.wrongChar+"」換成哪個字？",HALL,note);
      joinedList([...options],HALL,note);
      say(explanation,HALL,note);
      chars[t.charIndex]=correctChar;
    });
    for(const [,prompt,options,hint,why] of readings){
      say(prompt,HALL,note);joinedList(options,HALL,note);say(hint,HALL,note);say(why,HALL,note);
    }
  })));
  // 四方探索：四個區域的告示、旅客的問題、選項和解析
  const WING="四方探索題目";
  const wingQuestions=eval(between(read("wings.js"),"const questions=[","window.createWingTour").replace(/^const questions=/,"").replace(/;\s*$/,""));
  wingQuestions.forEach((area,a)=>area.forEach(([clue,prompt,choices,explain],g)=>{
    const note=["北","東","南","西"][a]+"區，"+levels[g];
    say(clue,WING,note);say(prompt,WING,note);joinedList(choices,WING,note);say(explain,WING,note);
  }));
  for(const f of fresh){
    const id=String(++n).padStart(4,"0");
    rows.push({id,cat:f.cat,speaker:"master",text:f.text,file:id+".m4a",note:f.note});
  }
}
// voice-lines.js：[檔名, 說話的人代號, 台詞]
const js="// 由 開發資料/產生語音清單.js 產生，請不要手動修改。\n// 每一列：[音檔（放在 voice 資料夾）, 說話的人, 台詞]\nwindow.StationVoiceLines="+JSON.stringify(rows.map(r=>[r.file,r.speaker,r.text]))+";\n";
fs.writeFileSync(process.argv[3]||path.join(root,"voice-lines.js"),js.replace(/\],\[/g,"],\n["));
const q=s=>/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
const chars=t=>[...t].filter(c=>/[\u3400-\u9fff]/.test(c)).length;
const csv="\ufeff"+["編號,檔名,類別,說話的人,台詞,字數,備註",...rows.map(r=>[r.id,r.file,r.cat,SPEAKERS[r.speaker],r.text,chars(r.text),r.note].map(String).map(q).join(","))].join("\r\n");
const out=process.argv[2]||path.join(root,"開發資料","角色語音台詞清單.csv");
fs.writeFileSync(out,csv);
console.log("音檔 "+rows.length+" 個，台詞 "+n+" 句，共 "+rows.reduce((a,r)=>a+chars(r.text),0)+" 字。");
