// Read-only adapter; no cache shared between calls, no signing or writes.
// Immutable view is a caller precondition, NOT established by slot equality.
const integer=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
function settings(opts){
  const {mode='stock',parallel=4,windowSize=8192,knownUnique=false,frozenView,abortSignal,config={}}=opts;
  if(!['stock','auto'].includes(mode)||!integer(parallel,1,32)||!integer(windowSize,100,65536)||typeof knownUnique!=='boolean')throw Error('invalid options');
  if(mode==='auto' && !knownUnique && (frozenView?.immutable!==true || typeof frozenView.slot!=='bigint' || frozenView.slot<0n))throw Error('immutable snapshot required for coalescing');
  if(frozenView!==undefined&&(frozenView?.immutable!==true||typeof frozenView.slot!=='bigint'||frozenView.slot<0n))throw Error('invalid frozen view');
  if(config.encoding!==undefined&&config.encoding!=='base64')throw Error('base64 only');
  if(config.minContextSlot!==undefined&&typeof config.minContextSlot!=='bigint')throw Error('invalid minimum slot');
  if(config.minContextSlot!==undefined&&config.minContextSlot<0n)throw Error('invalid minimum slot');
  if(frozenView&&config.minContextSlot!==undefined&&config.minContextSlot>frozenView.slot)throw Error('incompatible snapshot');
  return {parallel,windowSize,coalesce:mode==='auto'&&!knownUnique,frozenView,abortSignal,config:{...config,encoding:'base64',commitment:config.commitment??'finalized',...(frozenView?{minContextSlot:frozenView.slot}:{})}};
}
export function planWindow(keys,begin,end,coalesce){
  // Same stock path for explicit uniqueness hints and all non-coalescing reads.
  if(!coalesce||end-begin<2)return null;
  // Bounded sample: conservative skip may miss reuse but never changes output.
  const n=end-begin,m=Math.min(n,512),sample=new Set();
  // Cardinality is monotone: once the final threshold is exceeded, stop.
  const sampleLimit=Math.floor(m*3/4);
  for(let i=0;i<m;i++){
    sample.add(keys[begin+Math.floor(i*n/m)]);
    if(sample.size>sampleLimit)return null;
  }
  const map=new Map(),unique=[],positions=new Uint32Array(n);
  for(let i=0;i<n;i++){
    const k=keys[begin+i];let p=map.get(k);
    if(p===undefined){
      p=unique.length;
      if(p>=Math.floor(n*3/4))return null;
      map.set(k,p);unique.push(k);
    }
    positions[i]=p;
  }
  return {unique,positions};
}
async function runWindow(rpc,keys,start,end,s){
  s.abortSignal?.throwIfAborted();
  const plan=planWindow(keys,start,end,s.coalesce);
  const src=plan?plan.unique:keys,first=plan?0:start,last=plan?src.length:end;
  const values=new Array(last-first);
  for(let i=first;i<last;i+=100*s.parallel){
    s.abortSignal?.throwIfAborted();
    const batches=[];
    for(let j=i;j<Math.min(last,i+100*s.parallel);j+=100)batches.push(src.slice(j,Math.min(last,j+100)));
    // All outstanding requests in the bounded wave settle before fail-closed return.
    const replies=await Promise.allSettled(batches.map(async b=>rpc.getMultipleAccounts(b,s.config).send({abortSignal:s.abortSignal})));
    let pos=i-first;
    for(let j=0;j<replies.length;j++){
      const r=replies[j];if(r.status==='rejected')throw r.reason;
      const a=r.value;
      if(typeof a?.context?.slot!=='bigint'||!Array.isArray(a.value)||a.value.length!==batches[j].length)throw Error('invalid response');
      if(s.frozenView&&a.context.slot!==s.frozenView.slot)throw Error('snapshot slot mismatch');
      if(s.config.minContextSlot!==undefined&&a.context.slot<s.config.minContextSlot)throw Error('stale context');
      for(const v of a.value)values[pos++]=v;
    }
  }
  s.abortSignal?.throwIfAborted();
  if(!plan)return values;
  const out=new Array(end-start);
  for(let i=0;i<out.length;i++)out[i]=values[plan.positions[i]];
  return out;
}
function validate(rpc,keys){
  if(typeof rpc?.getMultipleAccounts!=='function'||!Array.isArray(keys))throw Error('invalid rpc or input');
  // Caller guarantees canonical Kit Address values and does not mutate keys while running.
}
// Stream window results, preserving order. A later failure does not retract prior windows.
export async function* streamAccounts(rpc,keys,opts={}){
  validate(rpc,keys);const s=settings(opts);
  for(let i=0;i<keys.length;i+=s.windowSize){
    const values=await runWindow(rpc,keys,i,Math.min(keys.length,i+s.windowSize),s);
    yield {offset:i,values};
  }
}
// Atomic in-memory result: no partial output on error. Values are read-only by contract.
export async function lookupAccounts(rpc,keys,opts={}){
  validate(rpc,keys);const s=settings(opts),out=new Array(keys.length);
  for(let i=0;i<keys.length;i+=s.windowSize){
    const a=await runWindow(rpc,keys,i,Math.min(keys.length,i+s.windowSize),s);
    for(let j=0;j<a.length;j++)out[i+j]=a[j];
  }
  return out;
}
