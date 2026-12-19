"use strict";
window.createSchoolGame = function(game) {
// 兩個故事共用同一班車。車票只在完成旅客的最後一句對話後發出。
let service={from:"臺北",to:"基隆",train:"1128",time:"14:00",coach:"第三車廂"};
const badges=["廣播小達人","聆聽小高手","閱讀情報員","語句邏輯王","細節偵探","日誌小作家"];
const conversation=[
  "您好！我要去基隆，可是我找不到月臺。",
  "不好意思，我從臺北出發，要搭下午兩點的火車去基隆看奶奶。我已經買好車票，卻不知道該去哪個月臺搭車。",
  "我今天要從臺北去基隆看奶奶。本來想搭下午兩點半的車，奶奶說想早點見到我，所以我已經把車票改成下午兩點。朋友提醒我，改票後的乘車地點可能不同。我手上還有舊的行程單，怕看錯月臺，能幫我確認嗎？"
];
const thanks="謝謝你願意幫忙！這是我的車票。";
const stories=[
  [
    [
      ["gap","站長：通話機少了一個字，請幫我補好。","火車快要進站了，請大家排好＿＿。",["對","隊","兌"],1,"「隊」是一排人。「排隊」就是一個接一個站好。",["看看圖中的人。","他們一個接一個站好。","「隊伍」的第一個字，也用在「排隊」。"],"選對字","讀音一樣，意思不同。哪個字能組成「隊伍」？"],
      ["pick","站長：往基隆的火車快到了，請大家在黃線後面排好隊。","哪一句提醒說得對？",["請在黃線後面排隊。","請在黃線前面排隊。","請在黃線上排隊。"],0,"「後面」說明排隊的位置。現在可以廣播了！",["找一找「黃線」。","注意黃線的哪一邊。","找出「前面」的相反詞。"],"聽懂提醒","再聽一次，站長說的是前面還是後面？"]
    ],
    [
      ["order","站長：通話機把四句話打亂了！請先問好，接著介紹列車，提醒旅客，最後道謝。","把四句話排成一段廣播。",["請站在黃線後方候車。","謝謝您的配合。","各位旅客您好。","往基隆的列車即將進站。"],[2,3,0,1],"先問好，再說哪班車要來了，接著提醒大家，最後道謝。",["聽聽站長交代的順序。","「您好」開頭，「謝謝」結尾。","中間先說列車要來了，再提醒旅客怎麼做。"],"語句重組","看一看，問好和道謝各在什麼位置？"],
      ["pick","往基隆的列車即將進站。請站在黃線後方候車。","廣播裡的「候車」是請大家做什麼？",["下車後離開月臺","上車後找座位","留在黃線後方等車"],2,"「候」有等待的意思。「即將」表示列車快到了。",["先想列車到了沒有。","「即將」說的是快要發生的事。","想想「等候」這個詞。"],"理解詞義","列車還沒進站，旅客現在可以做什麼？"]
    ],
    [
      ["fix","站長：系統重開後，這份稿子有錯字，語句和標點也需要修改。原稿是「往基隆的列車即將進站，請在黃線後方排對，旅客下車前再上車」。","先找出一處錯字，選出正確的改法。",["「即將」改成「及將」","「進站」改成「近站」","「排對」改成「排隊」","「後方」改成「候方」"],2,"「隊」指按順序排成的行列。「對」可以表示正確，不能用在這裡。",["哪些字讀音相同，意思卻不同？","注意原稿裡提醒大家做的動作。","想想「隊伍」中的「隊」。"],"校對用字","先想這個詞是指人排成一列，還是表示答案正確。"],
      ["pick","站長：旅客要先下車，月臺上的人才能上車。原稿卻寫著「旅客下車前再上車」。","怎麼改最簡潔，也符合站長的意思？",["請同時上下車","請先下後上","請先上後下","請下車前上車"],1,"「先下後上」用四個字交代兩個動作的順序。",["注意原句的「前」。","先讓車裡的人做什麼？","「後」接的是月臺旅客要做的動作。"],"修正語意","這段話會讓兩邊的人同時擠在門口嗎？"],
      ["pick","站長：兩個提醒要用逗號短暫停頓，句末用句號。","哪一版標點符合要求？",["請在黃線後方排隊？先下後上。","請在黃線後方，排隊先下後上。","請在黃線後方排隊。先下後上？","請在黃線後方排隊，先下後上。"],3,"「排隊」說完才停頓。這是提醒，句尾不用問號。",["哪裡是一個完整的動作？","不要把「排隊」和它的位置分開。","第一個提醒結束用逗號，最後用句號。"],"使用標點","想想在哪裡換氣，才能讓旅客聽清楚兩個提醒。"],
      ["order","站長：請把改好的句子合成正式廣播。先向旅客問好，說明列車動態後再提醒秩序，最後表達感謝。","依照站長的要求，重組整份廣播稿。",["謝謝您的配合。","往基隆的列車即將進站。","請在黃線後方排隊，先下後上。","各位旅客您好。"],[3,1,2,0],"先說明列車動態，旅客就知道為什麼需要排隊。",["找出開場和結尾。","列車動態是提醒的原因。","問好、說明、提醒、道謝。"],"整合廣播","核對每句話的用途，注意說明和提醒的先後。"]
    ]
  ],
  [
    [
      ["pick",conversation[0],"旅客要去哪裡？",["花蓮","臺北","基隆"],2,"「要去」後面是他想去的地方。",["再聽一次他的話。","注意「要去」後面的地名。","和剛才廣播的地名一樣。"],"找出地名","他現在在臺北，接著想去哪裡？"],
      ["pick","我找不到月臺，請問要往哪裡走？","他找不到什麼？",["月臺","車票","背包"],0,"他想知道在哪裡搭車。",["留意「找不到」。","他問的是一個地方。","可以在那裡等火車。"],"聽懂需要","他想找的是地方，還是東西？"],
      ["pick","我有車票，可是我不知道怎麼走。","你會怎麼回答他？",["我很忙，你自己找。","請讓我看看車票，我來幫您。","您再買一張票吧！"],1,"先說「請」，再說願意怎麼幫忙，旅客才會放心。",["他有車票了嗎？","想想站務員能做什麼。","找出有禮貌又願意幫忙的說法。"],"禮貌應答","先聽他的需要，再用有禮貌的話幫他。"]
    ],
    [
      ["pick",conversation[1],"旅客要到哪裡看奶奶？",["臺北","基隆","松山","花蓮"],1,"「從臺北出發」說起點，「去基隆」說目的地。",["留意「從」與「去」。","他已經在臺北了。","要找的是「看奶奶」前面的地名。"],"分辨起點和終點","出發的地方和要去的地方不一樣。"],
      ["pick","我想搭下午兩點的火車，到基隆看奶奶。","車票上應該是哪個發車時間？",["上午兩點","下午兩點半","下午兩點","下午三點"],2,"「下午兩點」在車票上會寫成 14:00。",["留意上午或下午。","有沒有聽到「半」？","兩點整和兩點半不同。"],"擷取時間","除了幾點，也要聽清楚是上午還是下午。"],
      ["pick","我已經買好車票，卻不知道該去哪個月臺搭車。","哪件事是他已經做好的？",["買了車票","找到了月臺","搭上火車","見到了奶奶"],0,"「已經」表示事情做完了。「卻」帶出接下來的困難。",["留意「已經」。","哪個動作在「卻」之前？","他手上已經有什麼？"],"理解轉折","分清楚已經做好的事和還想做的事。"],
      ["pick","時間快到了，我還是找不到搭車的地方。","旅客現在最需要哪一種協助？",["補買車票","尋找奶奶","更改發車時間","確認乘車月臺"],3,"「搭車的地方」指的是乘車月臺。",["哪個問題還沒解決？","重聽「找不到」後面的話。","他要找的是地點。"],"判斷需求","他已經買好了車票，還缺什麼資訊？"],
      ["pick","您剛才廣播的車，是我要搭的那一班嗎？","選一句有禮貌，又能查清楚的回應。",["您去問別人吧。","請讓我看看車票，我幫您核對車次。","只要往基隆，哪班都可以。","我先帶您再買一張票。"],1,"即使目的地相同，也要核對車次，才能答覆旅客。",["廣播中有發車時間嗎？","目的地相同的車可能有好幾班。","哪句話先徵求同意，再查資料？"],"禮貌應答","先確認車票上的資料，才能給他可靠的答覆。"]
    ],
    [
      ["pick",conversation[2],"哪個時間才是他最後決定搭車的時間？",["下午兩點半","上午兩點","下午兩點","下午一點半"],2,"「本來」是舊計畫，「已經改成」才是最後的決定。",["有兩個時間，別只記第一個。","找出表示改變的詞。","注意「改成」後面說的時間。"],"辨別新舊訊息","他希望早一點到，哪個時間已經改掉了？"],
      ["pick","奶奶希望早點見到我，所以我已經改好車票了。朋友還提醒我，要確認月臺。","他改票的主要原因是什麼？",["想早一點見到奶奶","朋友要他換月臺","原本的車停駛了","車票遺失了"],0,"「所以」前面交代原因。朋友的提醒和改票原因不同。",["分辨奶奶和朋友各說了什麼。","留意「所以」前面的話。","什麼原因讓他想提早抵達？"],"推論原因","提醒他確認月臺的人，和促使他改票的人相同嗎？"],
      ["pick","行程單上寫的是兩點半。我的新票是兩點，可是兩班都到基隆。剛才的廣播沒有說時間。","哪一項可以確定？",["舊行程單上的月臺一定正確","剛才廣播的一定是他的車","兩班車一定停在同一個月臺","還要核對新票的車次和發車時間"],3,"廣播只給了目的地，不能據此確認班次。需要用新票核對。",["回想你播送的內容。","哪份資料在改票後可能失效？","除了目的地，還要比較哪兩項資訊？"],"整合廣播和對話","往同一個地方的列車，發車時間和月臺都可能不同。"],
      ["pick","真不好意思，兩張單子放在一起，我都弄糊塗了。","怎麼答覆最能安撫旅客，又能確認他的需求？",["請您照舊行程單走，應該不會錯。","別擔心，方便讓我看新車票，幫您查兩點往基隆的車嗎？","您先去排隊，我等一下再想辦法。","您是不是要買兩點半的新票呢？"],1,"先安撫，再重述最新的乘車資訊，最後徵求同意核對新票。",["旅客為什麼感到困惑？","回應時要安撫他，也要核對正確資料。","找出提到新票、兩點和基隆的詢問句。"],"禮貌澄清","除了禮貌，還要確認他最後的決定，避免用錯資料。"]
    ]
  ]
];

// 時刻表與 3D 看板使用相同資料。高年級保留異動前的月臺，另讀臨時公告。
const baseDepartures=[
  {train:"1128",to:"基隆",time:"14:00",platform:"2A",status:"準點"},
  {train:"2156",to:"新竹",time:"14:05",platform:"3B",status:"誤點"},
  {train:"1276",to:"基隆",time:"14:30",platform:"1A",status:"準點"},
  {train:"3052",to:"宜蘭",time:"14:40",platform:"4A",status:"準點"}
];
const baseChange={train:"1128",from:"1A",to:"2A",message:"因月臺調度，原訂在 1A 月臺發車的 1128 次，今日改至 2A 月臺。發車時間不變，其他班次照常。"};
const practice=window.StationPractice;
let departures=baseDepartures,change=baseChange,session={route:practice.routes[0],picks:[]};
function selectStory(routeIndex){applyStory(room.begin(grade,routeIndex))}
function applyStory(plan){
  session=plan;
  const route=session.route;
  service={...service,to:route.to,train:route.train};
  change={...baseChange,train:route.train,message:practice.localize(baseChange.message,route)};
  departures=baseDepartures.map(row=>({...row,train:practice.localize(row.train,route),to:practice.localize(row.to,route)}));
}
const boardingNotice="列車即將進站，請在黃線後方排隊，並把車門中間的通道留給下車旅客。若上下車的旅客同時擠向車門，通道就會堵住。等車內旅客下完車，再由兩側依序上車。若關門提示音已經響起，請等候下一班列車。";
const directions=["請先讓旅客下車，再排隊上車。","請先讓旅客下車，再依序上車。","請留出通道，先下後上。"];
function timetable(){
  return departures.filter(r=>grade!==0||r.train!==session.route.later).map(r=>
    grade===2&&r.train===change.train?{...r,platform:change.from,status:"有異動"}:r);
}
function platformFor(row){
  return grade===2&&row.train===change.train?change.to:row.platform;
}
function boardQuestions(pass){
  const rows=timetable();
  const match=rows.findIndex(row=>row.train===pass.train&&row.to===pass.to&&row.time===pass.time);
  const target=rows[match];
  const labels=rows.map(r=>grade===0?r.to:r.train+" 次");
  const stops=grade===0?["3B","2A","4A"]:grade===1?["1A","4A","3B","2A"]:["3B","2A","1A","4A"];
  const stop=platformFor(target);
  const stationQuestion=["pick",grade===2?"把原時刻表和臨時公告放在一起看。":"沿著剛才找到的那一列，讀到「月臺」。",
    grade===2?"今天應該帶旅客去哪個月臺？":"請問，要到哪個月臺搭車？",
    stops,stops.indexOf(stop),grade===2?"「原訂」是舊安排，「改至」才是今天的月臺。車票的時間沒有改變。":
    pass.train+" 次往"+pass.to+"，請到 "+stop+" 月臺的"+pass.coach+"候車。",
    grade===2?["哪一班車收到異動通知？","分清楚「原訂」和「改至」。","「改至」後面的地點才是今天要去的地方。"]:
      ["先看目的地。","再看同一排的月臺。","請用手指從左往右讀，不要跳到別排。"],
    "確認月臺",grade===2?"這是原來的地點，還是改過的地點？":"再對一下車票，別看成別班車的月臺。"];
  if(grade===0)return [
    ["row","旅客說：「我要去"+pass.to+"。」","點一下開往"+pass.to+"的那一排。",labels,match,"你找到了往"+pass.to+"的車！",["看看車票上的地名。","先找「基」這個字。","在「開往」下面，找出「基隆」。"],"讀懂地名","旅客要去哪裡？先看「開往」的地名。"],
    stationQuestion
  ];
  const chooseTrain=["row",grade===1?"旅客說：「我要搭下午兩點的車去基隆看奶奶。」":"旅客說：「我把兩點半的車改成兩點了。」請以他交給你的新車票為準。",
    "點選與車票相符的那一列。",labels,match,"兩班車都到基隆。車票上的 "+pass.train+" 次在 "+pass.time+" 發車。",
    ["找出兩班同樣開往基隆的車。","比較兩班車的發車時間。","最後核對票面的四位數車次。"],"比對車票","只看地名還不夠，還要看發車時間和車次。"];
  if(grade===1)return [
    chooseTrain,
    ["pick","旅客指著 1276 次問：「這班也到基隆，為什麼不搭這班？」","你會怎麼解釋？",
      ["這班不到基隆。","這班晚半小時才發車，車次也不同。","這班已經開走了。","這班車誤點了。"],1,
      "兩班車的目的地相同，發車時間和車次不同。",["再找一次 1276 次。","比較兩班車的時間。","14:30 是下午兩點半，比兩點晚半小時。"],"辨別相似資訊","時刻表上，這兩班車的哪兩項資訊不一樣？"],
    stationQuestion
  ];
  return [
    chooseTrain,
    ["pick","舊行程單和新車票的目的地一樣，站方又發布了臨時公告。","公告中的「因」說明了什麼？",
      ["旅客改買早一班車的原因","列車誤點的原因","車站更換乘車月臺的原因","其他列車都改時間的原因"],2,
      "「因月臺調度」解釋車站為何更換月臺，和旅客個人的改票原因不同。",["公告是誰發布的？","看看「因」後面接的是什麼。","月臺調度是車站的安排，想早到是旅客的想法。"],"理解因果","別把旅客改票的原因和車站調度的原因混在一起。"],
    ["pick","另一位旅客拿著 1276 次的票，也要去基隆。","他是否也要跟著改月臺？",
      ["不用，公告只提到 1128 次。","需要，因為目的地相同。","需要，因為原月臺相同。","無法判斷，公告沒有寫車次。"],0,
      "公告明確指出車次，並說「其他班次照常」。地點相同不代表同樣受影響。",["看看公告限定哪一班車。","同一個目的地可以有不同車次。","找找「其他班次照常」指的是誰。"],"判斷公告範圍","先找出受影響的車次，再看其他班次的說明。"],
    stationQuestion
  ];
}
const boardingLessons=[
  [
    ["order","站長：先等火車停好，讓人下車，再排隊上車。","請把三張圖卡依先後排好。",["排隊上車","列車到站","旅客下車"],[1,2,0],"列車到站，旅客下車，最後才排隊上車。",["火車還沒到，可以上車嗎？","先找火車到站的圖。","先讓車上的人下來，外面的人才上去。"],"看圖排順序","想想車子要先停好，接著誰先走？"],
    ["pick","旅客問：「車來了，我可以先上車嗎？」","選一句話提醒旅客。",["請先上車，再讓人下車。","請大家一起擠上車。",directions[0]],2,"「先」是第一步，「再」是下一步。",["回想剛才的圖卡。","車上的人要先做什麼？","找「先讓旅客下車」的那一句。"],"有禮貌地提醒","有禮貌，也要把上下車的順序說對。"]
  ],
  [
    ["pair","月臺提醒：列車停妥後，讓車內的人先下車，等通道空出來，大家再排隊上車。",
      "列車到站後，請＿＿讓旅客下車，＿＿依序上車。",["因為……所以……","先……再……","雖然……但是……","如果……就……"],1,
      "「先……再……」連起兩個動作，能清楚說出先後順序。",["這句在說原因，還是先後？","找出下車、上車兩個動作。","哪一組詞常用來說明第一步和下一步？"],"運用連接詞","把兩個詞放回句子讀一遍，它們能說明先後嗎？"],
    ["pick","黃衣旅客問：「為什麼要等車上的人下完車，才能上車？」","選出原因和結果都通順的回答。",["因為大家都想先走，所以應該一起擠進去。","雖然要等人下車，所以請先上車。","因為火車還沒來，所以旅客已經上車。","因為同時進出容易擋住車門，所以要先下後上。"],3,
      "「因為」後面說原因，「所以」後面說結果。留下通道就能讓人順利進出。",["他問的是「為什麼」。","想一想兩邊同時走向車門會怎樣。","找出先說明堵住車門的原因，再說明做法的句子。"],"因果與表達","先看前半句的原因能不能說明後半句的做法。"]
  ],
  [
    ["pick",boardingNotice,"這則公告的主要目的為何？",["說明列車的行駛路線","介紹不同車票的用途","提醒旅客遵守上下車秩序","通知乘客更換月臺"],2,
      "排隊、讓出通道與等候下一班，都是乘車秩序的提醒。",["找出文中要求旅客做的事。","哪些提醒和車門有關？","找一個能概括所有提醒的選項。"],"歸納主旨","一個細節不能代表整段公告，試著找出共同目的。"],
    ["pick",boardingNotice,"為何要把車門中間的通道留出來？",["可以讓月臺的人先進車廂","可以讓下車的人順利通過，減少推擠","可以讓列車改到其他月臺","可以讓旅客在車門旁等朋友"],1,
      "通道暢通，下車的人才不會被迎面而來的人擋住。",["留意「若」後面的情況。","兩邊同時走向車門會怎樣？","把「通道堵住」反過來想。"],"推論因果","比較留下通道和堵住通道的結果。"],
    ["pick",boardingNotice,"要把排隊位置和上下車順序寫在短告示上，哪一版最清楚？",
      ["為了大家方便，請配合一下。","排隊上車，下車的人稍等。","請注意，門口有人。","黃線後排隊，讓出通道，先下後上。"],3,
      "這句同時交代排隊位置、通道和順序，旅客一看就知道怎麼做。",["哪些資訊不能省略？","只有禮貌用語，讀者知道該做什麼嗎？","檢查位置、通道、順序是否都清楚。"],"改寫重點","簡短也要完整，逐一核對位置和順序。"],
    ["pick",boardingNotice,"車門已開，還有人正在下車。黃衣旅客準備往前走，你會怎麼引導？",
      ["請您在旁邊等候，讓人下完車再依序上車。","車門還開著，請您從中間趕快上車。","您有車票，可以先上車。","請您站在車門中間，等下車旅客繞過您。"],0,
      "即使已經開門，也要先留出通道，等旅客下完車再上車。",["注意「還有人正在下車」。","車門打開不代表可以立刻往前走。","哪個選項同時做到讓出通道和先下後上？"],"情境判斷","想一想他站的位置會不會擋到下車的人。"]
  ]
];

const {stations,phonetic}=window.StationData;
const retries=[
  null, null, null, null, null,
  [
    "找到的東西和地點都說對了嗎？",
    "再看一次筆記，事情做完了嗎？",
    "時間和交給誰都對嗎？"
  ]
];
const retryLine=()=>current()[8]||retries[step][grade];
const levels = ["低年級","中年級","高年級"];
const room=window.createClassroom({levels,stations,hasSound:c=>!!phonetic[c]});
const intro="你好！列車即將進站，通話機的廣播稿卻亂了。請你幫我修好，再去幫助那位穿黃衣服的旅客。";
const dialog=document.createElement("dialog");
dialog.id="school";
dialog.setAttribute("aria-labelledby","lesson-title");
const bar=document.createElement("div");
bar.id="lesson-bar";
bar.hidden=true;
document.body.append(dialog,bar);
let hall=false;
// 移動方式預設：低年級一律自動帶路；中、高年級在平板手機用平板觸控，電腦用自動帶路。學生自己選過就照學生的選擇。
const touchDevice=!!(window.STATION_PERF&&window.STATION_PERF.touchDevice);
const defaultMode=g=>g>0&&touchDevice?"touch":"guide";
// 低年級在平板、手機上固定自動帶路，畫面只留任務按鈕、筆記本和閱讀設定（搖桿和轉向提示都隱藏）。
const junior=()=>grade===0&&touchDevice;
document.documentElement.classList.toggle("touch-device",touchDevice);
let modeChosen=false;
let grade=0, mode="guide", auto=true, ruby=true, rate=.85, large=false;
let step=0, page="", previous="", answers=[], active=false, stored=true;
let ticket=null, recordedPA="", voiceId=0, verifiedPlatform="";
const mission=()=>answers[step];
const entry=()=>mission().rows[mission().index];
const current=()=>mission().questions[mission().index];
const lastPart=()=>mission().index===mission().questions.length-1;
const completed=m=>m.rows.length>0&&m.rows.every(a=>a.ok)&&(m!==answers[5]||journal?.submitted);
const makeMission=(_,i)=>{
  const core=i<2?stories[i][grade]:i===2?boardQuestions(ticket||service):i===3?boardingLessons[grade]:i===4?lost.lessons(grade):shift?book.lessons(grade,shift):[];
  const questions=practice.localize(core,session.route);
  if(questions.length&&session.picks[i])questions.splice(questions.length-1,0,session.picks[i]);
  const rows=questions.map(()=>({selected:[],errors:[],hints:0,tries:0,ok:false,wrong:false,settings:false,access:null}));
  return {questions,rows,index:0};
};
function assembleBroadcast(){
  const {questions,rows}=mission();
  if(grade===0){
    const word=questions[0][3][rows[0].selected[0]];
    return "往"+service.to+"的火車快要進站了，請大家在黃線後面排好"+word+"。";
  }
  const order=questions.findIndex(q=>q[0]==="order");
  return rows[order].selected.map(i=>questions[order][3][i]).join("");
}
function sum(m,key){return m.rows.reduce((n,a)=>n+a[key],0)}
function navigateLesson(){
  if(step===5&&grade===2&&lastPart()&&entry().ok)return writePage();
  exercise();
  dialog.scrollTop=0;
  if(auto){
    if(step===1&&!entry().ok)listenGuest();
    else speak(speechText(),{guest:step===5||step===4&&mission().index===0});
  }
}
// 畫出聲調，避免字型把調號放在字框頂端。輕聲點也放在右側。
const tones={
  "ˊ":'<path d="M2 9L8 2"/>',
  "ˇ":'<path d="M1 3L5 8L9 3"/>',
  "ˋ":'<path d="M2 2L8 9"/>',
  "˙":'<circle cx="5" cy="5" r="2.4" fill="currentColor" stroke="none"/>'
};
function withReading(char,sound){
  const letters=sound.replace(/[ˊˇˋ˙]/g,"");
  const tone=tones[sound.replace(letters,"")];
  const mark=tone?'<svg class="zy-tone" viewBox="0 0 10 11">'+tone+'</svg>':"";
  return '<span class="zy">'+char+'<span class="zy-reading" aria-hidden="true"><span class="zy-symbols">'+letters+'</span>'+mark+'</span></span>';
}
function zh(text,line=text,offset=0){
  if(!ruby)return text;
  // 讓開引號跟著下一字、句末標點跟著上一字換行。
  return text.replace(/([「『（]*)([\u3400-\u9fff])([：，、。？！；」』）]*)/gu,(_,before,char,after,start)=>{
    const i=offset+start+before.length;
    const pair=line.slice(i,i+2), last=line[i-1];
    let sound=phonetic[char];
    if(pair==="重聽"||pair==="重讀")sound="ㄔㄨㄥˊ";
    if(char==="處"&&"票原別此之合候".includes(last))sound="ㄔㄨˋ";
    if(char==="數"&&(last==="一"||pair==="數一"||pair==="數的"||pair==="數清"))sound="ㄕㄨˇ";
    if(char==="爸"&&last==="爸")sound="˙ㄅㄚ";
    if(char==="子"&&last==="帽")sound="˙ㄗ";
    if(char==="地"&&last==="特")sound="˙ㄉㄜ";
    if(char==="子"&&last==="句")sound="˙ㄗ";
    if(pair==="處理")sound="ㄔㄨˇ";
    if(pair==="行列")sound="ㄏㄤˊ";
    if("奶爺叔姑舅弟".includes(char)&&last===char)sound="˙"+sound.replace(/[ˊˇˋ˙]/g,"");
    if(char==="行"&&(last==="兩"||last==="一")&&line[i+1]!=="動")sound="ㄏㄤˊ";
    if(pair==="長的"||pair==="長筆"||pair==="長一"||pair==="長長"||char==="長"&&last==="長")sound="ㄔㄤˊ";
    if(pair==="重複"||pair==="重新")sound="ㄔㄨㄥˊ";
    if(pair==="空間")sound="ㄎㄨㄥ";
    if(pair==="盡量")sound="ㄐㄧㄣˇ";
    if(pair==="長短"||pair==="長皮"||pair==="長方"||char==="長"&&last==="夠")sound="ㄔㄤˊ";
    if(pair==="長椅")sound="ㄔㄤˊ";
    if(char==="的"&&last==="目")sound="ㄉㄧˋ";
    if(char==="還"&&(last==="歸"||pair==="還給"))sound="ㄏㄨㄢˊ";
    if(pair==="背後")sound="ㄅㄟˋ";
    if(pair==="校外"||last==="學"&&char==="校")sound="ㄒㄧㄠˋ";
    if(last==="衣"&&char==="著")sound="ㄓㄨㄛˊ";
    if(last==="延"&&char==="長")sound="ㄔㄤˊ";
    if(pair==="當成"||last==="恰"&&char==="當")sound="ㄉㄤˋ";
    if(pair==="要求")sound="ㄧㄠ";
    if(char==="更"&&pair!=="更改"&&pair!=="更新"&&pair!=="更動"&&last!=="變")sound="ㄍㄥˋ";
    if(char==="為"&&"成以改稱行定寫".includes(last))sound="ㄨㄟˊ";
    if(char==="分"&&last==="部")sound="ㄈㄣˋ";
    if(char==="量"&&(last==="測"||last==="一"||pair==="量一"))sound="ㄌㄧㄤˊ";
    if(["應怎","應走","應往","應當","應在","應先","應該"].includes(pair))sound="ㄧㄥ";
    if(char==="得"&&["得再","得離","得找"].includes(pair))sound="ㄉㄟˇ";
    if(char==="得"&&last==="不")sound="ㄉㄜˊ";
    if(char==="得"&&(last==="拾"||last==="覺"))sound="ㄉㄜˊ";
    const unit=sound?withReading(char,sound):char;
    return before||after?'<span class="zy-group">'+before+unit+after+'</span>':unit;
  });
}
function btn(cmd,label,kind="",attrs=""){
  return '<button type="button" data-do="'+cmd+'" class="'+kind+'" '+attrs+'>'+label+'</button>';
}
function toggle(key,label,value){
  return btn(key,label+"　"+(value?"開":"關"),"switch",'aria-pressed="'+value+'"');
}
function route(completed=-1){
  return '<ol class="route">'+stations.map(([title],i)=>'<li class="'+(i<completed?"done":i===completed?"now":"")+'"><b>'+(i<completed?"✓":i+1)+'</b>'+title+'</li>').join("")+'</ol>';
}
function paint(title,content,footer,tag,tools=""){
  const reopen=dialog.open, y=dialog.scrollTop;
  dialog.className=large?"big":"";
  dialog.innerHTML='<header><span class="platform'+(verifiedPlatform?"":" origin")+'">'+(verifiedPlatform||"臺北")+'</span><div><small>'+tag+'</small><h2 tabindex="-1" id="lesson-title">'+title+'</h2></div>'+tools+'</header><section>'+content+'<div role="status" id="voice-note"></div></section><footer>'+footer+'</footer>';
  if(!reopen)dialog.showModal();
  dialog.querySelector("h2").focus({preventScroll:true});
  dialog.scrollTop=reopen?y:0;
}
// 舒適模式：低年級預設開啟，其他年級預設關閉；老師或學生切換後，依年級記在這臺裝置（localStorage）。
const comfortKey="tpe_comfort_v1";
function comfortChoices(){try{const v=JSON.parse(localStorage.getItem(comfortKey));return v&&typeof v==="object"?v:{}}catch{return {}}}
function comfortOn(){const v=comfortChoices()[grade];return typeof v==="boolean"?v:grade===0}
function syncComfort(){window.stationComfort=comfortOn()}
function settings(){
  syncComfort();
  return '<div class="options">'+toggle("ruby","注音",ruby)+toggle("auto","自動朗讀",auto)+toggle("comfort","舒適模式",comfortOn())+
    btn("rate","語速　"+rate+" 倍")+btn("large","字體　"+(large?"特大":"標準"))+'</div>';
}
// 畫質選項：自動、高、標準、省電。選擇存在 localStorage，重新整理後生效。
const perf=window.STATION_PERF;
const QUALITY_ORDER=["auto","high","standard","saver"];
let qualityPick=perf&&perf.savedChoice?perf.savedChoice():"auto";
function quality(){
  if(!perf||!perf.names)return "";
  const names=perf.names,applied=perf.applied||perf.tier,pending=qualityPick!==perf.choice;
  return '<h3>畫質</h3><div class="options">'+btn("quality","畫質　"+names[qualityPick])+'</div><p class="fine">目前套用：'+names[applied]+'畫質'+
    (perf.choice==="auto"?"（自動判斷）":"")+(pending?"。新的選擇在重新整理後生效。":"。")+'</p>';
}
function heading(){return "國語情境學習　/　"+levels[grade]}
// 首頁的「進階挑戰」依這臺裝置最近一次選的年級決定要不要顯示。
const gradeKey="tpe_last_grade_v1";
function rememberGrade(g){try{localStorage.setItem(gradeKey,String(g))}catch{}}
function lastGrade(){try{return localStorage.getItem(gradeKey)}catch{return null}}
function openTrack(isHall){hall=isHall;patrol.chooseSet(null);pick()}
function adjust(cmd){
  if(cmd==="auto")auto=!auto;
  if(cmd==="ruby")ruby=!ruby;
  if(cmd==="comfort"){
    const v=comfortChoices();v[grade]=!comfortOn();
    try{localStorage.setItem(comfortKey,JSON.stringify(v))}catch{}
  }
  syncComfort();
  if(cmd==="large")large=!large;
  if(cmd==="rate")rate=rate===1 ? .7 : rate===.7 ? .85 : 1;
  if(cmd==="quality"&&perf&&perf.setChoice){
    qualityPick=QUALITY_ORDER[(QUALITY_ORDER.indexOf(qualityPick)+1)%QUALITY_ORDER.length];
    perf.setChoice(qualityPick);
  }
}
function pick(){
  if(room.needsLogin){
    close();
    return room.login(g=>{grade=g;rememberGrade(g);auto=ruby=g===0;rate=g===0?.85:1;if(!modeChosen)mode=defaultMode(g);pick()});
  }
  page="pick";
  if(junior())mode="guide";
  document.body.classList.toggle("junior-touch",junior());
  const descriptions=hall?["找錯字，讀懂短句","讀懂順序和原因","比較通知，判斷條件"]:["讀短句，找關鍵詞","比較線索，理解前後文","整合資訊，推論語意"];
  const modes=["自動帶路","鍵盤滑鼠","平板觸控"];
  paint(hall?"站內巡檢":"月臺值勤",
    (room.student?'<div class="clue">'+book.escape(room.student.room)+'　'+room.student.seat+' 號　·　'+levels[grade]+'</div>':'<h3>選擇年級</h3><div class="grades">'+levels.map((l,i)=>btn("grade"+i,'<small>'+["一、二年級","三、四年級","五、六年級"][i]+'</small><b>'+l+'</b><span>'+descriptions[i]+'</span>',"grade",'aria-pressed="'+(grade===i)+'"')).join("")+
    '</div>')+(hall?patrol.setMenu():"")+'<h3>閱讀設定</h3>'+settings()+quality()+(junior()?'<h3>移動方式</h3>':'<h3>移動方式</h3><div class="options">'+modes.map((m,i)=>btn("mode"+i,m,"",'aria-pressed="'+(["guide","fps","touch"][i]===mode)+'"')).join("")+'</div>')+
    '<p class="fine">'+({guide:"自動到達任務地點，點一下就能開始。",fps:"用 WASD 移動，滑鼠轉向，靠近金色標記按 E。",touch:"使用左側搖桿移動，滑動畫面轉向，靠近金色標記按「互動」。"}[mode])+'</p>',
    btn("home",room.student?"登出":"返回首頁")+((hall?patrol.last():lastReport())?btn("history","查看上次成果"):"")+btn("intro",hall?"六站巡檢　→":"聽站長說明　→","primary"),"臺北車站　/　國語情境學習");
}
function welcome(){
  page="intro";
  if(hall){
    paint(patrol.title,book.master(zh(patrol.intro))+patrol.route()+
      '<p class="fine">選好答案後按「確認答案」。改好告示，再回答旅客的問題，就能收下一枚巡檢章。不限時間，可以用提示和筆記本。</p>',
      btn("pick","上一步")+btn("go","到大廳報到　→","primary"),"站內巡檢　/　"+levels[grade],btn("read","聽一遍","headbtn"));
    game.stationMaster(dialog.querySelector("#portrait"),false);
    if(auto)speak(patrol.intro,{guest:true});
    return;
  }
  paint("小小站務員的第一天",book.master(zh(intro))+route()+
    '<p class="fine">每站都要讀懂線索才能前進。可以看提示、翻筆記、再試一次，不限時間。</p>',
    btn("pick","上一步")+(grade===2&&savedRoute()!==undefined?btn("goDraft","沿用草稿班次"):"")+btn("go","到月臺報到　→","primary"),heading(),btn("read","聽一遍","headbtn"));
  game.stationMaster(dialog.querySelector("#portrait"),false);
  if(auto)speak(intro,{guest:true});
}
function speechText(){
  if(page==="intro")return hall?patrol.intro:intro;
  if(page==="clue"||page==="compare")return lost.clues[grade];
  if(inSearch()&&page==="lesson")return clueLine();
  if(page==="notes")return (ticket?ticketText():"")+noteLines().map(([title,text])=>title+"。"+text).join("。");
  const [type,clue,prompt,words,,explain,hints]=current(), a=entry();
  if(a.ok)return "答對了！"+explain+(lastPart()&&step===1?thanks:"");
  const options=words.map((w,i)=>"第"+(i+1)+"個，"+w).join("。");
  return clue+"。"+prompt.replace(/＿＿/g,"空格")+"。"+(type==="row"?readBoard():options)+(a.wrong?"。"+retryLine():a.hints?"。提示。"+hints[a.hints-1]:"");
}
function silence(){
  ++voiceId;
  dialog.classList.remove("speaking");
  window.speechSynthesis?.cancel();
  window.StationVoice?.stop();
  game.talking(false);
}
function speak(line,events={}){
  silence();
  const id=voiceId;
  const note=dialog.querySelector("#voice-note");
  const fail=()=>{
    if(id!==voiceId)return;
    game.talking(false);
    if(events.fail)events.fail();
    const msg=dialog.querySelector("#voice-note");
    if(msg)msg.textContent="這臺裝置無法朗讀，請用文字或注音繼續。";
  };
  // 站長的開場和交班回饋有預錄音檔時播音檔，沒有音檔的段落照舊用內建語音。
  if(window.StationVoice&&StationVoice.has(line,"master")){
    if(note)note.textContent="";
    const ttsPart=(text,done)=>{
      try{
        const list=speechSynthesis.getVoices().filter(v=>v.localService&&/^zh/i.test(v.lang));
        const voice=list.find(v=>/TW/i.test(v.lang))||list[0];
        if(!voice||id!==voiceId)return done();
        const u=new SpeechSynthesisUtterance(text);
        u.voice=voice;u.lang=voice.lang;u.rate=rate;u.onend=done;u.onerror=done;
        speechSynthesis.speak(u);
      }catch{done()}
    };
    StationVoice.play(line,{speaker:"master",rate,tts:ttsPart,
      onstart:()=>{if(id===voiceId&&events.guest){dialog.classList.add("speaking");game.talking(true)}},
      onend:()=>{if(id===voiceId){dialog.classList.remove("speaking");game.talking(false);events.end?.()}}});
    return;
  }
  try{
    const list=speechSynthesis.getVoices().filter(v=>v.localService&&/^zh/i.test(v.lang));
    const voice=list.find(v=>/TW/i.test(v.lang))||list[0];
    if(!voice)return fail();
    const utter=new SpeechSynthesisUtterance(line);
    utter.voice=voice;utter.lang=voice.lang;utter.rate=rate;
    utter.onstart=()=>{if(id===voiceId&&events.guest){dialog.classList.add("speaking");game.talking(true)}};
    utter.onend=()=>{if(id===voiceId){dialog.classList.remove("speaking");game.talking(false);events.end?.()}};
    utter.onerror=e=>{if(!["canceled","interrupted"].includes(e.error))fail()};
    note.textContent="";
    speechSynthesis.speak(utter);
  }catch{fail()}
}
function listenGuest(){
  const a=entry();
  speak(current()[1],{guest:true,end:()=>{
    if(!a.access){a.access="heard";exercise()}
    if(auto&&!a.ok)speak(speechText().slice(current()[1].length+1));
  },fail:()=>{if(!a.access){a.access="read";exercise()}}});
}
window.speechSynthesis?.getVoices();
// 失物比對。只有已到過該區的物件才可放大，筆記保留看過的物件供比較。
const lost=window.StationLost;
let search;
const spots=document.createElement("div");
spots.id="item-spots";document.body.append(spots);
const inSearch=()=>active&&step===4&&mission().index===1&&!entry().ok;
const onSite=()=>inSearch()&&page==="field";
function resetSearch(){
  search={items:lost.objects(grade),zone:0,id:null,seen:new Map(),tried:[],bag:null,described:false};
  search.angle={zoom:false,pitch:-.29,yaw:.12};
  spots.replaceChildren();
  document.body.classList.remove("finding");
}
function fieldControls(){
  const finding=inSearch();
  document.body.classList.toggle("finding",finding);
  const keys=mode==="fps";
  const controls=junior()?btn("notes","筆記本")+btn("readset","閱讀設定"):btn("quit","離開")+btn("notes","筆記本"+(keys?" [B]":""));
  if(finding){
    const zones=lost.zones.map((_,i)=>btn("zone"+(i+1),(i+1)+" 號柱","zone",'aria-pressed="'+(search.zone===i+1)+'"')).join("");
    bar.innerHTML=controls+btn("clue","線索"+(keys?" [Q]":""))+zones+btn("ask","檢查"+(keys?" [E]":""),"primary");
    return;
  }
  spots.replaceChildren();
  bar.innerHTML=controls+btn("ask",(step+1)+" / 6　"+stations[step][0]+(keys?" [E]":"　→"),"primary");
}
function visitZone(n){
  if(!onSite()||!lost.zones[n-1])return;
  game.visitZone(n);
  markZone(n);
}
function markZone(n){
  if(n===search.zone)return;
  search.zone=n;
  bar.querySelectorAll(".zone").forEach((b,i)=>b.setAttribute("aria-pressed",String(n===i+1)));
}
function startSearch(){
  close();page="field";
  spots.innerHTML=search.items.map(item=>btn("inspect"+item.id,item.letter,"spot",'hidden aria-label="檢查 '+item.letter+' 號皮夾"')).join("");
  fieldControls();
  if(mode==="guide")visitZone(1);
  game.resume();
}
function trackItem(id,x,y,visible){
  const b=spots.children[id];
  if(!b)return;
  b.hidden=!visible;
  if(visible){b.style.left=x+"px";b.style.top=y+"px"}
}
function openItem(id){
  if(!onSite()||!search.items[id]||search.items[id].zone!==search.zone)return;
  game.pause();page="lesson";
  chooseItem(id);
}
function chooseItem(id){
  if(!inSearch()||!search.items[id])return;
  if(search.items[id].zone!==search.zone&&!search.seen.has(id))return;
  search.id=id;search.described=false;
  search.angle={zoom:false,pitch:-.29,yaw:.12};
  entry().selected=[id];entry().wrong=false;
  navigateLesson();
}
function reviewClue(){
  if(!onSite())return;
  game.pause();page="clue";renderClue();
  if(auto)speak(lost.clues[grade]);
}
function renderClue(){
  const a=entry(),hints=current()[6];
  const tip=a.hints?'<div class="feedback hint">'+zh(hints[a.hints-1])+'</div>':"";
  paint("失主的線索",'<div class="clue">'+zh(lost.clues[grade])+'</div>'+tip+
    '<p class="fine">選擇柱號前往長椅，在月臺點選物品字母或按「檢查」。可以把看過的皮夾放在一起比較。</p>',
    btn("hint","提示 "+a.hints+"/3","",a.hints===3?"disabled":"")+btn("back","繼續搜尋","primary"),heading(),btn("read","聽一遍","headbtn"));
}
function clueLine(){
  const item=search.items[search.id];
  return lost.clues[grade]+"。"+item.letter+" 號在"+item.place+"。"+(search.described?item.name+"，"+item.detail+"。":"")+"請問是這一個嗎？";
}
function evidence(item){
  const img=search.seen.get(item.id);
  return '<div class="evidence">'+(img?'<img src="'+img+'" alt="'+item.name+'，'+item.detail+'">':"")+
    '<div><strong>'+item.letter+" 號　"+item.name+'</strong><div>'+item.place+'</div><div>'+item.detail+'</div></div></div>';
}
function custody(){
  const item=search.bag;
  return '<div class="custody"><div class="seal"><b>失物保管袋</b>　編號 '+item.code+'</div>'+evidence(item)+
    '<div class="bag-status">已封存　·　'+item.platform+' 月臺　·　待失主認領</div></div>';
}
function renderInspect(){
  const a=entry(),item=search.items[search.id];
  const links=search.items.filter(o=>o.zone===search.zone||search.seen.has(o.id));
  const options=links.map(o=>btn("view"+o.id,o.letter+" 號","mini-item",'aria-pressed="'+(item===o)+'"')).join("");
  let content='<div class="lost-line"><strong>失主說</strong>'+zh(lost.clues[grade])+'</div>'+
    '<div class="inspect-layout"><div><div id="item-view" role="img" aria-label="'+item.name+'，'+item.detail+'"></div>'+
    '<div class="inspect-tools">'+btn("magnify",search.angle.zoom?"縮小":"放大")+btn("front","看正面")+btn("describe",search.described?"隱藏特徵":"讀出特徵")+'</div></div>'+
    '<div class="detail"><h3>'+item.letter+' 號　／　'+item.zone+' 號柱</h3>'+zh(item.place)+
    (search.described?'<div class="object-desc">'+zh(item.name+"，"+item.detail+"。")+'</div>':"")+
    '<p class="fine">拖曳可轉動皮夾。切換同區或已看過的物品，再比對線索。</p><div class="inspect-tools">'+options+'</div>'+
    btn("compare","比較看過的皮夾","compare-btn",search.seen.size<2&&!(!search.seen.has(item.id)&&search.seen.size)?"disabled":"")+'</div></div>';
  if(a.wrong)content+='<div class="feedback retry" role="status">'+zh(lost.mismatch(item,grade))+'</div>';
  if(a.hints)content+='<div class="feedback hint">提示 '+a.hints+' ／ 3　'+zh(current()[6][a.hints-1])+'</div>';
  if(a.settings)content+=settings();
  paint("神祕的紅色皮夾",content,btn("back","繼續搜尋")+btn("notes","筆記本")+btn("hint","提示 "+a.hints+"/3","",a.hints===3?"disabled":"")+
    btn("check","選擇 "+item.letter+" 號","primary",a.selected[0]===item.id?"":"disabled"),
    heading()+"　/　現場比對　2 / 3",'<div class="tools">'+btn("read","聽線索","headbtn")+btn("settings","閱讀設定","headbtn")+'</div>');
  const image=game.inspect(dialog.querySelector("#item-view"),item,search.angle);
  if(!search.seen.has(item.id))search.seen.set(item.id,image);
  dialog.querySelector(".compare-btn").disabled=search.seen.size<2;
  if(a.wrong||a.hints)dialog.querySelector(".feedback")?.scrollIntoView({block:"nearest"});
}
function compareItems(){
  page="compare";
  const snapshots=Array.from(search.seen.keys()).map(id=>{
    const item=search.items[id];
    return btn("view"+id,evidence(item),"sample",'aria-pressed="'+(id===search.id)+'"');
  }).join("");
  paint("比對失物",'<div class="lost-line">'+zh(lost.clues[grade])+'</div><p class="fine">選擇一筆紀錄，回到放大檢查畫面。</p><div class="samples">'+snapshots+'</div>',
    btn("back","回月臺搜尋")+btn("returnItem","返回檢查","primary"),heading(),btn("read","聽線索","headbtn"));
  dialog.scrollTop=0;
}
function showOwner(clue,done){
  return '<div class="exchange"><div id="portrait" aria-hidden="true"></div><div class="bubble"><div class="speaker">失主　·　綠衣旅客</div>'+zh(done?lost.thanks:clue)+'</div></div>';
}
function lostBody(clue,a){
  const index=mission().index;
  if(index===0)return showOwner(clue,false);
  if(search.bag)return showOwner(clue,true)+custody();
  const item=search.items[search.id];
  return '<div class="lost-line"><strong>失主說</strong>'+zh(clue)+'</div>'+evidence(item);
}
function handleSearch(cmd){
  if(step!==4)return false;
  const n=Number(cmd.slice(-1));
  if(cmd.startsWith("zone")){visitZone(n);return true}
  if(cmd.startsWith("inspect")){openItem(n);return true}
  if(cmd==="clue"){reviewClue();return true}
  if(page==="clue"&&cmd==="hint"){
    entry().hints=Math.min(3,entry().hints+1);renderClue();record();
    if(auto)speak(current()[6][entry().hints-1]);return true;
  }
  if(!inSearch())return false;
  if(cmd==="compare"){compareItems();return true}
  if(cmd==="returnItem"){page="lesson";renderInspect();return true}
  if(cmd.startsWith("view")){page="lesson";chooseItem(n);return true}
  if(cmd==="front"||cmd==="magnify"||cmd==="describe"){
    if(cmd==="front"){search.angle.pitch=search.angle.yaw=0}
    if(cmd==="magnify")search.angle.zoom=!search.angle.zoom;
    if(cmd==="describe")search.described=!search.described;
    renderInspect();
    if(cmd==="describe"&&search.described)speak(clueLine());
    return true;
  }
  return false;
}

function card(i,used){
  const word=current()[3][i];
  return btn("card"+i,(step===3?boardingPicture(word):"")+zh(word),"word"+(used?" placed":""),'data-item="'+i+'"');
}
function ticketText(){
  return "車票。"+ticket.from+"往"+ticket.to+"，"+ticket.train.split("").join(" ")+"次，下午兩點出發，"+ticket.coach+"。";
}
function showTicket(){
  if(!ticket)return "";
  return '<div class="rail-ticket" aria-label="模擬車票"><div><small>乘車票　/　區間車</small><strong>'+ticket.from+'　→　'+ticket.to+'</strong><span>'+ticket.train+' 次　·　'+ticket.coach+'</span></div><div class="stub"><small>發車時間</small><strong>'+ticket.time+'</strong><i></i></div></div>';
}
function award(){
  return '<div class="award"><svg width="32" height="38" viewBox="0 0 32 38" aria-hidden="true"><path fill="#c75f31" d="M7 17h18v20l-9-5-9 5Z"/><circle cx="16" cy="15" r="14" fill="#eaa933"/><path fill="#fff4c6" d="m16 4 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/></svg>獲得徽章　'+badges[step]+'</div>';
}
function linePicture(){
  const person='<circle cx="12" cy="9" r="6"/><path d="M3 36V21Q3 17 8 17H16Q21 17 21 21V36H17V54H7V36Z"/>';
  return '<svg class="line-art" viewBox="0 0 146 68" role="img" aria-label="旅客排成一列等車"><rect x="0" y="59" width="146" height="7" fill="#ffbc43"/>'+
    ["#147273","#275772","#c87335","#147273"].map((color,i)=>'<g fill="'+color+'" transform="translate('+(i*34+10)+' 0)">'+person+'</g>').join("")+'</svg>';
}
function readBoard(){
  const lines=timetable().map(row=>{
    const platform=(grade===2?"原月臺":"月臺")+row.platform;
    if(grade===0)return row.time+"，開往"+row.to+"，"+platform;
    return row.train.split("").join(" ")+"次，開往"+row.to+"，"+row.time+"，"+platform+"，"+row.status;
  });
  return ticketText()+"列車時刻表。"+lines.join("。")+"。"+(grade===2?"臨時公告。"+change.message:"");
}
function timetablePanel(zoom=false){
  const rows=timetable(), rowTask=current()[0]==="row"&&!entry().ok;
  const picked=entry().selected[0];
  const simple=grade===0;
  const labels=simple?["時間","開往","月臺"]:["車次","開往","時間",grade===2?"原月臺":"月臺","狀態"];
  const cells=values=>values.map(value=>"<span>"+value+"</span>").join("");
  const lines=rows.map((r,i)=>{
    const values=simple?[r.time,zh(r.to),r.platform]:[r.train,zh(r.to),r.time,r.platform,r.status];
    const classes="departure"+(r.status!=="準點"?" changed":"");
    if(!rowTask)return '<div class="'+classes+'">'+cells(values)+'</div>';
    return btn("choice"+i,cells(values),classes,'aria-pressed="'+(i===picked)+'" aria-label="'+(simple?"":r.train+" 次 ")+r.to+" "+r.time+" "+r.platform+" 月臺 "+(simple?"":r.status)+'"');
  }).join("");
  const controls=btn("readBoard","聽看板","board-action")+(zoom?"":btn("zoom","放大看板","board-action"));
  const note=grade===2?'<div class="advisory"><b>臨時公告　13:50</b>　'+zh(change.message)+'</div>':"";
  const stub='<div class="ticket-strip"><b>旅客車票</b> '+ticket.from+' → '+ticket.to+'　'+ticket.train+' 次　'+ticket.time+'</div>';
  return (zoom?showTicket():stub)+'<div class="timetable '+(simple?"simple ":"")+(grade===2?"original ":"")+(zoom?"enlarged":"")+'"><div class="board-name"><b>列車時刻表</b>'+controls+'</div><div class="departure headings">'+cells(labels)+'</div>'+lines+'</div>'+note;
}
let boardScroll=0;
function openBoard(){
  if(page==="lesson")boardScroll=dialog.scrollTop;
  page="board";
  paint("電子看板",timetablePanel(true),btn("unzoom","返回題目　→","primary"),heading()+"　/　時刻表中的祕密");
  dialog.classList.add("board-open");
  dialog.scrollTop=0;
}
function boardingPicture(word){
  // 同一節車廂以車門、旅客位置及方向區分事件。
  const arriving=word==="列車到站",off=word==="旅客下車";
  const person='<circle cx="0" cy="0" r="5"/><path d="M-6 10 Q-6 7 -3 7H3Q6 7 6 10V21H4V34H-4V21H-6Z"/>';
  const car='<rect x="5" y="6" width="124" height="58" rx="9" fill="#d4e2e6" stroke="#345665" stroke-width="2"/><rect x="6" y="14" width="122" height="19" fill="#204b60"/><path d="M6 41H128" stroke="#188484" stroke-width="6"/><path d="M7 46H127" stroke="#eba939" stroke-width="3"/>';
  const arrow='<path d="M0 0H27M18 -8L27 0L18 8" fill="none" stroke="#a34318" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
  const door='<rect x="31" y="12" width="34" height="51" fill="#355460"/><rect x="35" y="16" width="26" height="44" fill="#fff1ce"/>';
  const action=arriving?'<rect x="31" y="12" width="34" height="51" fill="#8299a1"/><path stroke="#18374e" stroke-width="2" d="M48 12V63"/><g transform="translate(84 53)">'+arrow+'</g>':
    door+'<g fill="'+(off?"#245f81":"#c6781e")+'" transform="translate('+(off?50:102)+' 36)">'+person+'</g><g transform="translate('+(off?"65 55":"86 55")+") scale("+(off?"1":"-1")+' 1)">'+arrow+'</g>';
  return '<svg class="boarding-art" viewBox="0 0 134 76" aria-hidden="true"><path d="M0 66H134" stroke="#708894" stroke-width="3"/>'+car+action+'</svg>';
}
function filledPrompt(type,prompt,answer){
  if(!answer||!["pair","gap"].includes(type))return zh(prompt);
  const words=answer.split("……");
  let slot=0;
  return zh(prompt).replace(/＿＿/g,()=>"<mark>"+zh(words[slot++])+"</mark>");
}
function showSequence(){
  page="train";
  document.body.classList.add("watch-train");
  bar.innerHTML=btn("notes","筆記本")+"<strong id=\"boarding-caption\" role=\"status\">列車進站</strong>";
}
function setCaption(line){
  const label=bar.querySelector("#boarding-caption");
  if(label&&label.textContent!==line)label.textContent=line;
}

function sceneText(clue,a){
  const extra=current()[9];
  if(extra&&step!==1)return '<div class="script-box"><strong>'+(extra.custom?"老師的任務":"站務練習")+'</strong>'+zh(clue)+'</div>';
  if(step===0){
    if(a.ok&&lastPart())return '<div class="script-box"><strong>廣播稿已修復</strong>'+zh(recordedPA)+'</div>';
    return '<div class="script-box">'+(grade===0?linePicture():"")+'<strong>2A　／　廣播室</strong>'+zh(clue.replace("站長：",""))+'</div>';
  }
  if(step===1){
    const done=a.ok&&lastPart();
    const transcript=a.access==="read"||a.ok;
    const line=done?thanks:clue;
    return '<div class="exchange">'+(extra?'<div class="listening-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M7 33V22a17 17 0 0 1 34 0v11M17 23H9v14h8zM31 23h8v14h-8zM24 20v11"/></svg></div>':'<div id="portrait" aria-hidden="true"></div>')+'<div class="bubble"><div class="speaker">'+(extra?"聆聽練習　·　旅客錄音":"黃衣旅客")+
      (transcript?btn("guest","重聽對話","replay"):"")+'</div>'+
      (transcript?zh(line):'<div class="listen-tools">'+btn("guest",a.access?"再聽一次":"聽旅客說","listen")+btn("reveal","看對話文字")+'</div>')+'</div></div>';
  }
  if(step===2){
    if(a.ok&&lastPart())return showTicket()+'<div class="confirmed">已核對　<b>'+verifiedPlatform+'</b> 月臺　·　'+ticket.coach+'</div>';
    const table='<div class="rail-clue">'+zh(clue)+'</div>'+timetablePanel();
    return current()[0]==="row"||a.ok?table:'<div class="compare-board">'+table+'</div>';
  }
  if(step===4)return lostBody(clue,a);
  if(step===5){
    if(journal.submitted)return '<div class="notepaper"><b>我的站務日誌</b><p>'+zh(journal.text)+'</p></div>';
    return book.master((grade===0?book.picture(mission().index-Number(lastPart()&&!!session.picks[5])):"")+zh(clue));
  }
  if(step===3){
    const label='<strong>'+verifiedPlatform+' 月臺　／　'+ticket.coach+'　·　乘車提醒</strong>';
    return '<div class="script-box">'+label+zh(clue)+'</div>';
  }
  return '<div class="clue">'+zh(clue)+'</div>';
}
function noteLines(){
  return answers.slice(0,step+1).map((m,i)=>{
    const title=(i+1)+"　"+stations[i][0];
    if(i===0&&recordedPA)return [title,recordedPA];
    const lines=[];
    if(i===2&&grade===2)lines.push("臨時公告："+change.message);
    if(i===2&&verifiedPlatform)lines.push("已核對："+verifiedPlatform+" 月臺，"+ticket.coach+"。");
    if(i===4&&search.bag)lines.push("發現地點："+search.bag.place+"。已收進失物保管袋。");
    if(i===3&&completed(m))lines.push("引導："+directions[grade]);
    m.questions.slice(0,m.index+1).forEach(([type,clue,prompt,words,correct,explain],k)=>{
      const row=m.rows[k];
      if(i===1&&!row.ok)row.access="read";
      if(!lines.includes(clue))lines.push((m.questions[k][9]?"延伸練習　":"")+clue);
      if(row.ok){
        if(i===1&&k===m.questions.length-1)lines.push("我說：「"+words[correct]+"」",thanks);
        else lines.push(explain);
      }
    });
    return [title,lines.join("\n")];
  });
}
function exercise(){
  if(inSearch())return renderInspect();
  const [type,clue,prompt,words,correct,explain,hints,skill]=current(), a=entry(), m=mission();
  const needsClue=step===1&&!a.access;
  let body=sceneText(clue,a);
  if(a.ok){
    const solution=type==="order"?correct.map(i=>words[i]).join(""):words[correct];
    if(step===1&&lastPart())body+='<div class="ticket-award">'+showTicket()+award()+'</div>';
    body+='<div class="feedback good"><b>✓ '+(step===1&&lastPart()?"我的回答":"答對了！")+'</b>　'+
      (type==="order"&&(step!==0||lastPart())?"":zh(solution))+'<div>'+zh(explain)+'</div></div>';
    if(step!==1&&lastPart()&&completed(m))body+=award();
  }else if(!needsClue){
    const sel=a.selected;
    const question=filledPrompt(type,prompt,words[sel[0]]);
    const questionLine='<h3 class="prompt">'+question+'</h3>';
    if(type==="row")body=questionLine+body;
    else body+=questionLine;
    if(type==="order"){
      body+='<div class="sentence" data-zone="placed">'+(sel.length?sel.map(i=>card(i,true)).join(""):'<span>點選或拖曳'+(step===3?"圖卡":step===5?"事件卡":"詞卡")+'到這裡</span>')+'</div><div class="bank" data-zone="bank">'+words.map((w,i)=>sel.includes(i)?"":card(i,false)).join("")+'</div>';
    }else if(type!=="row"){
      const style=words.some(w=>w.length>(ruby?4:7))||large?"long":"";
      body+='<div class="choices '+style+'">'+words.map((w,i)=>btn("choice"+i,'<b>'+"ABCD"[i]+'</b><span>'+zh(w)+'</span>',"choice",'aria-pressed="'+(sel[0]===i)+'"')).join("")+'</div>';
    }
    if(a.wrong)body+='<div class="feedback retry" role="status">再想一想。'+zh(retryLine())+'</div>';
    if(a.hints)body+='<div class="feedback hint">提示 '+a.hints+' ／ 3　'+zh(hints[a.hints-1])+'</div>';
  }else{
    body+='<p class="fine">先聽旅客說完，或打開對話文字，再回答問題。'+'</p>';
  }
  if(a.settings)body+=settings();
  const ready=a.selected.length===(type==="order"?words.length:1);
  const next=lastPart()?["播送廣播","帶車票出發","帶旅客去候車","發出上車引導","送到站務室",grade===2?"開始寫短文":"完成交班"][step]:
    ["繼續修稿","繼續對話","繼續核對","繼續引導",m.index===0?"前往月臺搜尋":"說明理由","繼續寫日誌"][step];
  const status="第 "+(m.index+1)+" / "+m.questions.length+" 題";
  const actions=needsClue?"":a.ok?btn("next",next+"　→","primary"):
    btn("hint","提示 "+a.hints+"/3","",a.hints===3?"disabled":"")+btn("check","確認答案","primary",ready?"":"disabled");
  paint((step+1)+"　"+stations[step][0]+'<small class="format">'+status+'</small>',body,
    btn("back","回月臺")+btn("notes","筆記本")+actions,
    heading()+"　/　"+(skill||stations[step][2]),'<div class="tools">'+(needsClue?"":btn("read","聽一遍","headbtn"))+btn("settings","閱讀設定","headbtn")+'</div>');
  if(step===5){
    dialog.classList.add("journal-lesson");
    if(!current()[9]&&!journal.submitted)game.stationMaster(dialog.querySelector("#portrait"),a.ok);
  }
  if(step===3&&type==="order")dialog.classList.add("picture-sort");
  if(step===4&&(m.index===0||search.bag))game.portrait(dialog.querySelector("#portrait"),!!search.bag,true);
  if(step===1&&!current()[9])game.portrait(dialog.querySelector("#portrait"),a.ok&&lastPart());
}
function answerText(q,list){
  return list.map(i=>q[0]==="row"?[timetable()[i].train,q[3][i],timetable()[i].time].join("　"):q[0]==="search"?q[3][i]+" · "+search.items[i].name+" · "+search.items[i].place:q[3][i]).join(" → ");
}
function itemRecord(q,a,i,k){
  if(!a.tries&&!a.hints)return {};
  return {id:q[9]?.id||"S"+grade+"-"+i+"-"+k,clue:q[1],prompt:q[2],errors:a.errors,
    solution:answerText(q,[q[4]].flat()),explain:q[5]};
}
function record(){
  const report={journal:journal?.submitted?journal:null,grade:levels[grade],date:new Date().toISOString(),ticket,verifiedPlatform,announcement:recordedPA,found:search.bag,compared:[...search.seen.keys()].map(id=>search.items[id].letter),tried:search.tried,tasks:answers.map((m,i)=>{
    const rows=m.rows.map((a,k)=>({...itemRecord(m.questions[k],a,i,k),skill:m.questions[k][7]||stations[i][2],attempts:a.tries,
      firstTry:a.tries===0?null:a.ok&&a.tries===1,hints:a.hints,completed:a.ok,
      ...(i===1?{support:a.support||null}:{})}));
    return {title:stations[i][0],skill:stations[i][2],attempts:sum(m,"tries"),
      firstTry:rows.some(q=>q.firstTry===false)?false:completed(m)?true:null,
      hints:sum(m,"hints"),completed:completed(m),questions:rows,badge:completed(m)?badges[i]:undefined};
  })};
  if(report.tasks.every(t=>t.completed)){
    result=report;
    report.feedback=book.feedback(report);
  }
  room.save(report,id=>{
    if(id!==room.runId)return;
    stored=false;
    const status=dialog.querySelector(".save-note");
    if(status)status.textContent="本機儲存失敗，離開前請先列印。";
  });
  saveProgress();
  if(room.student)return;
  try{
    localStorage.setItem("tpe_school_latest_"+grade,JSON.stringify(report));
    if(report.tasks.every(t=>t.completed))localStorage.setItem("tpe_school_finished_"+grade,JSON.stringify(report));
  }catch{stored=false}
}
// 中途離開保留進度（月臺值勤）：作答過才保存，交班完成就清除。
const DUTY="月臺值勤";
let progressSaved=false,resumeOffer=null;
const firstOpen=list=>list.findIndex((m,i)=>!(i<5&&m.rows.length>0&&m.rows.every(a=>a.ok)));
function saveProgress(){
  if(!active)return;
  if(answers.every(completed)){room.clearProgress(DUTY,grade,"");progressSaved=false;return}
  if(!answers.some(m=>m.rows.some(a=>a.tries||a.hints)))return;
  progressSaved=room.saveProgress(DUTY,grade,"",{routeIndex:session.routeIndex,picks:session.picks,answers,ticket,recordedPA,verifiedPlatform,
    search:{bag:search.bag,seen:[...search.seen.keys()],tried:search.tried},journal:journal?{text:journal.text,checks:journal.checks}:null});
}
function savedDuty(){
  const p=room.loadProgress(DUTY,grade,"");
  if(!p||!Array.isArray(p.answers)||p.answers.length!==6||!p.answers.every(m=>Array.isArray(m?.rows)&&Array.isArray(m.questions))||firstOpen(p.answers)<0)return null;
  return p;
}
function offerResume(kind,p,cmd){
  const n=kind==="patrol"?p.report.tasks.findIndex(t=>!t.completed):firstOpen(p.answers);
  resumeOffer={kind,p,cmd};page="resume";
  paint("上次的進度還在",'<p>'+zh("上次"+(kind==="patrol"?"巡檢":"值勤")+"已經完成 "+n+" 站。可以從第 "+(n+1)+" 站繼續，也可以重新開始。")+'</p>',
    btn("restartGo","重新開始")+btn("resumeGo","從第 "+(n+1)+" 站繼續","primary"),heading());
}
function resumeDuty(p){
  close();
  room.resumeRun(p.run);
  applyStory({routeIndex:p.routeIndex,route:practice.routes[p.routeIndex]||practice.routes[0],picks:Array.isArray(p.picks)?p.picks:[]});
  ticket=p.ticket||null;recordedPA=p.recordedPA||"";verifiedPlatform=p.verifiedPlatform||"";resetSearch();
  if(p.search){search.bag=p.search.bag||null;search.seen=new Map((p.search.seen||[]).map(id=>[id,null]));search.tried=Array.isArray(p.search.tried)?p.search.tried:[]}
  shift=journal=result=null;archive=false;answers=stations.map(makeMission);
  const n=firstOpen(p.answers);
  for(let i=0;i<n;i++)answers[i]=p.answers[i];
  active=true;stored=true;progressSaved=true;
  document.body.classList.toggle("school-guided",mode==="guide");
  game.start(mode==="guide"?"touch":mode);
  game.resumeDuty(n);
  arrive(n);
  // 做到一半的任務：已答過的題目保留，從第一題還沒答對的地方接著做。
  const m=p.answers[n];
  if(m.rows.some(a=>a.tries||a.hints||a.ok)){
    answers[n]=m;const open=m.rows.findIndex(a=>!a.ok);m.index=open<0?m.rows.length-1:open;
  }
  if(n===5&&journal&&p.journal){
    journal.text=String(p.journal.text||"");
    if(Array.isArray(p.journal.checks)&&p.journal.checks.length===journal.checks.length)journal.checks=p.journal.checks;
  }
  if(inSearch())startSearch();else fieldControls();
  record();
}
function notes(){
  if(page!=="notes")previous=page;
  if(!dialog.open)game.pause();
  page="notes";
  const lines=noteLines().map(([title,body],i)=>
    '<article><h3>'+title+(completed(answers[i])&&badges[i]?'　✓ '+badges[i]:"")+'</h3>'+
    body.split("\n").map(line=>'<div>'+zh(line)+'</div>').join("")+
    (i===0&&recordedPA?btn("playPA","重聽廣播"):"")+'</article>').join("");
  paint("站務筆記本",route(step+Number(completed(mission())))+(search.bag?custody():"")+showTicket()+lines,btn("return","返回"+(previous==="writing"?"日誌":previous==="lesson"?"題目":previous==="end"?"交班紀錄":"月臺"),"primary"),heading(),btn("read","聽一遍","headbtn"));
  dialog.scrollTop=0;
}
// 高年級的客觀題和短文分開記錄，短文沒有首次答對率。
const book=window.StationJournal;
let shift, journal, result, archive=false;
function draftKey(){return room.student?"tpe_school_draft_"+room.identity(grade):"tpe_school_draft_2"}
function savedRoute(){
  try{
    const prior=JSON.parse(localStorage.getItem(draftKey()));
    const index=practice.routes.findIndex(r=>r.train===prior?.train);
    if(prior?.text&&index>=0)return index;
  }catch{}
}
function lastReport(){
  if(room.student)return room.latest;
  try{
    const r=JSON.parse(localStorage.getItem("tpe_school_finished_"+grade));
    if(r?.grade===levels[grade]&&r.journal?.submitted&&typeof r.journal.text==="string"&&
      Array.isArray(r.journal.events)&&r.ticket&&r.found&&r.tasks?.length===6&&
      r.tasks.every(t=>t.completed&&Array.isArray(t.questions)))return r;
  }catch{}
}
function makeJournal(){
  shift=book.facts(ticket,verifiedPlatform,recordedPA,directions[grade],search.bag,practice.localize(conversation[grade],session.route));
  journal={text:"",open:grade===2,checks:grade===2?book.checks.map(()=>false):[],submitted:false,events:shift.events};
  answers[5]=makeMission(stations[5],5);
}
function draft(){
  try{
    const d=JSON.parse(localStorage.getItem(draftKey()));
    if(d?.code===shift.bag.code&&d.stop===shift.stop&&d.train===shift.train&&typeof d.text==="string"&&d.text.trim())return d.text;
  }catch{}
}
function saveDraft(){
  const status=dialog.querySelector("#save-status");
  try{
    localStorage.setItem(draftKey(),JSON.stringify({text:journal.text,code:shift.bag.code,stop:shift.stop,train:shift.train}));
    status.textContent="草稿已儲存在這臺裝置，交班後會清除。";
  }catch{status.textContent="瀏覽器沒有開放儲存。可以繼續寫，請在交班後列印或另存成果。"}
}
function updateEditor(){
  dialog.querySelector("#word-status").textContent=book.saving(journal);
  dialog.querySelector('[data-do="submitLog"]').disabled=!book.ready(journal);
  dialog.querySelector('[data-do="saveDraft"]').disabled=!journal.text.trim();
  const restore=dialog.querySelector('[data-do="loadDraft"]');
  if(restore)restore.hidden=!!journal.text;
}
dialog.addEventListener("input",e=>{
  if(page==="writing"){
    if(e.target.id==="journal-text"){
      journal.text=e.target.value;
      dialog.querySelector("#save-status").textContent="";
    }else if(e.target.type==="checkbox")journal.checks[Number(e.target.value)]=e.target.checked;
    updateEditor();
  }

});
function writePage(){
  page="writing";
  paint("我的第一份站務日誌",book.editor(journal,shift),
    btn("back","回月臺")+btn("notes","筆記本")+btn("saveDraft","儲存草稿")+btn("submitLog","提交並交班","primary"),
    heading()+"　/　短文寫作",'<div class="tools">'+(draft()&&!journal.text?btn("loadDraft","載入上次草稿","headbtn"):"")+btn("readDraft","聽日誌","headbtn")+'</div>');
  dialog.querySelector("#save-status").textContent="交班後由老師評閱。每位報到的學生各留一份草稿，請勿寫個人資料。";
  updateEditor();dialog.scrollTop=0;
}
function submitLog(){
  if(!book.ready(journal)||!mission().rows.every(a=>a.ok))return;
  journal.submitted=true;
  record();
  if(stored)try{localStorage.removeItem(draftKey())}catch{}
  close();game.pass(5);
}
function showResults(tab="report",celebrate=false){
  page="end";bar.hidden=true;
  const r=result;
  let body=tab==="report"?book.report(r,zh):tab==="certificate"?book.certificate(r):book.notebook(r,zh);
  let actions="";
  {
    if(tab==="diary"&&r.journal.open&&!r.journal.review)body+='<p class="fine">老師可在教師頁的「教師專區」評閱這篇日誌。</p>';
    actions+=btn("print","列印這一頁");
    if(tab==="report")actions+=btn("diary","讀我的日誌","primary");
    if(tab==="diary")actions+=btn("certificate","領取證書","primary");
    if(tab==="certificate"&&!archive)actions+=btn("again","再玩一次","primary");
  }
  const tabs='<nav class="log-tabs" aria-label="學習成果">'+["report","diary","certificate"].map((id,i)=>
    btn(id,["學習報告","我的日誌","資格證書"][i],"",'aria-pressed="'+(id===tab)+'"')).join("")+'</nav>';
  const msg=stored?(archive?"上次完成的紀錄":"已記錄本次成果。共用裝置請在離開前返回首頁。"):"瀏覽器未能儲存，請在離開前列印這一頁。";
  paint(({report:"六站交班完成",diary:"我的第一份站務日誌",certificate:"小小站務員資格證書"})[tab],
    tabs+body+'<div class="save-note" role="status">'+msg+'</div>',
    (archive?btn("pick","返回選單"):btn("home","返回首頁"))+(!archive&&tab==="report"?btn("notes","筆記本"):"")+actions,
    heading()+"　/　"+(archive?"上次成果":"交班紀錄"),tab==="report"||tab==="diary"?btn("readResult","聽一遍","headbtn"):"");
  dialog.classList.add("outcome",tab);
  if(archive)dialog.querySelector(".platform").textContent=r.verifiedPlatform;
  if(celebrate)dialog.classList.add("celebrate");
  if(tab==="report")game.stationMaster(dialog.querySelector("#portrait"),celebrate);
  dialog.scrollTop=0;
}
function finish(){
  archive=false;
  showResults("report",true);
  if(auto)speak(result.feedback,{guest:true});
}
function handleJournal(cmd){
  if(cmd==="history"&&page==="pick"){
    const saved=lastReport();if(!saved)return true;
    result=saved;archive=true;stored=true;showResults();return true;
  }
  if(page==="writing"){
    if(cmd==="loadDraft"&&!journal.text){
      journal.text=draft()||"";writePage();return true;
    }
    if(cmd==="saveDraft"){saveDraft();return true}
    if(cmd==="submitLog"){submitLog();return true}
    if(cmd==="readDraft"){speak(journal.text||"寫下今天工作的地點、旅客的困難、你怎麼幫忙，還有自己的心得。");return true}
  }
  if(page!=="end")return false;
  if(["report","certificate","diary"].includes(cmd)){showResults(cmd);return true}
  if(cmd==="readResult"){
    const report=dialog.classList.contains("report");
    speak(report?result.feedback:result.journal.text,{guest:report});return true;
  }
  if(cmd==="print"){window.print();return true}
  return false;
}
function arrive(index){
  if(index===2)answers[2]=makeMission(stations[2],2);
  if(index===5)makeJournal();
  step=index;page="field";bar.hidden=false;
  document.body.classList.remove("watch-train");
  game.position(step);
  fieldControls();
}
function ask(index){
  if(!active||page!=="field"||dialog.open||step!==index)return;
  game.pause();page="lesson";navigateLesson();
}
function close(){silence();dialog.close()}
function resume(){close();page=document.body.classList.contains("watch-train")?"train":"field";if(step===4)fieldControls();game.resume()}
// 低年級平板的功能列沒有「離開」，放在閱讀設定頁。
function readingPage(){
  if(!dialog.open)game.pause();
  page="readset";
  paint("閱讀設定",settings(),btn("quit","離開")+btn("back","回月臺","primary"),heading());
}
function quit(){
  if(!dialog.open)game.pause();
  page="quit";
  const n=firstOpen(answers);
  paint("要離開月臺嗎？","<p>"+(progressSaved&&n>=0?"進度已保存，下次報到可以從第 "+(n+1)+" 站繼續。":"下次報到會從第一件任務開始。")+"</p>",btn("home","離開值勤")+btn("back","繼續值勤","primary"),heading());
}
function dispatch(cmd){
  if(patrol.running)return patrol.dispatch(cmd);
  let fresh=false;
  if(page==="resume"&&resumeOffer&&(cmd==="resumeGo"||cmd==="restartGo")){
    const o=resumeOffer;resumeOffer=null;
    if(cmd==="resumeGo"){close();return o.kind==="patrol"?patrol.start(false,o.p):resumeDuty(o.p)}
    if(o.kind==="patrol"){patrol.forget(o.p);close();return patrol.start()}
    room.clearProgress(DUTY,grade,"");cmd=o.cmd;fresh=true;
  }
  if(hall&&page==="pick"&&cmd.startsWith("pack")){patrol.chooseSet(cmd.slice(4));return pick()}
  if(hall&&cmd==="explore"){close();return patrol.start(true)}
  if(hall&&cmd==="go"){const p=patrol.saved();if(p)return offerResume("patrol",p,cmd);close();return patrol.start()}
  if(hall&&cmd==="history"){silence();return patrol.history()}
  if(hall&&cmd==="classic"){close();room.logout();return game.classic()}
  if(cmd==="readBoard")return speak(readBoard());
  if(cmd==="read")return speak(speechText(),{guest:page==="intro"||page==="lesson"&&(step===5||step===4&&mission().index===0)});
  if(cmd==="guest")return entry().ok&&lastPart()?speak(thanks,{guest:true}):listenGuest();
  if(cmd==="playPA")return speak(recordedPA);
  silence();
  if(handleJournal(cmd))return;
  if(active&&handleSearch(cmd))return;
  if(cmd==="zoom")return openBoard();
  if(cmd==="unzoom"){page="lesson";exercise();dialog.scrollTop=boardScroll;return}
  if(cmd==="home"||cmd==="again"){
    room.logout();
    close();game.home();
    if(cmd==="again")pick();
    return;
  }
  if(cmd==="intro")return welcome();
  if(cmd==="go"||cmd==="goDraft"){
    const p=fresh?null:savedDuty();
    if(p)return offerResume("duty",p,cmd);
    close();
    selectStory(cmd==="goDraft"?savedRoute():undefined);
    ticket=null;recordedPA="";verifiedPlatform="";resetSearch();shift=journal=result=null;archive=false;answers=stations.map(makeMission);
    active=true;stored=true;progressSaved=false;
    document.body.classList.toggle("school-guided",mode==="guide");
    game.start(mode==="guide"?"touch":mode);
    arrive(0);record();
    return;
  }
  if(cmd==="quit")return quit();
  if(cmd==="back")return resume();
  if(cmd==="readset")return readingPage();
  if(cmd==="notes")return notes();
  if(cmd==="return"){
    if(previous==="end")return showResults();
    if(previous==="writing")return writePage();
    if(previous==="lesson"){page="lesson";return exercise()}
    return resume();
  }
  if(cmd==="ask")return game.interact();
  const n=Number(cmd.slice(-1));
  if(!room.student&&cmd.startsWith("grade")){if(hall)patrol.chooseSet(null);grade=n;rememberGrade(n);auto=ruby=grade===0;rate=grade===0 ? .85 : 1;if(!modeChosen)mode=defaultMode(grade)}
  if(cmd.startsWith("mode")&&!junior()){mode=["guide","fps","touch"][n];modeChosen=true}
  adjust(cmd);
  if(page==="readset")return readingPage();
  if(page==="pick"||cmd==="pick"){archive=false;return pick()}
  if(page==="board"&&cmd.startsWith("choice")){
    entry().selected=[n];entry().wrong=false;openBoard();return;
  }
  if(page!=="lesson")return;
  const a=entry(),[type,,,words,correct,,hints]=current();
  if(cmd==="next"&&a.ok){
    if(!lastPart()){mission().index++;if(inSearch())return startSearch();navigateLesson();return}
    if(step===5&&grade===2)return writePage();
    if(completed(mission())){close();game.pass(step)}
    return;
  }
  if(cmd==="reveal")a.access="read";
  if(cmd==="settings")a.settings=!a.settings;
  if(cmd.startsWith("choice")){a.selected=[n];a.wrong=false}
  if(cmd.startsWith("card")){
    if(a.selected.includes(n))a.selected=a.selected.filter(i=>i!==n);
    else a.selected.push(n);
    a.wrong=false;
  }
  if(cmd==="hint"&&a.hints<3){a.hints++;a.wrong=false;record()}
  if(cmd==="check"&&!a.ok){
    if(a.selected.length!==(type==="order"?words.length:1))return;
    if(step===1&&!a.access)return;
    if(type==="search"){
      if(!search.seen.has(search.id)||a.selected[0]!==search.id)return;
      search.tried.push(search.items[search.id].letter);
    }
    if(step===1&&!a.tries)a.support=a.access;
    a.tries++;
    a.ok=type==="order"?correct.every((x,i)=>a.selected[i]===x):correct===a.selected[0];
    a.wrong=!a.ok;
    if(a.wrong){a.errors.push(answerText(current(),a.selected));a.selected=[];}
    if(a.ok&&lastPart()){
      if(step===0)recordedPA=assembleBroadcast();
      if(step===1&&recordedPA)ticket={...service};
      if(step===2)verifiedPlatform=words[a.selected[0]];
      if(step===5&&grade!==2){
        const {questions,rows}=mission();
        journal.text=book.compose(grade,shift,{questions:questions.filter(q=>!q[9]),rows:rows.filter((_,i)=>!questions[i][9])});
        journal.submitted=true;
      }
      if(step===4){
        const item=search.items[search.id];
        search.bag={...item,code:"LF-14"+item.letter,platform:verifiedPlatform};
        game.collect(item.id);
      }
    }
    record();
  }
  exercise();
  if(type==="search"&&a.ok)fieldControls();
  const feedback=dialog.querySelector(".feedback");
  if(cmd==="hint"||cmd==="check"){
    if(a.ok)dialog.scrollTop=0;
    else feedback?.scrollIntoView({block:"nearest"});
    if(auto&&a.ok&&step===4&&lastPart())speak(lost.thanks,{guest:true});
    else if(auto&&type==="search"&&a.wrong)speak(lost.mismatch(search.items[search.id],grade));
    else if(auto&&a.ok&&step===1&&lastPart())speak(thanks,{guest:true});
    else if(auto)speak(a.ok?speechText():cmd==="hint"?hints[a.hints-1]:"再想一想。"+retryLine());
  }
  if(cmd==="settings"&&a.settings)dialog.querySelector(".options").scrollIntoView({block:"nearest"});
}
function handleClick(e){
  const b=e.target.closest("button[data-do]");
  if(b&&!b.disabled)dispatch(b.dataset.do);
}
dialog.addEventListener("click",handleClick);
bar.addEventListener("click",handleClick);
spots.addEventListener("click",handleClick);
dialog.addEventListener("cancel",e=>{
  e.preventDefault();
  if(patrol.running)return patrol.cancel();
  if(page==="end"&&archive)return dispatch("pick");
  if(page!=="end")dispatch(({notes:"return",compare:"returnItem",board:"unzoom",pick:"home",intro:"pick",resume:"intro"})[page]||"back");
});
dialog.addEventListener("keydown",e=>e.stopPropagation());
let drag;
function endDrag(){
  drag?.ghost?.remove();
  drag=null;
}
dialog.addEventListener("pointerdown",e=>{
  const b=e.target.closest(".word");
  if(!b||e.button!==0)return;
  endDrag();
  drag={b,x:e.clientX,y:e.clientY,id:e.pointerId,n:Number(b.dataset.item)};
  b.setPointerCapture(e.pointerId);
});
dialog.addEventListener("pointermove",e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
    const ghost=drag.ghost=drag.b.cloneNode(true);
    ghost.classList.add("floating");
    dialog.append(ghost);
  }
  drag.ghost.style.left=e.clientX+"px";drag.ghost.style.top=e.clientY+"px";
});
dialog.addEventListener("pointercancel",endDrag);
dialog.addEventListener("pointerup",e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {n,ghost}=drag;
  endDrag();
  if(!ghost)return;
  const el=document.elementFromPoint(e.clientX,e.clientY),zone=el?.closest("[data-zone]");
  // 移除原詞卡，避免放開時的 click 再移動一次。
  if(zone){
    const a=entry(),list=a.selected.filter(x=>x!==n);
    if(zone.dataset.zone==="placed"){
      const before=el.closest("[data-item]");
      const idx=before?list.indexOf(Number(before.dataset.item)):-1;
      if(before&&Number(before.dataset.item)===n)return exercise();
      list.splice(idx===-1?list.length:idx+Number(e.clientX>before.getBoundingClientRect().left+before.offsetWidth/2),0,n);
    }
    a.selected=list;a.wrong=false;
  }
  exercise();
});
const patrol=window.createPatrol({dialog,bar,game,room,levels,btn,paint,zh,speak,settings,silence,close,book,adjust,
  prefs:()=>({grade,mode,ruby,auto}),repick:pick});
