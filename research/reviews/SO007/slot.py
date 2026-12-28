"""Validate exact-slot assembly of synthetic account responses."""
from itertools import product
import json

ACCOUNTS = (0, 1)


def generate(slot, key):
    return None if slot == 2 and key == 1 else 10 * slot + key


def batch(rows, minimum, order):
    if not rows:
        return None
    values = {}
    slot = rows[0][0]
    if slot < minimum:
        return None
    for observed, key, value in rows:
        if observed != slot or (key in values and values[key] != value):
            return None
        values[key] = value
    if any(key not in values for key in order):
        return None
    return slot, tuple(values[key] for key in order)


def reference(rows, minimum, order):
    for slot in range(minimum, 4):
        if rows and all(t == slot for t, _, _ in rows):
            expected = dict((k, generate(slot, k)) for k in ACCOUNTS)
            present = {k for _, k, _ in rows}
            if set(order) <= present and all(expected[k] == value for _, k, value in rows):
                return slot, tuple(expected[k] for k in order)
    return None


def main():
    count = accepted = unsafe = 0
    inputs = tuple((slot, key, generate(slot, key)) for slot, key in product(range(1, 4), ACCOUNTS))
    order = (1, 0, 1)
    for length in range(5):
        for threshold in range(1, 4):
            for rows in product(inputs, repeat=length):
                observed = batch(rows, threshold, order)
                assert observed == reference(rows, threshold, order)
                weak = {k: v for s, k, v in rows if s >= threshold}
                unsafe += observed is None and set(order) <= weak.keys()
                accepted += observed is not None
                count += 1
    assert batch(((2, 0, 20), (2, 0, 99)), 1, (0,)) is None
    assert batch(((2, 0, 20), (2, 1, None)), 1, order) == (2, (None, 20, None))
    print(json.dumps(dict(cases=count, accepted=accepted, floor_only_extra=unsafe)))


if __name__ == '__main__':
    main()
