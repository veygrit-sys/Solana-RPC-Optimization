import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {planKeys as original} from './adaptive.mjs';
import {planKeys as fast} from './adaptive-fast.mjs';
const keys=Array.from({length:2048},(_,i)=>'mock'+i),N=5000;
for(const p of [original,fast])for(let i=0;i<200;i++)assert.equal(p(keys,'adaptive',true).requested,keys);
const samples=[];
for(let r=0;r<9;r++){
  let row={};
  for(const [name,fn] of (r%2?[['fast',fast],['original',original]]:[['original',original],['fast',fast]])){
    const t=performance.now();let n=0;
    for(let i=0;i<N;i++)n+=fn(keys,'adaptive',true).requested.length;
    const ms=performance.now()-t;assert.equal(n,2048*N);row[name]=ms/N*1000;
  }
  samples.push(row);
}
const median=a=>a.sort((a,b)=>a-b)[4];
console.log(JSON.stringify({unit:'microseconds per planning call; CPU/wall only, not SDK or network',iterationsPerSample:N,unique:2048,original_us:median(samples.map(x=>x.original)),fast_us:median(samples.map(x=>x.fast)),samples}));
