"""R2-06 JSON body measure under a pre-established same-bank view."""
from base64 import b64encode
from hashlib import sha256
from itertools import product
import json

CAP=100
CONFIG={"encoding":"base64","commitment":"finalized","minContextSlot":93}
CONTEXT={"slot":95,"apiVersion":"3.0.0"}
ALPHABET="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"


def key(i):
    value = (1 << 255) + i
    encoded = []
    while value:
        value, digit = divmod(value, 58)
        encoded.append(ALPHABET[digit])
    return "".join(reversed(encoded))


def json_bytes(obj):
    return json.dumps(obj,separators=(",",":"),ensure_ascii=True).encode()


def stored(i,size):
    if i%7==0:
        return None
    return {"lamports":0 if i%5==0 else i+17,"owner":key(1700),"executable":False,
            "rentEpoch":18446744073709551615,"space":size,
            "data":[b64encode(bytes([i%256])*size).decode(),"base64"]}


def requests(ids,batch):
    for i in range(0,len(ids),CAP if batch else 1):
        subset=ids[i:i+(CAP if batch else 1)]
        params=[list(map(key,subset)) if batch else key(subset[0]),CONFIG]
        method="getMultipleAccounts" if batch else "getAccountInfo"
        yield subset,{"jsonrpc":"2.0","id":i+1,"method":method,"params":params}


def evaluate(ids,size,batch):
    req_total=res_total=0
    unit=0
    output=[]
    for chosen,req in requests(ids,batch):
        values=list(map(lambda i: stored(i,size),chosen))
        result={"jsonrpc":"2.0","id":req["id"],
                "result":{"context":CONTEXT,"value":values if batch else values[0]}}
        request=json_bytes(req)
        response=json_bytes(result)
        req_total+=len(request)
        res_total+=len(response)
        decoded=json.loads(response)["result"]
        assert decoded["context"]==CONTEXT
        output.extend(decoded["value"] if batch else [decoded["value"]])
        unit+=1
    assert len(output)==len(ids)
    return dict(request_bytes=req_total,response_bytes=res_total,calls=unit,sha256=sha256(json_bytes(output)).hexdigest())


def known_view(parts,expected):
    return all(view==expected for view in parts)


def verify():
    cases=[]
    for n,profile,payload in product((1,8,25,100,101,250),("unique","repeat"),(0,32,1024)):
        ids=[i+1 if profile=="unique" else (i%5)+1 for i in range(n)]
        before=evaluate(ids,payload,False)
        after=evaluate(ids,payload,True)
        assert before["sha256"]==after["sha256"]
        assert after["calls"]==(n+CAP-1)//CAP
        cases.append(dict(accounts=n,profile=profile,data_bytes=payload,individual=before,batch=after))
    views=((94, "bank-A"),(95,"bank-A"),(95,"bank-B"),(96,"bank-A"))
    agree=wrong=0
    anchor=(95,"bank-A")
    for vector in product(views,repeat=3):
        exact=known_view(vector,anchor)
        lower_only=all(s>=CONFIG["minContextSlot"] for s,_ in vector)
        assert exact==(set(vector)=={anchor})
        agree+=exact
        wrong+=lower_only and not exact
    return dict(cases=cases,view_checks=64,exact_view=agree,min_context_only_mismatch=wrong)


if __name__=="__main__":
    print(json.dumps(verify(),indent=2,sort_keys=True))
