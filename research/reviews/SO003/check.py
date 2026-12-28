"""SO003 compact resume over RECEIVED/SKIPPED spans in synthetic fixtures."""
from itertools import product
import json

def resume(start, spans):
    cursor=start
    for left,right in sorted(spans):
        if left>cursor:
            return cursor
        cursor=max(cursor,right)
    return cursor

def reference(start, spans):
    known={i for a,b in spans for i in range(a,b)}
    while start in known:
        start+=1
    return start

def main():
    pool=[(a,b) for a in range(-1,4) for b in range(a+1,5)]+[(0,0)]
    count=0
    for spans in product(pool,repeat=3):
        assert resume(0,spans)==reference(0,spans)
        count+=1
    domain=[(i*250,(i+1)*250) for i in range(4000)]
    own=1009
    del domain[own]
    assert resume(0,domain)==reference(0,domain)==own*250
    assert resume(0,[(0,2),(3,5)])==2
    print(json.dumps(dict(conditions=count,large_domain_positions_per_case=1000000,missing_start=own*250),indent=2))
if __name__=="__main__":
    main()
