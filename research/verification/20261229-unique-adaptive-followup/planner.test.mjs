import test from 'node:test';
import assert from 'node:assert/strict';
import {planWindow as original} from './baseline.mjs';
import {planWindow as optimized} from './index.mjs';
test('exact decision and result parity, deterministic lengths, offsets, distributions',()=>{
  for(const n of [0,1,2,3,4,7,63,99,100,511,512,513,1024,8192,8193,65536]){
    for(const d of [1,7,64,301,Math.max(1,Math.floor(n*.75)), Math.max(1,Math.floor(n*.75)+1),n||1]){
      for(const pattern of [i=>i%d,i=>Math.floor(i/4)%d,i=>i%2?i%d:0,i=>(i*1597334677>>>0)%d]){
        const keys=Array.from({length:n+5},(_,i)=>String(pattern(i)));
        for(const coalesce of [true,false])assert.deepEqual(optimized(keys,3,n+3,coalesce),original(keys,3,n+3,coalesce));
      }
    }
  }
});
test('all-distinct early cutoff reduces reads without changing stock decision',()=>{
  let count=0;
  const keys=new Proxy(Array.from({length:8192},(_,i)=>String(i)),{get(t,p){if(/^\d+$/.test(String(p)))count++;return Reflect.get(t,p);}});
  assert.equal(original(keys,0,8192,true),null);
  assert.equal(count,512);
  count=0;
  assert.equal(optimized(keys,0,8192,true),null);
  assert.equal(count,385);
});
test('misleading sample: stop building the full map when threshold becomes impossible',()=>{
  const n=8192,keys=Array.from({length:n},(_,i)=>String(i));
  for(let i=0;i<512;i++)keys[i*16]='repeated';
  let originalReads=0,newReads=0;
  const tracked=fn=>new Proxy(keys,{get(t,p){if(/^\d+$/.test(String(p)))fn();return Reflect.get(t,p);}});
  assert.equal(original(tracked(()=>originalReads++),0,n,true),null);
  assert.equal(optimized(tracked(()=>newReads++),0,n,true),null);
  assert(newReads<originalReads);
});
