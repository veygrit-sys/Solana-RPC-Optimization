import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {planWindow as old} from './baseline.mjs';
import {planWindow as next} from './index.mjs';
const keys=Array.from({length:8192},(_,i)=>'synthetic-key-'+i);
const iterations=2000;
const rows=[];
const run=f=>{const t=performance.now();for(let i=0;i<iterations;i++)assert.equal(f(keys,0,keys.length,true),null);return (performance.now()-t)*1000/iterations};
run(old);run(next);
for(let i=0;i<12;i++){
 let before,after;
 if(i%2){after=run(next);before=run(old)}else{before=run(old);after=run(next)}
 rows.push({before_us:before,after_us:after});
}
const med=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
console.log(JSON.stringify({scope:'Planner only: 8192 synthetic distinct string keys; not network latency. 12 alternating pairs, 2000 operations per measurement after warmup.',iterations,rows,medianOldUs:med(rows.map(x=>x.before_us)),medianNewUs:med(rows.map(x=>x.after_us)),medianSpeedup:med(rows.map(x=>x.before_us/x.after_us))},null,2));
