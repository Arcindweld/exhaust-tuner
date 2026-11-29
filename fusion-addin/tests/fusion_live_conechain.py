"""LIVE CHECK (add-in 4.27.0, Cone Builder round two). HOW TO RUN IT (no programming needed)
  1. Fusion needs every script in a folder of the same name: this file must sit in a folder called
     fusion_live_conechain. The easy way: run  python3 fusion-addin/tests/layout_live_scripts.py  (or follow
     fusion-addin/FIRST_RUN.md, step 5).
  2. In Fusion: Utilities > Add-Ins > Scripts and Add-Ins, Scripts tab, pick fusion_live_conechain, press Run. Save your
     work first: the script opens its own throw-away design (set to Hybrid) and closes it without saving.
  3. The lines are printed in the Text Commands window and written to et_live_conechain.txt in your temp folder (on
     Windows type %TEMP% in the Explorer address bar); the path is printed too. Each line says PASS or FAIL; the last
     says ALL PASS or SOME FAIL, then FINISHED. It registers no events and everything happens while Run is
     pressed, so it is safe to run twice; a second Run in the same session shows the last result (Stop, then
     Run, to test again).

Live check of "Build cone chain" (cadtools action buildCones, conechain.py) in Fusion. NOT RUN in the development
container (there is no Fusion there): the first live run is for the conductor on the owner's PC, with permission.
In a throw-away design it builds, through cadtools.dispatch as the panel does, the three Cone Builder designs that
tools/cone/test_conechain.py checks against the Cone Builder's JS core (written out below as DESIGNS: a Blair two-stage
chamber bent after the template, a pie-cut bend from a tilted start frame, a mandrel-bend chain with a 200 deg bend),
then reads every body back from Fusion's own B-Rep: one solid in one lump per part, named by its part code; for a cone
or tube, its two planar faces' planes crossed with its conical (or cylindrical) faces' axis must give the face centres
conechain.plan works out to 0.001 mm (0.0001 cm) with the normals within 0.001 deg, and its largest conical radius at
each face the planned outside radius; for a bend, its two planar end faces' centroids (an annulus: the centre) and
normals the planned ones, and its torus's major radius the bend's CLR. Prints the record; closes the design without
saving (set ET_KEEP_DOC=1 to keep it to look at)."""
import importlib.util
import time
import tempfile
import sys
import json
import math
import os
import traceback

import adsk
import adsk.core
import adsk.fusion

NAME = 'et_live_conechain'
OUT = os.path.join(tempfile.gettempdir(), NAME + '.txt')
_DOC = [None]      # the test design while run() works
FOUND = {}
_DONE = []


# ---------------------------------------------------------------- shared by the live scripts (copied, not imported:
# each script must stand alone in its own folder)
ADDIN_ID = '6f1c2f0e-3b7a-4c52-9d2e-5a8b1e47c3d9'      # ExhaustTuner.manifest "id"


def addin_folder(app):
    """The folder of the installed Exhaust Tuner add-in, and how it was found: the EXHAUST_TUNER_ADDIN environment
    variable; else Fusion's own list of scripts and add-ins (Application.scripts, a Script's id and folder: October
    2023 API), so a linked add-in is found where it really is; else the documented per-OS add-in folders (under
    ApplicationFolders.userDataPath, September 2024 API, then the AppData / Application Support paths)."""
    tried = []

    def good(p):
        return bool(p) and os.path.isfile(os.path.join(p, 'cadtools.py'))
    env = os.environ.get('EXHAUST_TUNER_ADDIN')
    if env:
        tried.append(env)
        if good(env):
            return env, 'the EXHAUST_TUNER_ADDIN setting'
    try:
        scripts = app.scripts
        for i in range(scripts.count):
            s = scripts.item(i)
            try:
                sid = str(s.id).strip('{}').lower()
            except Exception:
                continue
            if sid == ADDIN_ID:
                tried.append(s.folder)
                if good(s.folder):
                    return s.folder, "Fusion's list of add-ins (by the add-in's id)"
    except Exception:
        pass
    bases = []
    try:
        udp = app.applicationFolders.userDataPath
        bases += [os.path.join(udp, 'API', 'AddIns'), os.path.join(udp, 'AddIns')]
    except Exception:
        pass
    home = os.path.expanduser('~')
    appdata = os.environ.get('APPDATA')
    for prod in ('Autodesk Fusion 360', 'Autodesk Fusion'):
        if appdata:
            bases.append(os.path.join(appdata, 'Autodesk', prod, 'API', 'AddIns'))
        bases.append(os.path.join(home, 'Library', 'Application Support', 'Autodesk', prod, 'API', 'AddIns'))
    if appdata:
        bases.append(os.path.join(appdata, 'Autodesk', 'FusionAddins'))
    bases.append(os.path.join(home, 'Library', 'Application Support', 'Autodesk', 'FusionAddins'))
    for b in bases:
        p = os.path.join(b, 'ExhaustTuner')
        tried.append(p)
        if good(p):
            return p, 'the standard add-in folder'
    raise RuntimeError('The Exhaust Tuner add-in was not found. Install it (FIRST_RUN.md step 1), or set the '
                       'EXHAUST_TUNER_ADDIN environment variable to its folder. Looked in: ' + '; '.join(tried))


