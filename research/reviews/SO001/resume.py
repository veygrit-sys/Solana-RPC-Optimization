"""Ordered subscription receipts remain incomplete until gaps are filled."""
from collections import Counter
from itertools import permutations, product
import json


def frontier(seen):
    stop = 0
    while stop in seen:
        stop += 1
    return stop


def main():
    counts=Counter()
    for n in range(7):
        for initial in range(n+1):
            for rest in permutations(range(initial,n)):
                for duplicate, cut in product((False, True), range(len(rest)+1)):
                    accepted=set(range(initial))
                    deliver=(*rest[:cut],*rest[:cut],*rest[cut:]) if duplicate else rest
                    emitted=list(range(initial))
                    old=frontier(accepted)
                    for v in deliver:
                        accepted.add(v)
                        new=frontier(accepted)
                        emitted.extend(range(old,new))
                        assert emitted==list(range(min(set(range(n+1))-accepted)))
                        counts["max_cursor_loses_gap"]+=bool(accepted) and max(accepted)+1!=new
                        old=new
                    assert emitted==list(range(n))
                    counts["cases"]+=1
    print(json.dumps(dict(counts),sort_keys=True))


if __name__=="__main__":
    main()
