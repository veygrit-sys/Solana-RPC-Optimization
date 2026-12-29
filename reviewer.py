#!/usr/bin/env python3
"""Local reviewer entry point. No network installs, real RPC, signing or deployments."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
SCALE = ROOT / "research/verification/20261229-scale-sdk-native"
CANDIDATE = ROOT / "research/verification/20261229-unique-adaptive-followup"
QUICK = ["lab.py", "research/paired-projection-20261228/model.py",
         "research/paired-projection-20261228/batch_plan.py"]
PROOFS = ["formal/Model.lean", "formal/Smoke.lean",
          "research/reviews/SO001/Frontier.lean", "research/reviews/SO007/Slot.lean",
          "research/verification/20261229-scale-sdk-native/Window.lean"]

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("mode", choices=["quick", "demo", "sdk", "lean", "bench", "scale", "all"], nargs="?", default="quick")
    p.add_argument("--lean", default="lean", help="Path to installed Lean 4.30.0 compiler")
    p.add_argument("--out", type=Path, help="New (nonexistent) result directory; default creates temporary directory")
    args = p.parse_args()
    if args.out:
        out = args.out.resolve()
        if out == ROOT or ROOT in out.parents:
            p.error("--out must be outside the checkout")
        out.mkdir(parents=True, exist_ok=False)
    else:
        out = Path(tempfile.mkdtemp(prefix="solana-review-results-"))
    receipts = []
    print(f"Fresh results: {out}", flush=True)

    def run(name, cmd, cwd=ROOT):
        print(f"RUN {name}", flush=True)
        with (out / f"{name}.stdout").open("w", encoding="utf-8") as stdout, (out / f"{name}.stderr").open("w", encoding="utf-8") as stderr:
            result = subprocess.run([str(c) for c in cmd], cwd=cwd, stdout=stdout, stderr=stderr, check=False)
        log = (out / f"{name}.stdout").read_text(encoding="utf-8")
        receipts.append({"step": name, "exit": result.returncode})
        if result.returncode:
            raise RuntimeError(f"{name} failed, inspect {out}")
        return log

    def check(condition, message):
        if not condition:
            raise RuntimeError(message)

    def quick():
        outputs = [json.loads(run(f"quick-{i}", [sys.executable, "-B", ROOT / path])) for i, path in enumerate(QUICK, 1)]
        a,b,c=outputs
        check(a["cases"] == c["exhaustive_sequences"] == 5461 and b["comparisons"] == 28640
              and all(x["mismatches"] == 0 for x in outputs) and c["rejected_wrong_replies"] == 10,
              "unexpected basic result")
        print("PASS quick: 5461 overlapping sequences; 28640 comparisons; 10 bad replies rejected", flush=True)

    def node_checks(mode):
        node=shutil.which("node")
        if not node:
            raise RuntimeError("Node 24.x required")
        check(run("node-version", [node,"--version"]).strip().startswith("v24."), "Use Node 24.x")
        check((SCALE / "node_modules/@solana/kit/package.json").is_file(), "Install pinned Kit in scale directory first; see Resume.md")
        kit=json.loads((SCALE / "node_modules/@solana/kit/package.json").read_text(encoding="utf-8"))
        check(kit["version"] == "8.7.0", "Kit version must be 8.7.0")
        # Use a scratch child of the stable SDK so Node can resolve its pinned dependencies.
        # No official or historical result files are changed; raw candidate writes stay in scratch.
        with tempfile.TemporaryDirectory(prefix=".reviewer-", dir=SCALE) as tmp:
            work=Path(tmp)
            def copy(src, names):
                for name in names: shutil.copy2(src/name,work/name)
            copy(SCALE, ["index.mjs","sdk.test.mjs","history.mjs","history.test.mjs"])
            if mode in ("demo","sdk","all"):
                copy(ROOT/"reviewer",["sdk-demo.mjs"])
                result=json.loads(run("sdk-demo",[node,work/"sdk-demo.mjs"],work))
                check(result["status"]=="PASS" and result["fullOutputEqual"],"demo failed")
                print("PASS demo: actual Kit synthetic loopback; 3 -> 2 requested keys",flush=True)
            if mode=="demo": return
            if mode in ("sdk","all"):
                def tests(name, expected, names):
                    log=run(name,[node,"--test","--test-reporter=tap",*names],work)
                    check(re.search(r"(?m)^# tests "+str(expected)+r"\s*$",log) and
                          re.search(r"(?m)^# pass "+str(expected)+r"\s*$",log) and
                          re.search(r"(?m)^# fail 0\s*$",log), "unexpected test totals")
                    print(f"PASS {name}: {expected}/{expected}",flush=True)
                tests("stable-sdk",45,["sdk.test.mjs","history.test.mjs"])
                copy(CANDIDATE,["index.mjs","baseline.mjs","planner.test.mjs"])
                tests("candidate-regression",48,["sdk.test.mjs","history.test.mjs","planner.test.mjs"])
            if mode in ("bench","all"):
                copy(CANDIDATE,["index.mjs","baseline.mjs","paired-bench.mjs"])
                result=json.loads(run("candidate-bench",[node,work/"paired-bench.mjs"],work))
                check(len(result["summary"])==3, "benchmark output incomplete")
                shutil.copy2(work/"paired-raw.jsonl",out/"paired-raw.jsonl")
                for row in result["summary"]:
                    pr=row["paired"]["new-auto"]
                    print(row["case"],json.dumps(pr),flush=True)
                print("PASS benchmark execution; inspect performance gates separately",flush=True)
            if mode=="scale":
                copy(SCALE,["index.mjs","scale-bench.mjs"])
                result=json.loads(run("scale-bench",[node,work/"scale-bench.mjs"],work))
                check(len(result["summary"])==5,"scale benchmark output incomplete")
                print("PASS scale benchmark execution; inspect performance gates separately",flush=True)

    def lean():
        tool=shutil.which(args.lean)
        if not tool: raise RuntimeError("Lean 4.30.0 missing; install toolchain separately")
        version=run("lean-version",[tool,"--version"])
        check("version 4.30.0" in version,"Lean toolchain mismatch")
        for i, path in enumerate(PROOFS,1):
            log=run(f"lean-{i}",[tool,ROOT/path])
            diagnostic = log + (out / f"lean-{i}.stderr").read_text(encoding="utf-8")
            check("sorryAx" not in diagnostic and "declaration uses 'sorry'" not in diagnostic, f"unfinished proof in {path}")
        print("PASS Lean: 5 files; model proofs only, not JS refinement",flush=True)

    status="FAIL"
    try:
        if args.mode in ("quick","all"): quick()
        if args.mode in ("demo","sdk","bench","scale","all"): node_checks(args.mode)
        if args.mode in ("lean","all"): lean()
        status="PASS"
    except (OSError, RuntimeError, ValueError, KeyError) as exc:
        print(f"FAIL: {exc}",file=sys.stderr)
    finally:
        (out/"receipt.json").write_text(json.dumps({"mode":args.mode,"execution":status,"steps":receipts,
            "scope":"synthetic local reproduction; PASS means execution only, not production or performance gates"},indent=2)+"\n",encoding="utf-8")
    print(f"{status}: {out}",flush=True)
    return 0 if status=="PASS" else 1

if __name__=="__main__":
    sys.exit(main())
