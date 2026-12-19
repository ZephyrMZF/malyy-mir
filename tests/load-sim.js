// Загружает физику из js/sim/*.js для тестов в Node.
// Нужен пакет three:  npm install three
const fs = require('fs'), path = require('path');
global.THREE = require('three');
const dir = path.join(__dirname, '../js/sim');
const code = ['constants', 'blueprints', 'analyze', 'flight-model']
  .map(f => fs.readFileSync(path.join(dir, f + '.js'), 'utf8')).join('\n');
module.exports = new Function(code + `
return {analyze,Flight,BP,cellsFrom,PARTS,GEO,CELL,R_PLANET,G,GW,FUEL_MASS,clamp};`)();
