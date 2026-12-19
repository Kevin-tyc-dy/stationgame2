// 四方探索共用同一座大廳。各門以 u 表示向右的距離，d 表示向站外的距離。
(()=>{
"use strict";
const routes=[
  ["北","購票與候車區","候車區","Tickets & Waiting Lounge","N","#167162","候車通知","候車區改到哪裡？"],
  ["東","捷運轉乘區","轉乘區","Metro Transfer","E","#1c619f","轉乘公告","哪個出口可以通行？"],
  ["南","站前廣場與接送區","站前廣場","Station Plaza & Pick-up","S","#b34c27","集合訊息","在哪裡等同學？"],
  ["西","商店街與寄物區","商店街","Shops & Lockers","W","#804885","寄物收據","怎麼取回書包？"]
].map(([dir,title,short,en,code,color,label,prompt],id)=>{
  const c=[1,0,-1,0][id],s=[0,-1,0,1][id],wall=s?43:35;
  return {id,dir,title,short,en,code,color,label,prompt,c,s,wall,yaw:-id*Math.PI/2,
    point:(u,d)=>({x:c*u-s*(wall+d),z:-s*u-c*(wall+d)}),
    depth:(x,z)=>-s*x-c*z-wall,across:(x,z)=>c*x-s*z};
});
const passage=16,end=44,radius=17;
const region=(x,z)=>routes.find(r=>r.depth(x,z)>-1.8);
const inside=(r,x,z)=>r&&r.depth(x,z)>passage+.5;
const ink=0x173546,steel=0x607887,stone=0xd4cabb,light=0xfff3d8,gold=0xeab75f,wood=0xaf7348;
const colors=["#37c9a2","#51aef3","#ff8b57","#cf91d7"];
window.createStationWings=function({scene,outerWallMat,stationCanvas,stationDetails,createTravelerMesh,batchPeople,stride,player,HUD,state,hallFree}){
  const root=new THREE.Group();scene.add(root);
  const areas=[],people=[],obstacles=[],markers=[];
  const halfPI=Math.PI/2;
  const tile=stationCanvas(512,512,(g,w,h)=>{
    g.fillStyle="#d9d7cf";g.fillRect(0,0,w,h);
    for(let i=0;i<16000;i++){
      g.fillStyle=i%2?"#88745d1a":"#ffffff4a";
      g.fillRect(Math.random()*w,Math.random()*h,2,2);
    }
    for(let i=0;i<w;i+=128){
      g.fillStyle="#8d8881";g.fillRect(i,0,2,h);g.fillRect(0,i,w,2);
      g.fillStyle="#ffffffaa";g.fillRect(i+2,0,2,h);g.fillRect(0,i+2,w,2);
    }
  });
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  const sky=stationCanvas(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,"#b5d2e4");grad.addColorStop(.74,"#ffefd8");grad.addColorStop(1,"#a6c9bf");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle="#ffffff70";for(let i=0;i<9;i++){g.beginPath();g.ellipse(600+i*39,110+Math.cos(i*2)*5,95,9+i,0,0,Math.PI*2);g.fill()}
    for(let i=0;i<23;i++){
      const y=205+Math.sin(i*61.48)*78;
      g.fillStyle=i%2?"#98aeb4":"#7e999f";g.fillRect(i*46,y,48,h);
      g.fillStyle="#dbebef";g.fillRect(i*46,y,4,h);
      for(let j=y+8;j<h;j+=12)g.fillRect(i*46+7,j,34,6);
    }
    for(let i=0;i<80;i++){
      g.fillStyle=i%2?"#63947b":"#7da580";
      g.beginPath();g.arc(i*13,430+Math.sin(i*65)*22,33,0,Math.PI*2);g.fill();
    }
  });
  const skyMat=new THREE.MeshBasicMaterial({map:sky});
  function floor(parent,w,d,depth){
    const map=tile.clone();map.repeat.set(w/6,d/6);map.needsUpdate=true;
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map,color:0xb6b5b0,roughness:.76}));
    plane.position.set(0,0,-depth);plane.rotation.x=-halfPI;parent.add(plane);
  }
  // Each wing's architecture and its collision bounds use the same local coordinates.
  for(const r of routes){
    const {id,wall,point,yaw,color,code}=r,accent=parseInt(color.slice(1),16),open=id===2;
    const base=new THREE.Group(),room=new THREE.Group(),pass=new THREE.Group();
    root.add(base);base.add(room,pass);base.rotation.y=yaw;
    const origin=point(0,0);base.position.set(origin.x,0,origin.z);
    areas.push({base,pass,room,r});
    const front=stationDetails(base),tunnel=stationDetails(pass),detail=stationDetails(room);
    let group=base,batch=front;
    function box(mat,u,y,d,w,h,l,lit=false,angle=0,tilt=0){
      batch.add(mat,u,y,-d,w,h,l,tilt,angle,0,lit);
    }
    const shadeRects=[];
    function solid(u,d,w,l){
      const p=point(u,d);
      obstacles.push({x:p.x,z:p.z,a:(r.s?l:w)*.5+.35,b:(r.s?w:l)*.5+.35});
      if(d>passage)shadeRects.push([u,d,w,l]);
    }
    function groundShading(){
      const map=stationCanvas(512,448,(g,W,H)=>{
        g.scale(W/34,H/28);
        g.fillStyle="#14233180";
        for(const [u,d,w,l] of shadeRects){
          g.shadowColor="#0c2233bb";g.shadowBlur=14;
          g.fillRect(17+u-w*.5,end-d-l*.5,w,l);
        }
        g.shadowBlur=0;
        for(let i=0;i<15;i++){
          g.strokeStyle="#192d3912";g.lineWidth=.14;
          g.strokeRect(i*.11,i*.11,34-i*.22,28-i*.22);
        }
        if(open){
          g.fillStyle="#24435529";
          g.beginPath();g.moveTo(0,28);g.lineTo(0,15);g.lineTo(34,19);g.lineTo(34,28);g.fill();
        }
      });
      const shadow=new THREE.Mesh(new THREE.PlaneGeometry(34,28),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      shadow.rotation.x=-halfPI;shadow.position.set(0,.009,-30);room.add(shadow);
    }
    function panel(u,y,d,w,h,draw,angle=0,res=768){
      const mat=draw?new THREE.MeshBasicMaterial({map:stationCanvas(res,Math.round(res*h/w),draw)}):skyMat;
      const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
      face.position.set(u,y,-d);face.rotation.y=angle;group.add(face);
      return face;
    }
    function text(g,txt,x,y,size,fill="#fff",align="center",max=1024){
      g.fillStyle=fill;g.textAlign=align;g.textBaseline="middle";
      g.font="bold "+size+'px "Microsoft JhengHei",sans-serif';g.fillText(txt,x,y,max);
    }
    function label(u,y,d,w,h,txt,bg=color,sub="",angle=0){
      panel(u,y,d,w,h,(g,W,H)=>{
        g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle="#ffffff70";g.fillRect(0,0,W,H*.04);
        text(g,txt,W/2,H*(sub?.37:.5),H*(sub?.49:.64),"#fff","center",W*.91);
        if(sub)text(g,sub,W/2,H*.79,H*.22,"#fff3ca","center",W*.91);
      },angle,512);
    }
    function sign(d,back=false,height=4.15,w=7.6){
      const len=1.55,dy=back?.14:-.14;
      box(ink,0,height,d,w+.14,len+.12,.23);
      for(const s of [-1,1])box(steel,s*w*.39,height+1.11,d,.07,.76,.07);
      panel(0,height,d+dy,w,len,(g,W,H)=>{
        g.fillStyle="#102d40";g.fillRect(0,0,W,H);
        g.fillStyle=back?"#926023":color;g.fillRect(0,0,H,H);
        text(g,back?"1F":code,H/2,H*.39,H*.48);
        text(g,back?"回程":r.dir+"通道",H/2,H*.79,H*.222);
        text(g,back?"中央大廳":r.title,H*1.2,H*.38,H*.409,"#fff","left",W-2.24*H);
        text(g,back?"Main Hall":r.en,H*1.2,H*.774,H*.22,"#bcdae4","left",W-2.3*H);
        text(g,"↑",W-H*.48,H*.45,H*.81,"#ffd074");
        g.fillStyle=colors[id];g.fillRect(0,H-6,W,6);
      },back?Math.PI:0,1024);
    }
    // Full-height cladding above and beside a real opening, leaving 2F intact.
    const edge=r.s?36:44;
    function wallPart(u,y,w,h){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,1),outerWallMat);
      mesh.position.set(u,y,0);base.add(mesh);
    }
    for(const s of [-1,1]){
      wallPart(s*(edge+4.2)/2,7.75,edge-4.2,15.5);
      box(ink,4.23*s,2.7,-.45,.43,5.4,.64);
      box(accent,4.23*s,2.57,-.81,.42,5.14,.09);
      box(light,4.02*s,2.57,-.81,.052,5.14,.08,true);
      if(r.s){
        box(stone,5*s,7.39,18-wall,1.36,14.78,1.36);
        box(steel,5*s,.29,18-wall,1.5,.58,1.5);
        for(const y of [.63,3.8,6,10,14])box(gold,5*s,y,18-wall,1.43,.072,1.43);
        solid(5*s,18-wall,1.5,1.5);
      }
    }
    wallPart(0,10.45,8.4,10.1);
    box(ink,0,5.23,-.49,8.85,.39,.69);sign(-.96);sign(-.96,true);
    // Distant repeaters above the four central approaches and flush floor arrows.
    sign(12-wall,false,3.82,7.32);sign(12-wall,true,3.82,7.32);
    for(const s of [-1,1])box(steel,s*2.855,10.1,12-wall,.056,9.8,.056);
    for(const s of [-1,1]){
      box(accent,s*1.34,.03,(5-wall)/2, .19,.012,wall-5);
      box(0xffedbb,s*1.16,.03,(5-wall)/2,.052,.012,wall-5);
    }
    function arrow(d){
      for(const s of [-1,1])box(accent,.39*s,.037,d,.95,.012,.245,false,-s*.55);
    }
    for(let d=6;d<wall;d+=5)arrow(d-wall);
    front.flush();
    group=pass;batch=tunnel;
    floor(pass,8.5,passage-1,(passage+1)/2);
    box(steel,0,5.48,8,8.85,.27,16);
    for(const s of [-1,1]){
      box(stone,4.29*s,2.72,8.25,.27,5.44,15.5);
      box(ink,4.11*s,.23,8.25,.14,.46,15.5);
      box(accent,4.1*s,1.1,8.25,.15,.13,15.5);
      box(gold,4.1*s,1.25,8.25,.15,.04,15.5);
      box(light,4*s,4.6,8.25,.1,.13,15.5,true);
      for(let j=0;j<6;j++){
        const d=1+j*2.8;
        box(steel,4.08*s,2.69,d,.19,5.38,.14);
        box(wood,3.39*s,5.17,d,1.38,.19,.18);
        box(light,2.48*s,5.14,d,.48,.15,2.44,true);
      }
      box(accent,s*1.34,.026,8,.2,.012,16);
      box(gold,s*1.16,.026,8,.05,.012,16);
      for(let j=0;j<2;j++){
        const d=5.2+5.6*j;
        box(ink,4.046*s,2.78,d,.147,2.37,4.87);
        label(3.95*s,2.78,d,4.75,2.25,j?r.label:r.short,color,j?r.prompt:r.en,-s*halfPI);
      }
    }
    for(let k=0;k<9;k++)box(0xb89f80,(k-4)*.43,5.18,8,.17,.24,16);
    for(let d=2;d<16;d+=4)arrow(d);
    sign(15.65);sign(15.65,true);
    tunnel.flush();
    group=room;batch=detail;
    floor(room,34.4,28,30);
    for(const s of [-1,1]){
      box(stone,s*10.6,3.98,16,12.8,7.96,.38);
      box(ink,s*10.6,.28,16.23,12.8,.56,.13);
      box(accent,s*10.6,4.12,16.23,12.8,.46,.13);
      label(8.45*s,2.55,16.235,5,1.23,s>0?"中央大廳　→":"←　中央大廳","#163549","Main Hall",Math.PI);
      if(!open){
        box(stone,s*17.18,4,30,.36,8,28);
        box(ink,s*16.94,.25,30,.14,.5,28);
        box(accent,s*16.91,4.1,30,.15,.52,28);
        panel(s*16.92,6.15,30,27.8,3.1,null,-s*halfPI);
        for(let d=17;d<45;d+=2)box(steel,s*16.79,6.15,d,.19,3.45,.096);
      }else{
        panel(s*18.5,7,30.5,29,16,null,-s*halfPI);
        box(0x8fa58d,s*17.75,.06,30,1.55,.12,28);
        box(0x556675,s*16.95,.48,30,.2,.95,28);
      }
      box(accent,s*1.34,.026,21,.2,.012,10);
    }
    box(stone,0,6.68,16,8.4,2.64,.38);
    if(!open){
      box(0xddd8bf,0,8.14,30,34.4,.3,28);
      box(stone,0,4,44.15,34.4,8,.3);
      box(ink,0,.34,43.9,34,.68,.24);
      box(accent,0,4.12,43.9,34,.51,.24);
      panel(0,6.16,43.94,34,3.22,null);
      for(let x=-16;x<=16;x+=2)box(steel,x,6.16,43.82,.105,3.35,.14);
      for(let d=17;d<45;d+=3){
        box(steel,0,7.79,d,34.2,.43,.17);
        for(let x=-14;x<=14;x+=4)box(light,x,7.52,d,3.48,.11,.24,true);
      }
      for(let u=-16;u<=16;u+=2)box(wood,u,7.93,30,.11,.19,28);
    }
    for(let d=18;d<26;d+=4)arrow(d);
    function bench(u,d){
      solid(u,d,4.5,1.18);
      for(const x of [-1.8,1.8])box(steel,u+x,.25,d,.16,.5,.93);
      for(let i=-2;i<=2;i++){
        box(ink,u+i*.89,.48,d,.875,.15,.83);
        box(accent,u+i*.89,.568,d,.845,.065,.78);
        box(accent,u+i*.89,.92,d+.44,.836,.78,.115,false,0,-.12);
        box(steel,u+i*.89-.424,.701,d,.045,.065,.76);
      }
    }
    function planter(u,d,tree=false){
      solid(u,d,2.34,1.9);
      box(steel,u,.38,d,2.25,.76,1.85);
      box(wood,u,.78,d,2.34,.12,1.94);
      box(0x493e37,u,.85,d,2.16,.04,1.78);
      for(let i=0;i<15;i++){
        const a=i*2.4,h=.48+(i%4)*.115;
        box([0x49805b,0x568f6e,0x75a754][i%3],u+Math.sin(a)*.84,.78+h*.5,d+Math.cos(a)*.65,.35,h,.25,false,a,-.33);
      }
      if(tree){
        box(0x765033,u,2,d,.34,3,.38);
        for(let i=0;i<11;i++){
          const a=i*2.4;
          box([0x578955,0x3c7964,0x80a957][i%3],u+Math.sin(a)*1.06,3.65+(i%4)*.41,d+Math.cos(a),1.9,1.65,1.79,false,a,-.36);
        }
      }
    }
    function counter(u,d,name,n){
      solid(u,d,4.62,2.6);
      box(ink,u,1.9,d+.8,4.55,3.8,.32);
      box(0x7b999d,u,2,d+.59,4.25,1.95,.15);
      box(wood,u,.49,d-.82,4.45,.98,.83);
      box(ink,u,1,d-.82,4.56,.14,.87);
      box(light,u,.85,d-1.258,4.4,.06,.07,true);
      box(ink,u+.8,1.37,d-.68,.8,.52,.11);
      box(steel,u+.8,1.2,d-.71,.09,.32,.04);
      box(0x7ed4da,u+.8,1.37,d-.745,.69,.4,.02,true);
      label(u,3.37,d+.597,4.38,.77,n+"　"+name);
    }
    function gates(u,d,txt,bg){
      solid(u,d,8.25,2.14);
      for(let x=-3.9;x<4;x+=1.56){
        box(steel,u+x,.55,d,.38,1.1,2);
        box(ink,u+x,1.118,d,.4,.13,2.04);
        box(0x79eac0,u+x,1.19,d-.62,.27,.045,.41,true);
        if(x<3.5)box(0x71999d,u+x+.78,.57,d,1.21,.69,.12);
      }
      box(ink,u,3.78,d,8.4,1.48,.24);
      label(u,3.78,d-.14,8.23,1.36,txt,bg,"Metro  /  Exit");
      for(const x of [-3.8,3.8])box(steel,u+x,5.99,d,.072,3.91,.072);
    }
    if(id===0){
      for(const s of [-1,1]){
        for(const d of [25,30,35])bench(s*9,d);
        planter(13*s,21);planter(13*s,36);
        for(let i=0;i<2;i++)counter(s*(7+i*4.7),42,i?"人工售票":"網路取票","0"+(s<0?2-i:3+i));
        box(ink,s*9,3.97,28,5.2,1.37,.2);
        label(s*9,3.97,27.88,5,1.23,s<0?"Ａ 候車區":"Ｂ 候車區",s<0?"#546375":color,"Waiting Lounge");
        for(const x of [-2,2])box(steel,s*9+x,6.16,28,.07,3.36,.07);
      }
      panel(0,3.7,42.94,8.21,3.9,(g,w,h)=>{
        g.fillStyle="#0c2534";g.fillRect(0,0,w,h);
        g.fillStyle=color;g.fillRect(0,0,w,78);
        text(g,"列車資訊    DEPARTURES",w/2,39,44);
        for(const [i,t] of ["09:05   112    基隆     A 區","09:20   218    花蓮     B 區","09:40   136    臺中     A 區"].entries()){
          text(g,t,w/2,125+i*91,50,i===1?"#ffca64":"#e0f5f5");
          g.fillStyle="#406175";g.fillRect(30,165+i*91,w-60,2);
        }
      });
    }else if(id===1){
      gates(-8,36,"紅線　｜　１號出口","#b4374a");gates(8,36,"藍線　｜　２號出口",color);
      for(const s of [-1,1]){
        planter(s*13,22);
        box(s<0?0xad394a:accent,s*8,.029,29.5,.45,.018,10);
        for(let k=0;k<3;k++){
          const u=s*(9.5+k*1.5);
          solid(u,42,1.4,1.35);
          box(steel,u,1.15,42,1.35,2.3,1.28);
          box(ink,u,1.54,41.34,1.16,1.16,.1);
          box(0xaadde5,u,1.65,41.27,1,.66,.05,true);
          box(ink,u,.68,41.32,.69,.16,.12);
        }
        label(s*11,3.18,41.6,5.7,.9,"自動售票機",color);
      }
      panel(0,3.25,42.8,11,4.5,(g,w,h)=>{
        g.fillStyle="#fcf6dd";g.fillRect(0,0,w,h);
        text(g,"捷運轉乘路線圖",w/2,39,36,"#173546");
        for(const [j,names] of [["雙連","中山","臺北車站","臺大醫院","中正紀念堂"],["龍山寺","西門","臺北車站","善導寺","忠孝新生"]].entries()){
          const y=97+j*116;
          g.fillStyle=j?color:"#bf394b";g.fillRect(24,y,w-48,15);
          for(let i=0;i<5;i++){
            const x=w*(.1+.2*i);
            g.fillStyle="#fff";g.strokeStyle="#203140";g.lineWidth=5;
            g.beginPath();g.arc(x,y+7,13,0,Math.PI*2);g.fill();g.stroke();
            text(g,names[i],x,y+54,24,"#173546");
          }
        }
      });
    }else if(open){
      panel(0,7,45,37,16,null);
      const skyCap=new THREE.Mesh(new THREE.PlaneGeometry(37,29),new THREE.MeshBasicMaterial({color:0xb5d2e4}));
      skyCap.position.set(0,15,-30.5);skyCap.rotation.x=halfPI;room.add(skyCap);
      for(const s of [-1,1])box(stone,s*17.7,4,16,1.65,8,.36);
      box(steel,0,7.75,21.6,34,.38,11.6);
      for(let i=0;i<11;i++)box(wood,0,7.44,16.5+i,34,.26,.16);
      for(const s of [-1,1]){
        for(const x of [5.4,14]){
          solid(s*x,26,1,1);
          box(stone,s*x,3.68,26,.88,7.36,.88);
          box(accent,s*x,2.32,26,.95,.32,.95);
          box(light,s*x,6.88,26,1.24,.19,1.24,true);
        }
        planter(12*s,33,true);planter(12*s,21,true);bench(s*8.7,29);
        solid(7*s,36,.49,.49);
        box(steel,7*s,1.87,36,.19,3.74,.19);
        box(ink,7*s,3.27,36,4.87,1.6,.21);
        label(7*s,3.27,35.88,4.72,1.49,s<0?"１　接送點":"２　接送點",color,"Pick-up");
        const u=s*8;
        box(0xe7ac28,u,.69,41,4.78,.84,1.95);
        box(0x284657,u,1.28,41,2.97,.67,1.74);
        box(gold,u,1.67,41,3.12,.13,1.8);box(light,u,1.83,41,.68,.24,.26,true);
        box(ink,u,.46,39.99,4.72,.12,.1);
        for(const k of [-1,1]){
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,2.06,20),new THREE.MeshStandardMaterial({color:0x263440}));
          wheel.rotation.x=halfPI;wheel.position.set(u+k*1.55,.45,-41);room.add(wheel);
          box(0xbfc9cd,u+k*1.55,.45,39.955,.42,.42,.03);
          box(gold,u+k*.56,1.28,40.1,.084,.67,.06);
        }
      }
      box(0x687176,0,.026,42.025,36.6,.036,6.15);
      box(ink,0,.36,38.86,34,.118,.14);box(steel,0,.8,38.86,34,.119,.14);
      for(let x=-16;x<=16;x+=2)box(steel,x,.442,38.86,.097,.884,.116);
      for(let x=-15;x<=15;x+=5)box(0xffedd2,x,.062,39.44,2.9,.015,.14);
      solid(0,38.9,34,.19);
    }else{
      for(const s of [-1,1]){
        for(const [i,d] of [22,31,40].entries()){
          const u=14.6*s;
          solid(u,d,3.58,7.42);
          box(wood,u,2.05,d,3.52,4.1,7.36);
          box(ink,12.78*s,1.81,d,.12,2.98,7.2);
          label(12.72*s,3.73,d,7.25,.91,[["鐵道便當","山城茶舖","旅人書店"],["車站麵包坊","臺灣好禮","旅行用品"]][s>0?1:0][i],s>0?"#8d472b":"#236059","",-s*halfPI);
          for(let k=0;k<3;k++){
            box(light,12.58*s,1+k*.77,d,.56,.06,6.9,true);
            for(let m=-5;m<=5;m++)
              box([gold,0xca6254,0x65ad9d,0xe8d5b0][(m+5+k+i)%4],12.61*s,1.29+k*.77,d+m*.59,.31,.51,.52);
          }
        }
        planter(8*s,32);bench(s*7,24);
        const u=s*8;
        solid(u,42,9.36,1.82);
        box(ink,u,1.68,42,9.31,3.36,1.74);
        label(u,3.82,41.13,9.28,.93,s<0?"Ａ 區　自助寄物櫃":"Ｂ 區　自助寄物櫃",color,"Coin Lockers");
        for(let j=0;j<10;j++)for(let k=0;k<3;k++){
          const x=u+(j-4.5)*.92;
          box(k===1?0x7496b1:0xc8d2d5,x,.605+k*1.08,41.08,.89,1.04,.1);
          box(ink,x+.29,.61+k*1.08,41,.164,.26,.09);
          box(light,x-.26,.91+k*1.08,41,.245,.096,.045,true);
        }
      }
      counter(0,42,"寄物服務","i");
    }
    // Notice and visitor at every destination. Leave a clear path on both sides.
    solid(0,32,5.24,.69);
    for(const s of [-1,1]){
      box(steel,s*2.15,1.57,32,.14,3.14,.21);
      box(ink,s*2.15,.091,32,.82,.18,.73);
    }
    box(ink,0,2.62,32,5.3,2.84,.19);
    label(0,3.55,31.88,5.12,.84,r.label,color,r.en);
    panel(0,2.13,31.88,5.12,1.86,(g,w,h)=>{
      g.fillStyle="#fff7e0";g.fillRect(0,0,w,h);
      const lines=[["218 次列車","改至 B 區候車"],["１號出口施工","請改走２號出口"],["校外教學集合處","２號接送點"],["Ａ區 12 號櫃","請憑收據取件"]][id];
      text(g,lines[0],w/2,h*.29,h*.31,"#1f4350");
      text(g,lines[1],w/2,h*.72,h*.285,color);
    });
    label(0,2.62,32.13,5.12,2.61,r.title,color,"中央大廳　↑",Math.PI);
    const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.41),new THREE.MeshStandardMaterial({color:gold,emissive:0x854100}));
    marker.position.set(0,4.8,-32);room.add(marker);markers.push(marker);
    groundShading();detail.flush();
    for(let i=0;i<6;i++){
      const person=createTravelerMesh({shirtColor:[0xf0b731,0x6292a2,0xcd6d52,0x488778,0x79609a,0x3c5877][i],
        hasBackpack:i%2===0,portrait:(id+i)%6,casual:true});
      person.userData.head.scale.multiplyScalar(1.13);
      people.push({r,person,i});
    }
  }
  // 畫質較低時每區少放幾位旅客：高 6 位、標準 4 位、省電 3 位。第 1 位黃衣旅客是任務角色，一律保留。
  // 被減掉的旅客隱藏並停止更新，不移除。
  const crowd={high:6,standard:4,saver:3}[window.STATION_PERF?.tier]||6;
  people.forEach(a=>{a.culled=a.i>=crowd;if(a.culled)a.person.visible=false});
  const refresh=batchPeople(root,people.map(a=>a.person));
  const stamps=new Set();
  let active=false,target=null,auto=false,area=null,entered=false;
  function reset(){
    active=auto=entered=false;target=area=null;stamps.clear();
    HUD.floorTag.textContent="1F 大廳";
  }
  function walkable(x,z){
    const r=region(x,z);
    if(r){
      const d=r.depth(x,z),u=Math.abs(r.across(x,z));
      if(d>(r.id===2?38.6:end-.56)||u>(d<passage+.6?3.52:radius-.54))return false;
    }
    return !obstacles.some(b=>Math.abs(x-b.x)<b.a&&Math.abs(z-b.z)<b.b);
  }
  function frame(t){
    const {x,z}=player.pos;
    const previous=area;
    area=state.currentFloor===1?region(x,z):null;
    entered=!!inside(area,x,z);
    // Only draw detailed rooms within sight of their entrance.
    const roomShown=new Set();
    for(const {r,room,pass} of areas){
      const d=r.depth(x,z),side=Math.abs(r.across(x,z));
      room.visible=d>0||side<5+Math.abs(d)*.49;
      if(room.visible)roomShown.add(r);
      pass.visible=room.visible||d>-38;
      const m=markers[r.id];m.visible=!stamps.has(r.id);
      m.position.y=4.79+Math.sin(t*2)*.09;m.rotation.y=t;
    }
    for(const {r,person,i,culled} of people){
      // 學生在某一區裡時，只更新這一區的旅客；在中央大廳時，只更新看得到的區域。其他區的旅客隱藏並停止更新。
      if(culled||(area?area!==r:!roomShown.has(r))||state.currentFloor!==1){person.visible=false;continue}
      const a=t*.19+i*2.7+r.id,walking=i!==0;
      const u=i===0?3.48:i<3?(i===1?-2.66:2.66):(i===3?-3.94:i===4?4.32:-6.35);
      const d=i===0?30.6:i<3?10+Math.sin(a)*10:i===5?19.7+Math.sin(a)*1.6:27+Math.sin(a)*6.4;
      const p=r.point(u,d);
      person.visible=Math.hypot(p.x-x,p.z-z)<48&&Math.hypot(p.x-x,p.z-z)>.96&&state.currentFloor===1;
      if(person.visible){
        person.position.set(p.x,0,p.z);
        person.rotation.y=r.yaw+(walking?Math.PI*(.5+.5*Math.tanh(Math.cos(a)*8)):-.55);
        stride(person,a*36,walking?Math.min(1,Math.abs(Math.cos(a))*1.45):0);
      }
    }
    refresh();
    if(state.currentFloor===1){
      const floor=area?(entered?area.short:area.dir+"通道"):"1F 大廳";
      if(HUD.floorTag.textContent!==floor)HUD.floorTag.textContent=floor;
    }
    if(!active)return;
    if(!area&&previous&&previous===target&&!auto){target=null;path=[]}
    if(area&&area!==target&&area!==previous&&!auto){target=area;lastPlan=null}
    const count=stamps.size+" / 4 章";
    if(HUD.progressText.textContent!==count)HUD.progressText.textContent=count;
    const button=document.querySelector('#lesson-bar [data-do="ask"]');
    const action=auto?"停下來":entered&&area===target?(stamps.has(area.id)?"重看告示":"幫旅客解答"):target?"帶我去":"選擇方向";
    if(button&&button.textContent!==action)button.textContent=action;
    HUD.touchShutterBtn.classList.toggle("ready",entered&&target===area&&!auto);
  }
  // A half-metre grid uses the same doors, furniture and pillars as manual walking.
  // Cache one back-pointer field per destination and shortcut only clear segments.
  const width=361,size=width*329,grid=new Uint8Array(size),fields=new Map();
  const indexOf=(x,z)=>Math.round(z*2+164)*width+Math.round(x*2+180);
  const coords=i=>({x:((i%width)-180)/2,z:(Math.floor(i/width)-164)/2});
  const free=(x,z)=>walkable(x,z)&&hallFree(x,z);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function visible(a,b){
    const n=Math.ceil(distance(a,b)*5);
    let px=a.x,pz=a.z;
    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
      // Check both corners of each step, including short cuts around gate rails.
      if(!free(x,z)||!free(px,z)||!free(x,pz))return false;
      px=x;pz=z;
    }
    return true;
  }
  function pathsTo(dest){
    const goal=indexOf(dest.x,dest.z);
    if(fields.has(goal))return fields.get(goal);
    if(!fields.size)for(let i=0;i<size;i++){
      const p=coords(i);grid[i]=+free(p.x,p.z);
    }
    const prev=new Int32Array(size),queue=new Int32Array(size);
    let tail=1;
    queue[0]=prev[goal]=goal;
    const dirs=[1,-1,width,-width];
    for(let k=0;k<tail;k++){
      const i=queue[k];
      for(const off of dirs){
        const j=i+off;
        if(grid[j]&&!prev[j]){prev[j]=i;queue[tail++]=j}
      }
    }
    fields.set(goal,prev);
    return prev;
  }
  function pathTo(p,dest){
    if(visible(p,dest))return [dest];
    const prev=pathsTo(dest),cell=indexOf(p.x,p.z);
    let first=0,nearest=Infinity;
    for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){
      const i=cell+z*width+x,q=coords(i),delta=distance(p,q);
      if(prev[i]&&delta<nearest&&visible(p,q)){first=i;nearest=delta}
    }
    if(!first)return [];
    const raw=[coords(first)],result=[];
    for(let i=first;prev[i]!==i;){i=prev[i];raw.push(coords(i))}
    let start=p;
    for(let i=0;i<raw.length;i++){
      let j=i;
      while(j+1<raw.length&&visible(start,raw[j+1]))j++;
      if(!visible(start,raw[j]))return [];
      result.push(raw[j]);start=raw[j];i=j;
    }
    return result;
  }
  let path=[],lastPlan=null;
  function plan(){
    lastPlan={x:player.pos.x,z:player.pos.z};
    path=target?pathTo(lastPlan,target.point(0,21.5)):[];
  }
  function depart(id,guided){
    active=true;target=routes[id]||null;settle=null;
    if(!target||Math.abs(player.floorY)>.01||!free(player.pos.x,player.pos.z)){
      player.pos.set(0,1.75,0);area=null;entered=false;
    }
    player.keys={};player.targetPos=player.targetYaw=player.targetPitch=null;
    plan();
    auto=guided&&path.length>0;
    const p=path[0];
    player.yaw=p&&distance(p,player.pos)>.2?Math.atan2(player.pos.x-p.x,player.pos.z-p.z):target?.yaw||0;
    player.pitch=0;
    HUD.levelTag.textContent="四方探索";
  }
  // 自動帶路放慢（移動 3.5 m/s、轉向 1.6 rad/s），抵達時用 0.6 秒平滑轉向目標，不直接跳過去。
  let settle=null;
  function step(dt,manual){
    if(!auto||state.timerPaused)return;
    if(manual){auto=false;settle=null;return}
    if(settle){
      settle.t=Math.min(1,settle.t+dt/.6);
      const e=settle.t*settle.t*(3-2*settle.t);
      player.yaw=settle.from+settle.turn*e;
      if(settle.t>=1){player.yaw=settle.to;settle=null;auto=false}
      return;
    }
    if(!path.length){auto=false;return}
    const p=path[0],pos=player.pos,d=distance(pos,p),k=Math.min(1,dt*3.5/Math.max(.001,d));
    if(d>.01){
      const diff=Math.atan2(pos.x-p.x,pos.z-p.z)-player.yaw;
      const angle=Math.atan2(Math.sin(diff),Math.cos(diff));
      player.yaw+=Math.sign(angle)*Math.min(dt*1.6,Math.abs(angle));
      if(Math.abs(angle)>.4)return;
    }
    pos.x+=(p.x-pos.x)*k;pos.z+=(p.z-pos.z)*k;
    if(k>=1){
      path.shift();
      if(!path.length){
        const turn=Math.atan2(Math.sin(target.yaw-player.yaw),Math.cos(target.yaw-player.yaw));
        settle={from:player.yaw,to:player.yaw+turn,turn,t:0};
      }
    }
  }
  function guide(){
    const pos=player.pos;
    let caption="",dx=0,dz=0;
    if(state.currentFloor!==1)caption="先回到 1F，或按「回大廳」";
    else if(!target)caption="跟著色帶走，或打開全站地圖";
    else if(entered&&area===target&&!auto)caption=stamps.has(area.id)?"已集章　·　"+area.short:"閱讀"+area.label+"，幫旅客解答";
    else{
      if(!auto&&(!lastPlan||distance(pos,lastPlan)>.42))plan();
      const p=path[0];
      if(p){
        dx=p.x-pos.x;dz=p.z-pos.z;
        const length=path.reduce((n,q,i)=>n+distance(q,path[i-1]||pos),0);
        caption=(auto?"帶路中　":target.dir+"通道　")+target.short+"　"+Math.ceil(length)+" m";
      }else caption="請移到走道，或按「回大廳」";
    }
    HUD.compassArrow.style.visibility=dx||dz?"visible":"hidden";
    HUD.compassArrow.style.transform="rotate("+(player.yaw-Math.atan2(-dx,-dz))+"rad)";
    if(HUD.compassText.textContent!==caption)HUD.compassText.textContent=caption;
  }
  function draw(ctx,missions,index){
    ctx.clearRect(0,0,186,156);
    ctx.save();ctx.translate(93,78);ctx.scale(.91,.91);
    ctx.fillStyle="#557586";ctx.fillRect(-43,-35,86,70);
    for(const r of routes){
      ctx.save();ctx.rotate(-r.yaw);
      ctx.fillStyle=colors[r.id];
      ctx.fillRect(-4,-r.wall-16,8,16);
      ctx.fillRect(-17,-r.wall-44,34,28);
      if(r===target&&active){
        ctx.strokeStyle="#fff9be";ctx.lineWidth=2;ctx.strokeRect(-17,-r.wall-44,34,28);
      }
      ctx.restore();
      const p=r.point(0,30);
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#0b2637";ctx.font="bold 14px Microsoft JhengHei";
      ctx.fillText(r.dir+(stamps.has(r.id)?"✓":""),p.x,p.z);
    }
    if(active&&target&&path.length&&(!entered||target!==area||auto)){
      ctx.beginPath();ctx.moveTo(player.pos.x,player.pos.z);
      for(const p of path)ctx.lineTo(p.x,p.z);
      ctx.strokeStyle="#ffecb1";ctx.lineWidth=2.4;ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);
    }
    if(!active)for(const [i,m] of missions.entries()){
      ctx.beginPath();ctx.arc(m.spot.sx,m.spot.sz,i===index?4.9:3,0,Math.PI*2);
      ctx.fillStyle=m.certified?"#62e8b7":i===index?"#ffd86b":"#ddd";ctx.fill();
    }
    ctx.translate(player.pos.x,player.pos.z);ctx.rotate(-player.yaw);
    ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-6,5);ctx.lineTo(0,3);ctx.lineTo(6,5);ctx.closePath();
    ctx.lineWidth=2.4;ctx.strokeStyle="#082735";ctx.stroke();ctx.fillStyle="#fff";ctx.fill();ctx.restore();
  }
  return {root,walkable,frame,draw,depart,step,reset,guide,stamps,
    get active(){return active},get auto(){return auto},get target(){return target},
    get area(){return area},get entered(){return entered},
    get location(){return HUD.floorTag.textContent},
    roam(){active=true;auto=false;target=area;lastPlan=null;HUD.levelTag.textContent='四方探索'},
    stop(){auto=false;settle=null},
    leave(){
      active=auto=false;target=null;
      HUD.levelTag.textContent="站內巡檢";HUD.compassArrow.style.visibility="";
      HUD.touchShutterBtn.classList.remove("ready");
    }};
};

