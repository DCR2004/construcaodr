// Playwright instalado no projeto ou na máquina.
try { module.exports = require('playwright'); } catch (e) { module.exports = require('/opt/node-tools/node_modules/playwright'); }
