/* Cone Builder saving: one call for every export of the tab (DXF, SVG, CSV and JSON as text; PDF, .xlsx, .zip and PNG
   as bytes). Inside the desktop program or the Fusion panel it goes to the host's own save (a save dialog that opens
   in the folder the Cone Builder last saved into, and can show that folder after saving); in a browser it is a
   download (or the viewer's own downloads capability when one is given). Pure logic, no DOM except the download.
   window.ConeSave in a page; require() in Node.

   The host side (web/index.html's saveCall: the add-in's cadtools act_save_text / act_save_base64, the desktop
   program's dispatcher saveText / saveBase64) takes, besides {filename, text | b64, title}:
     remember     a key: the folder last saved into under it is where the dialog opens next time (kept by the host)
     open_folder  true: show that folder after saving
   A host that does not know the two keys ignores them and saves as before. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConeSave = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const CSAVE_KEY = 'cone-builder';

  /* base64 of bytes (Uint8Array or ArrayBuffer), in a browser or in Node, in pieces so a big PDF does not overflow */
  function csaveB64(bytes) {
    const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (typeof btoa !== 'function' && typeof Buffer !== 'undefined') return Buffer.from(u.buffer, u.byteOffset, u.byteLength).toString('base64');
    let bin = '';
    for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  /* the request for the host: [action, data] */
  function csaveRequest(name, data, opt) {
    opt = opt || {};
    const base = { filename: String(name), title: opt.title || 'Save ' + name, remember: opt.remember || CSAVE_KEY, open_folder: !!opt.openFolder };
    if (typeof data === 'string') return ['saveText', Object.assign(base, { text: data })];
    if (data instanceof Uint8Array || data instanceof ArrayBuffer) return ['saveBase64', Object.assign(base, { b64: csaveB64(data) })];
    throw new Error('Only text or bytes can be saved.');
  }
  /* save one file. opt: call (the page's saveCall(action, data) -> Promise of {ok, msg, path}, when a host is there),
     dl (a downloads capability with save({filename, data: Blob})), download (a function(name, blob) for the plain
     download: tests and pages without a document), type (the media type), title, remember, openFolder.
     Resolves to {ok, msg, how: 'host' | 'viewer' | 'download', path?} */
  async function csaveSave(name, data, opt) {
    opt = opt || {};
    if (data == null || (typeof data === 'string' ? !data.length : !(data.byteLength > 0))) return { ok: false, msg: 'Nothing to save.', how: 'none' };
    if (typeof opt.call === 'function') {
      const [action, req] = csaveRequest(name, data, opt);
      let res;
      try { res = await opt.call(action, req); } catch (e) { res = { ok: false, msg: (e && e.message) || String(e) }; }
      res = res || { ok: false, msg: 'Not saved.' };
      return { ok: !!res.ok, msg: res.msg || (res.ok ? 'Saved ' + name + '.' : 'Not saved.'), how: 'host', path: res.path || null, folder: res.folder || null };
    }
    const type = opt.type || (typeof data === 'string' ? 'text/plain' : 'application/octet-stream');
    const blob = typeof Blob === 'function' ? new Blob([data], { type }) : { size: typeof data === 'string' ? data.length : data.byteLength, type, data };
    if (opt.dl) {
      try { await opt.dl.save({ filename: name, data: blob }); return { ok: true, msg: 'Saved ' + name + '.', how: 'viewer' }; }
      catch (e) { const c = e && e.code; return { ok: false, msg: c === 'declined' ? 'Not saved.' : 'This view could not save the file (' + (c || 'error') + ').', how: 'viewer' }; }
    }
    (opt.download || csaveDownload)(name, blob);
    return { ok: true, msg: 'Downloaded ' + name + '.', how: 'download' };
  }
  function csaveDownload(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  return { KEY: CSAVE_KEY, b64: csaveB64, request: csaveRequest, save: csaveSave };
}));
