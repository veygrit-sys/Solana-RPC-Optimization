"""Independently enumerated row identity and value checks at one synthetic bank view."""
from hashlib import sha1
from itertools import product
import json
from pathlib import Path
import runpy
import sys


def complete(view, expected_view, wanted, local, manifest):
    """Certify one key partition by an independently complete, same-view manifest."""
    return view == expected_view and manifest is not None and wanted in manifest and (
        len(set(local)) == len(local) and set(local) == set(manifest[wanted])
    )


def verify(gate):
    Reply, classify = gate["Reply"], gate["classify"]
    truth = {0: 0, 1: 7, 2: 19}
    wanted_view = (47, "bank-A", "finalized")
    wrong_views = ((47, "bank-B", "finalized"), (46, "bank-A", "finalized"),
                   (47, "bank-A", "confirmed"))
    # A flat table supplies the independent oracle. The coverage gate sees partitions.
    partitions = {i: tuple((k, v) for k, v in truth.items() if k % 4 == i) for i in range(4)}
    base = tuple(truth.items())
    checks = false_count = withheld = known_zeros = empty_partition_absences = 0
    for mask, mutation, view, metadata, lookup, healthy, error, method in product(
        range(8), ("clean", "repeat", "extra", "changed", "swap"),
        (wanted_view, *wrong_views), ("complete", "missing", "no_partition"),
        range(8), (True, False), (None, -32005), ("getAccountInfo", "getBalance"),
    ):
        rows = [item for n, item in enumerate(base) if mask & (1 << n)]
        if mutation == "repeat" and rows:
            rows += [rows[0]]
        if mutation == "extra":
            rows += [(4, 1)]
        if mutation == "changed" and rows:
            key, balance = rows[0]
            rows[0] = (key, balance + 1)
        if mutation == "swap" and rows:
            key, balance = rows[0]
            rows[0] = (key + 4, balance)
        part = lookup % 4
        partition_rows = tuple(row for row in rows if row[0] % 4 == part)
        manifest = partitions if metadata == "complete" else None             if metadata == "missing" else {i: x for i, x in partitions.items() if i != part}
        ready = complete(view, wanted_view, part, partition_rows, manifest)
        balance = dict(partition_rows).get(lookup)
        payload = (balance if balance is not None else 0) if method == "getBalance" else             (str(balance).encode() if balance is not None else None)
        # The legacy classifier accepts a positive observation from partial coverage.
        # This local adapter additionally requires certified coverage before returning a value.
        result = classify(Reply(repr(view), healthy, ready, method, payload, error),
                          repr(wanted_view)) if ready else ("unknown", None)

        expected_rows = sorted((k, v) for k, v in truth.items() if (k - lookup) % 4 == 0)
        independent_ready = metadata == "complete" and view == wanted_view and             sorted(partition_rows) == expected_rows
        assert ready == independent_ready
        expected = ("unknown", None)
        if independent_ready and healthy and error is None:
            if method == "getBalance":
                expected = ("observed", truth[lookup] if lookup in truth else 0)
            elif lookup in truth:
                expected = ("observed", str(truth[lookup]).encode())
            else:
                expected = ("absent", None)
        assert result == expected
        checks += 1
        withheld += result[0] == "unknown"
        false_count += view == wanted_view and not ready and len(partition_rows) == len(expected_rows)
        known_zeros += lookup == 0 and result == ("observed", 0)
        empty_partition_absences += part == 3 and result == ("absent", None)
    return dict(conditions=checks, unknown=withheld, count_only_false_certifications=false_count,
                supported_existing_zero=known_zeros, covered_empty_partition_absences=empty_partition_absences)


if __name__ == "__main__":
    src, pin = sys.argv[1:]
    data = Path(src).read_bytes()
    assert sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest() == pin
    print(json.dumps(verify(runpy.run_path(src)), sort_keys=True))
