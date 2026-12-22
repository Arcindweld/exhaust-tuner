// Tests for induction/fuel.js. Run: node induction/test_fuel.js
const F = require('./fuel.js')();
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const base = { airKgS: 0.30, lambda: 0.85, injectors: 8, duty: 0.8, ratedKpa: 300, railKpa: 300, boostKpa: 0, boostRef: true, pumpMargin: 1.2 };
const g = F.size(Object.assign({}, base, { fuel: F.FUELS.g93 })), e = F.size(Object.assign({}, base, { fuel: F.FUELS.e85 }));
// E85: about 1.5 × the fuel mass and about 1.43 × the volume for the same air and lambda (ECU Lab's README)
ok(Math.abs(e.fuelKgS / g.fuelKgS - 14.7 / 9.8) < 1e-9, 'E85 needs ' + (e.fuelKgS / g.fuelKgS).toFixed(2) + ' × the fuel mass of gasoline');
ok(Math.abs(e.lph / g.lph - 1.43) < 0.02, 'and ' + (e.lph / g.lph).toFixed(2) + ' × the volume');
// the energy that goes in is nearly the same per unit of air on both: why E85 makes similar power from the same air
ok(Math.abs(e.energyW / g.energyW - 1) < 0.05, 'fuel energy per unit of air: E85 ' + ((e.energyW / g.energyW - 1) * 100).toFixed(1) + '% against gasoline');
// injector arithmetic: 0.30 kg/s of air, λ 0.85 on gasoline: 24.0 g/s of fuel, 116 L/h, 8 injectors at 80% → 302 cc/min each
ok(Math.abs(g.ccMinEach - 0.30 / (0.85 * 14.7) / 0.745 * 3600 * 1000 / 60 / 8 / 0.8) < 1e-9 && Math.round(g.ccMinEach) === 302, 'gasoline: ' + g.ccMinEach.toFixed(0) + ' cc/min per injector at 80% duty');
// a regulator that does not track boost loses pressure across the injector: the injector must be rated bigger
const nr = F.size(Object.assign({}, base, { fuel: F.FUELS.g93, boostKpa: 100, boostRef: false }));
ok(nr.ratedCcMin > g.ratedCcMin * 1.2, 'without a boost-referenced regulator at 1 bar of boost: rated ' + nr.ratedCcMin.toFixed(0) + ' cc/min instead of ' + g.ratedCcMin.toFixed(0));
// a blend at 85% is the E85 entry, to within its fit
const b = F.blend(85);
ok(Math.abs(b.stoich - 9.8) < 0.1 && Math.abs(b.lhv / 29.2e6 - 1) < 0.03 && Math.abs(b.density - 0.782) < 0.002, 'E85 by blending: ' + b.stoich.toFixed(2) + ':1, ' + (b.lhv / 1e6).toFixed(1) + ' MJ/kg, ' + b.density.toFixed(3) + ' kg/L');
console.log(fails ? 'FAILS: ' + fails : 'all passed'); process.exit(fails ? 1 : 0);
