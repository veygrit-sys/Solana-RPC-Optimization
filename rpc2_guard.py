"""RPC2 migration model: synthetic, trusted coverage metadata only; no RPC."""
from dataclasses import dataclass
from itertools import product
import json
import platform

@dataclass(frozen=True)
class Reply:
    view: str
    healthy: bool
    covered: bool  # independently established complete coverage for this key/view
    method: str
    payload: object
    error: int | None = None

def classify(reply: Reply, expected_view: str):
    """Return (status, value). Never translate an ambiguous result into zero."""
    if reply.error is not None or not reply.healthy or reply.view != expected_view:
        return ("unknown", None)
    if reply.method == "getAccountInfo":
        if type(reply.payload) is bytes:
            return ("observed", reply.payload)
        if reply.payload is None and reply.covered:
            return ("absent", None)
    elif reply.method == "getBalance":
        if type(reply.payload) is int and 0 <= reply.payload < 2**64:
            if reply.payload > 0 or reply.covered:
                return ("observed", reply.payload)
    return ("unknown", None)

def fixture(method, exists, covered, healthy, correct_view, error):
    # An excluded existing record and a genuinely absent record look alike.
    if method == "getAccountInfo":
        value = b"account" if exists and covered else None
    else:
        value = 17 if exists and covered else 0
    return Reply("v1" if correct_view else "v0", healthy, covered, method, value, error)

def verify():
    total = unsafe_naive = unknown = 0
    for method, exists, covered, healthy, correct_view, error in product(
        ("getAccountInfo", "getBalance"), (False, True), (False, True),
        (False, True), (False, True), (None, -32601, -32005)
    ):
        reply = fixture(method, exists, covered, healthy, correct_view, error)
        status, value = classify(reply, "v1")
        # Independent oracle: only a healthy matching complete read can establish
        # this fixture's absence/zero; all other fixture values are unusable.
        usable = covered and healthy and correct_view and error is None
        expected = ("unknown", None)
        if usable:
            if method == "getAccountInfo":
                expected = ("observed", b"account") if exists else ("absent", None)
            else:
                expected = ("observed", 17 if exists else 0)
        assert (status, value) == expected
        total += 1
        unknown += status == "unknown"
        unsafe_naive += exists and not covered and healthy and correct_view and error is None
    # A zero balance is not evidence of account absence; a real zero is legitimate.
    assert classify(Reply("v1", True, True, "getBalance", 0), "v1") == ("observed", 0)
    assert classify(Reply("v1", True, False, "getBalance", 0), "v1") == ("unknown", None)
    # Positive observations under a partial index are not authenticated by this guard.
    assert classify(Reply("v1", True, False, "getBalance", 17), "v1") == ("observed", 17)
    assert classify(Reply("v1", True, False, "getAccountInfo", b"x"), "v1") == ("observed", b"x")
    malformed = [("getBalance", True), ("getBalance", -1), ("getBalance", 2**64),
                 ("getBalance", "0"), ("getAccountInfo", {}), ("unknown", 0)]
    for method, value in malformed:
        assert classify(Reply("v1", True, True, method, value), "v1") == ("unknown", None)
    return dict(scope="synthetic trusted metadata; no official client or live RPC",
                fixture_cases=total, unknown=unknown, naive_false_missing_examples=unsafe_naive,
                boundary_cases=10, mismatches=0, python=platform.python_version())

if __name__ == "__main__":
    print(json.dumps(verify(), sort_keys=True))
