#!/usr/bin/env python3
"""Summarise the RDW pull into one row per vehicle variant and compute the class statistics.

Inputs : rdw_stationary_raw.csv, rdw_classic_v8.csv (this folder), ../manual_levels.csv (non-RDW sources)
Outputs: ../stationary_levels.csv  (vehicle table, RDW rows + manual rows)
         summary_output.txt         (class medians/spreads, stationary vs pass-by regression)
A variant = query x approval route x net power (kW); kept when it covers >= 3 registrations.
Statistic per variant: count-weighted median of the stationary level, modal test rpm, median pass-by.
Run: python3 -I summarise.py
"""
import csv, os, re, statistics as st
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..")
SRC = ("RDW open data, Gekentekende_voertuigen (m9d7-ebf2) joined with Gekentekende_voertuigen_brandstof (8ys7-d773), "
       "fields geluidsniveau_stationair / toerental_geluidsniveau / geluidsniveau_rijdend, read 2026-11-24, https://opendata.rdw.nl/resource/8ys7-d773.json")


def wmedian(pairs):
    pairs = sorted(pairs)
    tot = sum(n for _, n in pairs)
    acc = 0
    for v, n in pairs:
        acc += n
        if acc >= tot / 2:
            return v
    return None


def wpct(pairs, p):
    pairs = sorted(pairs)
    tot = sum(n for _, n in pairs)
    acc = 0
    for v, n in pairs:
        acc += n
        if acc >= tot * p:
            return v
    return pairs[-1][0]


def engine_meta(label):
    m = re.search(r"(\d+)\s*cc", label)
    moto = any(k in label for k in ["Harley", "R 1250", "S 1000", "MT-0", "YZF", "RS 660", "Z900", "Ninja", "CBR", "CB500",
                                     "Panigale", "Monster", "Street Triple", "KTM", "CBX", "K 1600"])
    if m and moto:
        disp = int(m.group(1)) / 1000.0
    else:
        m2 = re.search(r"(\d\.\d)", label)
        disp = float(m2.group(1)) if m2 else None
    cyl = None
    for pat, c in [(r"V8|V-8", 8), (r"V10", 10), (r"I6|F6|V6|Big Twin|six", 6), (r"I4|flat-4|four", 4)]:
        if re.search(pat, label):
            cyl = c
            break
    if cyl is None and not moto:
        cyl = 4  # remaining car labels are small 3-4 cylinder petrol cars (Golf, Polo, Clio, Yaris, MX-5, Fiesta/Focus ST, Civic, i30 N)
    if moto:
        if "I6" in label: cyl = 6
        elif "I4" in label or "four" in label.lower(): cyl = 4
        elif "triple" in label: cyl = 3
        elif "single" in label: cyl = 1
        else: cyl = 2
    cls = "motorcycle" if moto else ("car V8" if cyl == 8 else "car V10" if cyl == 10 else "car six" if cyl == 6 else "car four" if cyl == 4 else "car other")
    return disp, cyl, cls


rows = list(csv.DictReader(open(os.path.join(HERE, "rdw_stationary_raw.csv"))))
groups = defaultdict(list)
for r in rows:
    if not r["stationary_dBA"] or r["fuel"] not in ("Benzine", "Diesel"):
        continue  # a converted car has a second fuel row (LPG/CNG/E85) with the same values: count it once
    route = "EU type approval" if r["approval"].startswith("EU") else "individual approval (import)"
    groups[(r["query"], route, r["net_kW"], r["fuel"])].append(r)

out = []
for (q, route, kw, fuel), rs in groups.items():
    n = sum(int(r["count"]) for r in rs)
    if n < 3:
        continue
    lv = [(int(r["stationary_dBA"]), int(r["count"])) for r in rs]
    rpm = defaultdict(int)
    for r in rs:
        rpm[r["test_rpm"]] += int(r["count"])
    pb = [(int(r["passby_dBA"]), int(r["count"])) for r in rs if r["passby_dBA"]]
    yrs = [y for r in rs for y in r["first_reg_years"].split("-") if y and y not in ("0", "9999")] or ["?"]
    disp, cyl, cls = engine_meta(q)
    out.append({
        "vehicle": q.split(" (")[0] if not q.startswith("Classic") else q,
        "variant": "%s kW; %s; first registered %s-%s" % (kw.split(".")[0], "petrol" if fuel == "Benzine" else "DIESEL", min(yrs), max(yrs)),
        "class": cls if fuel == "Benzine" else cls + " diesel", "engine": q, "displacement_L": disp, "cylinders": cyl,
        "exhaust_state": "stock as type-approved (loudest mode if valved)" if route.startswith("EU") else "as presented at Dutch individual approval (import; normally stock or EU-adapted)",
        "load": "no load (stationary, neutral)",
        "test_rpm": max(rpm, key=rpm.get), "level_dBA": wmedian(lv), "level_min": min(v for v, _ in lv), "level_max": max(v for v, _ in lv),
        "n_registrations": n, "passby_dBA": wmedian(pb) if pb else "",
        "method": "UN R51 / 70/157/EEC stationary: 0.5 m, 45 deg, outlet height, test rpm as listed, A-weighted fast max (regulation)",
        "source": SRC, "quality": "A" if route.startswith("EU") else "B",
    })

