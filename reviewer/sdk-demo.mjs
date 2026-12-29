import {createServer} from 'node:http';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {address, createSolanaRpc} from '@solana/kit';
import {lookupAccounts} from './index.mjs'; // runner stages the verified stable SDK here
const a=address('11111111111111111111111111111111');
const b=address('11111111111111111111111111111112');
const keys=[a,b,a];
const requests=[];
const record={data:['AQI=','base64'],executable:false,lamports:123,owner:a,rentEpoch:0,space:2};
// Synthetic read-only immutable fixture, never a real chain or wallet.
const server=createServer(async(req,res)=>{
  try {
    let raw='';for await(const chunk of req)raw+=chunk;
    const q=JSON.parse(raw);
    assert.equal(q.method,'getMultipleAccounts');
    const [ids,config]=q.params;assert.equal(config.encoding,'base64');
    assert(ids.every(k=>k===a||k===b));requests.push(ids);
    res.writeHead(200,{'Content-Type':'application/json'});
    res.end(JSON.stringify({jsonrpc:'2.0',id:q.id,result:{context:{slot:42},value:ids.map(k=>k===a?record:null)}}));
  } catch {res.writeHead(400);res.end();}
});
server.listen(0,'127.0.0.1');
try {
  await once(server,'listening');
  const rpc=createSolanaRpc('http://127.0.0.1:'+server.address().port);
  const stock=await lookupAccounts(rpc,keys);
  // This fixture is immutable by construction. Never claim this for arbitrary live RPC.
  const auto=await lookupAccounts(rpc,keys,{mode:'auto',frozenView:{immutable:true,slot:42n}});
  assert.deepEqual(stock,auto);
  assert.equal(stock[0].lamports,123n);assert.equal(stock[1],null);
  assert.deepEqual(requests,[[a,b,a],[a,b]]);
  await assert.rejects(lookupAccounts(rpc,keys,{mode:'auto'}),/immutable snapshot required/);
  console.log(JSON.stringify({status:'PASS',kit:'8.7.0',inputPositions:3,stockRequestedKeys:3,autoRequestedKeys:2,nullPreserved:true,fullOutputEqual:true,unsafeAutoRejected:true,scope:'actual Kit, synthetic loopback HTTP, no live RPC'}));
} finally {
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
