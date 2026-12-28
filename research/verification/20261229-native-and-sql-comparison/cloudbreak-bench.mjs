import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {planKeys,restoreKeys} from './adaptive.mjs';
const path=process.argv[2];if(!path)throw Error('pass exact upstream getMultipleAccounts.sql');
const sql=readFileSync(path,'utf8'),sha=createHash('sha1').update('blob '+Buffer.byteLength(sql)+'\0').update(sql).digest('hex');
assert.equal(sha,'db5057c6760c1774272b744b6dd0e756b312e874');
const db=new PGlite();
await db.waitReady;
const version=(await db.query('select version() as version')).rows[0].version;
await db.exec(`
CREATE TABLE accounts(pubkey bytea, owner bytea, lamports bigint, slot bigint, executable boolean, rent_epoch bigint, data bytea);
CREATE TABLE snapshot_accounts(LIKE accounts INCLUDING ALL);
CREATE INDEX ON accounts(pubkey,slot DESC);
CREATE INDEX ON snapshot_accounts(pubkey,slot DESC);
INSERT INTO snapshot_accounts SELECT decode(lpad(to_hex(i),64,'0'),'hex'),decode(repeat('11',32),'hex'),10000000+i,10,false,0,decode(repeat('ab',128),'hex') FROM generate_series(0,2047) i WHERE i%7<>0;
INSERT INTO accounts SELECT decode(lpad(to_hex(i),64,'0'),'hex'),decode(repeat('11',32),'hex'),CASE WHEN i%11=0 THEN 0 ELSE 20000000+i END,20,false,0,decode(repeat('cd',128),'hex') FROM generate_series(0,2047) i WHERE i%3=0;
INSERT INTO accounts SELECT decode(lpad(to_hex(i),64,'0'),'hex'),decode(repeat('11',32),'hex'),30000000+i,90,false,0,decode(repeat('ef',128),'hex') FROM generate_series(0,2047) i;
ANALYZE accounts; ANALYZE snapshot_accounts;`);
const hex=i=>i.toString(16).padStart(64,'0'), norm=r=>[Number(r.lamports),Number(r.slot),r.executable,Number(r.rent_epoch),Buffer.from(r.owner).toString('hex'),Buffer.from(r.data).toString('hex')];
const expected=k=>k%3===0?(k%11===0?null:[20000000+k,20,false,0,'11'.repeat(32),'cd'.repeat(128)]):k%7===0?null:[10000000+k,10,false,0,'11'.repeat(32),'ab'.repeat(128)];
const query=(keys)=>sql.replaceAll('$1',"ARRAY["+keys.map(k=>"'\\x"+hex(k)+"'::bytea").join(',')+"]").replaceAll('$2','40');
async function run(keys,mode){
 const plan=planKeys(keys,mode,true),values=[];let calls=0,bytes=0;
 for(let i=0;i<plan.requested.length;i+=100){
   const batch=plan.requested.slice(i,i+100),q=query(batch);calls++;bytes+=Buffer.byteLength(q);
   const rows=(await db.query(q)).rows;
   const by=new Map(rows.map(r=>[Buffer.from(r.pubkey).toString('hex'),norm(r)]));
   values.push(...batch.map(k=>by.get(hex(k))??null));
 }
 return {output:restoreKeys(keys,plan,values),calls,sqlBytes:bytes};
}
const pct=(a,p)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1];
const results=[];
for(const distinct of [8,301,2048]){
 const keys=Array.from({length:2048},(_,i)=>i%distinct),ref=keys.map(expected);
 for(const mode of ['stock','adaptive'])assert.deepEqual((await run(keys,mode)).output,ref);
 const trials={stock:[],adaptive:[]};
 for(let i=0;i<9;i++)for(const mode of (i%2?['adaptive','stock']:['stock','adaptive'])){
   const start=performance.now(),cpu=process.cpuUsage(),r=await run(keys,mode),ms=performance.now()-start,c=process.cpuUsage(cpu);
   assert.deepEqual(r.output,ref);
   trials[mode].push({ms,cpu_ms:(c.user+c.system)/1000,calls:r.calls,sqlBytes:r.sqlBytes});
 }
 let stats={};for(const mode of ['stock','adaptive']){const t=trials[mode];stats[mode]={p50_ms:pct(t.map(x=>x.ms),.5),p95_ms:pct(t.map(x=>x.ms),.95),cpu_p50_ms:pct(t.map(x=>x.cpu_ms),.5),calls:t[0].calls,sqlBytes:t[0].sqlBytes};}
 results.push({distinct,rows:keys.length,...stats,ratio:stats.stock.p50_ms/stats.adaptive.p50_ms,trials});
}
console.log(JSON.stringify({upstream:'solana-rpc/cloudbreak@e4d8bc08f74ac576af782337a0d07f6ef573e674',sqlBlob:sha,engine:version,pglite:'0.6.4',results,peakRssKiB:process.resourceUsage().maxRSS,scope:'Unmodified upstream SQL (only documented literal bindings), actual PGlite PostgreSQL WASM query engine, two synthetic indexed tables, 40 slot bound, tombstones and future versions. Measures SQL execution and JS output reconstruction, not Cloudbreak Rust API/indexer, network, server-only RSS, partitioned production schema. Shared process RSS only, not comparative. No upstream source vendored.'}));
await db.close();
