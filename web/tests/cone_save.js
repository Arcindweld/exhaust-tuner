// Cone Builder saving (web/cone/cone_save.js): text goes to the host's saveText and bytes to its saveBase64 with the
// remembered-folder key and the open-the-folder choice; the base64 is exact (against Node's own, on sizes round the
// 32 KiB piece edge, and a real PDF and .xlsx from the exports); a cancelled, refused or failed host save says so; with
// no host it is a download (or the viewer's downloads capability), and nothing to save is refused.
//   node web/tests/cone_save.js
const path = require('path');
const S = require(path.join(__dirname, '..', 'cone', 'cone_save.js'));
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const X = require(path.join(__dirname, '..', 'cone', 'cone_export.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

(async () => {
  // base64: the same as Node's for every size round the piece edge, with every byte value
  let same = true;
  for (const n of [0, 1, 2, 3, 255, 256, 32767, 32768, 32769, 65537, 200001]) {
    const u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = (i * 131 + (i >> 8)) & 255;
    const want = Buffer.from(u).toString('base64');
    const keep = global.btoa;
    global.btoa = undefined;
    const gotNode = S.b64(u);
    global.btoa = s => Buffer.from(s, 'binary').toString('base64');
    const gotPage = S.b64(u.buffer);
    global.btoa = keep;
    if (gotNode !== want || gotPage !== want) same = false;
  }
  ok(same, 'base64 of bytes equals Node\'s own for 0 to 200,001 bytes (the page\'s piecewise btoa route and the Node route)');

  // the requests
  const [a1, r1] = S.request('part-01.dxf', '0\nSECTION\n', { openFolder: true });
  ok(a1 === 'saveText' && r1.text === '0\nSECTION\n' && r1.filename === 'part-01.dxf' && r1.remember === S.KEY && r1.open_folder === true && !('b64' in r1),
    'text (DXF): saveText with the text, the remembered-folder key "' + S.KEY + '" and open_folder');
  const d = C.newDesign({ parts: [C.makePart({ id: 1, d1: 60, d2: 90, len: 120, a1: 10 })], nextId: 2 });
  const ex = X.exportPatterns(d, [0], { format: 'pdf', per: 'all', units: 'mm', codeTpl: '{nn}', fileTpl: '{nn}', paper: 'A4' });
  const pdfFile = ex.files[0];
  const [a2, r2] = S.request(pdfFile.name, pdfFile.data, { remember: 'cone-exports' });
  const back = Buffer.from(r2.b64, 'base64');
  ok(a2 === 'saveBase64' && r2.remember === 'cone-exports' && r2.open_folder === false && back.length === pdfFile.data.length && back.equals(Buffer.from(pdfFile.data)) && back.slice(0, 5).toString() === '%PDF-',
    'bytes (a real flat-pattern PDF, ' + pdfFile.data.length + ' bytes): saveBase64, decoded back byte for byte the same');
  const xl = X.xlsx([{ name: 'Parts', rows: [['Part', 'Length mm', 'Length in'], ['01', 120, 120 / 25.4]] }]);
  const [a3, r3] = S.request('parts.xlsx', xl.buffer.slice(xl.byteOffset, xl.byteOffset + xl.byteLength));
  ok(a3 === 'saveBase64' && Buffer.from(r3.b64, 'base64').equals(Buffer.from(xl)), '.xlsx as an ArrayBuffer: the same bytes after the trip');
  let threw = false; try { S.request('x.bin', { not: 'bytes' }); } catch (e) { threw = /text or bytes/.test(e.message); }
  ok(threw, 'anything but text or bytes is refused with a plain message');

  // through a host
  const calls = [];
  const host = answer => (action, data) => { calls.push([action, data]); return typeof answer === 'function' ? answer(action, data) : Promise.resolve(answer); };
  let r = await S.save(pdfFile.name, pdfFile.data, { call: host({ ok: true, msg: 'Saved C:/x/01.pdf.', path: 'C:/x/01.pdf', folder: 'C:/x' }), openFolder: true });
  ok(r.ok && r.how === 'host' && r.path === 'C:/x/01.pdf' && r.folder === 'C:/x' && calls[0][0] === 'saveBase64' && calls[0][1].open_folder === true,
    'host save of a PDF: saveBase64 asked once, its answer (path, folder) handed back: ' + r.msg);
  r = await S.save('a.dxf', 'DXF', { call: host({ ok: false, msg: 'Not saved.' }) });
  ok(!r.ok && r.msg === 'Not saved.' && calls[1][0] === 'saveText', 'cancelled in the host\'s dialog: "Not saved."');
  r = await S.save('a.dxf', 'DXF', { call: host(() => Promise.reject(new Error('Not running in the Exhaust Tuner program.'))) });
  ok(!r.ok && /Not running/.test(r.msg), 'a host call that fails: its message, not a crash');
  r = await S.save('a.dxf', 'DXF', { call: host(null) });
  ok(!r.ok && r.msg === 'Not saved.', 'a host that answers nothing: "Not saved."');

  // no host
  const got = [];
  r = await S.save('sheet.svg', '<svg/>', { type: 'image/svg+xml', download: (n, b) => got.push([n, b]) });
  ok(r.ok && r.how === 'download' && got.length === 1 && got[0][0] === 'sheet.svg' && got[0][1].type === 'image/svg+xml' && got[0][1].size === 6, 'no host: a download with the media type: ' + r.msg);
  const saved = [];
  r = await S.save('p.zip', new Uint8Array([80, 75, 3, 4]), { dl: { save: o => { saved.push(o); return Promise.resolve(); } } });
  ok(r.ok && r.how === 'viewer' && saved[0].filename === 'p.zip' && saved[0].data.size === 4, 'a viewer with a downloads capability: saved through it');
  r = await S.save('p.zip', new Uint8Array([1]), { dl: { save: () => Promise.reject(Object.assign(new Error('no'), { code: 'declined' })) } });
  ok(!r.ok && r.msg === 'Not saved.', 'declined in the viewer: "Not saved."');
  r = await S.save('p.pdf', new Uint8Array(0), { download: () => got.push('x') });
  const r2b = await S.save('p.dxf', '', { download: () => got.push('x') });
  ok(!r.ok && !r2b.ok && r.msg === 'Nothing to save.' && got.length === 1, 'empty bytes or text: "Nothing to save.", nothing downloaded');
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
