"""Reproduce the game deck and CHSH statistics from saved blueqat histograms."""
import json
import math
import itertools
import re
from datetime import datetime
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
QPU = "qpu:jp:3:673b1ad43c"
BASE = "https://mcp.blueqat.app/runs/"

if not __debug__:
    raise SystemExit("Run without -O so verification assertions are enabled.")

def read_js(filename, variable):
    """The exported data files are JSON assignments. Never execute JavaScript."""
    text = (ROOT / "docs" / filename).read_text(encoding="utf-8")
    prefix, sep, payload = text.partition("window." + variable + " = ")
    assert sep and all(s.startswith("//") for s in prefix.splitlines())
    assert payload.strip().endswith(";")
    return json.loads(payload.strip()[:-1])

def validate(run_id, url, when, request, counts, shots, width, hardware):
    prefix = "hw" if hardware else "sim"
    assert re.fullmatch(prefix + r"_\d{8}_[0-9a-f]{16}", run_id)
    assert url == BASE + run_id
    assert datetime.fromisoformat(when).utcoffset() is not None
    assert request["n_qubits"] == width and request["shots"] == shots == 256
    assert all(len(k)==width and set(k)<={"0","1"} and
               type(v)==int and v>=0 for k,v in counts.items())
    assert sum(counts.values()) == shots
    print(url)

def verify_deck(d):
    assert d["backend"] == "hardware" and d["qpuId"] == QPU
    assert d["circuit"] == "bell2x2" and d["bitOrder"] == [0,1,2,3]
    validate(d["runId"], d["verifyUrl"], d["measuredAt"], d["request"],
             d["counts"], d["shots"], 4, True)
    assert [(g["gate"], g["qubits"]) for g in d["request"]["gates"]] == [
        ("h",[0]), ("cx",[0,1]), ("h",[2]), ("cx",[2,3])]
    matrix = [[0]*4 for _ in range(4)]
    for word, n in d["counts"].items():
        matrix[int(word[::2],2)][int(word[1::2],2)] += n
    totals = [sum(row) for row in matrix[:3]]
    unknown = sum(row[3] for row in matrix[:3])
    matches = sum(matrix[i][i] for i in range(3))
    compared = sum(totals) - unknown
    assert totals == [55,54,69] and sum(matrix[3]) == 78
    assert (unknown,matches,compared)==(18,112,160)
    print("CPU x hint",matrix)
    print("Playable",sum(totals),"no hint",unknown,"matched",matches,"/",compared,
          "({:.1%})".format(matches/compared))

def simulate(request):
    n = request["n_qubits"]
    psi = [1.0] + [0.0] * (2**n - 1)
    for gate in request["gates"]:
        q = gate["qubits"]
        mask = 1 << q[-1]
        name = gate["gate"]
        for i in range(len(psi)):
            if i & mask:
                continue
            j = i | mask
            a, b = psi[i], psi[j]
            if name == "cx":
                if i & (1 << q[0]):
                    psi[i], psi[j] = b, a
            elif name == "h":
                psi[i], psi[j] = (a+b)/math.sqrt(2), (a-b)/math.sqrt(2)
            elif name == "ry":
                t = gate["params"][0]/2
                c, s = math.cos(t), math.sin(t)
                psi[i], psi[j] = c*a-s*b, s*a+c*b
            else:
                raise ValueError(name)
    assert abs(sum(x*x for x in psi) - 1) < 1e-10
    return {format(i, "0%db" % n)[::-1]: v*v for i,v in enumerate(psi)}

def marginal(hist, off):
    out = [0]*4
    for word, weight in hist.items():
        out[int(word[off:off+2],2)] += weight
    return out

def E(row):
    a,b,c,d = row
    return (a+d-b-c)/sum(row)

def report(name, blocks):
    rows, exact = [], []
    real = name == "Phi+"
    for run, offsets in blocks:
        assert run["bit_order"] == "bitstring[0] is qubit 0" + (" (c[0])" if real else "")
        assert run["backend"] == ("hardware" if real else "simulator")
        if real:
            assert run["qpu_id"] == QPU
            k = len(rows)
            gates = run["request"]["gates"]
            assert [(g["gate"], g["qubits"]) for g in gates] == [
                ("h",[0]), ("cx",[0,1]), ("ry",[0]), ("ry",[1])]
            assert gates[2]["params"] == [0 if k<2 else -math.pi/2]
            assert gates[3]["params"] == [math.pi/4 if k%2 else -math.pi/4]
        counts = run["counts"]
        validate(run["run_id"],run["verify_url"],run["executed_at"],run["request"],
                 counts,run["shots"],2 if real else 6,real)
        theory = simulate(run["request"])
        for off in offsets:
            rows.append(marginal(counts,off))
            exact.append(E(marginal(theory,off)))
    v = 1 if name=="Phi+" else 0
    expected = [x/math.sqrt(2) for x in (1,1,v,-v)]
    assert all(abs(x-y)<1e-9 for x,y in zip(exact,expected))
    print("theory",exact)
    for i,row in enumerate(rows):
        print(format(i,"02b"),row,"E =",E(row))
    S = sum(E(row)*(1 if j<3 else -1) for j,row in enumerate(rows))
    se = math.sqrt(sum((1-E(row)**2)/sum(row) for row in rows))
    wins = sum(r[0]+r[3] if j<3 else r[1]+r[2] for j,r in enumerate(rows))
    total = sum(map(sum,rows))
    assert math.isclose(wins/total,.5+S/8)
    A = [(a+b)/sum(row) for row in rows for a,b,c,d in [row]]
    B = [(a+c)/sum(row) for row in rows for a,b,c,d in [row]]
    delta = max(map(abs,[A[0]-A[1],A[2]-A[3],B[0]-B[2],B[1]-B[3]]))
    print(name,wins,total,wins/total,"S",S,"SE",se,"95% normal interval",S-1.96*se,S+1.96*se,"max gap",delta)
    return wins,S,se

path = Path(sys.argv[1]) if len(sys.argv)>1 else ROOT / "CHSH.json"
deck = read_js("measurements.js", "measurements")
verify_deck(deck)
runs = json.loads(path.read_text(encoding="utf-8"))
assert runs == read_js("bell-data.js", "BellRuns"), "CHSH records differ from game data"
assert len(runs)==6 and len({deck["runId"]} | {r["run_id"] for r in runs})==7
classical = [sum((b[x]^b[2+y])==x*y for x,y in itertools.product(range(2),repeat=2))
             for b in itertools.product(range(2),repeat=4)]
assert max(classical)==3 and classical.count(3)==8
print("16 deterministic strategies:",classical)
bell = report("Phi+", [(r,[0]) for r in runs[:4]])
mix = report("dephased", [(r,[0,3]) for r in runs[4:]])
assert bell[:2]==(816,2.375) and round(bell[2],3)==0.100
assert mix[:2]==(699,1.4609375)
print("OK: 5 hardware runs and 2 simulator comparisons")
