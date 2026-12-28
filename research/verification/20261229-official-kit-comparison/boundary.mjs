import {createSolanaRpc,address,signature} from '@solana/kit';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const key=address('11111111111111111111111111111111');
const sig=signature('1'.repeat(64));
const config={commitment:'finalized',minContextSlot:42n};
const full={data:['YWNjb3VudA==','base64'],executable:false,lamports:17,owner:key,rentEpoch:0,space:7};
let state=null;
const server=createServer(async(req,res)=>{
  let raw='';for await(const chunk of req)raw+=chunk;
  const q=JSON.parse(raw),s=state;
  assert.equal(q.method,s.method);
  let value;
  if(q.method==='getSignatureStatuses'){assert.deepEqual(q.params[0],[sig]);value=[s.present&&s.covered?{slot:41,confirmations:null,err:null,status:{Ok:null},confirmationStatus:'finalized'}:null];}
  else{assert.equal(q.params[0],key);value=q.method==='getBalance'?(s.present&&s.covered?17:0):(s.present&&s.covered?full:null);}
  const response=s.error?{jsonrpc:'2.0',id:q.id,error:{code:-32005,message:'fixture unavailable'}}:{jsonrpc:'2.0',id:q.id,result:{context:{slot:s.correct?42:41},value}};
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(response));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const rpc=createSolanaRpc('http://127.0.0.1:'+server.address().port);
const rows=[];let historyChecks=0;
try{
  for(const method of ['getAccountInfo','getBalance'])for(const present of [false,true])for(const covered of [false,true])for(const healthy of [false,true])for(const correct of [false,true])for(const error of [false,true]){
    state={method,present,covered,healthy,correct,error};
    let payload=null,receivedError=null,view='v1';
    try{
      const a=method==='getAccountInfo'?await rpc.getAccountInfo(key,{...config,encoding:'base64'}).send():await rpc.getBalance(key,config).send();
      view=a.context.slot===42n?'v1':'v0';
      if(method==='getBalance')payload=Number(a.value);
      else if(a.value!==null)payload=Buffer.from(a.value.data[0],'base64').toString('utf8');
    }catch(e){assert(error);receivedError=-32005;}
    assert.equal(receivedError!==null,error);
    const expected=!healthy||!correct||error||!covered?'unknown':method==='getAccountInfo'?(present?'observed':'absent'):'observed';
    rows.push({...state,view,payload,receivedError,expected});
  }
  for(const present of [false,true])for(const covered of [false,true]){
    state={method:'getSignatureStatuses',present,covered,correct:true,error:false};
    const a=await rpc.getSignatureStatuses([sig],{searchTransactionHistory:true}).send();
    assert.equal(a.value[0]!==null,present&&covered);
    historyChecks++;
  }
}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
const guardPath=resolve(process.argv[2]||'../../../rpc2_guard.py');
const py=spawnSync('python3',['-B','-c',`
import sys,json,importlib.util
spec=importlib.util.spec_from_file_location("rpc2_guard",sys.argv[1])
m=importlib.util.module_from_spec(spec);sys.modules[spec.name]=m;spec.loader.exec_module(m)
rows=json.load(sys.stdin)
for r in rows:
 p=r['payload']
 if r['method']=='getAccountInfo' and p is not None:p=p.encode()
 reply=m.Reply(r['view'],r['healthy'],r['covered'],r['method'],p,r['receivedError'])
 status,value=m.classify(reply,'v1')
 assert status==r['expected'],(r,status)
 r['guardStatus']=status
print(json.dumps(rows))
`,guardPath],{input:JSON.stringify(rows),encoding:'utf8'});
if(py.status!==0)throw Error(py.stderr||String(py.error));
const checked=JSON.parse(py.stdout);
const ambiguous=checked.filter(r=>r.present&&!r.covered&&r.healthy&&r.correct&&!r.error);
assert.equal(ambiguous.length,2);assert(ambiguous.every(r=>r.guardStatus==='unknown'));
console.log(JSON.stringify({sdk:'@solana/kit 8.7.0',accountCases:checked.length,incorrectGuardResults:0,ambiguousExistingAccounts:ambiguous.length,signatureStatusCases:historyChecks,scope:'Actual SDK over loopback HTTP; synthetic coverage and health metadata supplied separately. SDK faithfully returns server observations; not an SDK bug, no actual history or bank correctness established.',rows:checked},null,2));