def set_hybrid(des):
    """A new design follows the user's default design type (January 2026): make it Hybrid, where the add-in can make
    components and features. Returns what the design says it is now ('hybrid', 'part', 'assembly', or 'n/a' on a
    Fusion without design intent)."""
    if not hasattr(des, 'designIntent'):
        return 'n/a'
    try:
        des.designIntent = adsk.fusion.DesignIntentTypes.HybridDesignIntentType
    except Exception:
        pass
    try:
        v = des.designIntent
        T = adsk.fusion.DesignIntentTypes
        return {T.PartDesignIntentType: 'part', T.AssemblyDesignIntentType: 'assembly',
                T.HybridDesignIntentType: 'hybrid'}.get(v, str(v))
    except Exception:
        return 'unknown'


def write_results(lines, folder_note=''):
    """One PASS or FAIL line per check, then ALL PASS or SOME FAIL, into the temp folder. Returns (text, path)."""
    checks = [l for l in lines if l.startswith(('PASS', 'FAIL'))]
    verdict = 'ALL PASS' if checks and all(l.startswith('PASS') for l in checks) else 'SOME FAIL'
    head = ['Exhaust Tuner live check %s, %s' % (NAME, time.strftime('%Y-%m-%d %H:%M:%S'))]
    if folder_note:
        head.append(folder_note)
    txt = '\n'.join(head + lines + [verdict, 'FINISHED'])
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write(txt)
    return txt, OUT


def recent_result(max_age_s=600):
    """The last result file if it was written in the last max_age_s seconds (a second Run shows it instead of starting
    the test again), else None."""
    try:
        if time.time() - os.path.getmtime(OUT) < max_age_s:
            with open(OUT, 'r', encoding='utf-8') as fh:
                return fh.read()
    except Exception:
        pass
    return None
# ---------------------------------------------------------------- end of the shared part


