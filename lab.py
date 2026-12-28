"""重複取得の統合と応答順序の復元 — synthetic model, Python 3.10+."""
import itertools
import json
import platform


def compare(xs):
    state = {0: 0, 1: 11, 2: 22}
    keys = list(dict.fromkeys(xs))
    fetched = {k: state.get(k) for k in keys}
    return [state.get(k) for k in xs], [fetched[k] for k in xs]


if __name__ == "__main__":
    count = 0
    for n in range(7):
        for xs in itertools.product(range(4), repeat=n):
            expected, actual = compare(xs)
            if expected != actual:
                raise AssertionError((xs, expected, actual))
            count += 1
    print(json.dumps(dict(project="Solana-Systems-Research", cases=count,
                          python=platform.python_version(), mismatches=0)))
