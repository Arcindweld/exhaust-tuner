"""The Windows program installs only the add-in files it lists (rust/et_host/src/fusion_addin.rs FILES), and the CI
stage copies the bundle: every .py in fusion-addin/ must be in both, or an installed add-in fails to load (cadtools
imports them unguarded). Plain Python, no Fusion.   python3 fusion-addin/tests/test_install_list.py"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ADDIN = os.path.dirname(HERE)
ROOT = os.path.dirname(ADDIN)
fails = []


def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c:
        fails.append(m)


py = sorted(f for f in os.listdir(ADDIN) if f.endswith('.py'))
rs = open(os.path.join(ROOT, 'rust', 'et_host', 'src', 'fusion_addin.rs'), encoding='utf-8').read()
m = re.search(r'pub const FILES: &\[&str\] = &\[(.*?)\];', rs, re.S)
files = re.findall(r'"([^"]+)"', m.group(1)) if m else []
missing = [f for f in py if f not in files]
ok(not missing, 'every add-in .py is in the installer list FILES' + (': missing %s' % missing if missing else ''))
gone = [f for f in files if not os.path.isfile(os.path.join(ADDIN, f))]
ok(not gone, 'every file in FILES exists in fusion-addin/' + (': %s' % gone if gone else ''))
ok('ExhaustTuner.manifest' in files and 'README.txt' in files, 'manifest and README are installed')
wf = os.path.join(ROOT, '.github', 'workflows', 'windows.yml')
if os.path.isfile(wf):
    w = open(wf, encoding='utf-8').read()
    glob = re.search(r'Get-ChildItem fusion-addin -File \| Where-Object \{ \$_\.Name -like "\*\.py"', w) is not None
    listed = all(f in w for f in py)
    ok(glob or listed, 'the CI stage copies every add-in .py into the bundle')
# the imports cadtools makes of sibling modules are all in the folder (so nothing it needs is outside the list)
ct = open(os.path.join(ADDIN, 'cadtools.py'), encoding='utf-8').read()
mods = set(re.findall(r'^\s*(?:from \.?|import )(\w+)', ct, re.M)) | set(re.findall(r'from \. import (\w+)', ct))
local = sorted(mm + '.py' for mm in mods if os.path.isfile(os.path.join(ADDIN, mm + '.py')))
ok(all(f in files for f in local), 'every sibling module cadtools imports is installed (%d)' % len(local))
print('ALL PASS' if not fails else 'FAILED %d' % len(fails))
sys.exit(1 if fails else 0)
