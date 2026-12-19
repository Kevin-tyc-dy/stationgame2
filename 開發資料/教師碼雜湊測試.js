// 用 Node 執行：node 開發資料/教師碼雜湊測試.js（也可以在後面指定 classroom.js 的位置）
// 比較 classroom.js 的純 JavaScript PBKDF2 和 Node 內建 WebCrypto 的輸出是否完全相同。
const vm=require("vm"),fs=require("fs"),path=require("path"),{webcrypto}=require("crypto");
// 沒有給參數時，預設讀取遊戲資料夾裡的 classroom.js（這個檔案的上一層）。
if(!process.argv[2])process.argv[2]=path.join(__dirname,"..","classroom.js");
const ctx={window:{},TextEncoder,setTimeout,DataView,Uint8Array,Int32Array,Math,Promise,globalThis:{}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2],"utf8"),ctx);
const pure=vm.runInContext("stationPbkdf2",ctx);
const enc=new TextEncoder();
async function native(p,s,it=120000,bits=256){
  const base=await webcrypto.subtle.importKey("raw",enc.encode(p),"PBKDF2",false,["deriveBits"]);
  return Array.from(new Uint8Array(await webcrypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(s),iterations:it,hash:"SHA-256"},base,bits))).join(".");
}
const key=()=>Array.from(webcrypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,"0")).join("");
(async()=>{
  const cases=[["1234",key()],["00000000",key()],["98765",key()],["4321","abc"],["13579246",""],["密碼","鹽巴😀"],["x".repeat(100),"long-key-case-"+"y".repeat(70)]];
  let all=true;
  for(const [p,s] of cases){
    const t0=Date.now();const a=Array.from(await pure(enc.encode(p),enc.encode(s),120000,256)).join(".");const t=Date.now()-t0;
    const b=await native(p,s);
    const same=a===b;all=all&&same;
    console.log(same?"相同":"不同",JSON.stringify(p.slice(0,12)),"salt長",s.length,"純JS",t+"ms",a.slice(0,23)+"…");
  }
  // RFC 7914 test vector: PBKDF2-HMAC-SHA256 P="passwd" S="salt" c=1 dkLen=64
  const v=Buffer.from(await pure(enc.encode("passwd"),enc.encode("salt"),1,512)).toString("hex");
  console.log("RFC7914 c=1",v==="55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783"?"符合":"不符");
  console.log(all?"全部相同":"有不同");
})();
