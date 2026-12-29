import {createSolanaRpc} from '@solana/kit';
import {lookupAccounts} from './index.mjs';
import {lookupAccounts as baseline} from './baseline.mjs';
import {createServer} from 'node:http';import {once} from 'node:events';
import {fork} from 'node:child_process';import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import os from 'node:os';import {appendFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SLOT=42n,ALPHABET='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const cases=[
 {name:'mixed-8192-301',n:8192,d:301,bytes:512},
 {name:'unique-16384-small',n:16384,d:16384,bytes:128},
 {name:'unique-16384-large',n:16384,d:16384,bytes:1024},
];
function addr(i){let n=BigInt(i+1),s='';while(n){s=ALPHABET[Number(n%58n)]+s;n/=58n;}const b=Buffer.alloc(32);b.writeUInt32BE(i+1,28);let z=0;while(b[z]===0)z++;return '1'.repeat(z)+s;}
function value(i,bytes){if(i%7===0)return null;const data=Buffer.alloc(i%11===0?0:bytes,i%251).toString('base64');return {data:[data,'base64'],executable:i%13===0,lamports:i%17===0?18446744073709551615n:BigInt(i),owner:addr(999999),rentEpoch:18446744073709551615n,space:BigInt(Buffer.from(data,'base64').length)};}
function hashValues(values,h=createHash('sha256')){for(const v of values)h.update(JSON.stringify(v===null?null:[v.data[0],v.data[1],v.executable,String(v.lamports),v.owner,String(v.rentEpoch),String(v.space)])+'\n');return h;}
function indices(c){return Array.from({length:c.n},(_,i)=>c.cluster&&i<2048?i%8:i%c.d);}
const serialize=x=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?JSON.rawJSON(String(v)):v);
const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
if(process.argv[2]==='server'){
 const c=cases[Number(process.argv[3])],db=new Map(Array.from({length:c.d},(_,i)=>[addr(i),value(i,c.bytes)]));
 let stats={calls:0,bytesIn:0,bytesOut:0,idBytes:0};
 const server=createServer(async(req,res)=>{let raw='';for await(const s of req)raw+=s;stats.calls++;stats.bytesIn+=Buffer.byteLength(raw);
 let body;
 try {body=JSON.parse(raw);stats.idBytes+=2*Buffer.byteLength(JSON.stringify(body.id));assert.equal(body.method,'getMultipleAccounts');const [ks,cfg]=body.params;assert(ks.length>0&&ks.length<=100);assert.equal(cfg.encoding,'base64');assert.equal(cfg.minContextSlot,42);assert(ks.every(k=>db.has(k)));const result=serialize({jsonrpc:'2.0',id:body.id,result:{context:{slot:42},value:ks.map(k=>db.get(k))}});stats.bytesOut+=Buffer.byteLength(result);res.writeHead(200,{'content-type':'application/json'});res.end(result);}catch{res.writeHead(500);res.end();}});
 server.listen(0,'127.0.0.1');await once(server,'listening');process.send({port:server.address().port});
 process.on('message',m=>{if(m==='reset'){stats={calls:0,bytesIn:0,bytesOut:0,idBytes:0};process.send('ok');}else if(m==='stats')process.send(stats);else if(m==='stop'){server.closeAllConnections();server.close(()=>process.exit(0));}});
 }else if(process.argv[2]==='worker'){
 const c=cases[Number(process.argv[3])],rep=Number(process.argv[4]),port=Number(process.argv[5]),keys=indices(c).map(addr),expected=hashValues(indices(c).map(i=>value(i,c.bytes))).digest('hex');
 const rpc=createSolanaRpc('http://127.0.0.1:'+port),common={parallel:4,windowSize:8192,frozenView:{immutable:true,slot:SLOT}};
 const modes=['stock','old-auto','new-auto'];
 const permutations=[['stock','old-auto','new-auto'],['old-auto','new-auto','stock'],['new-auto','stock','old-auto'],['stock','new-auto','old-auto'],['new-auto','old-auto','stock'],['old-auto','stock','new-auto']];
 const execute=m=>m==='stock'?baseline(rpc,keys,{...common,mode:'stock'}):m==='old-auto'?baseline(rpc,keys,{...common,mode:'auto'}):lookupAccounts(rpc,keys,{...common,mode:'auto'});
 const verify=x=>assert.equal(hashValues(x).digest('hex'),expected);
 for(const m of (rep?[...modes].reverse():modes))verify(await execute(m));
 const rows=[];
 for(let round=0;round<6;round++){
  const sequence=permutations[rep?5-round:round];
  for(const mode of sequence){
    process.send({type:'reset'});await once(process,'message');
    const start=performance.now(),cpu=process.cpuUsage(),ret=await execute(mode),ms=performance.now()-start,delta=process.cpuUsage(cpu);
    verify(ret);process.send({type:'stats'});const [stats]=await once(process,'message');rows.push({round,mode,ms,cpuMs:(delta.user+delta.system)/1000,...stats});
  }
 }
 process.send({type:'result',case:c.name,rep,rows,digest:expected});process.disconnect();
}else{
 const path=fileURLToPath(import.meta.url),raw=[];
 async function worker(server,port,i,rep){
  const child=fork(path,['worker',String(i),String(rep),String(port)],{stdio:['ignore','ignore','inherit','ipc']});
  let result;
  child.on('message',async m=>{
    if(m.type==='result'){result=m;return;}
    if(m.type==='reset'||m.type==='stats'){server.send(m.type);const [response]=await once(server,'message');child.send(response);}
  });
  const [code]=await once(child,'exit');if(code!==0||!result)throw Error('worker failed: '+code);return result;
 }
 for(let i=0;i<cases.length;i++){
  const server=fork(path,['server',String(i)],{stdio:['ignore','ignore','inherit','ipc']});const [{port}]=await once(server,'message');
  try{
    for(let rep=0;rep<2;rep++){const data=await worker(server,port,i,rep);raw.push(data);appendFileSync('paired-raw.jsonl',JSON.stringify(data)+'\n');console.error('completed '+cases[i].name+' worker '+rep);}
  }finally{server.send('stop');await once(server,'exit');}
 }
 const summary=cases.map(c=>{
   const result={case:c.name,n:c.n,distinct:new Set(indices(c)).size,payloadBytes:c.bytes,modes:{},paired:{}};
   const workers=raw.filter(w=>w.case===c.name);assert.equal(new Set(workers.map(x=>x.digest)).size,1);
   const rows=workers.flatMap(w=>w.rows),modes=['stock','old-auto','new-auto'];
   for(const m of modes){const a=rows.filter(x=>x.mode===m);result.modes[m]={samples:a.length,p50_ms:pct(a.map(x=>x.ms),.5),p95_ms:pct(a.map(x=>x.ms),.95),p50_cpu_ms:pct(a.map(x=>x.cpuMs),.5),calls:pct(a.map(x=>x.calls),.5),bodyBytes:pct(a.map(x=>x.bytesIn+x.bytesOut),.5),bodyBytesExcludingIds:pct(a.map(x=>x.bytesIn+x.bytesOut-x.idBytes),.5),digest:workers[0].digest};}
   for(const m of ['old-auto','new-auto']){
      const ratio=workers.flatMap(w=>Array.from({length:6},(_,round)=>{const a=w.rows.find(x=>x.round===round&&x.mode==='stock'),b=w.rows.find(x=>x.round===round&&x.mode===m);if(c.n===c.d){assert.equal(a.calls,b.calls);assert.equal(a.bytesIn+a.bytesOut-a.idBytes,b.bytesIn+b.bytesOut-b.idBytes);}return a.ms/b.ms;}));
      result.paired[m]={median_stock_over_auto:pct(ratio,.5),min_stock_over_auto:Math.min(...ratio),p50_speedup:result.modes.stock.p50_ms/result.modes[m].p50_ms,p95_speedup:result.modes.stock.p95_ms/result.modes[m].p95_ms};
   }
   return result;
 });
 console.log(JSON.stringify({environment:{node:process.version,cpu:os.cpus()[0]?.model,os:os.release(),kit:'8.7.0'},scope:'Official Kit actual localhost HTTP frozen synthetic fixture, two workers each with six counterbalanced three-mode rounds after warmups (12 samples/mode); exact result digest every call; same stock path and request configuration; exact ID-normalized payload parity for distinct inputs; raw body bytes separately retained; no native node, no mainnet, shared client processes so no per-mode RSS inference; p95 is nearest rank (maximum of 12).',summary,raw},null,2));
}
