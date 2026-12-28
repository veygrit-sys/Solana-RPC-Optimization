// Optional history adapter for Kit-compatible RPC including Superbank.
// Auto mode requires a caller-provided immutable finalized history fixture.
import {planWindow} from './index.mjs';
export async function lookupSignatureStatuses(rpc,keys,opts={}){
  const {mode='stock',knownUnique=false,frozenView,parallel=4,windowSize=8192,abortSignal}=opts;
  if(typeof rpc?.getSignatureStatuses!=='function'||!Array.isArray(keys)||!['stock','auto'].includes(mode)||typeof knownUnique!=='boolean'||!Number.isInteger(parallel)||parallel<1||parallel>32||!Number.isInteger(windowSize)||windowSize<256||windowSize>65536)throw Error('invalid options');
  if(frozenView!==undefined&&(frozenView?.immutable!==true||typeof frozenView.slot!=='bigint'||frozenView.slot<0n))throw Error('invalid frozen view');
  const coalesce=mode==='auto'&&!knownUnique;
  if(coalesce&&!frozenView)throw Error('immutable history view required');
  const slot=frozenView?.slot,config={searchTransactionHistory:true},out=new Array(keys.length);
  for(let w=0;w<keys.length;w+=windowSize){
    abortSignal?.throwIfAborted();
    const end=Math.min(keys.length,w+windowSize),plan=planWindow(keys,w,end,coalesce),src=plan?plan.unique:keys,start=plan?0:w,limit=plan?src.length:end,values=new Array(limit-start);
    for(let i=start;i<limit;i+=256*parallel){
      abortSignal?.throwIfAborted();
      const b=[];for(let j=i;j<Math.min(limit,i+256*parallel);j+=256)b.push(src.slice(j,Math.min(limit,j+256)));
      const rs=await Promise.allSettled(b.map(async a=>rpc.getSignatureStatuses(a,config).send({abortSignal})));
      let pos=i-start;for(let j=0;j<rs.length;j++){const r=rs[j];if(r.status==='rejected')throw r.reason;
        const v=r.value;if(typeof v?.context?.slot!=='bigint'||!Array.isArray(v.value)||v.value.length!==b[j].length)throw Error('invalid history response');
        if(slot!==undefined&&v.context.slot!==slot)throw Error('history snapshot slot mismatch');
        for(const item of v.value)values[pos++]=item;
      }
    }
    abortSignal?.throwIfAborted();
    for(let i=0;i<end-w;i++)out[w+i]=values[plan?plan.positions[i]:i];
  }
  return out;
}
