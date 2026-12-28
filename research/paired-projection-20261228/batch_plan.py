"""Synthetic fixed-view RPC batching, independent of network and official SDK."""
from itertools import product
from model import intrinsic
from dataclasses import dataclass
import json

@dataclass(frozen=True)
class Request:
    identifier: int
    keys: tuple

@dataclass(frozen=True)
class Response:
    identifier: int
    view: tuple  # Trusted fixture metadata. Not an actual RPC field.
    values: tuple

def plan(keys, deduplicate=True, limit=100):
    if type(limit) is not int or not 1 <= limit <= 100:
        raise ValueError("invalid batch size")
    if any(type(k) is not int or k < 0 for k in keys):
        raise ValueError("invalid synthetic key")
    sequence=tuple(dict.fromkeys(keys)) if deduplicate else tuple(keys)
    return tuple(Request(i//limit,sequence[i:i+limit]) for i in range(0,len(sequence),limit))

def assemble(keys, expected_view, requests, responses):
    if len({r.identifier for r in requests})!=len(requests):
        raise ValueError("duplicate request id")
    required={r.identifier:r for r in requests}
    values={}
    seen=set()
    for answer in responses:
        if answer.identifier not in required or answer.identifier in seen:
            raise ValueError("unknown or duplicate response")
        seen.add(answer.identifier)
        ask=required[answer.identifier]
        if answer.view!=expected_view or len(answer.values)!=len(ask.keys):
            raise ValueError("mixed view or incomplete payload")
        for key,value in zip(ask.keys,answer.values):
            if value is not None and type(value) is not bytes:
                raise ValueError("invalid synthetic account value")
            if key in values and values[key]!=value:
                raise ValueError("inconsistent duplicate")
            values[key]=value
    if seen!=set(required) or set(keys)!=set(values):
        raise ValueError("missing or unexpected account")
    return tuple(values[k] for k in keys)

def mock(view,requests):
    def read(k):
        status,data=intrinsic((view,k))
        return data if status=="ok" else None
    return tuple(Response(r.identifier,view,tuple(read(k) for k in r.keys)) for r in requests)

def verify():
    view=(42,0,0)
    cases=0
    for n in range(7):
        for keys in product(range(4),repeat=n):
            ref=plan(keys,False); opt=plan(keys)
            assert assemble(keys,view,ref,mock(view,ref))==assemble(keys,view,opt,reversed(mock(view,opt)))
            cases+=1
    cohorts={}
    for label,keys in (("unique",tuple(range(2048))),("duplicate",tuple(i%8 for i in range(2048))),
                       ("mixed",tuple(i%301 for i in range(2048)))):
        ref,opt=plan(keys,False),plan(keys)
        assert all(len(r.keys)<=100 for r in (*ref,*opt))
        assert assemble(keys,view,ref,mock(view,ref))==assemble(keys,view,opt,reversed(mock(view,opt)))
        cohorts[label]={"standard_batch_requests":len(ref),"deduplicated_batch_requests":len(opt),"input_rows":len(keys)}
    keys=tuple(range(301)); requests=plan(keys); responses=mock(view,requests); a=responses[0]
    wrong=(
        responses[1:],
        (*responses,a),
        (Response(999,a.view,a.values),*responses[1:]),
        (Response(a.identifier,(41,0,0),a.values),*responses[1:]),
        (Response(a.identifier,(42,1,0),a.values),*responses[1:]),
        (Response(a.identifier,(42,0,1),a.values),*responses[1:]),
        (Response(a.identifier,a.view,a.values[:-1]),*responses[1:]),
        (Response(a.identifier,a.view,(*a.values,None)),*responses[1:]),
        (Response(a.identifier,a.view,(123,*a.values[1:])),*responses[1:]),
    )
    for bad in wrong:
        try: assemble(keys,view,requests,bad)
        except ValueError: pass
        else: raise AssertionError("accepted invalid reply")
    # Contradictory values for a duplicate across two standard batches.
    repeated=(1,)*101
    rr=plan(repeated,False)
    replies=mock(view,rr)
    try:
        assemble(repeated,view,rr,(replies[0],Response(1,view,(b"contradiction",))))
    except ValueError: pass
    else: raise AssertionError("accepted inconsistent duplicate")
    # Explicit null is retained, whereas absent payload is rejected.
    assert assemble((0,1,0),view,plan((0,1,0)),mock(view,plan((0,1,0))))[0] is None
    return {"exhaustive_sequences":cases,"large_cases":len(cohorts),"rejected_wrong_replies":len(wrong)+1,
            "cohorts":cohorts,"mismatches":0,"boundary":"synthetic trusted frozen view, ordered values; no native RPC"}

if __name__=="__main__":
    print(json.dumps(verify(),indent=2,sort_keys=True))