# classic US V8s: bin by decade of first registration
cl = list(csv.DictReader(open(os.path.join(HERE, "rdw_classic_v8.csv"))))
for lo, hi in [(1964, 1969), (1970, 1974), (1975, 1979)]:
    sel = [r for r in cl if lo <= int(r["first_reg_year"]) <= hi and r["stationary_dBA"]]
    if not sel:
        continue
    lv = [(int(r["stationary_dBA"]), 1) for r in sel]
    rp = [int(r["test_rpm"]) for r in sel if r["test_rpm"]]
    pb = [(int(r["passby_dBA"]), 1) for r in sel if r["passby_dBA"]]
    out.append({"vehicle": "Classic US V8 cars (Ford/GM/Chrysler/AMC) %d-%d" % (lo, hi),
                "variant": "%d registrations with a value; median of individual readings; p10-p90 %s-%s" % (len(sel), wpct(lv, .1), wpct(lv, .9)),
                "class": "car V8 classic", "engine": "4.2-7.5 L carburetted V8", "displacement_L": "4.2-7.5", "cylinders": 8,
                "exhaust_state": "as presented at Dutch import approval (age-original or replacement; not stated)",
                "load": "no load (stationary, neutral)", "test_rpm": "median %d (range %d-%d)" % (st.median(rp), min(rp), max(rp)),
                "level_dBA": wmedian(lv), "level_min": min(v for v, _ in lv), "level_max": max(v for v, _ in lv), "n_registrations": len(sel),
                "passby_dBA": wmedian(pb) if pb else "", "method": "as above", "source": SRC, "quality": "B"})

out.sort(key=lambda r: (r["class"], r["vehicle"], str(r["variant"])))
manual_path = os.path.join(OUT, "manual_levels.csv")
manual = list(csv.DictReader(open(manual_path))) if os.path.exists(manual_path) else []
fields = ["vehicle", "variant", "class", "engine", "displacement_L", "cylinders", "exhaust_state", "load", "test_rpm",
          "level_dBA", "level_min", "level_max", "n_registrations", "passby_dBA", "method", "source", "quality"]
