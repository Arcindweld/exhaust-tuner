"""The add-in's file saves for the Cone Builder's exports (cadtools act_save_base64 / act_save_text with "remember" and
"open_folder", Cone Builder round two) against the stand-in for Fusion's API of test_chargeroute_fusion_fake.py, with a
recorded file dialog: a PDF made by the Cone Builder (web/cone, through node) and sent as web/cone/cone_save.js sends
it arrives byte for byte; the folder is remembered under the page's key (in settings.json, here a temporary one) and
the next dialog opens there; open_folder shows it; a cancelled dialog saves nothing and remembers nothing; without the
two keys the saves behave as before (no folder remembered, nothing opened).
   python3 tests/test_save_export_fusion_fake.py"""
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import types

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)
import test_chargeroute_fusion_fake as F   # noqa: E402  (stubs adsk, imports cadtools)

CT, HR = F.CT, F.CT.HR
ok, fails = F.ok, F.fails
TMP = tempfile.mkdtemp(prefix='et_save_export_')
HR.SETTINGS = os.path.join(TMP, 'settings.json')
OPENED = []
HR.open_folder = lambda d: (OPENED.append(d['path']), {'ok': True})[1]
F.adsk.core.DialogResults = types.SimpleNamespace(DialogOK=1, DialogCancel=0)
DIALOGS = []


class Dlg(object):
    def __init__(self, answer):
        self.answer, self.initialDirectory, self.filename = answer, None, None

    def showSave(self):
        DIALOGS.append(self)
        if self.answer is None:
            return 0
        self.filename = self.answer
        return 1


def ui(answer):
    CT._ui = types.SimpleNamespace(createFileDialog=lambda: Dlg(answer), activeSelections=F.FF.Selections([]),
                                   palettes=types.SimpleNamespace(itemById=lambda i: None))


def cone_request():
    """What the Cone Builder tab sends for a flat-pattern PDF (ConeSave.request), made by node from web/cone."""
    node = shutil.which('node')
    if not node:
        return None
    js = ("const C=require('./web/cone/cone_core.js'),X=require('./web/cone/cone_export.js'),S=require('./web/cone/cone_save.js');"
          "const d=C.newDesign({parts:[C.makePart({id:1,d1:60,d2:90,len:120,a1:10})],nextId:2});"
          "const f=X.exportPatterns(d,[0],{format:'pdf',per:'all',units:'mm',codeTpl:'{nn}',fileTpl:'{nn}',paper:'A4'}).files[0];"
          "const [a,r]=S.request(f.name,f.data,{openFolder:true});process.stdout.write(JSON.stringify({a,r,n:f.data.length}));")
    out = subprocess.run([node, '-e', js], cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def main():
    CT._app = types.SimpleNamespace(activeProduct=None)
    folder_a, folder_b = os.path.join(TMP, 'exports'), os.path.join(TMP, 'other')
    os.makedirs(folder_a)
    os.makedirs(folder_b)
    req = cone_request()
    if req is None:
        print('SKIP: node is not installed: the Cone Builder\'s own PDF request is replaced by a hand-made one')
        raw = b'%PDF-1.4 test\n' + bytes(range(256)) * 40
        req = {'a': 'saveBase64', 'r': {'filename': 'Design 1.pdf', 'b64': base64.b64encode(raw).decode(), 'title': 'Save', 'remember': 'cone-builder', 'open_folder': True}, 'n': len(raw)}
    ok(req['a'] == 'saveBase64' and req['r']['remember'] == 'cone-builder' and req['r']['open_folder'] is True, 'the tab asks for saveBase64 with the key and open_folder')
    target = os.path.join(folder_a, req['r']['filename'])
    ui(target)
    r = F.call(req['a'], req['r'])
    with open(target, 'rb') as fh:
        got = fh.read()
    ok(r.get('ok') and got == base64.b64decode(req['r']['b64']) and len(got) == req['n'] and got[:5] == b'%PDF-',
       'the PDF arrives byte for byte (%d bytes) where the dialog said: %s' % (len(got), r.get('msg')))
    ok(r.get('folder') == folder_a and OPENED == [folder_a] and r.get('opened') is True, 'open_folder: the folder is shown after saving')
    st = json.load(open(HR.SETTINGS, encoding='utf-8'))
    ok(st.get('export_folders', {}).get('cone-builder') == folder_a, 'the folder is remembered under the key cone-builder in settings.json')
    # the next save opens there; a text save (DXF) with the same key too, and it moves to where that one went
    ui(os.path.join(folder_b, 'part 01.dxf'))
    r = F.call('saveText', {'filename': 'part 01.dxf', 'text': '0\nSECTION\n0\nEOF\n', 'remember': 'cone-builder'})
    ok(DIALOGS[-1].initialDirectory == folder_a and r.get('ok') and open(os.path.join(folder_b, 'part 01.dxf'), encoding='utf-8').read().endswith('EOF\n'),
       'the next save dialog (a DXF) opens in the remembered folder; the DXF is written where it was put')
    ok(json.load(open(HR.SETTINGS, encoding='utf-8'))['export_folders']['cone-builder'] == folder_b and len(OPENED) == 1,
       'the remembered folder follows the last save; without open_folder nothing is opened')
    # cancelled: nothing written, nothing remembered
    ui(None)
    r = F.call('saveBase64', {'filename': 'x.zip', 'b64': base64.b64encode(b'PK\x03\x04').decode(), 'remember': 'cone-builder', 'open_folder': True})
    ok(not r.get('ok') and r.get('msg') == 'Not saved.' and DIALOGS[-1].initialDirectory == folder_b and len(OPENED) == 1 and
       json.load(open(HR.SETTINGS, encoding='utf-8'))['export_folders']['cone-builder'] == folder_b, 'cancelled: "Not saved.", nothing opened or remembered')
    # a remembered folder that is gone is not offered
    st = json.load(open(HR.SETTINGS, encoding='utf-8'))
    st['export_folders']['gone'] = os.path.join(TMP, 'deleted')
    json.dump(st, open(HR.SETTINGS, 'w', encoding='utf-8'))
    ui(os.path.join(folder_a, 'y.png'))
    r = F.call('saveBase64', {'filename': 'y.png', 'b64': base64.b64encode(b'\x89PNG\r\n\x1a\n').decode(), 'remember': 'gone'})
    ok(r.get('ok') and DIALOGS[-1].initialDirectory is None, 'a remembered folder that no longer exists is not offered')
    # without the keys: as before (the sound tab's WAV save)
    before = json.load(open(HR.SETTINGS, encoding='utf-8'))
    ui(os.path.join(folder_a, 'sound.wav'))
    r = F.call('saveBase64', {'filename': 'sound.wav', 'b64': base64.b64encode(b'RIFF').decode(), 'title': 'Save the sound'})
    ok(r.get('ok') and DIALOGS[-1].initialDirectory is None and len(OPENED) == 1 and json.load(open(HR.SETTINGS, encoding='utf-8')) == before,
       'without remember / open_folder a save is as before: no folder offered, remembered or opened')
    shutil.rmtree(TMP, ignore_errors=True)
    print('ALL PASS' if not fails else 'FAILS: %s' % fails)
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