# the three Cone Builder designs (tools/cone/conechain_designs.js; tools/cone/test_conechain.py checks this copy)
DESIGNS = json.loads(
    '[{"id":"two","what":"Blair two-stage chamber, bent after the template","parts_json":{"format":"cone-builder-pa'
    'rts","version":1,"units":"mm","name":"Two-stage chamber (Blair)","sizes":"inside","sheet":1,"parts":[{"i":1,"c'
    'ode":"CB2A-01","kind":"cone","tube":false,"d1":40.369492609943165,"d2":42,"len":88.25656298282243,"a1":0,"a2":'
    '0,"rot":0,"seamDeg":0,"od":null,"wall":null,"clr":null,"angle":null,"libId":null,"radii":{"outside":[21.184788'
    '968058015,22.000042663086433],"inside":[20.184746304971583,21],"neutral":[20.6847676365148,21.500021331543216]'
    '},"start":{"o":[0,0,0],"n":[1,0,0],"u":[0,0,1]},"axis":{"o":[0,0,0],"z":[1,0,0],"x":[0,0,1],"y":[0,-1,0]},"end'
    '":{"o":[88.256563,0,0],"n":[1,0,0],"u":[0,0,1]}},{"i":2,"code":"CB2A-02","kind":"cone","tube":false,"d1":42,"d'
    '2":57.31853395240449,"len":147.95063607652398,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":null,"clr":nu'
    'll,"angle":null,"libId":null,"radii":{"outside":[22.00133912173003,29.660606097932277],"inside":[21,28.6592669'
    '76202247],"neutral":[21.500669560865013,29.15993653706726]},"start":{"o":[88.256563,0,0],"n":[1,0,0],"u":[0,0,'
    '1]},"axis":{"o":[88.256563,0,0],"z":[1,0,0],"x":[0,0,1],"y":[0,-1,0]},"end":{"o":[236.207199,0,0],"n":[1,0,0],'
    '"u":[0,0,1]}},{"i":3,"code":"CB2A-03","kind":"cone","tube":false,"d1":57.31853395240449,"d2":72.63706790480899'
    ',"len":147.950636076524,"a1":0,"a2":6,"rot":0,"seamDeg":30,"od":null,"wall":null,"clr":null,"angle":null,"libI'
    'd":null,"radii":{"outside":[29.660606097932277,37.31987307413452],"inside":[28.659266976202247,36.318533952404'
    '49],"neutral":[29.15993653706726,36.81920351326951]},"start":{"o":[236.207199,0,0],"n":[1,0,0],"u":[0,0,1]},"a'
    'xis":{"o":[236.207199,0,0],"z":[1,0,0],"x":[0,0,1],"y":[0,-1,0]},"end":{"o":[384.157835,0,0],"n":[0.994522,0,0'
    '.104528],"u":[-0.104528,0,0.994522]}},{"i":4,"code":"CB2A-04","kind":"cone","tube":false,"d1":72.6370679048089'
    '9,"d2":87.95560185721347,"len":147.9506360765239,"a1":6,"a2":0,"rot":0,"seamDeg":-45,"od":null,"wall":null,"cl'
    'r":null,"angle":null,"libId":null,"radii":{"outside":[37.31987307413452,44.97914005033676],"inside":[36.318533'
    '95240449,43.97780092860673],"neutral":[36.81920351326951,44.478470489471746]},"start":{"o":[384.157835,0,0],"n'
    '":[0.994522,0,0.104528],"u":[-0.104528,0,0.994522]},"axis":{"o":[384.157835,0,0],"z":[0.978148,0,0.207912],"x"'
    ':[-0.207912,0,0.978148],"y":[0,-1,0]},"end":{"o":[528.875395,0,30.760667],"n":[0.978148,0,0.207912],"u":[-0.20'
    '7912,0,0.978148]}},{"i":5,"code":"CB2A-05","kind":"cone","tube":false,"d1":87.95560185721347,"d2":101.97040123'
    '81423,"len":50.51972939198379,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":null,"clr":null,"angle":null,'
    '"libId":null,"radii":{"outside":[44.98737480402474,51.99477449448916],"inside":[43.97780092860673,50.985200619'
    '07115],"neutral":[44.48258786631574,51.48998755678016]},"start":{"o":[528.875395,0,30.760667],"n":[0.978148,0,'
    '0.207912],"u":[-0.207912,0,0.978148]},"axis":{"o":[528.875395,0,30.760667],"z":[0.978148,0,0.207912],"x":[-0.2'
    '07912,0,0.978148],"y":[0,-1,0]},"end":{"o":[578.291147,0,41.264309],"n":[0.978148,0,0.207912],"u":[-0.207912,0'
    ',0.978148]}},{"i":6,"code":"CB2A-06","kind":"cone","tube":false,"d1":101.9704012381423,"d2":115.98520061907115'
    ',"len":50.51972939198379,"a1":5,"a2":5,"rot":90,"seamDeg":120,"od":null,"wall":null,"clr":null,"angle":null,"l'
    'ibId":null,"radii":{"outside":[51.99477449448916,59.00217418495358],"inside":[50.98520061907115,57.99260030953'
    '5575],"neutral":[51.48998755678016,58.49738724724458]},"start":{"o":[578.291147,0,41.264309],"n":[0.978148,0,0'
    '.207912],"u":[-0.207912,0,0.978148]},"axis":{"o":[578.291147,0,41.264309],"z":[0.974425,-0.087156,0.207121],"x'
    '":[-0.085251,-0.996195,-0.018121],"y":[0.207912,0,-0.978148]},"end":{"o":[627.518857,-4.403085,51.727982],"n":'
    '[0.963287,-0.173648,0.204753],"u":[-0.169854,-0.984808,-0.036103]}},{"i":7,"code":"CB2A-07","kind":"cone","tub'
    'e":false,"d1":115.98520061907115,"d2":130,"len":50.5197293919839,"a1":5,"a2":0,"rot":0,"seamDeg":0,"od":null,"'
    'wall":null,"clr":null,"angle":null,"libId":null,"radii":{"outside":[59.00217418495358,66.00957387541801],"insi'
    'de":[57.992600309535575,65],"neutral":[58.49738724724458,65.504786937709]},"start":{"o":[627.518857,-4.403085,'
    '51.727982],"n":[0.963287,-0.173648,0.204753],"u":[-0.169854,-0.984808,-0.036103]},"axis":{"o":[627.518857,-4.4'
    '03085,51.727982],"z":[0.944818,-0.258819,0.200827],"x":[-0.253163,-0.965926,-0.053812],"y":[0.207912,0,-0.9781'
    '48]},"end":{"o":[675.250808,-17.478553,61.873722],"n":[0.944818,-0.258819,0.200827],"u":[-0.253163,-0.965926,-'
    '0.053812]}},{"i":8,"code":"CB2A-08","kind":"cone","tube":true,"d1":130,"d2":130,"len":119.0822192811047,"a1":0'
    ',"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":null,"clr":null,"angle":null,"libId":null,"radii":{"outside":[66,'
    '66],"inside":[65,65],"neutral":[65.5,65.5]},"start":{"o":[675.250808,-17.478553,61.873722],"n":[0.944818,-0.25'
    '8819,0.200827],"u":[-0.253163,-0.965926,-0.053812]},"axis":{"o":[675.250808,-17.478553,61.873722],"z":[0.94481'
    '8,-0.258819,0.200827],"x":[-0.253163,-0.965926,-0.053812],"y":[0.207912,0,-0.978148]},"end":{"o":[787.761836,-'
    '48.299299,85.788679],"n":[0.944818,-0.258819,0.200827],"u":[-0.253163,-0.965926,-0.053812]}},{"i":9,"code":"CB'
    '2A-09","kind":"cone","tube":false,"d1":130,"d2":94.66666666666667,"len":86.60525038625792,"a1":0,"a2":0,"rot":'
    '0,"seamDeg":0,"od":null,"wall":null,"clr":null,"angle":null,"libId":null,"radii":{"outside":[66.02059404783488'
    ',48.353927381168205],"inside":[65,47.333333333333336],"neutral":[65.51029702391743,47.843630357250774]},"start'
    '":{"o":[787.761836,-48.299299,85.788679],"n":[0.944818,-0.258819,0.200827],"u":[-0.253163,-0.965926,-0.053812]'
    '},"axis":{"o":[787.761836,-48.299299,85.788679],"z":[0.944818,-0.258819,0.200827],"x":[-0.253163,-0.965926,-0.'
    '053812],"y":[0.207912,0,-0.978148]},"end":{"o":[869.588038,-70.714387,103.181375],"n":[0.944818,-0.258819,0.20'
    '0827],"u":[-0.253163,-0.965926,-0.053812]}},{"i":10,"code":"CB2A-10","kind":"cone","tube":false,"d1":94.666666'
    '66666667,"d2":59.33333333333334,"len":86.60525038625792,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":nul'
    'l,"clr":null,"angle":null,"libId":null,"radii":{"outside":[48.353927381168205,30.687260714501544],"inside":[47'
    '.333333333333336,29.66666666666667],"neutral":[47.843630357250774,30.176963690584106]},"start":{"o":[869.58803'
    '8,-70.714387,103.181375],"n":[0.944818,-0.258819,0.200827],"u":[-0.253163,-0.965926,-0.053812]},"axis":{"o":[8'
    '69.588038,-70.714387,103.181375],"z":[0.944818,-0.258819,0.200827],"x":[-0.253163,-0.965926,-0.053812],"y":[0.'
    '207912,0,-0.978148]},"end":{"o":[951.41424,-93.129475,120.574071],"n":[0.944818,-0.258819,0.200827],"u":[-0.25'
    '3163,-0.965926,-0.053812]}},{"i":11,"code":"CB2A-11","kind":"cone","tube":false,"d1":59.33333333333334,"d2":24'
    '.00000000000003,"len":86.60525038625792,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":null,"clr":null,"an'
    'gle":null,"libId":null,"radii":{"outside":[30.687260714501544,13.020594047834887],"inside":[29.66666666666667,'
    '12.000000000000014],"neutral":[30.176963690584106,12.51029702391745]},"start":{"o":[951.41424,-93.129475,120.5'
    '74071],"n":[0.944818,-0.258819,0.200827],"u":[-0.253163,-0.965926,-0.053812]},"axis":{"o":[951.41424,-93.12947'
    '5,120.574071],"z":[0.944818,-0.258819,0.200827],"x":[-0.253163,-0.965926,-0.053812],"y":[0.207912,0,-0.978148]'
    '},"end":{"o":[1033.240442,-115.544564,137.966767],"n":[0.944818,-0.258819,0.200827],"u":[-0.253163,-0.965926,-'
    '0.053812]}},{"i":12,"code":"CB2A-12","kind":"cone","tube":true,"d1":24.00000000000003,"d2":24,"len":259.815751'
    '15877376,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":null,"clr":null,"angle":null,"libId":null,"radii":'
    '{"outside":[13.000000000000014,13],"inside":[12.000000000000014,12],"neutral":[12.500000000000014,12.5]},"star'
    't":{"o":[1033.240442,-115.544564,137.966767],"n":[0.944818,-0.258819,0.200827],"u":[-0.253163,-0.965926,-0.053'
    '812]},"axis":{"o":[1033.240442,-115.544564,137.966767],"z":[0.944818,-0.258819,0.200827],"x":[-0.253163,-0.965'
    '926,-0.053812],"y":[0.207912,0,-0.978148]},"end":{"o":[1278.719048,-182.789828,190.144856],"n":[0.944818,-0.25'
    '8819,0.200827],"u":[-0.253163,-0.965926,-0.053812]}}]}},{"id":"pie","what":"pie-cut bend from a tilted start f'
    'rame","parts_json":{"format":"cone-builder-parts","version":1,"units":"mm","name":"Pie-cut bend","sizes":"outs'
    'ide","sheet":1.65,"parts":[{"i":1,"code":"CB2B-01","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len":80,"a1"'
    ':0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"outside":[2'
    '5.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[10,-20,5],"n":[0.691714,0.691714,0.2'
    '07514],"u":[-0.146735,-0.146735,0.978232]},"axis":{"o":[10,-20,5],"z":[0.691714,0.691714,0.207514],"x":[-0.146'
    '735,-0.146735,0.978232],"y":[0.707107,-0.707107,0]},"end":{"o":[65.337157,35.337157,21.601147],"n":[0.691714,0'
    '.691714,0.207514],"u":[-0.146735,-0.146735,0.978232]}},{"i":2,"code":"CB2B-02","kind":"cone","tube":true,"d1":'
    '50.8,"d2":50.8,"len":26.522922259114477,"a1":7.5,"a2":7.5,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null'
    ',"angle":null,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575]},"s'
    'tart":{"o":[65.337157,35.337157,21.601147],"n":[0.691714,0.691714,0.207514],"u":[-0.146735,-0.146735,0.978232]'
    '},"axis":{"o":[65.337157,35.337157,21.601147],"z":[0.666644,0.666644,0.333424],"x":[-0.235766,-0.235766,0.9427'
    '77],"y":[0.707107,-0.707107,0]},"end":{"o":[83.018505,53.018505,30.444524],"n":[0.630167,0.630167,0.453629],"u'
    '":[-0.320764,-0.320764,0.891191]}},{"i":3,"code":"CB2B-03","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len"'
    ':26.522922259114477,"a1":7.5,"a2":7.5,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,"libId'
    '":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[83.01850'
    '5,53.018505,30.444524],"n":[0.630167,0.630167,0.453629],"u":[-0.320764,-0.320764,0.891191]},"axis":{"o":[83.01'
    '8505,53.018505,30.444524],"z":[0.582908,0.582908,0.566071],"x":[-0.400273,-0.400273,0.824356],"y":[0.707107,-0'
    '.707107,0]},"end":{"o":[98.478924,68.478924,45.458392],"n":[0.525675,0.525675,0.668829],"u":[-0.472933,-0.4729'
    '33,0.743417]}},{"i":4,"code":"CB2B-04","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len":26.522922259114477,'
    '"a1":7.5,"a2":7.5,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"out'
    'side":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[98.478924,68.478924,45.45839'
    '2],"n":[0.525675,0.525675,0.668829],"u":[-0.472933,-0.472933,0.743417]},"axis":{"o":[98.478924,68.478924,45.45'
    '8392],"z":[0.459447,0.459447,0.760142],"x":[-0.537502,-0.537502,0.649757],"y":[0.707107,-0.707107,0]},"end":{"'
    'o":[110.664815,80.664815,65.619582],"n":[0.385359,0.385359,0.838449],"u":[-0.592873,-0.592873,0.54498]}},{"i":'
    '5,"code":"CB2B-05","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len":26.522922259114477,"a1":7.5,"a2":7.5,"r'
    'ot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"outside":[25.4,25.4],"i'
    'nside":[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[110.664815,80.664815,65.619582],"n":[0.385359,0.'
    '385359,0.838449],"u":[-0.592873,-0.592873,0.54498]},"axis":{"o":[110.664815,80.664815,65.619582],"z":[0.304677'
    ',0.304677,0.90241],"x":[-0.6381,-0.6381,0.430878],"y":[0.707107,-0.707107,0]},"end":{"o":[118.745727,88.745727'
    ',89.554141],"n":[0.218781,0.218781,0.950931],"u":[-0.67241,-0.67241,0.309403]}},{"i":6,"code":"CB2B-06","kind"'
    ':"cone","tube":true,"d1":50.8,"d2":50.8,"len":26.522922259114477,"a1":7.5,"a2":7.5,"rot":0,"seamDeg":0,"od":nu'
    'll,"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neu'
    'tral":[24.575,24.575]},"start":{"o":[118.745727,88.745727,89.554141],"n":[0.218781,0.218781,0.950931],"u":[-0.'
    '67241,-0.67241,0.309403]},"axis":{"o":[118.745727,88.745727,89.554141],"z":[0.129142,0.129142,0.983181],"x":[-'
    '0.695214,-0.695214,0.182635],"y":[0.707107,-0.707107,0]},"end":{"o":[122.17096,92.17096,115.630969],"n":[0.037'
    '294,0.037294,0.998608],"u":[-0.706123,-0.706123,0.052742]}},{"i":7,"code":"CB2B-07","kind":"cone","tube":true,'
    '"d1":50.8,"d2":50.8,"len":26.522922259114477,"a1":7.5,"a2":7.5,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr"'
    ':null,"angle":null,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575'
    ']},"start":{"o":[122.17096,92.17096,115.630969],"n":[0.037294,0.037294,0.998608],"u":[-0.706123,-0.706123,0.05'
    '2742]},"axis":{"o":[122.17096,92.17096,115.630969],"z":[-0.055193,-0.055193,0.996949],"x":[-0.704949,-0.704949'
    ',-0.078054],"y":[0.707107,-0.707107,0]},"end":{"o":[120.707091,90.707091,142.072973],"n":[-0.146735,-0.146735,'
    '0.978232],"u":[-0.691714,-0.691714,-0.207514]}},{"i":8,"code":"CB2B-08","kind":"cone","tube":true,"d1":50.8,"d'
    '2":50.8,"len":80,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,"libId":null,'
    '"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[120.707091,90.7'
    '07091,142.072973],"n":[-0.146735,-0.146735,0.978232],"u":[-0.691714,-0.691714,-0.207514]},"axis":{"o":[120.707'
    '091,90.707091,142.072973],"z":[-0.146735,-0.146735,0.978232],"x":[-0.691714,-0.691714,-0.207514],"y":[0.707107'
    ',-0.707107,0]},"end":{"o":[108.968308,78.968308,220.331531],"n":[-0.146735,-0.146735,0.978232],"u":[-0.691714,'
    '-0.691714,-0.207514]}}]}},{"id":"mandrel","what":"mandrel-bend chain with a 200 deg bend","parts_json":{"forma'
    't":"cone-builder-parts","version":1,"units":"mm","name":"Mandrel-bend chain","sizes":"outside","sheet":1.65,"p'
    'arts":[{"i":1,"code":"CB2C-01","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len":200,"a1":0,"a2":0,"rot":0,"'
    'seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"outside":[25.4,25.4],"inside":'
    '[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[0,0,0],"n":[1,0,0],"u":[0,0,1]},"axis":{"o":[0,0,0],"z"'
    ':[1,0,0],"x":[0,0,1],"y":[0,-1,0]},"end":{"o":[200,0,0],"n":[1,0,0],"u":[0,0,1]}},{"i":2,"code":"CB2C-02","kin'
    'd":"bend","tube":true,"d1":50.8,"d2":50.8,"len":141.42135623730948,"a1":45,"a2":45,"rot":0,"seamDeg":0,"od":50'
    '.8,"wall":1.65,"clr":100,"angle":90,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutra'
    'l":[24.575,24.575]},"start":{"o":[200,0,0],"n":[1,0,0],"u":[0,0,1]},"axis":{"o":[200,0,0],"z":[0.707107,0,0.70'
    '7107],"x":[-0.707107,0,0.707107],"y":[0,-1,0]},"end":{"o":[300,0,100],"n":[0,0,1],"u":[-1,0,0]}},{"i":3,"code"'
    ':"CB2C-03","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len":150,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null'
    ',"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutr'
    'al":[24.575,24.575]},"start":{"o":[300,0,100],"n":[0,0,1],"u":[-1,0,0]},"axis":{"o":[300,0,100],"z":[0,0,1],"x'
    '":[-1,0,0],"y":[0,-1,0]},"end":{"o":[300,0,250],"n":[0,0,1],"u":[-1,0,0]}},{"i":4,"code":"CB2C-04","kind":"ben'
    'd","tube":true,"d1":50.8,"d2":50.8,"len":141.42135623730948,"a1":45,"a2":45,"rot":90,"seamDeg":0,"od":50.8,"wa'
    'll":1.65,"clr":100,"angle":90,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24'
    '.575,24.575]},"start":{"o":[300,0,250],"n":[0,0,1],"u":[-1,0,0]},"axis":{"o":[300,0,250],"z":[0,-0.707107,0.70'
    '7107],"x":[0,-0.707107,-0.707107],"y":[1,0,0]},"end":{"o":[300,-100,350],"n":[0,-1,0],"u":[0,0,-1]}},{"i":5,"c'
    'ode":"CB2C-05","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len":100,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":'
    'null,"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"n'
    'eutral":[24.575,24.575]},"start":{"o":[300,-100,350],"n":[0,-1,0],"u":[0,0,-1]},"axis":{"o":[300,-100,350],"z"'
    ':[0,-1,0],"x":[0,0,-1],"y":[1,0,0]},"end":{"o":[300,-200,350],"n":[0,-1,0],"u":[0,0,-1]}},{"i":6,"code":"CB2C-'
    '06","kind":"bend","tube":true,"d1":50.8,"d2":50.8,"len":114.80502970952693,"a1":22.5,"a2":22.5,"rot":-90,"seam'
    'Deg":0,"od":50.8,"wall":1.65,"clr":150,"angle":45,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,'
    '23.75],"neutral":[24.575,24.575]},"start":{"o":[300,-200,350],"n":[0,-1,0],"u":[0,0,-1]},"axis":{"o":[300,-200'
    ',350],"z":[-0.382683,-0.92388,0],"x":[-0.92388,0.382683,0],"y":[0,0,-1]},"end":{"o":[256.066017,-306.066017,35'
    '0],"n":[-0.707107,-0.707107,0],"u":[-0.707107,0.707107,0]}},{"i":7,"code":"CB2C-07","kind":"cone","tube":true,'
    '"d1":50.8,"d2":50.8,"len":120,"a1":0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,'
    '"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[25'
    '6.066017,-306.066017,350],"n":[-0.707107,-0.707107,0],"u":[-0.707107,0.707107,0]},"axis":{"o":[256.066017,-306'
    '.066017,350],"z":[-0.707107,-0.707107,0],"x":[-0.707107,0.707107,0],"y":[0,0,-1]},"end":{"o":[171.213203,-390.'
    '918831,350],"n":[-0.707107,-0.707107,0],"u":[-0.707107,0.707107,0]}},{"i":8,"code":"CB2C-08","kind":"bend","tu'
    'be":true,"d1":50.8,"d2":50.8,"len":157.56924048195327,"a1":100,"a2":100,"rot":45,"seamDeg":0,"od":50.8,"wall":'
    '1.65,"clr":80,"angle":200,"libId":null,"radii":{"outside":[25.4,25.4],"inside":[23.75,23.75],"neutral":[24.575'
    ',24.575]},"start":{"o":[171.213203,-390.918831,350],"n":[-0.707107,-0.707107,0],"u":[-0.707107,0.707107,0]},"a'
    'xis":{"o":[171.213203,-390.918831,350],"z":[-0.369616,0.615192,-0.696364],"x":[0.783188,0.60954,0.122788],"y":'
    '[0.5,-0.5,-0.707107]},"end":{"o":[112.97308,-293.983545,240.274416],"n":[0.835473,0.493453,0.241845],"u":[0.22'
    '8002,-0.711691,0.664463]}},{"i":9,"code":"CB2C-09","kind":"cone","tube":true,"d1":50.8,"d2":50.8,"len":60,"a1"'
    ':0,"a2":0,"rot":0,"seamDeg":0,"od":null,"wall":1.65,"clr":null,"angle":null,"libId":null,"radii":{"outside":[2'
    '5.4,25.4],"inside":[23.75,23.75],"neutral":[24.575,24.575]},"start":{"o":[112.97308,-293.983545,240.274416],"n'
    '":[0.835473,0.493453,0.241845],"u":[0.228002,-0.711691,0.664463]},"axis":{"o":[112.97308,-293.983545,240.27441'
    '6],"z":[0.835473,0.493453,0.241845],"x":[0.228002,-0.711691,0.664463],"y":[0.5,-0.5,-0.707107]},"end":{"o":[16'
    '3.101465,-264.376368,254.785101],"n":[0.835473,0.493453,0.241845],"u":[0.228002,-0.711691,0.664463]}}]}}]')