return {pick:()=>openTrack(false),patrol:()=>openTrack(true),hallAction:patrol.dispatch,roam:patrol.roam,hallInspect:patrol.inspect,ask,arrive,finish,notes,quit,showSequence,setCaption,timetable,openItem,visitZone,markZone,trackItem,reviewClue,
  get looking(){return onSite()},
  get reviewing(){return active&&step===4&&mission().index>0&&!inSearch()},
  get lostItems(){return search.items},
  get collected(){return search.bag?.id},
  get level(){return grade},
  // 班級報到模式或這臺裝置最近一次選低年級時，首頁不顯示進階挑戰。
  get hideChallenge(){return room.needsLogin||lastGrade()==="0"},
  get stop(){return verifiedPlatform},
  get direction(){return directions[grade]},
  solved:i=>active&&i===step&&completed(mission())&&(i<4||!!search.bag)&&!!(i===0?recordedPA:i===1?ticket:verifiedPlatform),
  get announcement(){return recordedPA},
  get ticket(){return ticket},
  get route(){return session.route},
  get open(){return dialog.open},
  get guided(){return active&&mode==="guide"},
  reset(){patrol.reset();room.logout();active=false;resetSearch();ticket=null;recordedPA="";verifiedPlatform="";bar.hidden=true;close();document.body.classList.remove("school-guided","watch-train")}
};
};
