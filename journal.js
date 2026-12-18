"use strict";
// 第六站只用本次值勤的車票、廣播和保管袋。學生寫的文字一律以純文字呈現。
window.StationJournal=(()=>{
  const checks=["寫出今天值勤的地點","介紹遇到的旅客","說清楚旅客的困難","說明我怎麼幫忙","寫出我的感受或收穫"];
  const count=s=>(s.match(/[\p{L}\p{N}]/gu)||[]).length;
  const ready=d=>count(d.text)>=50&&count(d.text)<=100&&checks.every((_,i)=>d.checks[i]);
  const escape=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  function lessons(g,f){
    const {to,train,stop,bag,time}=f,colour=bag.name.split("色")[0]+"色";
    const trip=train+" 次往"+to;
    if(g===0)return [
      ["gap","和我一起寫日誌吧！先想想黃衣旅客說的話。","今天，我幫黃衣旅客搭車去＿＿。",["新竹",to,"宜蘭"],1,"「去」的後面可以放地名。旅客要去"+to+"。",["旅客想去哪裡？","打開筆記本，找出車票。","從臺北出發，箭頭後面是要去的地方。"],"寫出地點","要填的是旅客要去的地方。再看一次車票。"],
      ["gap","車門開了，大家怎麼做？","我提醒大家，先讓旅客下車，＿＿排隊上車。",["再","先","不再"],0,"「先」和「再」說出做事的順序。",["想想車門前的隊伍。","哪一件事要等一等？","先下車，做完了再上車。"],"寫出順序","下車在前，上車在後。哪個詞能接著說下去？"],
      ["gap","最後，還記得你在長椅上找到什麼嗎？","我在長椅上找到一個＿＿的皮夾。",["藍色","黃色",colour],2,"顏色能幫助別人認出皮夾。你把今天的事寫清楚了！",["皮夾是什麼顏色？","可以看筆記本裡的保管袋。","想想失主說的顏色，和紅花一樣。"],"描寫物品","再看一次失物的顏色。"]
    ];
    if(g===1)return [
      ["order","下一班要來了。請從第一次拿起通話機開始，整理今天做過的事。","依照事情發生的順序排好四張卡片。",["引導旅客上車","登記失物","播送廣播","核對車票和看板"],[2,3,0,1],"先廣播，核對車票和看板後才帶旅客上車。列車離站後才接到失物通知。",["翻翻筆記本，找出第一件事。","上車前需要先找到月臺。","先廣播，再核對搭車地點，送旅客上車後才登記失物。"],"整理先後","看看兩件事有沒有顛倒。帶旅客上車前，先做了什麼？"],
      ["pair","你已經排好順序了。加上表示先後的詞語，讓下一班更容易讀懂。","首先，我播送廣播。＿＿，我核對車票和看板。然後，我帶旅客上車。＿＿，我登記失物。",["最後……接著","接著……最後","首先……然後"],1,"「接著」承接前一件事，「最後」放在結尾。",["找出開頭和結尾。","想想廣播之後緊接著做什麼。","用「首先、接著、然後、最後」讀一遍。"],"串連事件","事情還沒做完，可以先用「最後」嗎？"],
      ["gap","你把"+bag.name+"放入保管袋。失主說：「我會到站務室辦理認領。」","最後，我在"+bag.place+"找到皮夾，已經登記，＿＿。",["失主已經領走","還沒找到皮夾","等失主來認領"],2,"「已經」表示做完了。「等」說明下一班還要做的事。",["誰說他會再來？","「會來」和「已來」一樣嗎？","皮夾已經登記，還在保管袋裡。"],"完整交代進度","放進保管袋時，失主已經拿走皮夾了嗎？"]
    ];
    return [
      ["pick","請先整理交班重點。黃衣旅客帶著舊行程單，也帶著改過的車票。","哪一句同時交代了旅客的困難和你的做法？",
        ["黃衣旅客想早點去看奶奶，我請他依照舊行程單候車。","旅客擔心改票後走錯月臺，我核對車票和公告，引導他到 "+stop+" 月臺。","我讀了看板上的公告，"+trip+"，"+time+" 發車。"],1,
        "摘要要保留問題和處理方法。只抄車次與時間，讀者不容易知道你如何幫忙。",["旅客為什麼求助？","舊行程單還可靠嗎？","同時找出擔心的事，以及核對後的行動。"],"選取摘要重點","檢查句子裡是否同時有困難、查證和行動。"],
      ["pick","失主說會到站務室認領。你已經把"+bag.name+"放進 "+bag.code+" 保管袋。","哪一筆紀錄能讓下一班正確接手？",
        ["在"+bag.place+"拾得"+bag.name+"，已登記，待失主認領。","在"+bag.place+"拾得"+bag.name+"，已歸還失主。","有人在月臺遺失皮夾，請下一班派人繼續搜尋。"],0,
        "已保管與已歸還代表不同進度。把地點、物品和下一步寫清楚，就能交班。",["找到和領回是同一件事嗎？","確認皮夾現在由誰保管。","「待認領」表示還要等失主來領。"],"區分事實與推測","紀錄要符合現在的保管狀態，不能把還沒做的事寫成已經完成。"]
    ];
  }
  function compose(g,f,mission){
    const answers=mission.rows.map((a,i)=>{
      const [type,,line,words]=mission.questions[i];
      if(type==="order")return a.selected.map(k=>words[k]);
      const values=words[a.selected[0]].split("……");
      return line.replace(/＿＿/g,()=>values.shift());
    });
    if(g===0)return "我在"+f.from+"車站播送廣播。"+answers[0]+"我帶他到 "+f.stop+" 月臺。"+answers[1]+answers[2]+"我把皮夾交到站務室。";
    return answers[1].replace("核對車票和看板","核對車票和看板，確認往"+f.to+"的列車在 "+f.stop+" 月臺").replace("最後，我登記失物。",answers[2]);
  }
  function facts(ticket,stop,announcement,direction,bag,conversation){
    return {...ticket,stop,announcement,direction,bag,
      events:[announcement,conversation,ticket.train+" 次　"+ticket.time+"　"+stop+" 月臺　"+ticket.coach,direction,bag.place+" · "+bag.name+(bag.detail?" · "+bag.detail:"")+" · "+bag.code+" 待認領"]};
  }
  function saving(d){
    const n=count(d.text);
    return n+" 字"+(n<50?"，再寫 "+(50-n)+" 字":n>100?"，請刪減 "+(n-100)+" 字":"，字數符合")+
      "　·　自我檢查 "+d.checks.filter(Boolean).length+" / "+checks.length;
  }
  function editor(d,f){
    return '<div class="journal-desk"><div><label for="journal-text"><b>我的站務日誌</b>　50～100 字</label>'+
      '<textarea id="journal-text" rows="6" placeholder="今天，我在'+f.from+'車站值勤……" maxlength="600" autocomplete="off">'+escape(d.text)+'</textarea>'+
      '<div id="word-status" role="status">'+saving(d)+'</div><div class="writing-note">標點與空白不計。請用自己的話寫，不用填姓名。</div></div>'+
      '<fieldset><legend>交班前，我檢查過了</legend>'+checks.map((s,i)=>'<label><input type="checkbox" value="'+i+'" '+(d.checks[i]?'checked':'')+'>'+s+'</label>').join("")+'</fieldset></div>'+
      '<details class="event-log"><summary>回顧五件事　·　點開看線索</summary>'+timeline(f.events)+'</details>'+
      '<div class="fine" id="save-status"></div>';
  }
  function timeline(events){
    return '<ol class="duty-log">'+events.map((s,i)=>'<li><b>'+["廣播","問路","查車次","乘車","失物"][i]+'</b><span>'+escape(s)+'</span></li>').join("")+'</ol>';
  }
  // 每枚徽章都有一個和任務相同的圖形。
  const marks=[
    '<path d="M6 12h7l13-6v20l-13-6H6zM10 20l2 7h5l-2-6M13 12v8M30 12q3 4 0 8"/>',
    '<path d="M6 18v-3a10 10 0 0 1 20 0v4M26 20q0 8-9 8"/><rect x="4" y="15" width="6" height="10" rx="3"/><rect x="22" y="15" width="6" height="10" rx="3"/>',
    '<rect x="4" y="6" width="24" height="19" rx="2"/><path d="M4 12h24M10 12v13M14 16h9M14 20h5M16 25v4"/>',
    '<rect x="6" y="4" width="20" height="21" rx="5"/><path d="M6 10h20M6 17h20M16 10v7M12 25l-4 4M20 25l4 4M11 21h1M20 21h1"/>',
    '<circle cx="14" cy="14" r="9"/><path d="m21 21 7 7M10 14l3 3 5-6"/>',
    '<path d="M16 5H6v23h20V17M12 22l2-7L25 4l4 4-11 12zM22 7l4 4"/>'
  ];
  const colors=["#a04a26","#146b67","#325f89","#855697","#b24958","#0c7269"];
  function icon(i){
    return '<svg viewBox="0 0 36 36" aria-hidden="true"><g transform="translate(2 2)" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">'+marks[i]+'</g></svg>';
  }
  function picture(i){
    const train='<path d="M5 54H119" stroke="#497081" stroke-width="4"/><rect x="10" y="12" width="103" height="40" rx="10" fill="#fffcf1"/><path d="M10 36H113" stroke="#e28b41" stroke-width="5"/><g fill="#1a5061"><rect x="17" y="19" width="20" height="12" rx="3"/><rect x="44" y="19" width="20" height="12" rx="3"/><rect x="74" y="17" width="27" height="35" rx="3"/></g>';
    const platform='<path d="M15 50H109M28 49v9m68-9v9" stroke="#335566" stroke-width="5"/><rect fill="#c98746" x="14" y="20" width="96" height="21" rx="3"/><rect fill="#d69956" x="12" y="43" width="100" height="6" rx="2"/><rect x="41" y="22" width="37" height="22" rx="4" fill="#c23f39"/><rect x="65" y="30" width="14" height="8" fill="#f6c464" rx="2"/><circle cx="69" cy="34" r="2" fill="#8d4934"/>';
    return '<svg class="log-art" viewBox="0 0 124 66" role="img" aria-label="'+["列車","旅客下車","長椅上的皮夾"][i]+'"><rect width="124" height="66" rx="9" fill="#d1e9e6"/>'+(i===2?platform:train+(i===1?'<circle cx="87" cy="28" r="6" fill="#ffd0a1"/><path d="M87 39V53m-5 6 5-7 6 7" stroke="#fdb73c" stroke-width="7" stroke-linecap="round"/><path d="M75 46H57l6-6m-6 6 6 6" fill="none" stroke="#0e7567" stroke-width="4"/>':""))+'</svg>';
  }
  const percent=(a,b)=>Math.round(100*a/b)+"%";
  function feedback(r){
    const needs=r.tasks.map(t=>t.questions.filter(q=>!q.firstTry).length);
    const best=needs.indexOf(0),practice=needs.indexOf(Math.max(...needs));
    const tips=["廣播時，讀完一句再檢查字詞和停頓。","問路時，先聽旅客要去哪裡，再回答。","找班次時，沿著同一列讀到月臺欄。","想想先下後上的原因，再說給同學聽。","找失物時，把位置和外觀分開核對。","交班前，再讀一遍事情的先後順序。"];
    if(r.grade==="低年級")return "你幫旅客搭車去"+r.ticket.to+"，也找到了"+r.found.name+"！"+(needs[practice]?tips[practice]:"你是怎麼找到皮夾的？說給同學聽吧！");
    return "你幫旅客搭上了往"+r.ticket.to+"的列車，也找到了"+r.found.name+"！"+
      (best>=0?"你在「"+r.tasks[best].skill+"」的題目都一次答對。":"你願意再試，完成了六件任務。")+
      (needs[practice]?"下次試試看，"+tips[practice]:"請和同學分享，你是怎麼確認月臺的？");
  }
  function master(words){
    return '<div class="exchange master"><div id="portrait" aria-hidden="true"></div><div class="bubble"><b class="speaker">站長的話</b>'+words+'</div></div>';
  }
  function report(r,zh){
    const all=r.tasks.flatMap(t=>t.questions);
    const first=all.filter(a=>a.firstTry).length, heard=r.tasks[1].questions.filter(a=>a.support==="heard").length;
    return master(zh(escape(r.feedback)))+
      '<div class="tally"><b>六站徽章　6 / 6</b><span>客觀題首次答對 '+first+' / '+all.length+'　'+percent(first,all.length)+'</span></div>'+
      '<div class="medals">'+r.tasks.map((t,i)=>{
        const n=t.questions.filter(q=>q.firstTry).length, total=t.questions.length;
        return '<div><div class="badge-icon" style="--ink:'+colors[i]+'">'+icon(i)+'</div><div><b>'+escape(t.badge)+'</b><span>'+escape(t.skill)+'　'+n+'/'+total+'（'+percent(n,total)+'）</span><span>提示 '+Number(t.hints)+' 次　'+(n===total?"一次答對":"練習後完成")+'</span></div></div>';
      }).join("")+'</div><div class="fine">旅客對話首次作答　·　聆聽 '+heard+' 題　·　文字輔助 '+(r.tasks[1].questions.length-heard)+' 題'+
      (r.journal.open?"<br>短文另列　·　"+status(r)+"，不計入答對率。":"")+'</div>';
  }
  function status(r){return r.journal.review?"教師已評閱":"已提交，等待教師評閱"}
  function notebook(r,zh){
    const j=r.journal;
    return '<div class="notepaper"><div><b>'+escape(r.ticket.from)+'車站　·　'+escape(r.verifiedPlatform)+' 月臺</b><span>'+(j.open?count(j.text)+" 字　"+status(r):"交班完成")+'</span></div>'+
      '<p>'+(j.open?escape(j.text):zh(escape(j.text)))+'</p></div>'+
      (j.review?'<div class="feedback good"><b>老師的回饋</b><div>'+escape(j.review)+'</div></div>':"")+
      '<h3>這一班的五件事</h3>'+timeline(j.events);
  }
  function certificate(r){
    const date=new Date(r.date).toLocaleDateString("zh-TW",{year:"numeric",month:"long",day:"numeric"});
    return '<div class="certificate"><div class="rail-ornament">'+icon(3)+'</div><div class="cert-title">小小站務員</div><strong>資 格 證 書</strong>'+
      '<p>完成'+escape(r.ticket.from)+'車站六項國語情境任務<br>協助旅客前往'+escape(r.ticket.to)+'，找回失物，完成交班日誌。<br>展現細心觀察、聆聽與表達的能力。</p>'+
      '<div class="cert-badges">'+r.tasks.map((t,i)=>'<span style="color:'+colors[i]+'">'+icon(i)+escape(t.badge)+'</span>').join("")+'</div>'+
      '<div class="cert-base"><span>'+escape(r.grade)+'　·　'+date+'</span><b>站長<br>認證</b><span>小小站務員　__________</span></div></div>';
  }
  return {checks,count,ready,escape,lessons,compose,facts,saving,editor,feedback,picture,master,report,notebook,certificate,status};
})();
