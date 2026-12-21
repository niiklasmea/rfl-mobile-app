const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file));
const html = read('index.html').toString();

test('Season 4 dates and flags match the 2027 calendar in both languages', () => {
  const block = html.slice(html.indexOf('const races='), html.indexOf('function renderRaces'));
  const { races, flags } = vm.runInNewContext(block + '\n({ races, flags })');
  assert.deepEqual(Array.from(races, ([,name,,month,day]) => day+' '+month+' '+name), [
    '02 jan Bahrain', '09 jan China', '16 jan Japan', '23 jan Miami', '30 jan Niederlande',
    '06 feb Kanada', '13 feb Belgien', '20 feb Saudi-Arabien', '27 feb Qatar', '06 mar Abu Dhabi'
  ]);
  assert.equal(races[6][2], 'Belgium');
  assert.equal(races[7][2], 'Saudi Arabia');
  for (const [,name] of races) assert.match(flags[name], /^<svg/);
});

test('both players use the same local video and cached poster with current content hashes', () => {
  const players = [...html.matchAll(/<video id="(home|calendar)TrailerVideo"[^>]+poster="([^"]+)"[^>]*><source src="([^"]+)"/g)];
  assert.equal(players.length, 2);
  assert.deepEqual(players[0].slice(2), players[1].slice(2));
  const [, , poster, video] = players[0];
  const worker = read('service-worker.js').toString();
  assert.ok(worker.includes('"'+poster+'"'));
  assert.ok(!worker.includes('"'+video+'"'));
  for (const file of [poster, video]) {
    const hash = crypto.createHash('sha256').update(read(file)).digest('hex').slice(0,10);
    assert.ok(file.includes('-'+hash+'.'));
  }
});
