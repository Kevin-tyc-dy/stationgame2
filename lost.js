"use strict";
// 場景、檢查桌和題目共用物品資料。柱號沿月臺依序排列。
window.StationLost=(()=>{
  const zones=[{post:8,bench:11},{post:0,bench:3},{post:-8,bench:-5}];
  const styles={
    short:{color:"#cf3933",name:"紅色短皮夾",short:true},
    plain:{color:"#852638",name:"暗紅色長皮夾"},
    blue:{color:"#205a92",name:"藍色長皮夾"},
    gold:{color:"#852638",name:"暗紅色長皮夾",star:"金色"},
    silver:{color:"#852638",name:"暗紅色長皮夾",star:"銀色"}
  };
  const layouts=[
    [["plain",1,0,true],["short",2,0],["blue",3,0]],
    [["gold",1,0],["blue",2,0],["plain",3,1],["short",3,-1]],
    [["plain",1,0],["blue",2,0],["silver",3,1],["short",3,0],["gold",3,-1]]
  ];
  const clues=[
    "我的皮夾是紅色的。我把它放在長椅上。",
    "我的皮夾是紅色的，可以把紙鈔平平地放進去，不用對折。我記得是放在第三根柱子旁的長椅上。",
    "我在第三根柱子旁的長椅上坐了一會兒，起身時忘了拿皮夾。它是暗紅色的長方形皮夾，右下角有一顆金色的星星。燈光下，金色和銀色有點像，請仔細看。"
  ];
  const thanks="謝謝你幫我找到皮夾！我會到站務室辦理認領。";
  const ordinal=["一","二","三"];
  function objects(grade){
    return layouts[grade].map(([kind,zone,seat,floor],i)=>{
      const style=styles[kind];
      const place="第"+ordinal[zone-1]+"根柱子旁的"+(floor?"地上":"長椅上");
      const detail=style.star?"右下角有"+style.star+"星星":"沒有星星";
      return {kind,zone,seat,floor:!!floor,place,detail,name:style.name,letter:"ABCDE"[i],id:i};
    });
  }
  function lessons(grade){
    const clue=clues[grade],list=objects(grade),names=list.map(o=>o.letter+" 號皮夾");
    // 從物品特徵判定正解，調換座位後仍須符合相同線索。
    const correct=list.findIndex(o=>!o.floor&&(grade===0?o.kind!=="blue":
      o.zone===3&&(grade===1?o.kind==="plain":o.kind==="gold")));
    const item=list[correct];
    const lead=[
      ["pick",clue,"旅客說他把皮夾放在哪裡？",["長椅下","長椅上","車廂裡"],1,"「上」是說皮夾放在可以坐的地方。",["聽聽看「長椅」後面的字。","他把皮夾放在坐的地方。","再看看「上」和「下」哪一個符合他的話。"],"分辨上下","他說的是椅子上，還是地上？"],
      ["pick",clue,"「紙鈔不用對折」是提示哪一個特徵？",["皮夾很短","皮夾有星星","皮夾夠長","皮夾是藍色"],2,"紙鈔能平放，表示這是一個長皮夾。還要記住柱號和顏色。",["先想紙鈔的形狀。","對折會讓紙鈔變短。","如果整張紙鈔都放得進去，皮夾要夠長。"],"從描述推論形狀","再想想不用折起來就能放進去，說的是長短還是顏色？"],
      ["pick",clue,"哪一份搜尋筆記保留了辨認失物所需的細節？",["第三根柱子旁，紅色皮夾，有一顆星星。","第三根柱子旁的長椅上，暗紅色長皮夾，右下角有銀星。","第二根柱子旁的長椅上，暗紅色長皮夾，右下角有金星。","第三根柱子旁的長椅上，暗紅色長皮夾，右下角有金星。"],3,"柱號、位置、形狀、顏色和圖案都能幫助我們排除相似的物品。",["把地點和外觀分開核對。","有些筆記少了星星的顏色或位置。","留意柱號與星星顏色是否被換掉了。"],"擷取關鍵細節","逐一核對柱號、長短和右下角的圖案，別漏掉形容詞。"]
    ][grade];
    const search=["search",clue,"哪一個皮夾符合旅客的描述？",names,correct,"在"+item.place+"找到"+item.name+"。",[
      ["先找紅色的皮夾。","看看皮夾是在長椅上，還是在地上。","紅色和長椅上，兩個線索都要對。"],
      ["柱子上的號碼代表位置。","到三號柱旁，再比較皮夾的長短。","找出三號柱旁長椅上，能把紙鈔平放的紅色皮夾。"],
      ["先核對柱號和長椅。","同一張椅子上的物品也可能很像。","放大比較右下角的星星，銀色偏白，金色偏黃。"]
    ][grade],"現場比對","重看地點和物品的特徵，再比較一次。"];
    const why=[
      ["pick",clue,"為什麼選這一個？",["它是紅色的，也在長椅上。","它是紅色的，在地上。","它在長椅上，是藍色的。"],0,"說清楚顏色和位置，別人就知道你為什麼選它。",["說一說你看到的顏色。","再說是在哪裡找到的。","找出顏色和位置都對的一句。"],"說明理由","只說對顏色或地點還不夠。"],
      ["pick",clue,"向站長說明，哪個理由最完整？",["只要是紅色的就可以。","我在三號柱旁的長椅上，找到能平放紙鈔的紅色長皮夾。","我在三號柱旁找到紅色短皮夾。","紅色長皮夾在哪裡找到都一樣。"],1,"說明位置和物品特徵，才能排除其他長皮夾和短皮夾。",["哪一句話有說明柱號？","哪一句解釋了紙鈔不用折的原因？","地點、顏色、長短，缺一項就可能拿錯。"],"完整說明","把發現的地點和皮夾的長短一起說清楚。"],
      ["pick",clue,"站長問：「同一張長椅上也有一個銀星長皮夾，為什麼選你手上的這個？」",["因為兩個都是長方形，所以可以任選。","因為只要在三號柱旁就一定是他的。","兩個的形狀和位置相同，只有這個右下角的金星符合描述。","因為銀色的星星比較亮，應該比較新。"],2,"當地點與外形相同時，星星的顏色就是分辨兩個皮夾的重要依據。",["先找出兩個皮夾相同的地方。","相同的地方不能用來排除其中一個。","旅客特別提醒你分清楚哪兩種顏色？"],"比較與舉證","理由要能解釋為什麼另一個不符合，不能只列出相同處。"]
    ][grade];
    return [lead,search,why];
  }
  function mismatch(item,grade){
    if(item.floor)return "顏色很像，但這個在地上。旅客說的是長椅上。";
    if(item.kind==="blue")return "這是藍色的。再看看旅客提到的顏色。";
    if(grade&&item.zone!==3)return "這個地方的柱號不對。再讀一次旅客說的位置。";
    if(item.kind==="short")return "這是短皮夾。再核對旅客說的長短。";
    return "這顆星星是銀色的。請再核對星星的顏色。";
  }
  // 皮革紋理在本機生成一次。不同顏色的外皮共用同一套比例與角度。
  function leather(style){
    const c=document.createElement("canvas");
    c.width=style.short?600:960;c.height=540;
    const g=c.getContext("2d"),w=c.width,h=c.height;
    g.fillStyle=style.color;g.fillRect(0,0,w,h);
    let seed=42;
    const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const bits=g.getImageData(0,0,w,h);
    for(let i=0;i<bits.data.length;i+=4){
      const v=(sample()-.5)*24;
      for(let k=0;k<3;k++)bits.data[i+k]+=v;
    }
    g.putImageData(bits,0,0);
    for(let j=0;j<23000;j++){
      const x=w*sample(),y=h*sample();
      g.strokeStyle=j%2?"#ffffff16":"#13041628";g.lineWidth=1+sample()*1.6;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4,y-2,x+9,y+sample()*5);g.stroke();
    }
    const grad=g.createLinearGradient(0,0,w*.4,h);
    grad.addColorStop(0,"#fff7df31");grad.addColorStop(.52,"#ffffff04");grad.addColorStop(1,"#0c071c40");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.beginPath();g.roundRect(20,20,w-40,h-40,32);
    g.lineWidth=7;g.strokeStyle="#370d183b";g.stroke();
    g.setLineDash([11,7]);g.lineWidth=3;g.strokeStyle="#ffe4c0aa";g.stroke();
    const tex=new THREE.CanvasTexture(c);tex.anisotropy=4;return tex;
  }
  function makeModel(style){
    const group=new THREE.Group(),w=style.short?.215:.345,h=.191;
    function part(geo,mat,x,y,z){
      const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;
    }
    function panel(width,height,depth,z,mat,face=false,x=0,y=0){
      const shape=new THREE.Shape(),a=width/2,b=height/2,r=Math.min(.015,b*.39);
      shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);
      shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);shape.lineTo(-a+r,b);
      shape.quadraticCurveTo(-a,b,-a,b-r);shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
      const geo=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelThickness:.002,bevelSize:.002,bevelSegments:3,curveSegments:7});
      if(face){
        const {position,uv}=geo.attributes;
        for(let j=0;j<uv.count;j++)uv.setXY(j,.5+position.getX(j)/width,.5+position.getY(j)/height);
      }
      return part(geo,mat,x,y,z);
    }
    const leatherMat=new THREE.MeshStandardMaterial({map:leather(style),roughness:.67});
    const trim=new THREE.MeshStandardMaterial({color:style.color,roughness:.69});
    const dark=new THREE.MeshStandardMaterial({color:0x392631,roughness:.74});
    const metal=new THREE.MeshStandardMaterial({color:style.star==="銀色"?0xd7ecff:0xffbd37,metalness:.34,roughness:.26});
    panel(w,h,.009,-.019,trim);
    panel(w-.009,h-.008,.014,-.009,dark);
    panel(w-.008,h-.006,.002,-.003,new THREE.MeshStandardMaterial({color:0xc39462}));
    panel(w,h,.011,.006,leatherMat,true);
    // 左邊扣帶與按扣。右下角的星章是獨立立體零件。
    panel(.058,.05,.006,.019,trim,false,-w*.5+.025);
    const stud=part(new THREE.CylinderGeometry(.009,.011,.004,28),metal,-w*.5+.039,0,.031);
    stud.rotation.x=Math.PI/2;
    if(style.star){
      const star=new THREE.Shape();
      for(let i=0;i<10;i++){
        const ang=Math.PI*.5+i*Math.PI/5,r=i%2?.014:.032;
        star[i?"lineTo":"moveTo"](Math.cos(ang)*r,Math.sin(ang)*r);
      }
      star.closePath();
      part(new THREE.ExtrudeGeometry(star,{depth:.003,bevelSize:.0017,bevelThickness:.0019,bevelSegments:3}),
           metal,w*.5-.056,-h*.5+.051,.021);
    }
    return group;
  }
  function buildScene(world){
    const models=new Map(),objectsGroup=new THREE.Group();
    world.add(objectsGroup);objectsGroup.visible=false;
    let placed=[],viewer;
    const model=kind=>{
      if(!models.has(kind))models.set(kind,makeModel(styles[kind]));
      return models.get(kind);
    };
    const shade=new THREE.MeshBasicMaterial({color:0x081324,transparent:true,opacity:.27,depthWrite:false});
    const plane=new THREE.PlaneGeometry(1,1);
    function configure(items){
      objectsGroup.clear();
      placed=items.map(item=>{
        const group=model(item.kind).clone();
        const {bench}=zones[item.zone-1];
        group.position.set(bench+item.seat*.68,item.floor?.026:.594,item.floor?5.77:6.565);
        group.rotation.order="YXZ";group.rotation.set(-Math.PI/2,Math.PI+.09*(item.id%3-1),0);
        const shadow=new THREE.Mesh(plane,shade);
        shadow.scale.set(styles[item.kind].short?.227:.36,.206,1);
        shadow.position.set(.005,-.004,-.021);
        group.add(shadow);objectsGroup.add(group);return group;
      });
    }
    function show(active,removed){
      objectsGroup.visible=active;
      placed.forEach((g,i)=>g.visible=i!==removed);
    }
    function inspect(target,item,options){
      if(!viewer)viewer=inspectionDesk();
      return viewer.show(target,model(item.kind),options);
    }
    return {configure,show,inspect,position:id=>placed[id]?.position};
  }
  function inspectionDesk(){
    const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-.29,.29,.17,-.17,.01,5);
    const studio=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    studio.setSize(812,476,false);
    const canvas=studio.domElement;
    const key=new THREE.DirectionalLight(0xfff9ec,.72);
    key.position.set(-1,3,4);
    const rim=new THREE.DirectionalLight(0xffecd3,.47);
    rim.position.set(3,1,-1);
    scene.add(key,rim,new THREE.HemisphereLight(0xffffff,0xe9e5ef,.76));
    camera.position.z=1;
    let subject;
    function show(target,mesh,options){
      if(subject)scene.remove(subject);
      subject=mesh;scene.add(subject);target.append(canvas);
      const draw=()=>{
        camera.zoom=options.zoom?1.53:1;camera.updateProjectionMatrix();
        subject.rotation.set(options.pitch,options.yaw,0,"YXZ");
        studio.render(scene,camera);
      };
      let drag=null;
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw:options.yaw,pitch:options.pitch}};
      canvas.onpointermove=e=>{
        if(!drag)return;
        options.yaw=Math.max(-1.18,Math.min(1.18,drag.yaw+(e.clientX-drag.x)*.014));
        options.pitch=Math.max(-1.08,Math.min(1.08,drag.pitch+(e.clientY-drag.y)*.014));draw();
      };
      canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{drag=null};
      draw();
      return canvas.toDataURL("image/png");
    }
    return {show};
  }
  return {objects,lessons,buildScene,mismatch,clues,zones,thanks};
})();

