const fs = require('fs');
const { JSDOM } = require('jsdom');
const html = fs.readFileSync('index.html', 'utf8');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
const { window } = dom;
window.HTMLCanvasElement.prototype.getContext = () => ({ fillRect(){}, beginPath(){}, arc(){}, fill(){}, stroke(){}, moveTo(){}, lineTo(){}, save(){}, restore(){}, translate(){}, rotate(){}, createLinearGradient: () => ({ addColorStop(){} }), createRadialGradient: () => ({ addColorStop(){} }), measureText: () => ({ width: 0 }) });
window.requestAnimationFrame = cb => setTimeout(() => cb(Date.now()), 16);
window.cancelAnimationFrame = id => clearTimeout(id);
window.confirm = () => true;
const vm = require('vm');
const all = ['js/data.js', 'js/save.js', 'js/hub.js', 'js/game.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
vm.runInContext(all, window, { filename: 'bundle.js' });
// simulate: hub renders, create a warrior, start a run, open panels
vm.runInContext(`renderHub(); save.characters[0] = newChar('warrior', 'Test Exile'); saveSave(save); startRun(save.characters[0]); openPanels(); renderLinkPool(); renderInventory();`, window);
if (!window.document.querySelector('#panelsOverlay')) throw new Error('panels missing');
if (!window.document.querySelector('#skillsPanel')) throw new Error('skills panel missing');
console.log('SMOKE OK: hub + startRun + panels, no null-char errors');
