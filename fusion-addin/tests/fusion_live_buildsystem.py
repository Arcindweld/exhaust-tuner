"""Live check of the add-in's own action, buildSystem (what the Builder tab and the "Build exhaust system" button call), in
Fusion: the folder et_sysbuild/et_live holds this version's add-in files. A bad file is refused and leaves nothing open; a good
one is built in a new design, which is left open (unsaved) with a picture of it beside this script."""
import json, os, sys, importlib
import adsk.core, adsk.fusion
HERE = os.path.join(os.environ.get('TEMP', '/tmp'), 'et_sysbuild')


def run(_context: str):
    app = adsk.core.Application.get()
    # as a package of its own name: the installed add-in may be running, with modules called cadtools and sysbuild
    sys.path.insert(0, HERE)
    for m in [k for k in sys.modules if k.startswith('et_live')]:
        del sys.modules[m]
    ct = importlib.import_module('et_live.cadtools')
    print('from', ct.__file__)
    ct._app, ct._ui = app, app.userInterface
    n0 = app.documents.count
    with open(os.path.join(HERE, 'system_all_parts.json')) as f:
        doc = json.load(f)
    bad = json.loads(json.dumps(doc))
    bad['parts'][1]['clr'] = 30
    print('refused:', ct.dispatch('buildSystem', json.dumps({'doc': bad})), 'documents left open:', app.documents.count - n0)
    r = ct.dispatch('buildSystem', json.dumps({'doc': doc}))
    print(json.dumps(r))
    vp = app.activeViewport
    c = vp.camera
    c.isSmoothTransition = False
    c.viewOrientation = adsk.core.ViewOrientations.IsoTopRightViewOrientation
    c.isFitView = True
    vp.camera = c
    vp.refresh()
    print('picture', vp.saveAsImageFile(os.path.join(HERE, 'built.png'), 1600, 1000))
    root = adsk.fusion.Design.cast(app.activeProduct).rootComponent
    print([root.occurrences.item(i).name for i in range(root.occurrences.count)], 'joints', root.joints.count)
