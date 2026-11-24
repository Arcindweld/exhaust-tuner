"""Compare the page's presets with presets_verified.json (read-only; runs in a second).

    python3 -I validation/preset-data/check_presets.py

Reads tools/validation/presets/worklist.json (the export of every preset line) and
validation/preset-data/presets_verified.json; writes validation/preset-data/preset_check.csv,
one row per preset matched by an engine record, with the differences found.
"""
import csv, json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
W = json.load(open(os.path.join(ROOT, "tools/validation/presets/worklist.json")))["items"]
V = json.load(open(os.path.join(HERE, "presets_verified.json")))
# class idle defaults (web/index.html, VTYP and its Object.assign extension)
VTYP_IDLE = {"m60": 800, "mmod": 650, "jdm": 800, "euro": 800, "bike": 1200, "mx": 1800, "bikec": 1000, "swap": 700,
             "truck": 650, "hot": 800, "kor": 800, "bike2t": 1200, "daily": 700, "diesel": 700, "power": 1400}

def val(x):
    return x.get("v") if isinstance(x, dict) else None

rows = []
for e in V["engines"]:
    rx = re.compile(e["match"])
    g = e.get("geometry") or {}
    b, s = val(g.get("bore_mm")), val(g.get("stroke_mm"))
    ncyl = (e.get("layout") or {}).get("cyl")
    fo = val(e.get("firing_order")) if e.get("firing_order") else None
    fo_tag = e["firing_order"]["tag"] if e.get("firing_order") else None
    rev = val(e.get("rev_limit_rpm")) if e.get("rev_limit_rpm") else None
    idle = val(e.get("idle_rpm")) if e.get("idle_rpm") else None
    for p in W:
        if not rx.search(p["name"]):
            continue
        flags = []
        pfo = p.get("engName", "").split("·")[-1].strip()
        if fo and fo_tag == "verified" and pfo and pfo != fo and re.fullmatch(r"[\d-]+", pfo):
            flags.append("firing order %s (key %s), source %s" % (pfo, p["eng"], fo))
        if b and s:
            n = p.get("cyl") or ncyl
            geo = math.pi / 4 * (b / 10) ** 2 * (s / 10) * n
            if p.get("cc") and abs(p["cc"] - geo) / geo > 0.01:
                flags.append("cc %s vs %.0f from the sourced bore x stroke" % (p["cc"], geo))
            if p.get("bore") and abs(p["bore"] - b) > 0.1:
                flags.append("bore %s vs %s" % (p["bore"], b))
            if p.get("stroke") and abs(p["stroke"] - s) > 0.1:
                flags.append("stroke %s vs %s" % (p["stroke"], s))
            if not p.get("bore"):
                flags.append("no bore/stroke in preset; source gives %s x %s" % (b, s))
        if isinstance(rev, (int, float)):
            if p.get("red") is None:
                flags.append("red null; source rev limit %s" % rev)
            elif abs(p["red"] - rev) >= 50:
                flags.append("red %s vs source %s" % (p["red"], rev))
        if idle:
            # (corrections 2026-11-23) presets now carry their own warm idle (key idle); flagged only while missing or different
            iv = idle if isinstance(idle, (int, float)) else None
            if isinstance(idle, str):
                m = re.findall(r"\d+", idle.replace(",", ""))
                iv = (int(m[0]) + int(m[1])) / 2 if re.fullmatch(r"\d+-\d+", idle.strip()) else int(m[0]) if m else None
            elif isinstance(idle, dict):
                first = list(idle.values())[0]
                iv = int(re.findall(r"\d+", first)[0])
            if not p.get("idle"):
                flags.append("idle comes from class default %s; source %s" % (VTYP_IDLE.get(p.get("g"), "?"), idle))
            elif iv and abs(p["idle"] - iv) >= 25:
                flags.append("idle %s vs source %s" % (p["idle"], idle))
        rows.append({"record": e["id"], "arr": p["arr"], "preset": p["name"], "eng": p.get("eng"), "cc": p.get("cc"),
                     "bore": p.get("bore"), "stroke": p.get("stroke"), "red": p.get("red"), "flags": "; ".join(flags)})

out = os.path.join(HERE, "preset_check.csv")
with open(out, "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader(); w.writerows(rows)
n_pre = len({(r["arr"], r["preset"]) for r in rows})
print("%d preset lines matched by %d records; %d with a flag -> %s" % (n_pre, len(V["engines"]), sum(1 for r in rows if r["flags"]), out))
