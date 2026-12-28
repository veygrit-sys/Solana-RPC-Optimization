"""R2-02/07: locally compare two fixed-view account history lookups."""
from hashlib import sha256
from itertools import product
import json
import random
import resource
import sqlite3
from statistics import median
import subprocess
import sys
from time import perf_counter

BASE = """SELECT slot,value FROM (
  SELECT slot,value,row_number() OVER (ORDER BY slot DESC) AS rn
  FROM account WHERE bank=? AND address=? AND slot<=?
) WHERE rn=1"""
SEEK = """SELECT slot,value FROM account
          WHERE bank=? AND address=? AND slot<=? ORDER BY slot DESC LIMIT 1"""


def store(rows):
    db=sqlite3.connect(":memory:")
    db.execute("""CREATE TABLE account(bank INTEGER,address INTEGER,slot INTEGER,value INTEGER,
                 PRIMARY KEY(bank,address,slot)) WITHOUT ROWID""")
    db.executemany("INSERT INTO account VALUES(?,?,?,?)",rows)
    return db


def observe(row, covered):
    if not covered:
        return ("unknown",None)
    if row is None or row[1] is None:
        return ("absent",None)
    return ("observed",row[1])


def query(db, sql, bank, key, anchor, covered):
    return observe(db.execute(sql,(bank,key,anchor)).fetchone(),covered)


def reference(rows, bank, key, anchor, covered):
    seq=[(s,v) for b,k,s,v in rows if b==bank and k==key and s<=anchor]
    if not covered:
        return ("unknown",None)
    if not seq:
        return ("absent",None)
    top=max(seq,key=lambda x:x[0])
    return ("observed",top[1]) if top[1] is not None else ("absent",None)


def bounded():
    tick=((0,0,1,7),(0,0,2,None),(0,0,3,0),(1,0,2,42),(1,1,3,None),(0,1,3,9))
    checks=0
    for mask in range(64):
        rows=[x for i,x in enumerate(tick) if mask&(1<<i)]
        with store(rows) as db:
            for bank,key,anchor,covered in product(range(2),range(3),range(5),(True,False)):
                args=bank,key,anchor,covered
                expect=reference(rows,*args)
                assert expect==query(db,BASE,*args)==query(db,SEEK,*args)
                checks+=1
        db.close()
    old=[(0,0,1,7),(0,0,2,None)]
    assert reference(old,0,0,2,True)==("absent",None)
    assert reference([x for x in old if x[3] is not None],0,0,2,True)==("observed",7)
    return checks


def bench(method):
    db=store((b,k,slot,None if (k+slot)%11==0 else (b+k+slot)%73)
             for b,k,slot in product(range(2),range(2000),range(12)))
    rng=random.Random(1650)
    requests=[(rng.randrange(2),rng.randrange(2400),rng.randrange(14), i%11!=0)
              for i in range(10000)]
    sql={"window":BASE,"seek":SEEK}[method]
    t=perf_counter()
    output=[query(db,sql,*a) for a in requests]
    payload=json.dumps(output,separators=(",",":")).encode()
    elapsed=perf_counter()-t
    return dict(mode=method,ms=elapsed*1000,rss_KiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
                rows=48000,queries=len(output),bytes=len(payload),sha256=sha256(payload).hexdigest(),
                plan=[x[-1] for x in db.execute("EXPLAIN QUERY PLAN "+sql,(0,1,3))])


if __name__=="__main__":
    if len(sys.argv)>1:
        print(json.dumps(bench(sys.argv[1]),sort_keys=True))
    else:
        cases=bounded()
        samples=[]
        for i in range(9):
            for mode in (("window","seek") if i%2==0 else ("seek","window")):
                samples.append(json.loads(subprocess.check_output([sys.executable,__file__,mode],text=True)))
        assert len({x["sha256"] for x in samples})==1
        print(json.dumps(dict(sqlite=sqlite3.sqlite_version,bounded=cases,tombstone_counterexample=True,
            med_ms={m:median(x["ms"] for x in samples if x["mode"]==m) for m in ("window","seek")},
            max_rss_KiB={m:max(x["rss_KiB"] for x in samples if x["mode"]==m) for m in ("window","seek")},
            samples=samples),indent=2,sort_keys=True))
