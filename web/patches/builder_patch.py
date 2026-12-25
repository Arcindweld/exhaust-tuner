#!/usr/bin/env python3
"""Builder tab (System Builder): the exhaust built in 3D by snapping parts end to end, with the back pressure and gas speed of
every part worked out as it changes. Inlines web/builder/ (sys_core.js, sys_view3d.js, sys_page.js, panel.html, builder.css) into
web/index.html between markers. Re-runnable: replaces what is between the markers.

    python3 web/patches/builder_patch.py
"""
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGE = os.path.join(ROOT, 'web', 'index.html')
rd = lambda n: open(os.path.join(ROOT, 'web', 'builder', n), encoding='utf-8').read().rstrip('\n') + '\n'
s0 = s = open(PAGE, encoding='utf-8').read()

def put(name, body, anchor, c=('/*', '*/')):
    """between the markers when they are there, else just before the anchor (which must occur once)"""
    global s
    a, b = c[0] + '@' + name + '_BEGIN@' + c[1] + '\n', c[0] + '@' + name + '_END@' + c[1] + '\n'
    if a in s:
        i, j = s.index(a), s.index(b); s = s[:i] + a + body + s[j:]; return
    if s.count(anchor) != 1: sys.exit('%s: expected one %r, found %d' % (name, anchor[:70], s.count(anchor)))
    s = s.replace(anchor, a + body + b + anchor)

def once(old, new):
    global s
    if new in s: return
    if s.count(old) != 1: sys.exit('expected one %r, found %d' % (old[:70], s.count(old)))
    s = s.replace(old, new)

H = ('<!--', '-->')
if '@BUILDER_CSS_BEGIN@' in s: put('BUILDER_CSS', rd('builder.css'), '')
else: i = s.index('</style>\n'); s = s[:i] + '/*@BUILDER_CSS_BEGIN@*/\n' + rd('builder.css') + '/*@BUILDER_CSS_END@*/\n' + s[i:]     # the end of the page's own stylesheet
put('BUILDER_TAB', '''    <button type="button" role="tab" id="tab-builder" data-tab="builder" aria-controls="panel-builder" aria-selected="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 8.5H8a4 4 0 0 1 4 4v0a4 4 0 0 0 4 4h1.5M2.5 13H7a1 1 0 0 1 1 1v0a7 7 0 0 0 7 7h2.5M2.5 7v7.500M17.500 15v7M20.500 4v6M17.500 7h6"/></svg><span>Builder</span></button>
''', '    <span class="navgrp" aria-hidden="true">Exhaust parts, in flow order</span>\n', H)
put('BUILDER_PANEL', rd('panel.html'), '  <section class="panel" id="panel-hang" role="tabpanel"', H)
put('BUILDER_CORE', rd('sys_core.js') + rd('sys_view3d.js') + rd('sys_page.js') + rd('sys_heat.js') + rd('sys_hot.js').replace('</', '<\\/') + rd('bend_stock.js') + rd('sys_shop.js') + rd('sys_sheet.js').replace('</', '<\\/') + rd('sys_header.js').replace('</', '<\\/') + rd('sys_scan.js') + rd('sys_quote.js'), 'function projLoadAll(){')
once("'hangers':{panel:'panel-hang'", "'builder':{panel:'panel-builder',tab:'tab-builder',render:renderBuilder},'hangers':{panel:'panel-hang'")
once("  crossover:'Where the H-pipe or X-pipe goes", "  builder:'Build the exhaust in 3D from the turbo or collector back. Parts snap together, and the back pressure and gas speed follow every change.',\n  crossover:'Where the H-pipe or X-pipe goes")
# the scan goes with a project: out with its file, in with it, away with the last project that used it, and not left behind by another
once("text=JSON.stringify(p.data,null,1);","text=JSON.stringify(typeof xbScanOut==='function'?await xbScanOut(p.data):p.data,null,1);")
once("f.text().then(t=>{ let d; try{ d=JSON.parse(t); }catch(err){ throw new Error('the file is not JSON'); }\n    if(!d||d.exhaustTunerProject!==1||!d.vals) throw new Error('the file is not an Exhaust Tuner project');",
     "f.text().then(async t=>{ let d; try{ d=JSON.parse(t); }catch(err){ throw new Error('the file is not JSON'); }\n    if(!d||d.exhaustTunerProject!==1||!d.vals) throw new Error('the file is not an Exhaust Tuner project');\n    await xbScanIn(d);")
once("all.splice(i,1); projStoreAll(all);","all.splice(i,1); projStoreAll(all); xbScanTidy();")
once("  const ui=d.ui||{};\n  for(const k in PROJ_UI)","  const ui=d.ui||{}; XB.scan=null; XB.quote.price={};\n  for(const k in PROJ_UI)")
if s != s0: open(PAGE, 'w', encoding='utf-8').write(s)
print('ok' if s != s0 else 'already up to date')
