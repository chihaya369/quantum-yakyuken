"""Offline reproduction from the three blueqat histograms. Python 3, no dependencies."""
import json
import math
import itertools
from pathlib import Path
import sys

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
    for run, offsets in blocks:
        print(run["verify_url"])
        assert run["bit_order"] == "bitstring[0] is qubit 0"
        assert run["backend"] == "simulator"
        counts = run["counts"]
        assert sum(counts.values()) == run["shots"] == 256
        assert all(len(k)==run["request"]["n_qubits"] and set(k)<={"0","1"} and
                   type(v)==int and v>=0 for k,v in counts.items())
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
    se = math.sqrt(sum((1-E(row)**2)/(sum(row)-1) for row in rows))
    wins = sum(r[0]+r[3] if j<3 else r[1]+r[2] for j,r in enumerate(rows))
    total = sum(map(sum,rows))
    assert math.isclose(wins/total,.5+S/8)
    A = [(a+b)/sum(row) for row in rows for a,b,c,d in [row]]
    B = [(a+c)/sum(row) for row in rows for a,b,c,d in [row]]
    delta = max(map(abs,[A[0]-A[1],A[2]-A[3],B[0]-B[2],B[1]-B[3]]))
    print(name,wins,total,wins/total,"S",S,"SE",se,"95% normal interval",S-1.96*se,S+1.96*se,"max gap",delta)
    return wins,S

path = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name("CHSH.json")
bell, mix0, mix1 = json.loads(path.read_text(encoding="utf-8"))
classical = [sum((b[x]^b[2+y])==x*y for x,y in itertools.product(range(2),repeat=2))
             for b in itertools.product(range(2),repeat=4)]
assert max(classical)==3 and classical.count(3)==8
print("16 deterministic strategies:",classical)
assert_bell = report("Phi+",[(bell,[0,2,4,6])])
assert_mix = report("dephased",[(mix0,[0,3]),(mix1,[0,3])])
assert assert_bell==(880,2.875) and assert_mix==(699,1.4609375)
