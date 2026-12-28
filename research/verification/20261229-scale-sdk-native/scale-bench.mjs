import {createSolanaRpc} from '@solana/kit';
import {lookupAccounts,streamAccounts} from './index.mjs';
import {createServer} from 'node:http';import {once} from 'node:events';
import {fork} from 'node:child_process';import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import os from 'node:os';
import {fileURLToPath} from 'node:url';
const SLOT=42n,ALPHABET='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const cases=[
 {name:'mixed-32768-301',n:32768,d:301,bytes:512},
 {name:'repeated-32768-8',n:32768,d:8,bytes:1024},
 {name:'unique-16384-small',n:16384,d:16384,bytes:128},
 {name:'unique-16384-large',n:16384,d:16384,bytes:1024},
 {name:'clustered-16384',n:16384,d:16384,bytes:128,cluster:true},
];
function addr(i){let n=BigInt(i+1),s='';while(n){s=ALPHABET[Number(n%58n)]+s;n/=58n;}const b=Buffer.alloc(32);b.writeUInt32BE(i+1,28);let z=0;while(b[z]===0)z++;return '1'.repeat(z)+s;}
function value(i,bytes){if(i%7===0)return null;const data=Buffer.alloc(i%11===0?0:bytes,i%251).toString('base64');return {data:[data,'base64'],executable:i%13===0,lamports:i%17===0?18446744073709551615n:BigInt(i),owner:addr(999999),rentEpoch:18446744073709551615n,space:BigInt(Buffer.from(data,'base64').length)};}
function hashValues(values,h=createHash('sha256')){for(const v of values)h.update(JSON.stringify(v===null?null:[v.data[0],v.data[1],v.executable,String(v.lamports),v.owner,String(v.rentEpoch),String(v.space)])+'\n');return h;}
function indices(c){return Array.from({length:c.n},(_,i)=>c.cluster&&i<2048?i%8:i%c.d);}
const serialize=x=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?JSON.rawJSON(String(v)):v);
const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
if(process.argv[2]==='server'){
 const c=cases[Number(process.argv[3])],db=new Map(Array.from({length:c.d},(_,i)=>[addr(i),value(i,c.bytes)]));
 let stats={calls:0,bytesIn:0,bytesOut:0};
 const server=createServer(async(req,res)=>{let raw='';for await(const s of req)raw+=s;stats.calls++;stats.bytesIn+=Buffer.byteLength(raw);
 let body;
 try {body=JSON.parse(raw);assert.equal(body.method,'getMultipleAccounts');const [ks,cfg]=body.params;assert(ks.length>0&&ks.length<=100);assert.equal(cfg.encoding,'base64');assert.equal(cfg.minContextSlot,42);assert(ks.every(k=>db.has(k)));const result=serialize({jsonrpc:'2.0',id:body.id,result:{context:{slot:42},value:ks.map(k=>db.get(k))}});stats.bytesOut+=Buffer.byteLength(result);res.writeHead(200,{'content-type':'application/json'});res.end(result);}catch{res.writeHead(500);res.end();}});
 server.listen(0,'127.0.0.1');await once(server,'listening');process.send({port:server.address().port});
 process.on('message',m=>{if(m==='reset'){stats={calls:0,bytesIn:0,bytesOut:0};process.send('ok');}else if(m==='stats')process.send(stats);else if(m==='stop'){server.closeAllConnections();server.close(()=>process.exit(0));}});
}else if(process.argv[2]==='worker'){
 const c=cases[Number(process.argv[3])],mode=process.argv[4],port=Number(process.argv[5]),keys=indices(c).map(addr),expected=hashValues(indices(c).map(i=>value(i,c.bytes))).digest('hex');
 const rpc=createSolanaRpc('http://127.0.0.1:'+port),opts={mode:mode==='stock'?'stock':'auto',knownUnique:mode==='hint',parallel:4,windowSize:8192,frozenView:{immutable:true,slot:SLOT}};
 const execute=async()=>{if(mode==='stream'){const h=createHash('sha256');for await(const w of streamAccounts(rpc,keys,opts))hashValues(w.values,h);return h.digest('hex');}return await lookupAccounts(rpc,keys,opts)};
 const verify=x=>assert.equal(typeof x==='string'?x:hashValues(x).digest('hex'),expected);
 verify(await execute());const rows=[];
 for(let i=0;i<5;i++){
  process.send({type:'reset'});await once(process,'message');
  const start=performance.now(),cpu=process.cpuUsage(),ret=await execute(),ms=performance.now()-start,delta=process.cpuUsage(cpu);
  verify(ret);process.send({type:'stats'});const [stats]=await once(process,'message');rows.push({ms,cpuMs:(delta.user+delta.system)/1000,...stats});
 }
 process.send({type:'result',mode,case:c.name,rows,peakClientRssKiB:process.resourceUsage().maxRSS,digest:expected});process.disconnect();
}else{
 const path=fileURLToPath(import.meta.url),raw=[];
 async function worker(server,port,i,mode){
  const child=fork(path,['worker',String(i),mode,String(port)],{stdio:['ignore','ignore','inherit','ipc']});
  let result;
  child.on('message',async m=>{
    if(m.type==='result'){result=m;return;}
    if(m.type==='reset'||m.type==='stats'){server.send(m.type);const [response]=await once(server,'message');child.send(response);}
  });
  const [code]=await once(child,'exit');if(code!==0||!result)throw Error('worker failed: '+code);return result;
 }
 // Alternating fresh processes; isolated client RSS excludes server. Both atomic modes use identical code.
 for(let i=0;i<cases.length;i++){
   const server=fork(path,['server',String(i)],{stdio:['ignore','ignore','inherit','ipc']});const [{port}]=await once(server,'message');
   try{let modes=cases[i].name.startsWith('unique')?['stock','auto','hint']:['stock','auto'];
     for(let rep=0;rep<2;rep++)for(const mode of rep?[...modes].reverse():modes)raw.push(await worker(server,port,i,mode));
     console.error('completed '+cases[i].name);
   }finally{server.send('stop');await once(server,'exit');}
 }
 const summary=cases.map(c=>{const result={case:c.name,n:c.n,distinct:new Set(indices(c)).size,payloadBytes:c.bytes,modes:{}};for(const mode of [...new Set(raw.filter(x=>x.case===c.name).map(x=>x.mode))]){let a=raw.filter(x=>x.case===c.name&&x.mode===mode),rows=a.flatMap(x=>x.rows);assert.equal(new Set(a.map(x=>x.digest)).size,1);result.modes[mode]={p50_ms:pct(rows.map(x=>x.ms),.5),p95_ms:pct(rows.map(x=>x.ms),.95),calls:pct(rows.map(x=>x.calls),.5),bodyBytes:pct(rows.map(x=>x.bytesIn+x.bytesOut),.5),peakClientRssKiB:Math.max(...a.map(x=>x.peakClientRssKiB)),digest:a[0].digest};}for(const v of Object.values(result.modes))assert.equal(v.digest,result.modes.stock.digest);return result});
 console.log(JSON.stringify({environment:{node:process.version,cpu:os.cpus()[0]?.model,os:os.release(),kit:'8.7.0'},scope:'Official Kit actual localhost HTTP; frozen synthetic fixture; 2 fresh client processes/mode, 5 timed samples per process after one warmup. Stock and auto use same adapter/batching/concurrency, isolated client peak RSS includes fixture input and verification, exact bytes server-side exclude TCP headers, no TLS/compression; no live RPC or official node benchmark.',summary,raw},null,2));
}
