// Builds sadactyl-v<version>.zip with no external dependencies (uses system zip if present, else tar fallback message).
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const version = require(path.join(root, 'package.json')).version;
const out = path.join(root, `sadactyl-v${version}.zip`);
const include = ['server.js','index.html','package.json','README.md','LICENSE','CHANGELOG.md','install.sh','theme','scripts','.devcontainer','.gitignore'];
try { fs.unlinkSync(out); } catch {}
try {
  execFileSync('zip', ['-r', out, ...include, '-x', '*/node_modules/*', 'data/*', '*.env', '*.zip'], { cwd: root, stdio: 'inherit' });
} catch (e) {
  console.error('zip command failed — install zip or archive these paths manually:', include.join(', '));
  process.exit(1);
}
console.log('Built', out);
try { console.log(execFileSync('unzip', ['-l', out], { encoding: 'utf8' })); } catch {}
