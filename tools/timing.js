// Builds timing.js from the tN.json files written by voice.py. usage: node tools/timing.js FOLDER
const fs = require('fs'), T = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => JSON.parse(fs.readFileSync(`${process.argv[2]}/t${i}.json`)));
fs.writeFileSync('timing.js', '// Start and end of each narrated phrase in seconds, then total length. Index 0 is the welcome video.\nwindow.TIMING = ' + JSON.stringify(T) + ';\n');
global.window = {}; require('../videos.js');
window.VIDEOS.forEach((v, i) => console.log(i, T[i][0].length === v.steps.length ? 'ok' : 'MISMATCH', (T[i][1] / 60).toFixed(2) + ' min'));
