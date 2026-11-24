"""Lay the add-in's live check scripts out the way Fusion wants them: each script in a folder of the same name, with a
small manifest of the same name beside it (Fusion refuses a script whose folder, .py and .manifest names differ:
"The script and manifest do not have the same name as the folder").

    python3 fusion-addin/tests/layout_live_scripts.py            # into Fusion's Scripts folder, if it is found
    python3 fusion-addin/tests/layout_live_scripts.py  FOLDER    # into FOLDER (then add them in Fusion: Scripts and
                                                                 # Add-Ins dialog, Scripts tab, the plus / "Script
                                                                 # from my computer", pick each folder)

Without a folder it uses, in order: the EXHAUST_TUNER_SCRIPTS environment variable, the Fusion Scripts folder on this
computer (Windows: %APPDATA%\\Autodesk\\Autodesk Fusion 360\\API\\Scripts, or ...\\Autodesk Fusion\\API\\Scripts; Mac:
~/Library/Application Support/Autodesk/Autodesk Fusion 360/API/Scripts, or .../Autodesk Fusion/API/Scripts), else a
folder named fusion_live_scripts next to this file. It prints every folder it made. Existing copies are replaced."""
import glob
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
FIRST = ('fusion_live_release', 'fusion_live_persist', 'fusion_live_jobs')     # the first-run three (FIRST_RUN.md)


def scripts_folder():
    env = os.environ.get('EXHAUST_TUNER_SCRIPTS')
    if env:
        return env
    home = os.path.expanduser('~')
    appdata = os.environ.get('APPDATA')
    for prod in ('Autodesk Fusion 360', 'Autodesk Fusion'):
        for base in ([os.path.join(appdata, 'Autodesk', prod, 'API', 'Scripts')] if appdata else []) + \
                [os.path.join(home, 'Library', 'Application Support', 'Autodesk', prod, 'API', 'Scripts')]:
            if os.path.isdir(base):
                return base
    return os.path.join(HERE, 'fusion_live_scripts')


def manifest(name):
    return {'autodeskProduct': 'Fusion', 'type': 'script', 'author': '',
            'description': {'': 'Exhaust Tuner live check %s (see the header of %s.py)' % (name, name)},
            'supportedOS': 'windows|mac', 'editEnabled': True}


def lay_out(dest, names=None):
    names = list(names or [os.path.splitext(os.path.basename(p))[0] for p in sorted(glob.glob(os.path.join(HERE, 'fusion_live_*.py')))])
    made = []
    for n in names:
        src = os.path.join(HERE, n + '.py')
        if not os.path.isfile(src):
            continue
        d = os.path.join(dest, n)
        os.makedirs(d, exist_ok=True)
        shutil.copyfile(src, os.path.join(d, n + '.py'))
        with open(os.path.join(d, n + '.manifest'), 'w', encoding='utf-8') as fh:
            json.dump(manifest(n), fh, indent=2)
        made.append(d)
    return made


if __name__ == '__main__':
    dest = sys.argv[1] if len(sys.argv) > 1 else scripts_folder()
    made = lay_out(dest)
    for d in made:
        print('made ' + d)
    print('%d script folders in %s. Start with %s (FIRST_RUN.md).' % (len(made), dest, ', then '.join(FIRST)))