// 每區提供三種閱讀深度。第一個選項為正解，顯示前洗牌。
const questions=[
 [
  ["218 次列車改在 B 區等車。","我搭 218 次車，該去哪裡？",["請到 B 區。","請到 A 區。"],"「改在」後面是新的等車地點。"],
  ["112 次在 A 區候車。218 次原在 A 區，今天改到 B 區，時間不變。","我要搭 218 次車，請幫我轉告同學。",["同樣時間，到 B 區等車。","晚一點到 A 區等車。","同樣時間，到 A 區等車。"],"看清車次。改的是候車區，時間不變。"],
  ["原通知寫著「218 次，九點二十分，A 區」。最新公告指出，除了 218 次改至 B 區候車，各車次的候車區和發車時間均照舊。","群組有人說所有車都換區了，怎樣更正最完整？",["只有 218 次改到 B 區，仍在九點二十分發車。","所有列車都改到 B 區，時間不變。","218 次改到 B 區，發車時間還沒確定。"],"「除了」指出唯一的變動。核對原通知才能說出發車時間。"]
 ],
 [
  ["一號出口在修理，請走二號出口。","我要出站，走哪裡？",["請走二號出口。","請走一號出口。"],"「請走」後面是可以走的出口。"],
  ["一號出口施工，請先沿藍色地線走，再從二號出口離站。","我帶著同學，該怎麼走？",["沿著藍線，走二號出口。","沿著藍線，走一號出口。","走出一號出口再找藍線。"],"先找藍線，再確認能通行的出口。"],
  ["一號出口因施工暫停通行。往公園的旅客請改走二號出口，再向左轉。站內轉乘旅客仍可循原指標前進。","小安要去公園，小雨只要轉乘。如何分別指路？",["小安從二號出口出去左轉，小雨照原指標走。","兩人都要出二號出口，再向左轉。","小安走一號出口，小雨走二號出口。"],"公告區分出站與站內轉乘，改道只影響出站的旅客。"]
 ],
 [
  ["老師說：「在二號接送點等我。」","我要到哪裡等老師？",["到二號接送點。","到一號接送點。"],"讀一讀老師說的號碼。"],
  ["家長在一號接送點等候。參加校外教學的同學請到二號接送點集合。","我是來參加校外教學的，該在哪裡集合？",["到二號接送點。","到一號接送點。","先去一號再到二號。"],"先找「參加校外教學的同學」這一組。"],
  ["校外教學全班先在二號接送點點名。點名結束後，由家長接送的同學才到一號接送點，其餘留在原地。","我和弟弟都由家長接送，現在還沒點名。怎麼做才對？",["先在二號點名，再到一號和家長會合。","直接到一號，請同學代為點名。","兩人都留在二號，點名後也不移動。"],"「才」表示要等前一件事完成，才做下一件事。"]
 ],
 [
  ["收據上寫著「A 區 12 號櫃」。","我的書包放在哪裡？",["A 區十二號櫃。","B 區十二號櫃。"],"櫃號相同，還要看區名。"],
  ["收據上寫著「A 區 12 號櫃」。取件時，請先出示收據，再核對櫃號。","我要取回書包，第一步要做什麼？",["先拿出收據。","先開十二號櫃。","先到 B 區找人。"],"「先」和「再」告訴我們做事的順序。"],
  ["收據為 A 區 12 號。寄物服務臺開放至晚上八點，七點半起停止寄放，已寄物的旅客仍可憑收據取件。","現在晚上七點四十分，我可以取回書包，再寄放外套嗎？",["可以出示收據取回書包，不能再寄放外套。","還沒到八點，兩件事都能辦。","已過七點半，兩件事都不能辦。"],"「停止寄放」只限制新寄物，取件服務仍開放。"]
 ]
];
window.createWingTour=function({game,room,levels,prefs,btn,paint,dialog,bar,zh,close,speak,settings,adjust,shuffled,back,lit}){
  let sheet,chosen=0,stage="",wrong="",speech="",expanded=false,failed=false;
  const world=()=>game.wings;
  // 低年級在平板、手機上只用自動帶路，不顯示「自己走」和搖桿操作說明。
  const junior=()=>prefs().grade===0&&!!window.STATION_PERF?.touchDevice;
  function reset(){
    sheet=null;stage="";chosen=0;failed=false;wrong="";expanded=false;
  }
  function begin(){
    const grade=prefs().grade;
    sheet={grade:levels[grade],tasks:routes.map(r=>{
      const [clue,prompt,choices,explain]=questions[r.id][grade];
      return {title:r.title,hints:0,completed:false,questions:[{id:"tour-"+grade+"-"+r.code,
        skill:["轉述通知","閱讀指引","理解訊息","核對收據"][r.id],clue,prompt,choices:shuffled(choices),
        solution:choices[0],explain,attempts:0,errors:[],firstTry:null,hints:0,completed:false}]};
    })};
  }
  function map(){
    game.pause();if(!sheet)begin();
    // 六站巡檢完成相關站別後，該區的探索章亮起；沒亮的區域變淡，但仍可選。
    const glow=lit?lit():null,on=w=>!glow||glow.has(w.id)||world().stamps.has(w.id);
    if(stage!=="map"){
      const current=world().target||world().area;
      chosen=current&&!world().stamps.has(current.id)?current.id:(routes.find(r=>!world().stamps.has(r.id)&&on(r))||routes.find(r=>!world().stamps.has(r.id)))?.id??current?.id??0;
    }
    stage="map";
    const r=routes[chosen],n=world().stamps.size;
    const legend=routes.map(w=>btn("side"+w.id,'<span>'+w.dir+'　'+w.code+'</span><b>'+w.title+'</b><small>'+
       (world().stamps.has(w.id)?"✓ 已集章":w.label)+'</small>',"way way"+w.id+(on(w)?glow&&!world().stamps.has(w.id)?" glow":"":" dim"),
       'style="--way:'+w.color+'" aria-pressed="'+(chosen===w.id)+'"')).join("");
    const mode=prefs().mode;
    const how=junior()?"":mode==="fps"?"WASD 移動，滑鼠轉向，按 E 互動、P 看地圖。":"用左側搖桿或 WASD 移動，拖動畫面轉向。";
    paint("全站地圖",'<div class="wing-plan">'+legend+
      btn("center","<b>中央大廳</b><small>回到起點</small>","hub")+'</div>'+
      '<div class="wing-tip"><b style="color:'+r.color+'">'+r.dir+'通道</b>　'+r.prompt+'</div>'+
      '<p class="fine">選好方向，沿箭頭走或讓站員帶路。'+how+'每區可集一枚章，順序不限。</p>',
      btn("dismiss","回現場")+btn("six","六站巡檢")+(junior()?"":btn("walk","自己走",mode==="guide"?"":"primary"))+
      btn("ride","自動帶路",mode==="guide"?"primary":""),"四方探索　/　"+world().location+"　/　"+n+" 枚章"+(n===4?"　全部集齊！":""));
    dialog.classList.add("wing-dialog");dialog.scrollTop=0;
  }
  function field(){
    close();stage="walk";bar.hidden=false;
    bar.innerHTML=junior()?btn("map","全站地圖")+btn("ask","選擇方向","primary"):btn("quit","離開")+btn("map","全站地圖"+(prefs().mode==="fps"?" [P]":""))+
      btn("center","回大廳")+btn("ask","選擇方向","primary");
    game.resumeTour(prefs().mode);
  }
  function enter(id=-1,auto=false,openMap=false){
    if(!sheet)begin();
    game.explore(id,auto);if(openMap)return map();field();
  }
  function read(){
    const r=world().area,t=sheet.tasks[r.id],q=t.questions[0],ok=t.completed,all=world().stamps.size===4;
    stage="sign";
    speech=q.clue+q.prompt+(ok?q.solution+q.explain:q.choices.join("。"));
    const html=(expanded?settings():"")+'<div class="clue">'+zh(q.clue)+'</div><p class="prompt">'+zh("旅客問：「"+q.prompt+"」")+'</p>'+
      '<div class="choices">'+q.choices.map((a,i)=>btn("reply"+i,zh(a),"choice",
        (ok?"disabled ":"")+'aria-pressed="'+(ok?a===q.solution:a===wrong)+'"')).join("")+'</div>'+
      (ok||wrong?'<div role="status" class="feedback '+(ok?"good":"retry")+'">'+zh((ok?(all?"四枚章都集到了！":"答對了，拿到一枚章！"):"再試一次。")+q.explain)+'</div>':"")+
      (failed?'<p class="fine">無法儲存本次紀錄，仍可繼續探索。</p>':"");
    paint(r.label,html,btn("dismiss","回現場")+btn("map","全站地圖","primary"),
      "四方探索　/　"+r.dir+"　"+r.short+'　/　'+world().stamps.size+" 枚章",
      '<div class="tools">'+btn("read","聽一遍","headbtn")+btn("settings","閱讀設定","headbtn")+'</div>');
    dialog.classList.add("patrol","tour-question");
    if(expanded)dialog.scrollTop=0;
    else if(ok||wrong)dialog.querySelector(".feedback").scrollIntoView({block:"nearest"});
    else dialog.scrollTop=0;
  }
  function ask(){
    if(world().auto){world().stop();return}
    if(!world().entered||world().target!==world().area)return world().target?enter(world().target.id,true):map();
    game.pause();wrong="";expanded=false;read();
    if(prefs().auto)speak(speech);
  }
  function dispatch(cmd){
    if(cmd==="map"||cmd==="notes")return map();
    if(cmd==="center")return enter();
    if(cmd==="six"){stage="";return back()}
    if(cmd==="dismiss"||cmd==="back")return world().active?field():(stage="",back(true));
    if(cmd==="ask"||cmd==="locate")return ask();
    if(cmd==="quit"){
      game.pause();stage="quit";
      return paint("要離開車站嗎？","<p>離開後，下次會重新集章和巡檢。</p>",
        btn("home","返回首頁")+btn("dismiss","繼續探索","primary"),"四方探索");
    }
    if(stage==="map"){
      if(cmd.startsWith("side")){chosen=Number(cmd.slice(4));return map()}
      if(cmd==="walk"||cmd==="ride")return enter(chosen,cmd==="ride"||junior());
    }
    if(stage!=="sign")return;
    if(cmd==="read")return speak(speech);
    if(cmd==="settings"){expanded=!expanded;return read()}
    if(!cmd.startsWith("reply")){adjust(cmd);return read()}
    const r=world().area,t=sheet.tasks[r.id],q=t.questions[0],answer=q.choices[Number(cmd.slice(5))];
    if(q.completed||!answer)return;
    q.attempts++;
    t.completed=q.completed=answer===q.solution;
    if(q.attempts===1)q.firstTry=q.completed;
    if(q.completed){world().stamps.add(r.id);game.chime()}
    else{q.errors.push(answer);wrong=answer}
    const record=sheet;
    room.saveTour(sheet,()=>{if(record===sheet){failed=true;if(stage==="sign")read()}});
    read();
    if(prefs().auto)speak((q.completed?"答對了！":"再試一次。")+q.explain);
  }
  return {reset,dispatch,enter,field,map,ask,roam(){if(!sheet)begin();world().roam();field()},get active(){return !!stage}};
};
})();

