import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {planKeys,restoreKeys} from './adaptive-fast.mjs';
const lean=process.env.LEAN_BIN||'lean';
const compiled=spawnSync(lean,['AdaptiveFast.lean'],{encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(compiled.status,0,compiled.stderr+compiled.stdout);
const p=spawnSync(lean,['--run','AdaptiveFast.lean'],{encoding:'utf8',maxBuffer:16*1024*1024});
assert.equal(p.status,0,p.stderr+p.stdout);
let rows=0,coalesce=0;
for(const line of p.stdout.split('\n')){
  if(!line.startsWith('['))continue;
  const [a,b,bypass,c]=line.split('|');
  const xs=JSON.parse(a),expected=JSON.parse(b),out=JSON.parse(c);
  const plan=planKeys(xs,'adaptive',true);
  assert.deepEqual(plan.requested,expected);
  assert.equal(!plan.restore,bypass==='true');
  const values=plan.requested.map(x=>x===0?null:x*17);
  assert.deepEqual(restoreKeys(xs,plan,values).map(x=>x??0),out);
  rows++;coalesce+=Number(plan.restore);
}
assert.equal(rows,21849);
assert.throws(()=>planKeys([1,1],'adaptive',false));
assert.throws(()=>restoreKeys([1,1],planKeys([1,1],'adaptive',true),[]));
console.log(JSON.stringify({theorems:4,axiomAudit:compiled.stdout.trim().split('\n'),finiteCases:rows,coalescedCases:coalesce,negativeAssertions:2,mismatches:0,scope:'Lean theorem assumes one immutable total lookup per key; finite executable JS/Lean correspondence, not whole JS/SDK compiler or live chain proof'}));
