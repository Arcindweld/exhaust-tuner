#!/usr/bin/env python3
"""Same model and net power, type-approved at two different stationary test speeds (RDW raw pull):
how much does the reading change with the test rpm? Output: rpm_pairs_output.txt. Run: python3 -I rpm_pairs.py"""
import csv, os, math
from collections import defaultdict
HERE = os.path.dirname(os.path.abspath(__file__))
g = defaultdict(lambda: defaultdict(list))
for r in csv.DictReader(open(os.path.join(HERE, "rdw_stationary_raw.csv"))):
    if r["fuel"] != "Benzine" or not r["stationary_dBA"] or not r["test_rpm"]:
        continue
    g[(r["query"], r["net_kW"])][int(r["test_rpm"])] += [int(r["stationary_dBA"])] * int(r["count"])
lines, slopes = [], []
for (q, kw), d in sorted(g.items()):
    ok = {rpm: v for rpm, v in d.items() if len(v) >= 5}
    if len(ok) < 2:
        continue
    rs = sorted(ok)
    lo, hi = rs[0], rs[-1]
    if hi / lo < 1.08:
        continue
    mlo = sorted(ok[lo])[len(ok[lo]) // 2]; mhi = sorted(ok[hi])[len(ok[hi]) // 2]
    k = (mhi - mlo) / math.log10(hi / lo)
    slopes.append(k)
    lines.append("%-48s %6s kW  %5d rpm: %3d dB(A) (n%3d)  %5d rpm: %3d dB(A) (n%3d)  diff %+d  => %+.0f log10(rpm ratio)" % (
        q[:48], kw.split(".")[0], lo, mlo, len(ok[lo]), hi, mhi, len(ok[hi]), mhi - mlo, k))
ss = sorted(slopes)
lines.append("pairs %d; slope k in dB per decade of rpm: median %.0f, range %.0f to %.0f" % (len(ss), ss[len(ss) // 2], ss[0], ss[-1]) if ss else "no pairs")
lines.append("NOTE: the two readings can come from different approval versions (other software, silencer or rule), so this is an upper bound on the scatter, not a clean speed sweep.")
open(os.path.join(HERE, "rpm_pairs_output.txt"), "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
