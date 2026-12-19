// 產生角色語音對照表 voice-lines.js 和錄音清單 CSV。
// 用法：在遊戲資料夾執行  node 開發資料/產生語音清單.js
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
// voice-lines.js：[檔名, 說話的人代號, 台詞]
const js="// 由 開發資料/產生語音清單.js 產生，請不要手動修改。\n// 每一列：[音檔（放在 voice 資料夾）, 說話的人, 台詞]\nwindow.StationVoiceLines="+JSON.stringify(rows.map(r=>[r.file,r.speaker,r.text]))+";\n";
fs.writeFileSync(path.join(root,"voice-lines.js"),js.replace(/\],\[/g,"],\n["));
const q=s=>/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
const chars=t=>[...t].filter(c=>/[\u3400-\u9fff]/.test(c)).length;
const csv="\ufeff"+["編號,檔名,類別,說話的人,台詞,字數,備註",...rows.map(r=>[r.id,r.file,r.cat,SPEAKERS[r.speaker],r.text,chars(r.text),r.note].map(String).map(q).join(","))].join("\r\n");
const out=process.argv[2]||path.join(root,"開發資料","角色語音台詞清單.csv");
fs.writeFileSync(out,csv);
console.log("音檔 "+rows.length+" 個，台詞 "+n+" 句，共 "+rows.reduce((a,r)=>a+chars(r.text),0)+" 字。");
