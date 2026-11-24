// Copies validation/target-sounds/targets_draft.json into web/index.html (the sound target's named targets, docs/SOUND_TARGET_2026-11-22.md
// "Round three"), between its markers, minified. Run after editing the JSON; web/tests/target_ui.js checks the two agree.
//   node tools/sound/target/named_embed.js        (from the repository root)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..', '..');
const J = JSON.parse(fs.readFileSync(path.join(root, 'validation', 'target-sounds', 'targets_draft.json'), 'utf8'));
const f = path.join(root, 'web', 'index.html'), h = fs.readFileSync(f, 'utf8');
const A = '/* ===== named targets: validation/target-sounds/targets_draft.json, copied in by tools/sound/target/named_embed.js (do not edit by hand) ===== */', B = '/* ===== named targets end ===== */';
const i = h.indexOf(A), j = h.indexOf(B); if (i < 0 || j < i) { console.error('markers not found'); process.exit(1); }
const body = '\nconst TGT_NAMED_SRC=' + JSON.stringify({ date: J.date, targets: J.targets, scoring_rules: J.scoring_rules, followup: J.followup }).replace(/<\//g, '<\\/') + ';\n';
fs.writeFileSync(f, h.slice(0, i + A.length) + body + h.slice(j)); console.log('embedded ' + J.targets.length + ' targets (' + body.length + ' bytes)');
