// Быстрая проверка физики: 60 секунд случайных команд для каждого чертежа.
// Условие прохождения: нет NaN. Падения при случайных командах допустимы.
const A = require('./load-sim.js');
const T = THREE;
const UP = new T.Vector3(0, 1, 0), FWD = new T.Vector3(0, 0, -1);
let bad = 0;
for (const b of A.BP) for (const sas of [true, false]) {
  const an = A.analyze(A.cellsFrom(b.rows));
  const f = new A.Flight(an, 2); f.sas = sas;
  const th = -110 / 500;
  f.place(UP.clone().multiplyScalar(Math.cos(th)).addScaledVector(FWD, Math.sin(th)).normalize(),
          UP.clone().multiplyScalar(-Math.sin(th)).addScaledVector(FWD, Math.cos(th)).normalize());
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let res = 'ok', ip = 0, ir = 0, iy = 0;
  for (let i = 0; i < 240 * 60; i++) {
    if (i % 240 === 0) { ip = (rnd() - .5) * 2; ir = (rnd() - .5) * 2; iy = (rnd() - .5); f.thr = rnd(); }
    f.step(1 / 240, { pitch: ip, roll: ir, yaw: iy });
    if (!isFinite(f.pos.x + f.vel.x + f.q.x + f.wb[0])) { res = 'NaN'; bad++; break; }
    if (f.crashed) { res = 'crash: ' + f.reason; break; }
  }
  console.log(b.id.padEnd(10), sas ? 'sas' : 'man', res);
}
console.log(bad ? 'ПРОВАЛ: есть NaN' : 'ОК: NaN нет');
process.exit(bad ? 1 : 0);
