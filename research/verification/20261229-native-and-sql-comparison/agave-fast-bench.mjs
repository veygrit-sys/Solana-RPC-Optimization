import {createSolanaRpc} from '@solana/kit';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {key,account,N} from './agave-fixture.mjs';
import {planKeys,restoreKeys} from './adaptive-fast.mjs';
const url='http://127.0.0.1:18899';
const nativeFetch=globalThis.fetch;let telemetry=null;
globalThis.fetch=async(input,init)=>{
 if(String(input)!==url&&String(input)!==url+'/')throw Error('nonlocal request prohibited');
 const t=telemetry;
 if(t){t.calls++;t.requestBytes+=Buffer.byteLength(String(init.body));}
 const response=await nativeFetch(input,init);
 if(t)t.responseBytes+=Buffer.byteLength(await response.clone().text());
 return response;
};
const rpc=createSolanaRpc(url);
const version=await rpc.getVersion().send();
const min=await rpc.getSlot({commitment:'finalized'}).send();
const config={encoding:'base64',commitment:'finalized',minContextSlot:min};
const normalize=v=>v===null?null:[String(v.lamports),v.data[0],v.data[1],v.owner,v.executable,String(v.rentEpoch),String(v.space)];
function oracle(indices,values){
 assert.equal(indices.length,values.length);
 for(let i=0;i<indices.length;i++){
   const e=account(indices[i]),a=values[i];
   if(e===null){assert.equal(a,null);continue;}
   assert.notEqual(a,null);
   assert.equal(String(a.lamports),String(e.lamports));
   assert.deepEqual(a.data,e.data);assert.equal(a.owner,e.owner);assert.equal(a.executable,e.executable);
   assert.equal(Number(a.space),Buffer.from(e.data[0],'base64').length);
 }
 return createHash('sha256').update(JSON.stringify(values.map(normalize))).digest('hex');
}
async function run(keys,mode,parallel=4){
 const plan=planKeys(keys,mode,true);const batches=[],values=[],slots=[];
 for(let i=0;i<plan.requested.length;i+=100)batches.push(plan.requested.slice(i,i+100));
 for(let i=0;i<batches.length;i+=parallel){
   const group=batches.slice(i,i+parallel),answers=await Promise.all(group.map(k=>rpc.getMultipleAccounts(k,config).send()));
   for(let j=0;j<group.length;j++){const a=answers[j];assert(a.context.slot>=min);assert.equal(a.value.length,group[j].length);slots.push(Number(a.context.slot));values.push(...a.value);}
 }
 return {values:restoreKeys(keys,plan,values),slots};
}
const pct=(a,p)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1];
const cases=[['repeat-8',8,0],['mixed-301',301,0],['unique-2048',2048,0],['repeat-8-large',8,N],['unique-2048-large',2048,N]];
const results=[];
for(const [name,distinct,offset] of cases){
 const indices=Array.from({length:N},(_,i)=>offset+i%distinct),keys=indices.map(key),digests=new Set(),rows=[];
 const warm=await run(keys,'stock');digests.add(oracle(indices,warm.values));
 const other=await run(keys,'adaptive');digests.add(oracle(indices,other.values));
 for(let i=0;i<9;i++){
  const row={};
  for(const mode of (i%2?['adaptive','stock']:['stock','adaptive'])){
   const start=performance.now(),cpu=process.cpuUsage(),r=await run(keys,mode),ms=performance.now()-start,c=process.cpuUsage(cpu);
   digests.add(oracle(indices,r.values));row[mode]={ms,cpu_ms:(c.user+c.system)/1000,minSlot:Math.min(...r.slots),maxSlot:Math.max(...r.slots)};
  }
  rows.push(row);
 }
 let stats={};
 for(const mode of ['stock','adaptive']){
   telemetry={calls:0,requestBytes:0,responseBytes:0};const r=await run(keys,mode);digests.add(oracle(indices,r.values));stats[mode]={...telemetry,p50_ms:pct(rows.map(x=>x[mode].ms),.5),p95_ms:pct(rows.map(x=>x[mode].ms),.95),cpu_p50_ms:pct(rows.map(x=>x[mode].cpu_ms),.5)};telemetry=null;
 }
 assert.equal(digests.size,1,'full metadata digest mismatch');
 results.push({name,distinct,rows:N,...stats,ratio:stats.stock.p50_ms/stats.adaptive.p50_ms,pairedRatio:pct(rows.map(x=>x.stock.ms/x.adaptive.ms),.5),digest:[...digests][0],trials:rows});
}
console.log(JSON.stringify({version,minContextSlot:String(min),kit:'8.7.0',results,peakClientRssKiB:process.resourceUsage().maxRSS,scope:'Actual local official Agave 2.2.20 binary; immutable synthetic genesis accounts and absent synthetic keys; no signing or transactions requested; running bank slots are not frozen, fixture state stays unchanged; exact returned metadata across modes checked; four parallel, paired warm timings; actual JSON body byte counts in a separate untimed instrumented round; client shared process RSS only; no production node, current 4.5.2, or snapshot authentication claim'},(_,v)=>typeof v==='bigint'?String(v):v));
