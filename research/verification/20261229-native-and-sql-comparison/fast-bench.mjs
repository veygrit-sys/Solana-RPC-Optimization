import {planKeys,restoreKeys} from './adaptive-fast.mjs';
import {createSolanaRpc,address} from '@solana/kit';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import os from 'node:os';

const N=2048, SLOT=42n, ALPHABET='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const config={encoding:'base64',commitment:'finalized',minContextSlot:SLOT};
const js=(x)=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?JSON.rawJSON(String(v)):v);
const normalized=x=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?String(v):v);
function addr(i) {
  // A 32-byte synthetic address, no keys or signing.
  let n=BigInt(i+1), s=''; const b=Buffer.alloc(32); b.writeUInt32BE(i+1,28);
  while(n){s=ALPHABET[Number(n%58n)]+s;n/=58n;}
  let zero=0;while(b[zero]===0)zero++;
  return address('1'.repeat(zero)+s);
}
const addresses=Array.from({length:N+5},(_,i)=>addr(i));
const index=new Map(addresses.map((a,i)=>[a,i]));
const cases=[
  {name:'repeat-8',distinct:8,bytes:128},
  {name:'mixed-301',distinct:301,bytes:128},
  {name:'unique-2048',distinct:N,bytes:128},
  {name:'repeat-8-large',distinct:8,bytes:1024},
  {name:'unique-2048-large',distinct:N,bytes:1024},
  {name:'clustered',distinct:N,bytes:128,clustered:true},
];
function keysFor(c){return Array.from({length:N},(_,i)=>addresses[c.clustered?(i<128?i%8:i):i%c.distinct]);}
function makeValue(i,bytes) {
  if(i%7===0)return null;
  const data=Buffer.alloc(i%11===0?0:bytes,i%251).toString('base64');
  return {data:[data,'base64'],executable:i%13===0,lamports:i%5===0?0n:(i%17===0?18446744073709551615n:BigInt(i)),owner:addresses[N],rentEpoch:18446744073709551615n,space:BigInt(Buffer.from(data,'base64').length)};
}
function normValue(v){return v===null?null:[v.data[0],v.data[1],v.executable,String(v.lamports),v.owner,String(v.rentEpoch),String(v.space)];}
function digest(out){return createHash('sha256').update(normalized(out.map(normValue))).digest('hex');}
async function fixture(c) {
  const db=new Map(addresses.map((k,i)=>[k,makeValue(i,c.bytes)]));
  let stats={calls:0,requestBytes:0,responseBytes:0}, fault=null;
  const server=createServer(async(req,res)=>{
    let raw='';for await(const chunk of req)raw+=chunk;
    stats.calls++;stats.requestBytes+=Buffer.byteLength(raw);
    let response,id=null;
    try {
      const body=JSON.parse(raw);id=body.id;
      assert.equal(req.method,'POST');assert.equal(body.jsonrpc,'2.0');assert.equal(body.method,'getMultipleAccounts');
      const [keys,cfg]=body.params;
      assert(keys.length>0&&keys.length<=100);
      assert.equal(cfg.encoding,'base64');assert.equal(cfg.commitment??'finalized','finalized');assert.equal(cfg.minContextSlot,42);
      assert(keys.every(k=>db.has(k)));
      let values=keys.map(k=>db.get(k));
      if(fault==='short')values.pop();
      if(fault==='long')values.push(null);
      if(fault==='rpc-error')response={jsonrpc:'2.0',id,error:{code:-32005,message:'synthetic unavailable'}};
      else response={jsonrpc:'2.0',id,result:{context:{slot:fault==='stale'?41:42},value:values}};
    } catch(e){response={jsonrpc:'2.0',id,error:{code:-32602,message:'fixture rejected request'}};}
    const payload=js(response);
    stats.responseBytes+=Buffer.byteLength(payload);
    res.writeHead(200,{'Content-Type':'application/json'});res.end(payload);
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const rpc=createSolanaRpc('http://127.0.0.1:'+server.address().port);
  return {rpc,db,reset:()=>{stats={calls:0,requestBytes:0,responseBytes:0}},stats:()=>({...stats}),setFault:x=>{fault=x},close:async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}};
}
async function run(rpc,keys,mode,parallel,trustedFrozenView=true){
  const plan=planKeys(keys,mode,trustedFrozenView);
  const requested=plan.requested;
  const batches=[];for(let i=0;i<requested.length;i+=100)batches.push(requested.slice(i,i+100));
  const values=[];
  for(let i=0;i<batches.length;i+=parallel){
    const group=batches.slice(i,i+parallel);
    const answers=await Promise.all(group.map(k=>rpc.getMultipleAccounts(k,config).send()));
    for(let j=0;j<group.length;j++){
      const a=answers[j];if(a.context.slot!==SLOT||a.value.length!==group[j].length)throw Error('view or cardinality mismatch');
      values.push(...a.value);
    }
  }
  return restoreKeys(keys,plan,values);
}
const pct=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1];
async function worker(c,mode,parallel){
  const f=await fixture(c),keys=keysFor(c),expected=digest(keys.map(k=>f.db.get(k)));
  try{
    // Verify all metadata, including uint64 beyond IEEE754, absent and empty.
    for(let i=0;i<3;i++)assert.equal(digest(await run(f.rpc,keys,mode,parallel)),expected);
    let trials=[];
    for(let i=0;i<7;i++){
      f.reset();const cpu=process.cpuUsage(),t=performance.now();
      const out=await run(f.rpc,keys,mode,parallel);
      const elapsed=performance.now()-t,c=process.cpuUsage(cpu);
      assert.equal(digest(out),expected);
      trials.push({ms:elapsed,cpu_ms:(c.user+c.system)/1000,...f.stats()});
    }
    return {cohort:c.name,mode,parallel,rows:keys.length,distinct:new Set(keys).size,payloadBytes:c.bytes,digest:expected,trials,peakRssKiB:process.resourceUsage().maxRSS};
  }finally{await f.close();}
}
async function regression(){
  const f=await fixture(cases[0]);let pass=0;
  try{
    const keys=[addresses[0],addresses[5],addresses[11],addresses[17],addresses[5],addresses[0]];
    const a=await run(f.rpc,keys,'stock',1),b=await run(f.rpc,keys,'adaptive',4);
    assert.equal(digest(a),digest(b));assert.equal(a[0],null);assert.equal(a[1].lamports,0n);assert.equal(a[2].data[0],'');assert.equal(a[3].lamports,18446744073709551615n);pass+=5;
    for(const length of [0,1,99,100,101,199,200,201]){
      const ks=Array.from({length},(_,i)=>addresses[i%101]);
      assert.equal(digest(await run(f.rpc,ks,'stock',4)),digest(await run(f.rpc,ks,'adaptive',4)));pass++;
    }
    for(const mode of ['stock','adaptive'])for(const fault of ['stale','short','long','rpc-error']){
      f.setFault(fault);await assert.rejects(()=>run(f.rpc,keys,mode,4));pass++;
    }
    f.setFault(null);await assert.rejects(()=>run(f.rpc,keys,'adaptive',4,false));pass++;
    return {checks:pass,failures:0,scope:'exact fixture view supplied by caller; slot equality alone cannot establish bank identity'};
  }finally{await f.close();}
}
if(process.argv[2]==='worker'){
  console.log(JSON.stringify(await worker(cases[Number(process.argv[3])],process.argv[4],Number(process.argv[5]))));
}else if(process.argv[2]==='paired'){
  const out=[];
  for(const c of cases.filter(x=>x.name.startsWith('unique')||x.name==='clustered'||x.name==='mixed-301'||x.name==='repeat-8')){
    const f=await fixture(c),keys=keysFor(c),expected=digest(keys.map(k=>f.db.get(k))),trials=[];
    try{
      for(let w=0;w<4;w++)for(const mode of ['stock','adaptive'])assert.equal(digest(await run(f.rpc,keys,mode,4)),expected);
      for(let i=0;i<21;i++){
        let row={};
        for(const mode of (i%2?['adaptive','stock']:['stock','adaptive'])){
          f.reset();const cpu=process.cpuUsage(),t=performance.now(),value=await run(f.rpc,keys,mode,4),ms=performance.now()-t,k=process.cpuUsage(cpu);
          assert.equal(digest(value),expected);
          row[mode]={ms,cpu_ms:(k.user+k.system)/1000,...f.stats()};
        }
        trials.push(row);
      }
      out.push({cohort:c.name,pairedRatio:pct(trials.map(t=>t.stock.ms/t.adaptive.ms),.5),stockP50:pct(trials.map(t=>t.stock.ms),.5),adaptiveP50:pct(trials.map(t=>t.adaptive.ms),.5),stockP95:pct(trials.map(t=>t.stock.ms),.95),adaptiveP95:pct(trials.map(t=>t.adaptive.ms),.95),peakRssKiB:process.resourceUsage().maxRSS,trials});
    }finally{await f.close();}
  }
  console.log(JSON.stringify({scope:'Same process and connection, alternating 21 pairs, 4 parallel, shared peak RSS only; no timing guarantee',out}));
}else if(process.argv[2]==='test'){
  console.log(JSON.stringify(await regression(),null,2));
}else{
  let raw=[],reg=await regression();
  // Three fresh worker processes per cohort/mode/concurrency, alternating order.
  for(let rep=0;rep<3;rep++)for(const parallel of [4])for(let i=0;i<cases.length;i++)for(const mode of (rep%2===0?['stock','adaptive']:['adaptive','stock'])){
    const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'worker',String(i),mode,String(parallel)],{encoding:'utf8',maxBuffer:1024*1024,timeout:60000});
    if(child.status!==0)throw Error(child.stderr||String(child.error));
    raw.push(JSON.parse(child.stdout));
  }
  const summary=[];
  for(const c of cases)for(const parallel of [4]){
    const modes={};
    for(const mode of ['stock','adaptive']){
      const rs=raw.filter(x=>x.cohort===c.name&&x.mode===mode&&x.parallel===parallel);
      const ts=rs.flatMap(x=>x.trials);
      assert.equal(new Set(rs.map(x=>x.digest)).size,1);
      const metric=(k,p=.5)=>pct(ts.map(t=>t[k]),p);
      modes[mode]={p50_ms:metric('ms'),p95_ms:metric('ms',.95),cpu_p50_ms:metric('cpu_ms'),calls:metric('calls'),requestBytes:metric('requestBytes'),responseBytes:metric('responseBytes'),rssKiB:pct(rs.map(x=>x.peakRssKiB),.5),rssMaxKiB:Math.max(...rs.map(x=>x.peakRssKiB)),digest:rs[0].digest};
    }
    const a=modes.stock,b=modes.adaptive;assert.equal(a.digest,b.digest);
    summary.push({cohort:c.name,parallel,distinct:raw.find(x=>x.cohort===c.name).distinct,...modes,speedup:a.p50_ms/b.p50_ms,p95Speedup:a.p95_ms/b.p95_ms,cpuSpeedup:a.cpu_p50_ms/b.cpu_p50_ms,bytesReduction:1-(b.requestBytes+b.responseBytes)/(a.requestBytes+a.responseBytes),rssReduction:1-b.rssKiB/a.rssKiB});
  }
  console.log(JSON.stringify({environment:{node:process.version,os:os.platform(),kernel:os.release(),arch:os.arch(),cpu:os.cpus()[0]?.model||'unreported',availableParallelism:os.availableParallelism(),kit:'8.7.0'},scope:'Real official Kit client; actual local HTTP request and response, synthetic frozen-view server; no Agave/Cloudbreak/Superbank, no public RPC, no TLS or compression. RSS includes client + server in worker; fixture construction/digest checks outside timed interval; adaptive bypass uses unique-count threshold 75%. Warm connection, 3 warmups and 7 samples per fresh process, 3 processes.',regression:reg,summary,raw},null,2));
}
