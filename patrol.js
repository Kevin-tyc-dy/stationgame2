// 依年級與題組建立六站巡檢。改好告示後，逐題回答旅客的問題。
window.createPatrol=function({dialog,bar,game,room,levels,btn,paint,zh,speak,settings,silence,close,book,prefs,adjust,repick}){
 const stops=[
   ["n1","售票處","臺鐵售票處","購票須知"],["n2","高鐵入口","高鐵入口","進站提醒"],
   ["e1","轉乘口","捷運轉乘口","轉乘指引"],["e2","閘門","捷運閘門","通行須知"],
   ["s3","禮品店","伴手禮專櫃","購物提醒"],["s1","服務台","旅客服務台","失物招領"]
 ];
 const bank=window.StationPatrolBank;
 // 班級學生和自由練習分開記錄，瀏覽器拒絕儲存時仍能在本頁輪替。
 const recent=new Map();
 let picked=null;
 const rotationKey=()=> "tpe_patrol_last_set_"+prefs().grade+"_"+room.identity(prefs().grade);
 const setTitle=t=>t.id+"　"+t.title;
 const sizeOf=t=>t.stops.reduce((n,[,edits,readings])=>n+Math.max(1,2*edits.length)+readings.length,0);
 function selected(){
   const sets=bank[prefs().grade];
   if(sets.length===1)return sets[0];
   if(picked)return sets.find(t=>t.id===picked);
   const k=rotationKey();
   let id=recent.get(k);
   if(!id)try{id=localStorage.getItem(k)}catch{}
   // 首次從新加入的校外教學開始，之後依序輪替。
   const last=Math.max(0,sets.findIndex(t=>t.id===id));
   return sets[(last+1)%sets.length];
 }
 function setMenu(){
   const g=prefs().grade;
   if(!g)return "";
   const current=selected();
   return '<div class="patrol-sets"><div><b>巡檢題組</b><span>本輪 '+sizeOf(current)+' 題　·　下輪自動換組</span></div>'+
     '<div role="group" aria-label="選擇巡檢題組">'+bank[g].map(t=>btn("pack"+t.id,
       '<span>'+t.id+'</span>'+t.title,"",'aria-pressed="'+(t===current)+'"')).join("")+'</div></div>';
 }
 function chooseSet(id){
   picked=bank[prefs().grade].some(t=>t.id===id)?id:null;
 }
 function briefing(){
   const t=selected();
   if(!prefs().grade)return "早安！黃衣旅客帶著同學來搭車。請陪他走一圈大廳，檢查六張告示，再回答他的問題。沒印錯的字要保留喔！";
   return ({
     A:"早安！車站快開門了。請和黃衣旅客一起核對新貼的告示，看看哪些字需要修改。",
     B:"今天有學生來校外教學。黃衣旅客負責帶隊，請你檢查告示，幫他向同學說清楚規定。",
     C:"外面下起大雨，車站有了新安排。請檢查告示，再幫黃衣旅客讀懂臨時通知。"
   })[t.id]+"每站要回答"+(prefs().grade===1?"三":"四")+"個問題，才能蓋章。";
 }
 const route=(count=0)=>'<ol class="route">'+stops.map(([,s],i)=>'<li class="'+(i<count?'done':i===count?'now':'')+'"><b>'+(i<count?'✓':i+1)+'</b>'+s+'</li>').join("")+'</ol>';
 const key=()=>"tpe_patrol_finished_"+prefs().grade;
 const tag=()=>"站內巡檢　/　"+levels[prefs().grade]+(report?.patrolSet?"　/　"+book.escape(report.patrolSet):"");
 const tools=()=>'<div class="tools">'+btn("read","聽一遍","headbtn")+btn("settings","閱讀設定","headbtn")+'</div>';
 let report,missions,index,qIndex,stage="",previous="",feedback="",speech="",expanded=false,selection,pending="",photos=[],stored=true;
 function shuffled(list){
   const a=list.slice();
   for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
   return a;
 }
 function last(){
   if(room.student)return room.lastPatrol;
   try{return JSON.parse(localStorage.getItem(key()))}catch{return null}
 }
 function makeTask(m,i,set){
   const readings=set.stops[i][2];
   const questions=[], chars=Array.from(m.question.text);
   function add(kind,skill,prompt,solution,explain,hints,choices=[]){
     questions.push({kind,skill,prompt,solution,explain,help:hints,choices:shuffled(choices),clue:chars.join(""),
       id:"hall-"+prefs().grade+"-"+set.id+"-"+m.spot.id+"-"+questions.length,attempts:0,errors:[],hints:0,firstTry:null,completed:false});
   }
   if(!m.typos.length)add("find","檢查用字","哪一個字印錯了？","沒有錯字","每個詞都合適，保留原來的告示。",
     ["把句子慢慢讀一遍。","逐個詞檢查，看看字和意思能不能配合。","每個詞都說得通，可以選「沒有錯字」。"]);
   m.typos.forEach((t,n)=>{
     const phrase=chars.slice(Math.max(t.charIndex-1,0),t.charIndex+2).join("");
     add("find","找出錯字",n?"還有哪個字印錯了？":"哪一個字印錯了？",t.wrongChar,"找到了！想想這裡應該用哪個字。",
       ["讀一讀，找出用錯的詞。","看看「"+phrase+"」。"+t.hint,"請檢查「"+t.wrongChar+"」這個字。"]);
     add("fix","辨別字義","把「"+t.wrongChar+"」換成哪個字？",t.correctChar,t.explanation,
       ["把選項放回原句試一試。",t.hint,t.explanation],t.options);
     chars[t.charIndex]=t.correctChar;
   });
   for(const [skill,prompt,options,hint,why] of readings){
     add("apply",skill,prompt,options[0],why,["再讀一遍告示，找出和問題有關的詞。",hint,why],options);
   }
   return {title:stops[i][2],sentence: chars.join(""),questions,hints:0,completed:false};
 }
 const task=()=>report.tasks[index];
 const question=()=>task().questions[qIndex];
 const current=()=>missions[index];
 const count=()=>report.tasks.filter(t=>t.completed).length;
 const currentText=()=>{
   const chars=Array.from(current().question.text);
   current().typos.filter(t=>t.fixed).forEach(t=>chars[t.charIndex]=t.correctChar);
   return chars.join("");
 };
 function record(){
   report.date=new Date().toISOString();
   room.save(report,id=>{
     if(id!==room.runId)return;
     stored=false;
     if(stage==="result")showReport();
   });
   if(!room.student&&count()===6){
     try{localStorage.setItem(key(),JSON.stringify(report))}catch{stored=false}
   }
   saveProgress();
 }
 // 中途離開保留進度：作答過才保存，交班完成就清除。巡檢前的告示照片不保存。
 const TRIP="站內巡檢";
 let progressSaved=false;
 function saveProgress(){
   if(!started||!report)return;
   if(count()===6){room.clearProgress(TRIP,prefs().grade,routeId);progressSaved=false;return}
   if(!report.tasks.some(t=>t.questions.some(q=>q.attempts||q.hints)))return;
   progressSaved=room.saveProgress(TRIP,prefs().grade,routeId,{set:routeId,report,fixed:missions.map(m=>m.typos.filter(t=>t.fixed).map(t=>t.charIndex))});
 }
 // 上次離開時輪替已換到下一組，所以每個題組都找一次，取最近保存的那一份。
 function saved(){
   const g=prefs().grade,sets=bank[g];
   return sets.map(t=>room.loadProgress(TRIP,g,t.id))
     .filter(p=>p&&sets.some(t=>t.id===p.set)&&Array.isArray(p.fixed)&&Array.isArray(p.report?.tasks)&&p.report.tasks.length===6&&p.report.tasks.some(t=>!t.completed))
     .sort((a,b)=>String(b.saved).localeCompare(String(a.saved)))[0]||null;
 }
 function forget(p){room.clearProgress(TRIP,prefs().grade,p.set)}
 function continueRoute(p){
   report=p.report;
   missions.forEach((m,i)=>{
     const fixed=p.fixed[i]||[];
     m.typos.forEach(t=>{if(fixed.includes(t.charIndex)){t.fixed=true;game.repairPatrol(i,t)}});
     if(report.tasks[i].completed)game.approvePatrol(i,true);
   });
   index=Math.max(0,report.tasks.findIndex(t=>!t.completed));
   const rows=task().questions,open=rows.findIndex(q=>!q.completed);
   qIndex=open<0?rows.length-1:open;
   // 停在「動手改字」之前時，接回剛才找到的錯字。
   if(rows[qIndex].kind==="fix")selection=current().typos.find(t=>!t.fixed&&t.wrongChar===rows[qIndex-1]?.solution)||current().typos.find(t=>!t.fixed)||null;
   started=true;room.resumeRun(p.run);progressSaved=true;
   game.targetPatrol(index,true,true);
   field();
 }
 // 四方探索是支線：完成這幾站後，全站地圖上相鄰區域的探索章會亮起（沒亮的區域仍可前往）。
 // 站別索引 → [區域編號, 方向]：售票處→北、轉乘口→東、禮品店→西、服務台→南。
 const LIGHT={0:[0,"北"],2:[1,"東"],4:[3,"西"],5:[2,"南"]};
 // 低年級在平板、手機上：功能列只留任務按鈕、筆記本和閱讀設定，全站地圖改放在筆記本裡。
 const junior=()=>prefs().grade===0&&!!window.STATION_PERF?.touchDevice;
 function lightNote(i){
   if(LIGHT[i])game.toast(LIGHT[i][1]+"通道的探索章亮起了，"+(junior()?"想去的話，打開筆記本裡的全站地圖。":"想去的話打開全站地圖。"));
 }
 const lit=()=>new Set(Object.entries(LIGHT).filter(([i])=>report?.tasks[i]?.completed).map(([,v])=>v[0]));
 const tour=window.createWingTour({game,room,levels,prefs,btn,paint,dialog,bar,zh,close,speak,settings,adjust,shuffled,lit,
   back(keepPosition=false){
     if(keepPosition)return field();
     if(!started)beginRoute();
     game.returnPatrol(index,prefs().mode);
     field();
   }});
 let started=false,routeId;
 function beginRoute(){
   started=true;room.beginPatrol();
   if(prefs().grade){
     const k=rotationKey(),id=routeId;
     recent.set(k,id);
     try{localStorage.setItem(k,id)}catch{}
   }
   record();
 }
 function start(explore=false,resume=null){
   const {grade,mode}=prefs();
   const set=(resume&&bank[grade].find(t=>t.id===resume.set))||selected();
   const plan=set.stops.map(([rawText,edits],i)=>({
     rawText,spot:stops[i][0],signTitle:stops[i][3],
     typos:edits.map(([correctChar,options,hint,explanation])=>({correctChar,options:[...options],hint,explanation}))
   }));
   routeId=set.id;started=false;tour.reset();
   missions=game.startPatrol(plan,mode,explore);
   report={tasks:missions.map((m,i)=>makeTask(m,i,set)),grade:levels[grade]};
   if(grade)report.patrolSet=setTitle(set);
   picked=null;
   stored=true;photos=[];index=qIndex=0;expanded=false;feedback="";selection=null;
   pending="";stage="field";
   if(explore)return tour.enter(-1,false,true);
   progressSaved=false;
   if(resume&&set.id===resume.set)return continueRoute(resume);
   beginRoute();field();
 }
 function field(){
   close();stage="field";
   const {mode}=prefs(),keys=mode==="fps",done=task().completed;
   const label=done?(index===5?"向站長交班":"前往"+stops[index+1][1]):"檢查"+stops[index][1];
   bar.hidden=false;
   if(junior()){bar.innerHTML=btn("notes","筆記本")+btn("readset","閱讀設定")+btn("ask",label+"　→","primary");return game.resume()}
   bar.innerHTML=btn("quit","離開")+btn("map","全站地圖"+(keys?" [P]":""))+btn("notes","筆記本"+(keys?" [B]":""))+
     (!done&&mode!=="guide"?btn("locate","帶我去"+(keys?" [G]":"")):"")+
     btn("ask",label+(keys?" [E]":"　→"),"primary");
   game.resume();
 }
 function inspect(tile){
   if(tour.active)return tour.ask();
   if(stage!=="field")return;
   if(task().completed){
     if(index===5){game.pause();return showReport()}
     index++;qIndex=0;feedback="";selection=null;
     game.targetPatrol(index,prefs().mode==="guide");
     return field();
   }
   if(!game.nearPatrol(index))return;
   game.pause();
   // 照片在背景轉檔，先記成 true 避免重拍，轉好後換成照片網址。
   if(!photos[index]){const i=index,list=photos;list[i]=true;Promise.resolve(game.patrolPhoto()).then(url=>{if(list[i]===true)list[i]=url})}
   stage="task";expanded=false;
   // 點 3D 看板可直接選字，按鍵和互動鈕則打開可放大的整句。
   if(tile?.missionIndex===index&&!tile.isPunct&&question().kind==="find"&&!question().completed&&
      !current().typos.some(t=>t.fixed&&t.charIndex===tile.charIndex))pending="char"+tile.charIndex;
   exercise(true);
 }
 function sign(q){
   const line=currentText();
   const tiles=[...line].map((ch,i)=>{
     const t=current().typos.find(t=>t.charIndex===i);
     const label=zh(ch,line,i);
     if(!/[\u3400-\u9fff]/.test(ch))return '<span>'+ch+'</span>';
     const kind=t?.fixed?"repaired":t&&(q.kind==="fix"||q.completed)&&t===selection?"marked":"";
     if(q.kind!=="find"||q.completed||t?.fixed)return '<span class="'+kind+'">'+label+'</span>';
     return btn("char"+i,label,"tile"+(feedback&&selection===i?" check":""),'aria-pressed="'+(pending==="char"+i)+'"');
   });
   return '<div class="inspection-board"><div>'+stops[index][3]+'</div><div class="letters">'+tiles.join("")+'</div></div>';
 }
 function exercise(announce=false){
   const q=question(),ok=q.completed,find=q.kind==="find",apply=q.kind==="apply";
   const rows=task().questions,final=qIndex===rows.length-1;
   const progress=(index+1)+" / 6　"+task().title+(report.patrolSet?'<small class="format">第 '+(qIndex+1)+' / '+rows.length+' 題</small>':"");
   // 選字時以告示前後文標音，例如「歸還」的「還」。
   function choiceText(word){
     if(q.kind!=="fix")return zh(word);
     const line=[...currentText()],at=selection.charIndex;
     line[at]=word;
     return zh(word,line.join(""),at);
   }
   const choices=find?(!ok?btn("clean",zh("沒有錯字"),"clean",'aria-pressed="'+(pending==="clean")+'"'):""):
     '<div class="choices '+(apply?"long":"repairs")+'">'+q.choices.map((s,i)=>btn("choice"+i,
       '<b>'+"ABC"[i]+'</b><span>'+choiceText(s)+'</span>',"choice",'aria-pressed="'+(ok?s===q.solution:pending==="choice"+i)+'" '+(ok?"disabled":""))).join("")+'</div>';
   const note=ok?q.explain:feedback||q.help[q.hints-1]||"";
   const prompt=find?(q.prompt.startsWith("還")?"再找一個錯字。":"請點出錯字，或選「沒有錯字」。"):q.prompt;
   const questionBox=apply?'<div class="exchange"><div id="portrait" aria-hidden="true"></div><div class="bubble"><div class="speaker">黃衣旅客</div>'+zh(prompt)+'</div></div>':'<h3 class="prompt">'+zh(prompt)+'</h3>';
   let content=(expanded?settings():"")+sign(q)+questionBox+choices+
      (note?'<div role="status" class="feedback '+(ok?"good":"hint")+'">'+zh(note)+'</div>':"");
   const next=final?"收下巡檢章":apply?"下一題":find&&selection!=null?"動手改字":rows[qIndex+1].kind==="find"?"繼續檢查":"回答旅客";
   paint(progress,content,btn("back","回現場")+btn("notes","筆記本")+
     (ok?btn("next",next+"　→","primary"):btn("hint","提示 "+q.hints+"/3","",q.hints===3?"disabled":"")+btn("check","確認答案","primary",pending?"":"disabled")),
     tag()+"　/　"+q.skill,tools());
   dialog.classList.add("patrol");
   if(apply)game.patrolGuest(dialog.querySelector("#portrait"),ok);
   if(ok||feedback)dialog.querySelector(".feedback")?.scrollIntoView({block:"center"});
   else dialog.scrollTop=0;
   speech=ok?currentText()+q.explain:currentText()+prompt+q.choices.join("。")+(note?"。"+note:"");
   if(announce&&prefs().auto)speak(note||speech,{guest:apply&&!note});
 }
 function choose(cmd){
   pending=cmd;
   feedback="";
   const list=dialog.querySelectorAll(".tile,.choice,.clean");
   for(const b of list){
     b.classList.remove("check");
     b.setAttribute("aria-pressed",String(b.dataset.do===cmd));
   }
   dialog.querySelector('[data-do="check"]').disabled=false;
   const note=dialog.querySelector(".feedback");
   if(note&&!question().hints)note.remove();
 }
 function answer(cmd){
   const q=question(),m=current();
   if(q.completed||!cmd)return;
   pending="";
   let value,ok;
   if(q.kind==="find"){
     const pos=cmd==="clean"?-1:Number(cmd.slice(4));
     const left=m.typos.filter(t=>!t.fixed),chosen=left.find(t=>t.charIndex===pos);
     value=pos<0?"沒有錯字":currentText()[pos];
     ok=chosen!==undefined||(!left.length&&pos<0);
     selection=ok?chosen:pos;
     if(chosen){
       // 同一張告示的兩個錯字可以任選順序，逐題保留當時的句子與作答紀錄。
       const rows=task().questions;
       const j=rows.findIndex((r,i)=>i>=qIndex&&r.kind==="fix"&&r.solution===chosen.correctChar);
       if(j!==qIndex+1){
         const other=rows[j-1];
         for(const k of ["id","solution","help"])[q[k],other[k]]=[other[k],q[k]];
         [rows[qIndex+1],rows[j]]=[rows[j],rows[qIndex+1]];
       }
       q.solution=chosen.wrongChar;
     }
   }else{
     value=q.choices[Number(cmd.slice(6))];ok=value===q.solution;
   }
   q.clue=currentText();
   if(!q.attempts)q.firstTry=ok;
   q.attempts++;q.completed=ok;
   feedback="";
   if(!ok){
     q.errors.push(value);
     feedback=q.kind==="find"?(cmd==="clean"?"還有字不合適，再找一找。":"「"+value+"」在這裡用得對，再讀一次。"):
       q.kind==="fix"?"試著讀一讀換字後的詞。"+selection.hint:"再想一想。"+q.help[1];
   }else if(q.kind==="fix"){
     selection.fixed=true;game.repairPatrol(index,selection);
   }
   record();exercise(true);
 }
 function next(){
   const q=question();
   if(!q.completed)return;
   if(qIndex===task().questions.length-1&&task().questions.every(r=>r.completed)){
     task().completed=true;game.approvePatrol(index);
     record();
     // 低年級完成第 3 站後休息一下；選「下次再做」時，進度已由第 3 階段保存。
     if(prefs().grade===0&&index===2&&count()<6)return restPage();
     field();lightNote(index);
     return;
   }
   if(q.kind==="fix")selection=null;
   qIndex++;feedback="";expanded=false;dialog.scrollTop=0;exercise(true);
 }
 function entries(showPhotos){
   return report.tasks.map((t,i)=>{
     if(!t.completed)return "";
     const changes=t.questions.filter(q=>q.kind==="fix").map(q=>q.solution).join("、");
     const readings=t.questions.filter(q=>q.kind==="apply");
     const review=readings.length<2?"":'<details class="patrol-review"><summary>旅客問答　首次答對 '+readings.filter(q=>q.firstTry).length+' / '+readings.length+' 題</summary>'+
       readings.map((q,j)=>'<div><b>'+(j+1)+'　'+book.escape(q.skill)+(q.firstTry?"":"　·　再練習")+'</b><p>'+zh(book.escape(q.prompt))+'</p><p>正解　'+zh(book.escape(q.solution))+'</p><p>'+zh(book.escape(q.explain))+'</p></div>').join("")+'</details>';
     return '<article class="signed">'+(showPhotos&&typeof photos[i]==="string"?'<img alt="巡檢前的告示" src="'+photos[i]+'">':"")+
      '<div><b>✓ '+(i+1)+"　"+book.escape(t.title)+'</b><div>'+zh(book.escape(t.sentence))+'</div><p>'+
      (changes?"修正用字　"+book.escape(changes):"檢查無誤")+(review?"":'　·　'+book.escape(t.questions.at(-1).explain))+'</p>'+review+'</div></article>';
   }).join("");
 }
 function notes(){
   previous=stage;
   if(stage==="field")game.pause();
   stage="notes";
   const line=count()===6?"六張告示都檢查好了，回去向站長交班吧！":"還要檢查"+stops[count()][2]+"的告示。";
   speech=line+report.tasks.filter(t=>t.completed).map(t=>t.title+"。"+t.sentence).join("");
   paint("站務筆記本",route(count())+'<div class="clue">'+zh(line)+'</div>'+entries(true),
     (junior()&&previous==="field"?btn("map","全站地圖"):"")+btn("return",previous==="task"?"返回題目":"回現場","primary"),tag(),btn("read","聽一遍","headbtn"));
   dialog.scrollTop=0;
 }
 function showReport(archive=false){
   if(archive){report=last();if(!report)return}
   stage=archive?"archive":"result";bar.hidden=true;
   const qs=report.tasks.flatMap(t=>t.questions),again=qs.find(q=>q.firstTry===false);
   const review=again&&report.tasks.find(t=>t.questions.includes(again));
   const comment="六張告示都檢查好了！"+(again?"再讀一次"+review.title+"的告示。"+review.sentence:"你仔細讀完每張告示，也幫旅客解決了問題。");
   speech=comment+report.tasks.map(t=>t.title+"。"+t.sentence).join("");
   paint("巡檢完成，謝謝你！",book.master(zh(book.escape(comment)))+route(6)+
    '<div class="clue">首次答對 '+qs.filter(q=>q.firstTry).length+" / "+qs.length+" 題　·　提示 "+qs.reduce((n,q)=>n+q.hints,0)+" 次</div>"+
    (!stored&&!archive?'<div class="feedback retry">這次的紀錄無法完整儲存，請先列印或另存成果。</div>':"")+entries(false),
     (archive?btn("pick","返回設定"):btn("again","再巡一次"))+btn("print","列印成果")+btn("home","返回首頁","primary"),
      tag()+"　/　"+(archive?"上次成果":"交班紀錄"),btn("read","聽一遍","headbtn"));
   dialog.classList.add("patrol-report","outcome");dialog.scrollTop=0;
   game.stationMaster(dialog.querySelector("#portrait"),true);
   if(!archive&&prefs().auto)speak(comment,{guest:true});
 }
 function restPage(){
   game.pause();stage="rest";
   paint("休息一下","<p>"+zh("你已經完成 3 站了。可以繼續巡檢，也可以下次再做。")+"</p>",btn("later","下次再做")+btn("goon","繼續","primary"),tag());
 }
 function readingPage(){
   if(stage==="field")game.pause();
   stage="readset";
   paint("閱讀設定",settings(),btn("quit","離開")+btn("back","回現場","primary"),tag());
 }
 function quit(){
   game.pause();stage="quit";
   paint("要離開巡檢嗎？","<p>"+(progressSaved&&count()<6?"進度已保存，下次報到可以從第 "+(count()+1)+" 站繼續。":"下次報到會從第一張告示開始。")+"</p>",btn("home","離開巡檢")+btn("back","繼續巡檢","primary"),tag());
 }
 function reset(){
   tour.reset();stage="";photos=[];missions=report=selection=null;bar.hidden=true;
 }
 function dispatch(cmd){
   if(tour.active&&cmd!=="home"){silence();return tour.dispatch(cmd)}
   if(cmd==="map"&&(stage==="field"||stage==="notes"&&junior()))return tour.map();
   if(cmd==="read")return speak(speech,{guest:stage==="result"||stage==="archive"||stage==="task"&&question().kind==="apply"&&!question().completed});
   silence();
   if(cmd==="later")cmd="home";
   if(cmd==="home"||cmd==="again"||cmd==="pick"){
     reset();close();
     if(cmd==="home")room.logout();
     if(cmd!=="pick")game.home();
     if(cmd!=="home")repick();
     return;
   }
   if(cmd==="print")return window.print();
   if(cmd==="ask")return inspect();
   if(cmd==="locate")return game.targetPatrol(index,true);
   if(cmd==="quit")return quit();
   if(cmd==="back")return field();
   if(cmd==="notes")return notes();
   if(cmd==="return"){stage=previous;return stage==="task"?exercise():field()}
   if(stage==="rest"&&cmd==="goon"){field();return lightNote(index)}
   if(cmd==="readset")return readingPage();
   if(stage==="readset"){adjust(cmd);return readingPage()}
   if(stage!=="task")return;
   if(cmd==="next")return next();
   if(cmd==="hint"){
     const q=question();if(q.completed||q.hints>=3)return;
     q.hints++;task().hints++;feedback=q.help[q.hints-1];record();return exercise(true);
   }
   if(cmd==="check")return answer(pending);
   if(cmd==="clean"||cmd.startsWith("char")||cmd.startsWith("choice"))return choose(cmd);
   if(cmd==="settings")expanded=!expanded;
   else adjust(cmd);
   exercise();
   if(expanded)dialog.scrollTop=0;
 }
 return {start,inspect,dispatch,reset,route,last,setMenu,chooseSet,saved,forget,
   roam(){if(stage==="field"&&!tour.active)tour.roam()},
   get intro(){return briefing()},
   get title(){return prefs().grade?setTitle(selected())+"　·　"+sizeOf(selected())+" 題":"開站前的六張告示"},
   history:()=>showReport(true),
   cancel(){if(stage!=="result")dispatch(({archive:"pick",notes:"return"})[stage]||"back")},
   get running(){return !!stage}};
};


