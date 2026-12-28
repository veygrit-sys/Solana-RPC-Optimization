"""Execute the exact pinned Superbank status-query template and local view DDL.
No upstream code is distributed; give the original source files as arguments."""
import sys, re, json, time, hashlib, resource, tempfile
from pathlib import Path
from collections import defaultdict
from chdb import __version__ as chdb_version
from chdb.session import Session

def blob(p,expected):
 raw=Path(p).read_bytes()
 assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==expected
 return raw.decode()
src=blob(sys.argv[1],'93323270f3dce6d49bd1ec15b5dbea6dd2d6b7f4')
schema=blob(sys.argv[2],'e2555ff70fab6d893433661ac48df531c5904624')
matches=re.findall(r'"(SELECT\s+base58Encode\(signature\) AS signature,\s+tupleElement\(latest, 1\).*?\{settings_clause\})"',src,re.S)
assert len(matches)==1
template=matches[0]
def quantile(x,p):
 import math
 return sorted(x)[math.ceil(len(x)*p)-1]
with tempfile.TemporaryDirectory(prefix='sb-local-') as tmp:
 s=Session(tmp)
 def query(q):
  return [json.loads(l) for l in str(s.query(q,'JSONEachRow')).splitlines() if l]
 def command(q):s.query(q,'CSV')
 engine=query('SELECT version() AS version')[0]['version']
 command('CREATE TABLE default.transactions (tx_signatures Array(FixedString(64)),slot UInt64,slot_idx UInt32,meta_status_ok UInt8,meta_err Nullable(String)) ENGINE=MergeTree ORDER BY (slot,slot_idx)')
 command(schema)
 # All signature bytes are synthetic identifiers, not real signatures or keys.
 for slot,idx in ((10,0),(20,1),(20,2)):
  command(f"""INSERT INTO default.transactions
  SELECT [toFixedString(unhex(lpad(hex(number),128,'0')),64)],{slot},{idx},if({idx}=2 AND number%3<>0,1,0),if({idx}=2 AND number%3<>0,NULL,'fixture-error')
  FROM numbers(2048) WHERE number%7<>0""")
 # The source view is materialized by ClickHouse; independently calculate expected latest slot, including idx tie-break.
 index=query("SELECT number AS k,cityHash64(toFixedString(unhex(lpad(hex(number),128,'0')),64))%32 AS bucket,base58Encode(toFixedString(unhex(lpad(hex(number),128,'0')),64)) AS sig FROM numbers(2048)")
 meta={int(r['k']):(int(r['bucket']),r['sig']) for r in index}
 def extract(keys):
  groups=defaultdict(list)
  for k in keys:
   bucket,_=meta[k]
   groups[bucket].append(f"toFixedString(unhex('{k:0128X}'), 64)")
  clauses=[]
  for bucket,ls in sorted(groups.items()):
   for j in range(0,len(ls),64):
    chunk=ls[j:j+64]
    clauses.append(f"(sig_bucket = {bucket} AND signature = {chunk[0]})" if len(chunk)==1 else f"(sig_bucket = {bucket} AND signature IN ({','.join(chunk)}))")
  q=template.replace('{signature_table}','default.signatures').replace('{signature_filter}',' OR '.join(clauses)).replace('{settings_clause}','')
  rows=query(q)
  by={r['signature']:(int(r['slot']),r['err']) for r in rows}
  return [by.get(meta[k][1]) for k in keys],len(q.encode())
 def oracle(k):return None if k%7==0 else (20,None if k%3 else 'fixture-error')
 def run(keys,mode):
  unique=list(dict.fromkeys(keys)) if mode=='adaptive' else keys
  use=mode=='adaptive' and len(unique)*4<=len(keys)*3
  requested=unique if use else keys
  values=[];calls=sql_bytes=0
  for i in range(0,len(requested),256):
   chunk=requested[i:i+256];result,size=extract(chunk);values.extend(result);calls+=1;sql_bytes+=size
  if use:
   by=dict(zip(requested,values));values=[by[k] for k in keys]
  return values,calls,sql_bytes
 results=[]
 for distinct in (8,301,2048):
  keys=[i%distinct for i in range(2048)];ref=[oracle(k) for k in keys]
  for mode in ('stock','adaptive'):assert run(keys,mode)[0]==ref
  trials={'stock':[],'adaptive':[]}
  for i in range(9):
   for mode in (('stock','adaptive') if i%2==0 else ('adaptive','stock')):
    a=time.perf_counter_ns();cpu=time.process_time_ns();v,c,b=run(keys,mode);duration=(time.perf_counter_ns()-a)/1e6;cpu_ms=(time.process_time_ns()-cpu)/1e6
    assert v==ref
    trials[mode].append(dict(ms=duration,cpu_ms=cpu_ms,calls=c,sqlBytes=b))
  stats={m:dict(p50_ms=quantile([t['ms'] for t in ts],.5),p95_ms=quantile([t['ms'] for t in ts],.95),cpu_p50_ms=quantile([t['cpu_ms'] for t in ts],.5),calls=ts[0]['calls'],sqlBytes=ts[0]['sqlBytes']) for m,ts in trials.items()}
  results.append(dict(distinct=distinct,rows=len(keys),**stats,ratio=stats['stock']['p50_ms']/stats['adaptive']['p50_ms'],trials=trials))
 print(json.dumps(dict(upstream='solana-rpc/superbank@0a74e7d55c24798f21e661bbf1b43643098845c0',engine=engine,chdb=chdb_version,results=results,peakRssKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,scope='Actual embedded ClickHouse engine; upstream exact local signature materialized view DDL and TCP signature-status SQL template with only template variables substituted. Source-derived filter and 256-key client chunk size. Synthetic transactions table, 9 alternating samples per mode; latest slot and slot_idx, error/null/missing oracle verified. No actual Superbank Rust process, distributed cache, head cache, history ingestion, HTTP, or real signatures. Shared process RSS only. No upstream code vendored.')))
