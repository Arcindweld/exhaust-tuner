#!/usr/bin/env python3
"""Classic US V8 cars (first registered 1964-1979) with a stationary-noise value in the Dutch RDW open data.

Most pre-1980 cars carry no value; the ones that do were (as far as can be told) measured at the
individual import inspection, on the car as presented. One row per registration (plate omitted).
Output: rdw_classic_v8.csv. Run: python3 -I rdw_classic.py
"""
import csv, json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = "https://opendata.rdw.nl/resource/"
MAKES = "('FORD','CHEVROLET','PONTIAC','DODGE','PLYMOUTH','BUICK','OLDSMOBILE','MERCURY','CADILLAC','AMC','CHRYSLER','LINCOLN')"


def get(res, params):
    args = ["curl", "-s", "-m", "60", "--get", BASE + res + ".json"]
    for k, v in params.items():
        args += ["--data-urlencode", "%s=%s" % (k, v)]
    out = subprocess.run(args, capture_output=True, text=True).stdout
    try:
        return json.loads(out)
    except Exception:
        return []


rows = []
for yr in range(1964, 1980):
    veh = get("m9d7-ebf2", {"$select": "kenteken,merk,handelsbenaming,cilinderinhoud,datum_eerste_toelating",
                            "$where": "voertuigsoort='Personenauto' AND aantal_cilinders='8' AND merk in%s AND "
                                      "datum_eerste_toelating>='%d0101' AND datum_eerste_toelating<'%d0101'" % (MAKES, yr, yr + 1),
                            "$limit": "1200"})
    if not isinstance(veh, list):
        continue
    info = {v["kenteken"]: v for v in veh}
    keys = list(info)
    for i in range(0, len(keys), 100):
        inl = ",".join("'%s'" % k for k in keys[i:i + 100])
        for f in get("8ys7-d773", {"$select": "kenteken,geluidsniveau_stationair,toerental_geluidsniveau,geluidsniveau_rijdend,nettomaximumvermogen",
                                   "$where": "kenteken in(%s) AND geluidsniveau_stationair IS NOT NULL" % inl, "$limit": "1000"}):
            v = info[f["kenteken"]]
            rows.append([v.get("merk"), v.get("handelsbenaming"), v.get("cilinderinhoud"), v.get("datum_eerste_toelating", "")[:4],
                         f.get("geluidsniveau_stationair"), f.get("toerental_geluidsniveau", ""), f.get("geluidsniveau_rijdend", ""),
                         f.get("nettomaximumvermogen", "")])
    print(yr, len(veh), len(rows))

with open(os.path.join(HERE, "rdw_classic_v8.csv"), "w", newline="") as fh:
    w = csv.writer(fh)
    w.writerow(["make", "model", "cc", "first_reg_year", "stationary_dBA", "test_rpm", "passby_dBA", "net_kW"])
    w.writerows(rows)
