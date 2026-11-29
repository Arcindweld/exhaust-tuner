/* Cone Builder single-stroke font, drawn for this module on a simple grid: each glyph is a few polylines on a cell
   4 units wide and 6 high (capital height 6, lowercase body 4, descenders to -2), every character 5.5 units apart.
   It is made for engraving and plasma or laser marking: one pass of the tool per stroke, no outlines.
   window.ConeFont in a page; require() in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConeFont = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ADV = 5.5, CAP = 6;
  /* strokes separated by |, points by spaces, x,y on the grid */
  const G = {
    '0': '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0|0.6,0.8 3.4,5.2',
    '1': '1,5 2,6 2,0|1,0 3,0',
    '2': '0,5 1,6 3,6 4,5 4,4 0,0 4,0',
    '3': '0,5 1,6 3,6 4,5 4,4 3,3 1.5,3|3,3 4,2 4,1 3,0 1,0 0,1',
    '4': '3,0 3,6 0,2 4,2',
    '5': '4,6 0,6 0,3.5 3,3.5 4,2.5 4,1 3,0 1,0 0,1',
    '6': '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2 3,3 1,3 0,2',
    '7': '0,6 4,6 1.5,0',
    '8': '1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3',
    '9': '4,4 3,3 1,3 0,4 0,5 1,6 3,6 4,5 4,1 3,0 1,0 0,1',
    'A': '0,0 0,4 2,6 4,4 4,0|0,2.5 4,2.5',
    'B': '0,0 0,6 3,6 4,5 4,4 3,3 0,3|3,3 4,2 4,1 3,0 0,0',
    'C': '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1',
    'D': '0,0 0,6 3,6 4,5 4,1 3,0 0,0',
    'E': '4,6 0,6 0,0 4,0|0,3 3,3',
    'F': '4,6 0,6 0,0|0,3 3,3',
    'G': '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,3 2,3',
    'H': '0,0 0,6|4,0 4,6|0,3 4,3',
    'I': '1,6 3,6|2,6 2,0|1,0 3,0',
    'J': '4,6 4,1 3,0 1,0 0,1',
    'K': '0,0 0,6|4,6 0,2|1.5,3.5 4,0',
    'L': '0,6 0,0 4,0',
    'M': '0,0 0,6 2,3 4,6 4,0',
    'N': '0,0 0,6 4,0 4,6',
    'O': '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0',
    'P': '0,0 0,6 3,6 4,5 4,4 3,3 0,3',
    'Q': '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0|2.5,1.5 4,0',
    'R': '0,0 0,6 3,6 4,5 4,4 3,3 0,3|2,3 4,0',
    'S': '4,5 3,6 1,6 0,5 0,4 1,3 3,3 4,2 4,1 3,0 1,0 0,1',
    'T': '0,6 4,6|2,6 2,0',
    'U': '0,6 0,1 1,0 3,0 4,1 4,6',
    'V': '0,6 2,0 4,6',
    'W': '0,6 1,0 2,4 3,0 4,6',
    'X': '0,0 4,6|0,6 4,0',
    'Y': '0,6 2,3 4,6|2,3 2,0',
    'Z': '0,6 4,6 0,0 4,0',
    'a': '0.5,4 3,4 4,3 4,0|4,2 1,2 0,1 1,0 3,0 4,1',
    'b': '0,6 0,0|0,3 1,4 3,4 4,3 4,1 3,0 1,0 0,1',
    'c': '4,3 3,4 1,4 0,3 0,1 1,0 3,0 4,1',
    'd': '4,6 4,0|4,3 3,4 1,4 0,3 0,1 1,0 3,0 4,1',
    'e': '0,2 4,2 4,3 3,4 1,4 0,3 0,1 1,0 3,0 4,1',
    'f': '3.5,6 2.5,6 1.5,5 1.5,0|0,4 3,4',
    'g': '4,4 4,-1 3,-2 1,-2 0,-1|4,3 3,4 1,4 0,3 0,1 1,0 3,0 4,1',
    'h': '0,6 0,0|0,3 1,4 3,4 4,3 4,0',
    'i': '2,4 2,0|2,5.2 2,5.8',
    'j': '3,4 3,-1 2,-2 1,-2|3,5.2 3,5.8',
    'k': '0,6 0,0|4,4 0,1.5|1.5,2.44 4,0',
    'l': '1.5,6 1.5,1 2.5,0',
    'm': '0,0 0,4|0,3 1,4 2,3 2,0|2,3 3,4 4,3 4,0',
    'n': '0,0 0,4|0,3 1,4 3,4 4,3 4,0',
    'o': '1,0 0,1 0,3 1,4 3,4 4,3 4,1 3,0 1,0',
    'p': '0,4 0,-2|0,3 1,4 3,4 4,3 4,1 3,0 1,0 0,1',
    'q': '4,4 4,-2|4,3 3,4 1,4 0,3 0,1 1,0 3,0 4,1',
    'r': '0,4 0,0|0,3 1,4 3,4 4,3',
    's': '4,3 3,4 1,4 0,3 1,2 3,2 4,1 3,0 1,0 0,1',
    't': '1,6 1,1 2,0 3,0|0,4 3,4',
    'u': '0,4 0,1 1,0 3,0 4,1|4,4 4,0',
    'v': '0,4 2,0 4,4',
    'w': '0,4 1,0 2,3 3,0 4,4',
    'x': '0,0 4,4|0,4 4,0',
    'y': '0,4 2.5,1|4,4 1,-2',
    'z': '0,4 4,4 0,0 4,0',
    '-': '1,3 3,3',
    '_': '0,-1 4,-1',
    '.': '1.7,0 2.3,0 2.3,0.6 1.7,0.6 1.7,0',
    ',': '2,0.6 2,0 1.4,-1',
    ':': '2,0.4 2,1|2,3.4 2,4',
    '/': '0.5,0 3.5,6',
    '#': '1.2,0 1.6,6|2.4,0 2.8,6|0,2 4,2|0,4 4,4',
    '+': '2,1 2,5|0,3 4,3',
    '=': '0,2 4,2|0,4 4,4',
    '(': '2.5,6 1.5,5 1,3 1.5,1 2.5,0',
    ')': '1.5,6 2.5,5 3,3 2.5,1 1.5,0',
    '°': '1,6 2,6 2.5,5.5 2,5 1,5 0.5,5.5 1,6',
    '?': '0,5 1,6 3,6 4,5 4,4 2,3 2,1.8|2,0.6 2,0',
    ' ': ''
  };
  const GLYPH = {};
  Object.keys(G).forEach(ch => {
    GLYPH[ch] = G[ch] ? G[ch].split('|').map(s => s.trim().split(/\s+/).map(p => p.split(',').map(Number))) : [];
  });
  function cfnHas(ch) { return Object.prototype.hasOwnProperty.call(GLYPH, ch); }
  /* the width of a text at a capital height h (mm): from the first glyph's left edge to the last one's right */
  function cfnWidth(text, h) { const n = String(text).length; return n ? ((n - 1) * ADV + 4) * h / CAP : 0; }
  /* the strokes of a text as polylines in mm. opt: h (capital height), x, y (the start of the baseline, or its middle
     when align is 'center'), angle (degrees, counter-clockwise), align ('left' | 'center'). Unknown characters are
     drawn as '?'. */
  function cfnStrokes(text, opt) {
    opt = opt || {};
    const h = opt.h > 0 ? opt.h : 5, s = h / CAP, a = (opt.angle || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const str = String(text), x0 = opt.align === 'center' ? -cfnWidth(str, h) / 2 : 0;
    const yc = opt.align === 'center' ? -h / 2 : 0;
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const g = GLYPH[cfnHas(str[i]) ? str[i] : '?'];
      g.forEach(st => {
        out.push(st.map(([gx, gy]) => {
          const lx = x0 + (i * ADV + gx) * s, ly = yc + gy * s;
          return [(opt.x || 0) + lx * ca - ly * sa, (opt.y || 0) + lx * sa + ly * ca];
        }));
      });
    }
    return out;
  }
  return { ADV, CAP, glyphs: GLYPH, has: cfnHas, width: cfnWidth, strokes: cfnStrokes, chars: Object.keys(GLYPH).join('') };
}));