def _t(p):
    return (p.x, p.y, p.z)


def _d(a, b):
    return math.sqrt(sum((a[k] - b[k]) ** 2 for k in range(3)))


def _angle(a, b):
    la, lb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(x * x for x in b))
    c = max(-1.0, min(1.0, sum(a[k] * b[k] for k in range(3)) / (la * lb)))
    return math.degrees(math.acos(c))


def _kind(g):
    return str(getattr(g, 'objectType', '')).split('::')[-1]


def measure_cone(body, part):
    """Planar faces crossed with the cone's axis; normals; outside radius at each face (cm in Fusion, mm here)."""
    planes, axes, rmax = [], [], 0.0
    for i in range(body.faces.count):
        f = body.faces.item(i)
        g = f.geometry
        k = _kind(g)
        if k == 'Plane':
            planes.append((_t(g.origin), _t(g.normal)))
        elif k in ('Cone', 'Cylinder'):
            axes.append((_t(g.origin), _t(g.axis)))
    rec = {'planes': len(planes), 'axes': len(axes)}
    if len(planes) != 2 or not axes:
        rec['ok_faces'] = False
        return rec
    o, ax = axes[0]
    got = []
    for P, n in planes:
        den = sum(ax[k] * n[k] for k in range(3))
        t = sum((P[k] - o[k]) * n[k] for k in range(3)) / den
        got.append((tuple(10.0 * (o[k] + ax[k] * t) for k in range(3)), n))
    want = part['faces']
    worst_c, worst_n = 0.0, 0.0
    for name in ('start', 'end'):
        w = want[name]
        best = min(got, key=lambda q: _d(q[0], w['c']))
        worst_c = max(worst_c, _d(best[0], w['c']))
        worst_n = max(worst_n, min(_angle(best[1], w['n']), _angle(best[1], tuple(-x for x in w['n']))))
    rec.update({'centre_err_mm': worst_c, 'normal_err_deg': worst_n, 'ok_centres': worst_c <= 1e-3, 'ok_normals': worst_n <= 1e-3})
    return rec


