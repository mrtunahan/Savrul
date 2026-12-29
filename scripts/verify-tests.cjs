'use strict';
// TAP özeti Node 22 ve 24'te aynı biçimdedir. Eksik veya atlanmış testi
// yayın denetiminde başarısız say, ayrıntılı çıktıyı günlükte bırak.
const { spawnSync } = require('node:child_process');
const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap'], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 16 * 1024 * 1024
});
if (run.error) throw run.error;
process.stdout.write(run.stdout);
if (run.status !== 0 || !/^# tests [1-9]\d*$/m.test(run.stdout) || !/^# skipped 0$/m.test(run.stdout)) {
  console.error('Tüm testler çalıştırılamadı. Sunucu kurulumunu ve test özetini kontrol edin.');
  process.exitCode = 1;
}
