import test from 'node:test';import assert from 'node:assert/strict';
import {lookupAccounts,streamAccounts,planWindow} from './index.mjs';
const view={immutable:true,slot:42n};
function fixture(fault=null){
 let calls=0,active=0,maxActive=0;const requests=[];
 const rpc={getMultipleAccounts(keys,config){return{async send({abortSignal}){
  calls++;active++;maxActive=Math.max(maxActive,active);requests.push({keys,config});
  try{await new Promise(r=>setImmediate(r));abortSignal?.throwIfAborted();if(fault==='error')throw Error('rpc error');
  return{context:{slot:fault==='stale'?41n:fault==='future'?43n:42n},value:fault==='short'?[]:keys.map(k=>k==='0'?null:{key:k,amount:18446744073709551615n})};}
  finally{active--;}
 }};}};
 return {rpc,requests,stats:()=>({calls,maxActive})};
}
const expected=keys=>keys.map(k=>k==='0'?null:{key:k,amount:18446744073709551615n});
for(const n of [0,1,99,100,101,8191,8192,8193,20000])for(const d of [1,17,301,20000])test('order, null and windows '+n+'/'+d,async()=>{
 const keys=Array.from({length:n},(_,i)=>String(i%d)),f=fixture(),r=await lookupAccounts(f.rpc,keys,{mode:'auto',frozenView:view});
 assert.deepEqual(r,expected(keys));assert(f.stats().maxActive<=4);assert(f.requests.every(x=>x.keys.length<=100));
});
test('unique bypass is exactly same batch sequence, with or without duplicate hint',async()=>{
 for(const keys of [Array.from({length:20000},(_,i)=>String(i)),Array(900).fill('0')]){
 const a=fixture(),b=fixture();assert.deepEqual(await lookupAccounts(a.rpc,keys),await lookupAccounts(b.rpc,keys,{mode:'auto',knownUnique:true}));
 assert.deepEqual(a.requests,b.requests);}
 const keys=Array.from({length:8192},(_,i)=>String(i));assert.equal(planWindow(keys,0,keys.length,true),null);
});
test('default does not need snapshot and never coalesces across batch',async()=>{const f=fixture();await lookupAccounts(f.rpc,Array(301).fill('1'));assert.equal(f.stats().calls,4);});
test('auto reduces repeated calls',async()=>{const f=fixture();await lookupAccounts(f.rpc,Array(8192).fill('1'),{mode:'auto',frozenView:view});assert.equal(f.stats().calls,1);});
test('no snapshot, bad options, stale/future/short/error fail closed',async()=>{
 const keys=Array(201).fill('1');await assert.rejects(lookupAccounts(fixture().rpc,keys,{mode:'auto'}));
 for(const opt of [{parallel:0},{windowSize:99},{mode:'bad'},{frozenView:view,config:{minContextSlot:43n}},{config:{encoding:'jsonParsed'}}])await assert.rejects(lookupAccounts(fixture().rpc,keys,opt));
 for(const fault of ['stale','future','short','error'])await assert.rejects(lookupAccounts(fixture(fault).rpc,keys,{mode:'auto',frozenView:view}));
});
test('abort before first request and in-flight abort',async()=>{const a=new AbortController(),f=fixture();a.abort();await assert.rejects(lookupAccounts(f.rpc,['1'],{abortSignal:a.signal}));assert.equal(f.stats().calls,0);
 const b=new AbortController(),p=lookupAccounts(f.rpc,Array(1000).fill('1'),{abortSignal:b.signal});b.abort();await assert.rejects(p);});
test('stream preserves ordered windows and cancellation',async()=>{const f=fixture(),keys=Array.from({length:1205},(_,i)=>String(i%17)),out=[];for await(const w of streamAccounts(f.rpc,keys,{mode:'auto',frozenView:view,windowSize:300})){assert.equal(w.offset,out.length);out.push(...w.values);}assert.deepEqual(out,expected(keys));const a=new AbortController();const g=streamAccounts(f.rpc,keys,{windowSize:300,abortSignal:a.signal});await g.next();a.abort();await assert.rejects(g.next());});