def measure_bend(body, part):
    ends, torus = [], None
    for i in range(body.faces.count):
        f = body.faces.item(i)
        g = f.geometry
        k = _kind(g)
        if k == 'Plane':
            ends.append((tuple(10.0 * x for x in _t(f.centroid)), _t(g.normal)))
        elif k == 'Torus' and torus is None:
            torus = g
    rec = {'planes': len(ends), 'torus': torus is not None}
    if len(ends) != 2:
        rec['ok_faces'] = False
        return rec
    worst_c, worst_n = 0.0, 0.0
    for name in ('start', 'end'):
        w = part['faces'][name]
        best = min(ends, key=lambda q: _d(q[0], w['c']))
        worst_c = max(worst_c, _d(best[0], w['c']))
        worst_n = max(worst_n, min(_angle(best[1], w['n']), _angle(best[1], tuple(-x for x in w['n']))))
    rec.update({'centre_err_mm': worst_c, 'normal_err_deg': worst_n, 'ok_centres': worst_c <= 1e-3, 'ok_normals': worst_n <= 1e-3})
    if torus is not None:
        rec['clr_mm'] = 10.0 * torus.majorRadius
        rec['ok_clr'] = abs(rec['clr_mm'] - part['clr']) <= 1e-3
    return rec


def out_lines(out, prefix=''):
    """The checks this script records (every 'ok_...' value, in every test), as PASS / FAIL lines, the test design's
    type first, any error as a FAIL; then the full record as detail lines."""
    lines = []
    if not prefix:
        it = out.get('intent')
        lines.append(('PASS ' if it in ('hybrid', 'n/a') else 'FAIL ') + 'the test design is Hybrid (it says: %s)' % it)

    def walk(d, path):
        n = 0
        for k, v in d.items():
            if str(k).startswith('info_'):
                continue                # a record kept for the reader, not a check (e.g. runners that are meant to be refused)
            if isinstance(v, dict):
                n += walk(v, path + [str(k)])
            elif isinstance(v, list) and v and all(isinstance(x, dict) for x in v):
                for j, x in enumerate(v):
                    n += walk(x, path + ['%s %s' % (k, x.get('name') or x.get('case') or j + 1)])
            elif str(k).startswith('ok_') and isinstance(v, bool):
                lines.append(('PASS ' if v else 'FAIL ') + '.'.join(path + [str(k)]))
                n += 1
            elif k == 'error' and v:
                lines.append('FAIL %s: %s' % ('.'.join(path) or 'error', str(v)[-600:]))
                n += 1
        if not n and isinstance(d.get('ok'), bool):
            lines.append(('PASS ' if d['ok'] else 'FAIL ') + ('.'.join(path) or 'the check') + ' ok')
            n += 1
        return n
    if not walk(out, []):
        lines.append('FAIL nothing was checked')
    lines.append('   the full record:')
    lines += ['      ' + l for l in json.dumps(out, indent=1, default=str).splitlines()]
    return lines


