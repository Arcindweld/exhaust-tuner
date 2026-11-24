#!/usr/bin/env python3
"""Pull type-approval / registration stationary-noise values from the Dutch RDW open data.

Datasets (public, Socrata API, read 2026-11-24):
  m9d7-ebf2  Gekentekende_voertuigen (make, model, cc, cylinders, approval number, first registration)
  8ys7-d773  Gekentekende_voertuigen_brandstof (geluidsniveau_stationair = stationary level dB(A),
             toerental_geluidsniveau = engine speed of the stationary test rpm,
             geluidsniveau_rijdend = pass-by level dB(A), nettomaximumvermogen kW)
For each query below: up to N registrations are sampled, joined on kenteken, and every distinct
(stationary dB(A), test rpm, pass-by dB(A), kW) combination is written with its count.
Output: rdw_stationary_raw.csv next to this script. Uses curl (proxy-aware). Run: python3 -I rdw_fetch.py
"""
import csv, json, os, subprocess, sys, urllib.parse
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = "https://opendata.rdw.nl/resource/"
N = 400

# label, voertuigsoort, merk, handelsbenaming LIKE pattern(s), cc_min, cc_max
Q = [
 # --- V8 cars ---
 ("Ford Mustang GT 5.0 V8", "Personenauto", "FORD", ["%MUSTANG%"], 4900, 5100),
 ("Ford Mustang 2.3 EcoBoost I4", "Personenauto", "FORD", ["%MUSTANG%"], 2200, 2400),
 ("Ford Mustang 3.7 V6", "Personenauto", "FORD", ["%MUSTANG%"], 3600, 3800),
 ("Ford Mustang 4.6 V8 (S197 2005-10)", "Personenauto", "FORD", ["%MUSTANG%"], 4550, 4700),
 ("Ford Mustang 5.2 V8 (Shelby GT350)", "Personenauto", "FORD", ["%MUSTANG%"], 5150, 5250),
 ("Ford Mustang 4.7-4.9 V8 (classic 289/302, 1965-95)", "Personenauto", "FORD", ["%MUSTANG%"], 4700, 4945),
 ("Chevrolet Camaro 5.0-5.4 V8 (classic 305/327)", "Personenauto", "CHEVROLET", ["%CAMARO%"], 4990, 5400),
 ("Ford Mustang 5.8-7.0 V8 (classic 351/390/428)", "Personenauto", "FORD", ["%MUSTANG%"], 5700, 7100),
 ("Classic US V8 cars 1964-1974 (all makes, 4.2-7.5 L)", "Personenauto", "%", ["%"], 4200, 7500, "datum_eerste_toelating<'19750101' AND datum_eerste_toelating>='19640101' AND aantal_cilinders='8' AND merk in('FORD','CHEVROLET','PONTIAC','DODGE','PLYMOUTH','BUICK','OLDSMOBILE','MERCURY','CADILLAC','AMC','CHRYSLER','LINCOLN')"),
 ("Chevrolet Chevelle/Nova/El Camino 5.0-7.4 V8", "Personenauto", "CHEVROLET", ["%CHEVELLE%", "%NOVA%", "%EL CAMINO%", "%MALIBU%"], 4990, 7500),
 ("Ford F-150 5.0 V8", "Bedrijfsauto", "FORD", ["%F150%", "%F-150%", "%F 150%"], 4900, 5100),
 ("Chevrolet Camaro 6.2 V8", "Personenauto", "CHEVROLET", ["%CAMARO%"], 6100, 6300),
 ("Chevrolet Camaro 3.6 V6", "Personenauto", "CHEVROLET", ["%CAMARO%"], 3500, 3700),
 ("Chevrolet Camaro 2.0 I4 turbo", "Personenauto", "CHEVROLET", ["%CAMARO%"], 1900, 2100),
 ("Chevrolet Camaro 5.7 V8 (classic/LS1/LT1)", "Personenauto", "CHEVROLET", ["%CAMARO%"], 5600, 5800),
 ("Chevrolet Corvette 6.2 V8 (C6 LS3 / C7 LT1 / C8 LT2)", "Personenauto", "CHEVROLET", ["%CORVETTE%"], 6100, 6300),
 ("Chevrolet Corvette 5.7 V8 (C4/C5)", "Personenauto", "CHEVROLET", ["%CORVETTE%"], 5600, 5800),
 ("Chevrolet Corvette 7.0 V8 (C6 Z06 LS7)", "Personenauto", "CHEVROLET", ["%CORVETTE%"], 6900, 7100),
 ("Chevrolet Corvette 5.5 V8 (C8 Z06 LT6)", "Personenauto", "CHEVROLET", ["%CORVETTE%"], 5400, 5600),
 ("Chevrolet Silverado 5.3 V8", "Bedrijfsauto", "CHEVROLET", ["%SILVERADO%"], 5250, 5400),
 ("Chevrolet Silverado 6.2 V8", "Bedrijfsauto", "CHEVROLET", ["%SILVERADO%"], 6100, 6300),
 ("Chevrolet Tahoe 5.3 V8", "Personenauto", "CHEVROLET", ["%TAHOE%"], 5250, 5400),
 ("Chevrolet Suburban 5.3-6.2 V8", "Personenauto", "CHEVROLET", ["%SUBURBAN%"], 5250, 6300),
 ("Cadillac Escalade 6.2 V8", "Personenauto", "CADILLAC", ["%ESCALADE%"], 6100, 6300),
 ("Dodge Challenger 5.7 V8", "Personenauto", "DODGE", ["%CHALLENGER%"], 5600, 5800),
 ("Dodge Challenger 6.4 V8", "Personenauto", "DODGE", ["%CHALLENGER%"], 6300, 6500),
 ("Dodge Challenger 6.2 V8 supercharged", "Personenauto", "DODGE", ["%CHALLENGER%"], 6100, 6250),
 ("Dodge Charger 5.7 V8", "Personenauto", "DODGE", ["%CHARGER%"], 5600, 5800),
 ("Dodge Ram 1500 5.7 V8", "Bedrijfsauto", "DODGE", ["%RAM%"], 5600, 5800),
 ("RAM 1500 5.7 V8", "Bedrijfsauto", "RAM", ["%1500%"], 5600, 5800),
 ("Pontiac Firebird 5.7 V8", "Personenauto", "PONTIAC", ["%FIREBIRD%", "%TRANS AM%"], 5600, 5800),
 ("Chevrolet Impala/Caprice 5.7 V8 classic", "Personenauto", "CHEVROLET", ["%IMPALA%", "%CAPRICE%"], 5600, 5800),
 ("Chrysler 300C 5.7 V8", "Personenauto", "CHRYSLER", ["%300%"], 5600, 5800),
 ("Jeep Grand Cherokee 5.7 V8", "Personenauto", "JEEP", ["%GRAND CHEROKEE%"], 5600, 5800),
 ("Jeep Grand Cherokee SRT 6.4 V8", "Personenauto", "JEEP", ["%GRAND CHEROKEE%"], 6300, 6500),
 ("BMW M3 4.0 V8 (E9x S65)", "Personenauto", "BMW", ["%M3%"], 3950, 4050),
 ("BMW M5 4.4 V8 turbo (F10/F90)", "Personenauto", "BMW", ["%M5%"], 4350, 4450),
 ("BMW M5 5.0 V10 (E60)", "Personenauto", "BMW", ["%M5%"], 4950, 5050),
 ("Audi RS4 4.2 V8 (B7/B8)", "Personenauto", "AUDI", ["%RS4%", "%RS 4%"], 4100, 4200),
 ("Audi RS6 4.0 V8 TFSI", "Personenauto", "AUDI", ["%RS 6%", "%RS6%"], 3950, 4050),
 ("Mercedes C63 AMG 6.2 V8 (M156)", "Personenauto", "MERCEDES-BENZ", ["%C 63%"], 6150, 6250),
 ("Mercedes C63 AMG 4.0 V8 biturbo (M177)", "Personenauto", "MERCEDES%", ["%C 63%"], 3950, 4050),
 ("Mercedes S500 4.7-5.5 V8", "Personenauto", "MERCEDES-BENZ", ["S 500%"], 4600, 5600),
 ("Mercedes SL500 5.0 V8 (R129/R230)", "Personenauto", "MERCEDES-BENZ", ["SL 500%", "500 SL%"], 4900, 5100),
 ("Lexus IS F / RC F 5.0 V8", "Personenauto", "LEXUS", ["%IS F%", "%RC F%", "%ISF%", "%RCF%"], 4900, 5100),
 ("Lexus LC 500 5.0 V8", "Personenauto", "LEXUS", ["%LC%"], 4900, 5100),
 ("Jaguar F-Type 5.0 V8 S/C", "Personenauto", "JAGUAR%", ["%F-TYPE%", "%F TYPE%", "%FTYPE%"], 4950, 5050),
 ("Range Rover 5.0 V8 S/C", "Personenauto", "LAND ROVER", ["%RANGE ROVER%"], 4950, 5050),
 ("Porsche Cayenne S 4.5-4.8 V8", "Personenauto", "PORSCHE", ["CAYENNE S%"], 4500, 4850),
 ("Ferrari 458 / F430 V8", "Personenauto", "FERRARI", ["%458%", "%F430%", "%430%"], 4300, 4550),
 ("Maserati GranTurismo 4.2-4.7 V8", "Personenauto", "MASERATI", ["%GRANTURISMO%", "%GRAN TURISMO%"], 4200, 4750),
 ("Aston Martin V8 Vantage 4.3-4.7", "Personenauto", "ASTON MARTIN", ["%VANTAGE%"], 4200, 4750),
 ("Volvo XC90 4.4 V8", "Personenauto", "VOLVO", ["%XC90%"], 4350, 4450),
 ("TVR / Morgan / Ford-Rover V8 small makers", "Personenauto", "TVR", ["%"], 3900, 5100),
 # --- sixes ---
 ("BMW M3 3.2 I6 (E46 S54)", "Personenauto", "BMW", ["%M3%"], 3200, 3300),
 ("BMW 330i 3.0 I6 (N52/B58)", "Personenauto", "BMW", ["%330I%", "%330 I%"], 2950, 3050),
 ("Porsche 911 Carrera 3.4-3.8 F6 NA", "Personenauto", "PORSCHE", ["911 CARRERA%", "%CARRERA%"], 3350, 3850),
 ("Porsche 911 GT3 4.0 F6", "Personenauto", "PORSCHE", ["%GT3%"], 3950, 4050),
 ("Nissan 370Z 3.7 V6", "Personenauto", "NISSAN", ["%370Z%"], 3650, 3750),
 ("Toyota Supra 3.0 I6 (A90)", "Personenauto", "TOYOTA", ["%SUPRA%"], 2950, 3050),
 ("Ford Mustang (any) 4.0 V6", "Personenauto", "FORD", ["%MUSTANG%"], 3950, 4050),
 ("Jeep Wrangler 3.6 V6", "Personenauto", "JEEP", ["%WRANGLER%"], 3550, 3650),
 ("Audi S4 3.0 V6 TFSI", "Personenauto", "AUDI", ["%S4%"], 2950, 3050),
 ("Mercedes C43 AMG 3.0 V6", "Personenauto", "MERCEDES%", ["%C 43%"], 2950, 3050),
 # --- fours / small ---
 ("VW Golf GTI 2.0 TSI", "Personenauto", "VOLKSWAGEN", ["%GOLF%"], 1950, 2000),
 ("Honda Civic Type R 2.0 turbo", "Personenauto", "HONDA", ["%CIVIC%"], 1990, 2000),
 ("Mazda MX-5 2.0", "Personenauto", "MAZDA", ["%MX-5%", "%MX5%"], 1990, 2000),
 ("Mazda MX-5 1.5", "Personenauto", "MAZDA", ["%MX-5%", "%MX5%"], 1490, 1500),
 ("Toyota GR86 / GT86 2.0-2.4 flat-4", "Personenauto", "TOYOTA", ["%GT86%", "%GR86%", "%GT 86%"], 1990, 2400),
 ("Subaru WRX STI 2.5 flat-4 turbo", "Personenauto", "SUBARU", ["%IMPREZA%", "%WRX%"], 2450, 2500),
 ("Ford Focus ST 2.0/2.3 turbo", "Personenauto", "FORD", ["%FOCUS%"], 1990, 2300),
 ("Ford Fiesta ST 1.5/1.6", "Personenauto", "FORD", ["%FIESTA%"], 1490, 1600),
 ("Toyota Yaris 1.0-1.5 (non-hybrid/hybrid)", "Personenauto", "TOYOTA", ["%YARIS%"], 990, 1500),
 ("VW Polo 1.0 TSI", "Personenauto", "VOLKSWAGEN", ["%POLO%"], 990, 1000),
 ("Renault Clio 0.9-1.3", "Personenauto", "RENAULT", ["%CLIO%"], 890, 1340),
 ("Hyundai i30 N 2.0 turbo", "Personenauto", "HYUNDAI", ["%I30%"], 1990, 2000),
 ("Alfa Romeo Giulia QV 2.9 V6", "Personenauto", "ALFA ROMEO", ["%GIULIA%"], 2850, 2950),
 # --- motorcycles ---
 ("Harley-Davidson Big Twin 1690-1868 cc", "Motorfiets", "HARLEY-DAVIDSON", ["%"], 1680, 1880),
 ("Harley-Davidson Milwaukee-Eight 114/117 (1868-1923 cc)", "Motorfiets", "HARLEY-DAVIDSON", ["%"], 1860, 1930),
 ("Harley-Davidson Sportster 883/1200", "Motorfiets", "HARLEY-DAVIDSON", ["%"], 880, 1210),
 ("BMW R 1250 GS 1254 cc boxer", "Motorfiets", "BMW", ["%R 1250%", "%R1250%"], 1250, 1260),
 ("BMW S 1000 RR 999 cc I4", "Motorfiets", "BMW", ["%S 1000%", "%S1000%"], 995, 1000),
 ("Yamaha MT-07 689 cc 270 twin", "Motorfiets", "YAMAHA", ["%MT-07%", "%MT07%", "%MT 07%"], 680, 700),
 ("Yamaha MT-09 847-890 cc triple", "Motorfiets", "YAMAHA", ["%MT-09%", "%MT09%", "%MT 09%"], 840, 900),
 ("Yamaha YZF-R1 998 cc crossplane I4", "Motorfiets", "YAMAHA", ["%R1%"], 995, 1000),
 ("Aprilia RS 660 659 cc 270 twin", "Motorfiets", "APRILIA", ["%RS 660%", "%RS660%"], 655, 665),
 ("Kawasaki Z900 948 cc I4", "Motorfiets", "KAWASAKI", ["%Z900%", "%Z 900%"], 940, 950),
 ("Kawasaki Ninja 650 / Z650 649 cc twin", "Motorfiets", "KAWASAKI", ["%650%"], 645, 655),
 ("Honda CBR1000RR 999-1000 cc I4", "Motorfiets", "HONDA", ["%CBR1000%", "%CBR 1000%"], 995, 1000),
 ("Honda CB500 471 cc twin", "Motorfiets", "HONDA", ["%500%"], 470, 475),
 ("Ducati Panigale V4 1103 cc", "Motorfiets", "DUCATI", ["%PANIGALE%"], 1100, 1110),
 ("Ducati Monster 821-937 cc L-twin", "Motorfiets", "DUCATI", ["%MONSTER%"], 820, 940),
 ("Triumph Street Triple 765 cc triple", "Motorfiets", "TRIUMPH", ["%STREET TRIPLE%"], 760, 770),
 ("KTM 690 Duke / SMC 690 single", "Motorfiets", "KTM", ["%690%"], 680, 695),
 ("Honda CBX 1047 cc I6", "Motorfiets", "HONDA", ["%CBX%"], 1040, 1050),
 ("BMW K 1600 1649 cc I6", "Motorfiets", "BMW", ["%K 1600%", "%K1600%"], 1640, 1655),
]


