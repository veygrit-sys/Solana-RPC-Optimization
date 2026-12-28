"""SO002 skewed source gaps and independent acknowledgement."""
from itertools import combinations
import json


def apply(report):
    reached = [0,0]
    cache = [set(),set()]
    for source,index in report:
        cache[source].add(index)
        while reached[source]+1 in cache[source]:
            reached[source]+=1
            cache[source].remove(reached[source])
    return tuple(reached)


def check():
    n=bad=0
    unique=[(0,i) for i in range(1,8)]+[(1,1)]
    for size in range(9):
        for subset in combinations(unique,size):
            for report in (subset,tuple(reversed(subset)),subset+subset):
                actual=apply(report)
                expected=tuple(next((i-1 for i in range(1,last+1) if (r,i) not in subset),last)
                               for r,last in enumerate((7,1)))
                assert actual==expected
                bad+=tuple(max((i for r,i in subset if r==route),default=0)
                           for route in range(2))!=expected
                n+=1
    return {"conditions":n,"maximum_only_false_progress":bad}

if __name__=="__main__":
    print(json.dumps(check(),sort_keys=True))