def stop(_context=None):
    """Script.stop(): this script registers no events and closes its design before run() returns; a design left open by
    an interrupted run is closed here (the main path, never from an event). The next Run tests again."""
    _close_doc()
    del _DONE[:]


def _close_doc():
    d = _DOC[0] if _DOC else None
    _DOC[:] = [None]
    try:
        if d is not None and d.isValid and not os.environ.get('ET_KEEP_DOC'):
            d.close(False)
    except Exception:
        pass


def run(_context=None):
    if _DONE:
        return _DONE[0]
    _DONE.append(None)
    app = adsk.core.Application.get()
    ui = app.userInterface
    out = {'designs': []}
    doc = None
    try:
        FOUND['folder'], FOUND['how'] = addin_folder(app)
        addin = FOUND['folder']
        if addin not in sys.path:
            sys.path.insert(0, addin)
        spec = importlib.util.spec_from_file_location('cadtools_live_conechain', os.path.join(addin, 'cadtools.py'))
        ct = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(ct)
        ct._app, ct._ui = app, ui
        doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
        _DOC[:] = [doc]
        out['intent'] = set_hybrid(adsk.fusion.Design.cast(app.activeProduct))
        des = adsk.fusion.Design.cast(app.activeProduct)
        root = des.rootComponent
        for d in DESIGNS:
            rec = {'name': d['id'], 'parts': []}
            n0 = root.occurrences.count
            res = ct.dispatch('buildCones', json.dumps(d['parts_json']))
            rec['msg'] = res.get('msg')
            rec['ok_built'] = bool(res.get('ok')) and root.occurrences.count == n0 + 1
            if rec['ok_built']:
                comp = root.occurrences.item(root.occurrences.count - 1).component
                pl = ct.CCH.plan(d['parts_json'])
                bodies = {comp.bRepBodies.item(i).name: comp.bRepBodies.item(i) for i in range(comp.bRepBodies.count)}
                rec['ok_one_body_per_part'] = comp.bRepBodies.count == len(pl['parts']) and all(p['code'] in bodies for p in pl['parts'])
                for p in pl['parts']:
                    b = bodies.get(p['code'])
                    r = {'name': p['code'], 'kind': p['kind']}
                    if b is None:
                        r['ok_found'] = False
                    else:
                        r['ok_solid'] = bool(b.isSolid) and b.lumps.count == 1
                        r.update(measure_cone(b, p) if p['kind'] == 'cone' else measure_bend(b, p))
                    rec['parts'].append(r)
            out['designs'].append(rec)
        out['ok'] = all(x.get('ok_built') for x in out['designs'])
    except Exception:
        out['error'] = traceback.format_exc()
        out['ok'] = False
    finally:
        if doc is not None and not os.environ.get('ET_KEEP_DOC'):
            try:
                doc.close(False)
            except Exception:
                pass
    if not os.environ.get('ET_KEEP_DOC'):
        _close_doc()
    txt, path = write_results(out_lines(out), ('Add-in loaded from %s (found through %s).' % (FOUND['folder'], FOUND['how']))
                              if FOUND.get('folder') else '')
    print(txt)
    print('Result file: ' + path)
    _DONE[0] = txt
    return txt