def get(resource, params):
    url = BASE + resource + ".json?" + urllib.parse.urlencode(params, safe="$*(),'%")
    out = subprocess.run(["curl", "-s", "-m", "60", "--get", BASE + resource + ".json",
                          *sum([["--data-urlencode", f"{k}={v}"] for k, v in params.items()], [])],
                         capture_output=True, text=True)
    try:
        return json.loads(out.stdout)
    except Exception:
        sys.stderr.write("bad response for %s: %s\n" % (url, out.stdout[:200]))
        return []


ONLY = sys.argv[1:]
LABELS = {q[0] for q in Q}


def run():
    rows = []
    for q in Q:
        label, soort, merk, pats, cmin, cmax = q[:6]
        extra = q[6] if len(q) > 6 else ""
        if ONLY and not any(o in label for o in ONLY):
            continue
        mk = ("merk like '%s'" % merk) if "%" in merk else ("merk='%s'" % merk)
        pat = " OR ".join("upper(handelsbenaming) like '%s'" % p for p in pats)
        where = ("voertuigsoort='%s' AND %s AND (%s) AND cilinderinhoud>=%d AND cilinderinhoud<=%d"
                 % (soort, mk, pat, cmin, cmax)) + ((" AND " + extra) if extra else "")
        veh = get("m9d7-ebf2", {"$select": "kenteken,handelsbenaming,cilinderinhoud,aantal_cilinders,datum_eerste_toelating,typegoedkeuringsnummer",
                                "$where": where, "$limit": str(N), "$order": "datum_eerste_toelating " + ("ASC" if extra else "DESC")})
        if not isinstance(veh, list) or not veh:
            rows.append([label, 0, "", "", "", "", "", "", "", "", "no registrations matched"])
            continue
        info = {v["kenteken"]: v for v in veh}
        fuel = []
        keys = list(info)
        for i in range(0, len(keys), 80):
            inl = ",".join("'%s'" % k for k in keys[i:i + 80])
            fuel += get("8ys7-d773", {"$select": "kenteken,brandstof_omschrijving,geluidsniveau_stationair,toerental_geluidsniveau,geluidsniveau_rijdend,nettomaximumvermogen",
                                      "$where": "kenteken in(%s)" % inl, "$limit": "1000"})
        c = Counter()
        meta = {}
        for f in fuel:
            if not f.get("geluidsniveau_stationair"):
                continue
            v = info.get(f["kenteken"], {})
            tg = v.get("typegoedkeuringsnummer", "")
            appr = "EU type approval" if tg.lower().startswith("e") else ("other/national: " + tg[:12] if tg else "no approval number (individual/import)")
            key = (f.get("geluidsniveau_stationair"), f.get("toerental_geluidsniveau", ""), f.get("geluidsniveau_rijdend", ""),
                   f.get("nettomaximumvermogen", ""), f.get("brandstof_omschrijving", ""), appr)
            c[key] += 1
            yr = v.get("datum_eerste_toelating", "")[:4]
            m = meta.setdefault(key, [9999, 0, set()])
            if yr:
                m[0] = min(m[0], int(yr)); m[1] = max(m[1], int(yr))
            m[2].add(v.get("aantal_cilinders", ""))
        if not c:
            rows.append([label, len(veh), "", "", "", "", "", "", "", "", "matched but no stationary value recorded"])
        for key, n in c.most_common():
            m = meta[key]
            rows.append([label, n, key[0], key[1], key[2], key[3], key[4], key[5],
                         "%s-%s" % (m[0], m[1]), "/".join(sorted(x for x in m[2] if x)), "sample of %d registrations" % len(veh)])
        sys.stderr.write("%s: %d distinct\n" % (label, len(c)))
    path = os.path.join(HERE, "rdw_stationary_raw.csv")
    old = []
    if ONLY and os.path.exists(path):
        with open(path) as fh:
            old = [r for r in csv.reader(fh)][1:]
        done = {r[0] for r in rows}
        old = [r for r in old if r[0] not in done and r[0] in LABELS]
    with open(path, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["query", "count", "stationary_dBA", "test_rpm", "passby_dBA", "net_kW", "fuel", "approval",
                    "first_reg_years", "cylinders", "note"])
        w.writerows(old + rows)


if __name__ == "__main__":
    run()
