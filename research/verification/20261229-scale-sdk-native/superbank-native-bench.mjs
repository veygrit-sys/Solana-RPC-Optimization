import assert from 'node:assert/strict'; import {performance} from 'node:perf_hooks';import {createHash} from 'node:crypto';
import {planWindow} from './index.mjs';
const uri='http://127.0.0.1:18898',A='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function sig(i){let n=BigInt(i+1),s='';while(n){s=A[Number(n%58n)]+s;n/=58n;}let b=Buffer.alloc(64);b.writeUInt32BE(i+1,60);let z=0;while(b[z]===0)z++;return '1'.repeat(z)+s;}
let calls,bytes,id=0;
async function request(method,params){const body=JSON.stringify({jsonrpc:'2.0',id:++id,method,params});const res=await fetch(uri,{method:'POST',headers:{'Content-Type':'application/json'},body});const raw=await res.text();calls++;bytes+=Buffer.byteLength(body)+Buffer.byteLength(raw);const j=JSON.parse(raw);if(j.error)throw Error(JSON.stringify(j.error));assert(res.ok);return j.result;}
const health=await request('getHealth',[]);assert.equal(health,'ok');
async function run(ids,mode){
 calls=0;bytes=0;const keys=ids.map(sig),plan=planWindow(keys,0,keys.length,mode==='auto'),src=plan?plan.unique:keys,values=[];
 for(let i=0;i<src.length;i+=256){const b=src.slice(i,i+256),r=await request('getSignatureStatuses',[b,{searchTransactionHistory:true}]);assert.equal(r.value.length,b.length);values.push(...r.value);}
 return {values:plan?Array.from(plan.positions,i=>values[i]):values,calls,bytes};
}
const stats=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
const results=[];
for(const d of [8,301,2048]){
 const ids=Array.from({length:2048},(_,i)=>i%d),digests=new Set(),rows=[];
 function check(r){for(let i=0;i<ids.length;i++){const v=r.values[i];if(ids[i]%7===0)assert.equal(v,null);else{assert.equal(v.slot,20);assert.equal(v.err,null);assert.equal(v.confirmationStatus,'finalized');}}digests.add(createHash('sha256').update(JSON.stringify(r.values)).digest('hex'));}
 for(const mode of ['stock','auto'])check(await run(ids,mode));
 for(let i=0;i<7;i++){let row={};for(const mode of i%2?['auto','stock']:['stock','auto']){const t=performance.now(),v=await run(ids,mode),ms=performance.now()-t;check(v);row[mode]={ms,calls:v.calls,bytes:v.bytes};}rows.push(row);}
 assert.equal(digests.size,1);let modes={};for(const mode of ['stock','auto'])modes[mode]={p50:stats(rows.map(r=>r[mode].ms),.5),p95:stats(rows.map(r=>r[mode].ms),.95),calls:rows[0][mode].calls,bytes:rows[0][mode].bytes};results.push({distinct:d,modes,ratio:modes.stock.p50/modes.auto.p50,digest:[...digests][0],rows});
}
console.log(JSON.stringify({scope:'Official unmodified Superbank RPC v0.8.1 release process, actual localhost HTTP responses, native ClickHouse 26.1.2.11 official local DDL, synthetic immutable history rows inserted directly, no live ingestion, no cache tiers enabled, no signing, no external requests. Sequential 256-signature batches, seven alternating warm pairs, exact full status equality and independent slot/null/success oracle.',health,results},null,2));