with open(os.path.join(OUT, "stationary_levels.csv"), "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=fields, extrasaction="ignore")
    w.writeheader()
    w.writerows(out)
    for m in manual:
        w.writerow({k: m.get(k, "") for k in fields})

# ---------- statistics ----------
lines = []
P = lines.append
P("RDW variants kept: %d (plus %d manual rows)" % (len(out), len(manual)))


def stats(name, sel):
    if not sel:
        P("%-58s none" % name); return
    lv = [(int(r["level_dBA"]), int(r["n_registrations"])) for r in sel]
    P("%-58s variants %3d  regs %5d  median %d  p10 %d  p90 %d  min %d  max %d" % (
        name, len(sel), sum(n for _, n in lv), wmedian(lv), wpct(lv, .1), wpct(lv, .9), min(v for v, _ in lv), max(v for v, _ in lv)))


v8 = [r for r in out if r["class"] == "car V8"]
P("\n-- class statistics (registration-weighted, variants with >= 3 registrations) --")
stats("All car V8 (modern queries)", v8)
stats("Car V8, EU type approval", [r for r in v8 if r["quality"] == "A"])
stats("Car V8, individual (import) approval", [r for r in v8 if r["quality"] == "B"])
na_us = [r for r in v8 if any(k in r["engine"] for k in ["Mustang GT 5.0", "Camaro 6.2", "Corvette 6.2", "Corvette 5.7", "Silverado", "Tahoe",
                                                         "Suburban", "Escalade", "Challenger 5.7", "Challenger 6.4", "Charger 5.7", "Ram 1500",
                                                         "RAM 1500", "F-150", "Firebird", "Impala", "300C", "Grand Cherokee 5.7", "Camaro 5.7", "Mustang 4.6"])]
stats("US pushrod/modular NA V8 4.6-6.4 L (all routes)", na_us)
stats("Car six", [r for r in out if r["class"] == "car six"])
stats("Car four", [r for r in out if r["class"] == "car four"])
stats("Motorcycle", [r for r in out if r["class"] == "motorcycle"])
stats("Classic US V8 1964-79 (bins)", [r for r in out if r["class"] == "car V8 classic"])
cl_all = [(int(r["stationary_dBA"]), 1) for r in cl if r["stationary_dBA"]]
P("Classic US V8 1964-79 individual readings: n %d median %d p10 %d p90 %d" % (len(cl_all), wmedian(cl_all), wpct(cl_all, .1), wpct(cl_all, .9)))

def unw(name, sel):
    v = sorted(int(r["level_dBA"]) for r in sel)
    if v:
        P("%-58s variants %3d  UNWEIGHTED median %d  p10 %d  p90 %d" % (name, len(v), st.median(v), v[len(v) // 10], v[9 * len(v) // 10]))


unw("All car V8 (one vote per variant)", v8)
unw("US NA V8 4.6-6.4 L (one vote per variant)", na_us)
stats("Car V8 tested at 3,500-4,000 rpm", [r for r in v8 if str(r["test_rpm"]).isdigit() and 3500 <= int(r["test_rpm"]) <= 4000])
pbv8 = [(int(r["passby_dBA"]), int(r["n_registrations"])) for r in v8 if r["passby_dBA"]]
P("Car V8 pass-by (RDW geluidsniveau_rijdend): median %d p10 %d p90 %d (variants %d)" % (wmedian(pbv8), wpct(pbv8, .1), wpct(pbv8, .9), len(pbv8)))
pbm = [(int(r["passby_dBA"]), int(r["n_registrations"])) for r in out if r["class"] == "motorcycle" and r["passby_dBA"]]
P("Motorcycle pass-by: median %d p10 %d p90 %d" % (wmedian(pbm), wpct(pbm, .1), wpct(pbm, .9)))
pb4 = [(int(r["passby_dBA"]), int(r["n_registrations"])) for r in out if r["class"] == "car four" and r["passby_dBA"]]
P("Car four pass-by: median %d p10 %d p90 %d" % (wmedian(pb4), wpct(pb4, .1), wpct(pb4, .9)))

P("\n-- target class: NA 5.7-6.2 L V8, dual system, catalysts, ~3750 rpm --")
tgt = [r for r in na_us if r["displacement_L"] and 5.6 <= float(r["displacement_L"]) <= 6.3]
stats("NA 5.7-6.2 L US V8 (all routes)", tgt)
for r in sorted(tgt, key=lambda r: -int(r["n_registrations"]))[:14]:
    P("   %-45s %-40s %s dB(A) @ %s rpm  n=%s" % (r["vehicle"][:45], r["variant"][:40], r["level_dBA"], r["test_rpm"], r["n_registrations"]))

# stationary vs pass-by regression, per variant (weights ignored; one point per variant)
P("\n-- stationary vs pass-by (same variant, RDW values) --")
for name, sel in [("cars (all)", [r for r in out if r["class"].startswith("car") and r["passby_dBA"]]),
                  ("motorcycles", [r for r in out if r["class"] == "motorcycle" and r["passby_dBA"]])]:
    xs = [float(r["passby_dBA"]) for r in sel]
    ys = [float(r["level_dBA"]) for r in sel]
    if len(xs) < 5:
        P(name + ": too few"); continue
    mx, my = st.mean(xs), st.mean(ys)
    sxx = sum((x - mx) ** 2 for x in xs); sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    syy = sum((y - my) ** 2 for y in ys)
    b = sxy / sxx; a = my - b * mx; r2 = sxy ** 2 / (sxx * syy)
    d = [y - x for x, y in zip(xs, ys)]
    P("%s: n=%d  stationary = %.2f + %.2f x passby  r2=%.2f ; stationary - passby: median %.1f, p10 %.1f, p90 %.1f dB" % (
        name, len(xs), a, b, r2, st.median(d), sorted(d)[len(d) // 10], sorted(d)[9 * len(d) // 10]))

open(os.path.join(HERE, "summary_output.txt"), "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
