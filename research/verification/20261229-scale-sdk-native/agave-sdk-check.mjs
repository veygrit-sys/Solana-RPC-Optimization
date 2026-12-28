import {createSolanaRpc} from '@solana/kit';import {lookupAccounts} from './index.mjs';import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
const fixturePath=process.env.FIXTURE_MODULE;if(!fixturePath)throw Error('local synthetic fixture module required');
const {key,account,N}=await import(pathToFileURL(resolve(fixturePath)).href),rpc=createSolanaRpc('http://127.0.0.1:18899');
const version=await rpc.getVersion().send(),minContextSlot=await rpc.getSlot({commitment:'finalized'}).send(),config={commitment:'finalized',minContextSlot};
const results=[];
for(const [distinct,offset] of [[301,0],[N,N]]){
 const ids=Array.from({length:N},(_,i)=>offset+i%distinct),keys=ids.map(key);
 const a=await lookupAccounts(rpc,keys,{config}),b=await lookupAccounts(rpc,keys,{config,mode:'auto',knownUnique:true});assert.deepEqual(a,b);
 for(let i=0;i<ids.length;i++){const e=account(ids[i]),v=a[i];if(e===null){assert.equal(v,null);continue;}assert.deepEqual(v.data,e.data);assert.equal(String(v.lamports),String(e.lamports));assert.equal(v.owner,e.owner);}
 results.push({distinct,length:a.length,oracle:true,stockHintEqual:true});
}
await assert.rejects(lookupAccounts(rpc,[key(1)],{mode:'auto'}));
console.log(JSON.stringify({version,kit:'8.7.0',results,untrustedAutoRejected:true,scope:'Actual local validator, immutable synthetic genesis contents, evolving bank slot: use production-safe stock/knownUnique paths only; strict coalescing disabled; no performance claim on latest Agave.'},(_,v)=>typeof v==='bigint'?String(v):v,2));
