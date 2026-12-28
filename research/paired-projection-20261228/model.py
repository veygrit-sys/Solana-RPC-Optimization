"""Immutable synthetic view adapter; no real RPC, cryptographic proof or SDK."""
from itertools import product
import random
from projection import direct, bounded, adaptive

# Fixture identity is (slot, branch, source); a real adapter must independently
# authenticate its canonical bank. The RPC response's slot alone is insufficient.
def intrinsic(key):
    view, account = key
    slot, branch, source = view
    if account == 0:
        return ("absent", b"")
    # Source changes model data; such views must not alias.
    data = bytes((slot+branch*31+source*17+account+i)%256 for i in range(64))
    return ("ok", data)

def project(fact, context):
    offset, length = context
    status, body = fact
    return (status, body[offset:offset+length]) if status=="ok" else ("absent", None)

def reference(key, context):
    (slot, branch, source), account = key
    start, count = context
    if not account:
        return ("absent", None)
    end=min(64, start+count)
    return ("ok", bytes((slot+31*branch+17*source+account+j)%256 for j in range(start,end)))

def verify():
    views = list(product(range(1,4), range(2), range(2)))
    rows=[((v,k),(a,b)) for v,k,a,b in product(views,range(4),(0,1,63,64,65),(0,1,8,100))]
    want=[reference(k,c) for k,c in rows]
    assert direct(rows,intrinsic,project)==want
    checks=len(rows)
    for cap in (0,1,2,64):
        assert bounded(rows,intrinsic,project,cap)==want
        checks+=len(rows)
    for block in (1, 7, 128, 257):
        assert adaptive(rows, intrinsic, project, block) == want
        checks += len(rows)
    rng=random.Random(4728)
    rand=rng.choices(rows,k=10000)
    assert bounded(rand,intrinsic,project)==[reference(k,c) for k,c in rand]
    assert adaptive(rand,intrinsic,project)==[reference(k,c) for k,c in rand]
    checks += len(rand)
    # Negative control: final result cached solely by account key.
    weak={}
    incorrect=0
    for (key,context),expected in zip(rows,want):
        _,account=key
        if account not in weak: weak[account]=reference(key,context)
        incorrect+=weak[account]!=expected
    assert incorrect>0
    # Distinct fork at same slot, different data slice, and null vs empty bytes.
    a=((1,0,0),1); b=((1,1,0),1)
    assert intrinsic(a)!=intrinsic(b)
    assert project(intrinsic(a),(0,0))==("ok",b"")
    assert project(intrinsic(((1,0,0),0)),(0,0))==("absent",None)
    return dict(case_inputs=len(rows)+len(rand),comparisons=checks+len(rand),incorrect_account_only=incorrect,mismatches=0)

def fixture(kind,n=2048):
    rng=random.Random(8811)
    out=[]
    for i in range(n):
        j=i if kind=="unique" or (kind=="early-only" and i>=128) else rng.randrange(8)
        out.append(((((j//32)+1,j%2,0),j%32+1),(i%64,(i%8)+1)))
    rng.shuffle(out) if kind=="skew" else None
    return out

if __name__=="__main__":
    import json
    print(json.dumps(verify(),sort_keys=True))