// 六個任務使用同一座 3D 大廳。環境與人物只建一次，巡檢結束就隱藏。
window.buildInspectionHall=function({scene,spots,stationCanvas,stationDetails,createTravelerMesh,batchPeople,stride}){
 const root=new THREE.Group();scene.add(root);
 const {add,flush}=stationDetails(root);
 const parts=[
   ["n1","臺鐵售票處","TRA   /   TICKETS",0x17576b,"N2"],
   ["n2","高鐵入口","HIGH SPEED RAIL",0x994415,"N1"],
   ["e1","捷運轉乘","TRANSFER",0x9e3047,"R"],
   ["e2","捷運閘門","METRO   /   GATES",0x165b8a,"BL"],
   ["s3","伴手禮","TAIPEI   /   GIFTS",0x744327,"S"],
   ["s1","旅客服務台","INFORMATION",0x07675f,"S2"]
 ];
 const ink=0x173444,trim=0x536570,cream=0xfff0c9,steel=0xaab9ba,wood=0xad7446;
 const locations={},blocks=[],people=[];
 function panel(sp,x,y,z,w,h,draw){
   const width=1024,height=Math.round(width*h/w);
   const map=stationCanvas(width,height,draw);
   const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
   face.rotation.y=sp.rotY;face.position.copy(point(sp,x,y,z));root.add(face);
 }
 function point(sp,x,y,z){
   const c=Math.cos(sp.rotY),s=Math.sin(sp.rotY);
   return new THREE.Vector3(sp.sx+x*c+z*s,y,sp.sz+z*c-x*s);
 }
 function block(sp,x,z,w,d){
   const p=point(sp,x,0,z),flip=Math.abs(Math.sin(sp.rotY))>.5;
   blocks.push([p.x,p.z,(flip?d:w)*.5+.26,(flip?w:d)*.5+.26]);
 }
 const guest=createTravelerMesh({shirtColor:0xf0b731,hasBackpack:true,portrait:4,casual:true});
 people.push(guest);
 parts.forEach(([id,name,en,color,code],i)=>{
   const original=spots.find(s=>s.id===id);
   const sp=id==="e2"?{...original,sz:10.3}:original,ticket=i===0,shop=i===4,service=i===5;
   // 告示位於櫃臺前方，保留服務台與原本大廳的通行空間。
   const offset=service?4.05:shop?1.52:2.22;
   const anchor=point(sp,-.45,0,offset);
   locations[id]={...sp,sx:anchor.x,sy:1.89,sz:anchor.z};
   function box(mat,x,y,z,w,h,d,lit=false){
     const p=point(sp,x,y,z);
     add(mat,p.x,p.y,p.z,w,h,d,0,sp.rotY,0,lit);
   }
   block(sp,0,0,9,.85);block(sp,-.45,offset,3.5,.2);
   const top=service?4.94:shop?3.98:4.32;
   // 天花懸楣、發光字和洗牆燈
   box(ink,0,top,.06,9.74,.98,1.16);
   box(trim,0,(3.38+top-.49)/2,.02,9.37,top-3.82,.24);
   box(0xe9a953,0,top-.49,.65,9.72,.045,.08,true);
   box(cream,0,top-.51,.30,9.52,.032,.12,true);
   panel(sp,0,top,.65,9.68,.87,(ctx,w,h)=>{
     ctx.fillStyle="#103444";ctx.fillRect(0,0,w,h);
     ctx.fillStyle="#ffce75";ctx.fillRect(0,0,h,h);
     ctx.textBaseline="middle";ctx.fillStyle="#103444";ctx.font="bold 46px Arial";ctx.textAlign="center";ctx.fillText(code,h/2,h*.53);
     ctx.textAlign="left";ctx.fillStyle="#fff9e4";ctx.font="bold 51px Microsoft JhengHei";ctx.fillText(name,124,h*.54);
     ctx.font="bold 24px Arial";ctx.fillStyle="#afdbd7";ctx.fillText(en,132+name.length*53,h*.53);
     ctx.textAlign="right";ctx.fillStyle="#ffe2a7";ctx.font="bold 35px Arial";ctx.fillText("0"+(i+1)+"   /   06",w-22,h*.52);
   });
   for(const s of [-1,1]){
     box(trim,s*4.68,1.8,-.03,.3,3.65,.86);
     box(0xe2d3af,s*4.69,1.9,.42,.21,3.24,.06);
     box(cream,s*4.7,1.92,.46,.044,2.9,.035,true);
   }
   box(ink,0,1.75,-.13,9.2,3.55,.2);
   if(shop){
     for(let r=0;r<4;r++){
       const y=.8+.63*r;
       box(wood,0,y,.17,9.2,.09,.48);
       box(cream,0,y-.06,.35,9.2,.03,.04,true);
       for(let k=0;k<21;k++){
         const x=(k-10)*.423,shade=[0xefc88d,0x968066,0x6b9995,0xd38854,0xc95641][(r+Math.floor(k/4))%5];
         box(shade,x,y+.25,.18,.36,.42,.25);box(0xffefc6,x,y+.26,.313,.20,.16,.02);
         box(0x79412b,x,y+.24,.33,.08,.08,.02);
       }
     }
   }else if(ticket||service){
     // 窗口玻璃、桌板、櫃檯螢幕與窗口號碼
     for(let j=0;j<4;j++){
       const x=(j-1.5)*2.24;
       box(color,x,2.98,.11,2.18,.64,.28);
       panel(sp,x,2.98,.258,2.12,.57,(ctx,w,h)=>{
         ctx.fillStyle=service?"#0d6059":"#164c60";ctx.fillRect(0,0,w,h);
         ctx.fillStyle="#fff5d1";ctx.textAlign="center";ctx.font="bold 151px Microsoft JhengHei";
         ctx.fillText((ticket?["售票","取票","售票","退票"][j]:["諮詢","招領","問路","服務"][j]),w/2,h*.72);
       });
       box(steel,x-1.11,1.35,.05,.09,2.7,.42);
       box(0x426474,x,1.72,.015,2.13,1.89,.05);
       box(0x7496a0,x,2.35,.046,2.12,.2,.02);
       box(ink,x,1.32,.33,.71,.4,.09);
       box(0x98ccca,x,1.32,.38,.65,.34,.016,true);
       box(trim,x,1.09,.26,.08,.24,.09);
       for(let l=0;l<3;l++)box(0x2f5760,x,1.22+l*.08,.4,.48,.016,.014);
     }
     box(ink,0,.51,.25,9.25,1,.45);
     box(wood,0,1,.35,9.4,.11,.67);
     box(cream,0,.88,.50,9.28,.045,.04,true);
     for(let j=0;j<30;j++)box(trim,(j-14.5)*.305,.43,.49,.023,.68,.04);
   }else{
     for(let j=0;j<6;j++){
       const x=(j-2.5)*1.48;
       box(0x547382,x,1.77,.01,1.38,3.46,.1);
       box(0x7694a1,x,1.98,.07,1.35,2.24,.025);
       box(color,x,1.06,.10,1.4,.17,.06);
       box(cream,x,3.23,.14,1.08,.044,.03,true);
       box(trim,x,.53,.74,.36,1.06,1.37);
       box(steel,x,.74,1.41,.34,.68,.05);
       box(ink,x,1.12,.86,.38,.12,1.18);
       box(0x82efbd,x,1.02,1.47,.21,.06,.026,true);
       box(0x92d6d3,x,1.196,1.24,.24,.025,.23,true);
       if(j<5)box(color,x+.74,.59,.67,1.11,.45,.075);
     }
     block(sp,0,1.1,8.1,.8);
   }
   if(ticket||service){
     const clerk=createTravelerMesh({staff:true,shirtColor:0x26384e,portrait:5});
     clerk.position.copy(point(sp,-3.82,0,1.05));clerk.rotation.y=sp.rotY+.50;
     people.push(clerk);
   }
 });
 flush();
 for(const m of people){
   m.userData.head.scale.multiplyScalar(1.18);
   m.userData.body.scale.x*=1.06;
 }
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let arrived=0;
 const update=batchPeople(root,people);
 return {root,locations,guest,
   blocked:(x,z)=>blocks.some(([cx,cz,w,d])=>Math.abs(x-cx)<w&&Math.abs(z-cz)<d),
   visit({spot,boardW}){
     guest.position.copy(point(spot,boardW*.5+.51,0,.99));
     guest.rotation.y=spot.rotY-.42;
     arrived=performance.now();
   },
   frame(){
     const t=(performance.now()-arrived)*.001;
     for(const m of people){
       stride(m,0,0);
       const {arms,elbows,head}=m.userData;
       if(m===guest){
         const wave=reduced.matches?0:Math.min(1,t*3,Math.max(0,3.4-t));
         head.rotation.x-=.09;
         arms[1].rotation.z=.22+wave*(.52+.11*Math.sin(t*6));
         arms[1].rotation.x=-.26-wave*.4;
         elbows[1].rotation.x=-.82-wave*(1.42+.12*Math.cos(t*8));
         arms[0].rotation.x=-.30;elbows[0].rotation.x=-1.02;
       }else{
         arms[0].rotation.x=-.26;elbows[0].rotation.x=-1.2;
         arms[1].rotation.x=-.17;elbows[1].rotation.x=-.61;
       }
     }
     update();
   }
 };
};
