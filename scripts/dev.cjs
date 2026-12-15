const { spawn } = require('node:child_process');
const path = require('node:path');
const angular = spawn(process.execPath, [path.join(__dirname, '../node_modules/@angular/cli/bin/ng.js'), 'serve', '--host', '127.0.0.1', '--port', '4201'], { stdio: 'inherit' });
angular.on('exit', code => { process.exitCode = code || 0; });
process.on('SIGINT', () => angular.kill());
process.on('SIGTERM', () => angular.kill());
