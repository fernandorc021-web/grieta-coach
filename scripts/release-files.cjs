// Prepares release/: the signed installer under the name GitHub keeps, and latest.json, which the
// installed apps read to find the new version. Run after `tauri build` with the signing key.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { version, repository } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const setup = path.join(root, `src-tauri/target/release/bundle/nsis/Grieta Coach_${version}_x64-setup.exe`);
if (!fs.existsSync(`${setup}.sig`)) {
  console.error(`✖ no signed installer for ${version}: build it with TAURI_SIGNING_PRIVATE_KEY set`);
  process.exit(1);
}

const name = `GrietaCoach-Setup-${version}.exe`;
const out = path.join(root, 'release');
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(setup, path.join(out, name));
fs.writeFileSync(path.join(out, 'latest.json'), `${JSON.stringify({
  version,
  pub_date: new Date().toISOString(),
  platforms: {
    'windows-x86_64': {
      signature: fs.readFileSync(`${setup}.sig`, 'utf8').trim(),
      url: `${repository.url}/releases/download/v${version}/${name}`,
    },
  },
}, null, 2)}\n`);
console.log(`release/${name} and release/latest.json are ready`);
