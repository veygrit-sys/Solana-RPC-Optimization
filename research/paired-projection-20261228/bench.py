"""Compare equal output and trust boundaries, local synthetic benchmark only."""
import hashlib
import json
import math
import os
import platform
import resource
import statistics
import subprocess
import sys
import time
from model import fixture, intrinsic, project, reference, verify
from projection import direct, bounded, adaptive

def worker(kind, mode):
    rows=fixture(kind)
    fn={"direct":direct,"bounded":bounded,"adaptive":adaptive}[mode]
    expected=[reference(k,c) for k,c in rows]
    assert fn(rows,intrinsic,project)==expected
    def counted(key):
        nonlocal calls
        calls+=1
        return intrinsic(key)
    calls=0
    assert fn(rows,counted,project)==expected
    for _ in range(3):
        fn(rows,intrinsic,project)
    times=[]
    for _ in range(21):
        t=time.perf_counter_ns()
        actual=fn(rows,intrinsic,project)
        times.append(time.perf_counter_ns()-t)
        assert actual==expected
    return dict(times_ns=times,peak_rss_kib=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
                rows=len(rows),evaluations=calls,digest=hashlib.sha256(repr(expected).encode()).hexdigest())

def main():
    report={"verification":verify(),"environment":{"python":platform.python_version(),"system":platform.platform(),
            "machine":platform.machine(),"cpu":platform.processor(),"cpus":len(os.sched_getaffinity(0))},
            "capacity":64,"block_size":128,"adaptive_rule":"distinct * 2 <= block length","repeats":3,"samples_each":21,"cohorts":{}}
    for kind in ("unique","skew","early-only"):
        data={"direct":[],"bounded":[],"adaptive":[]}
        for rep in range(3):
            for mode in (("direct","bounded","adaptive"),("adaptive","direct","bounded"),("bounded","adaptive","direct"))[rep]:
                res=json.loads(subprocess.check_output([sys.executable,"-B",__file__,kind,mode]))
                data[mode].append(res)
        assert len({x["digest"] for xs in data.values() for x in xs})==1
        out={}
        for mode,samples in data.items():
            ts=sorted(t for x in samples for t in x["times_ns"])
            out[mode]={"median_ns":statistics.median(ts),"p95_ns":ts[math.ceil(.95*len(ts))-1],
                       "peak_rss_kib":max(x["peak_rss_kib"] for x in samples),
                       "rows":samples[0]["rows"],"evaluations":samples[0]["evaluations"],
                       "output_digest":samples[0]["digest"],"samples":len(ts)}
        out["median_speedup"]={mode:round(out["direct"]["median_ns"]/out[mode]["median_ns"],3) for mode in ("bounded","adaptive")}
        report["cohorts"][kind]=out
    print(json.dumps(report,indent=2,sort_keys=True))

if __name__=="__main__":
    if len(sys.argv)==3: print(json.dumps(worker(*sys.argv[1:])))
    else: main()
