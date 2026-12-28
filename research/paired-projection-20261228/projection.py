"""Batch-local reuse of immutable intrinsic facts. No network or dependencies."""
from collections import OrderedDict

def direct(rows, evaluate, project):
    return [project(evaluate(key), context) for key, context in rows]

def bounded(rows, evaluate, project, capacity=64):
    if type(capacity) is not int or capacity < 0:
        raise ValueError("capacity must be nonnegative integer")
    if not capacity:
        return direct(rows, evaluate, project)
    cache = OrderedDict()
    out = []
    for key, context in rows:
        if key in cache:
            fact = cache[key]
        else:
            fact = evaluate(key)
            if len(cache) == capacity:
                cache.popitem(last=False)
            cache[key] = fact
        out.append(project(fact, context))
    return out

def adaptive(rows, evaluate, project, block_size=128, capacity=64):
    """Offline sequence of immutable rows. Disable reuse in sparse local blocks."""
    if type(block_size) is not int or block_size <= 0:
        raise ValueError("positive integer block_size required")
    if type(capacity) is not int or capacity < 0:
        raise ValueError("nonnegative integer capacity required")
    out = []
    for start in range(0, len(rows), block_size):
        block = rows[start:start + block_size]
        distinct = len({key for key, _ in block})
        if capacity and distinct * 2 <= len(block):
            out.extend(bounded(block, evaluate, project, capacity))
        else:
            out.extend(direct(block, evaluate, project))
    return out
