import {createSolanaRpc,signature} from '@solana/kit';import {lookupSignatureStatuses} from './history.mjs';import assert from 'node:assert/strict';
const rpc=createSolanaRpc('http://127.0.0.1:18898'),A='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function sig(i){let n=BigInt(i+1),s='';while(n){s=A[Number(n%58n)]+s;n/=58n;}let b=Buffer.alloc(64);b.writeUInt32BE(i+1,60);let z=0;while(b[z]===0)z++;return signature('1'.repeat(z)+s);}
const probe=await rpc.getSignatureStatuses([sig(1)],{searchTransactionHistory:true}).send();
const frozenView={immutable:true,slot:probe.context.slot};const results=[];
for(const d of [8,301,2048]){const ids=Array.from({length:2048},(_,i)=>i%d),keys=ids.map(sig);
 const a=await lookupSignatureStatuses(rpc,keys),b=await lookupSignatureStatuses(rpc,keys,{mode:'auto',frozenView});assert.deepEqual(a,b);
 for(let i=0;i<ids.length;i++){if(ids[i]%7===0)assert.equal(b[i],null);else{assert.equal(b[i].slot,20n);assert.equal(b[i].err,null);assert.equal(b[i].confirmationStatus,'finalized');}}
 results.push({distinct:d,length:b.length,nulls:b.filter(x=>x===null).length,ok:true});
}
await assert.rejects(lookupSignatureStatuses(rpc,[sig(1)],{mode:'auto',frozenView:{immutable:true,slot:frozenView.slot+1n}}));
console.log(JSON.stringify({kit:'8.7.0',superbank:'0.8.1',contextSlot:String(frozenView.slot),results,staleViewRejected:true,scope:'Official native server; fixed synthetic tables, no ingestion. Exact returned status comparison, not live production certification.'},null,2));
