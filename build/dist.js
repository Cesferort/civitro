// Genera el instalador con NSIS 3.12. El NSIS 3.0.4 que trae electron-builder por defecto
// se cae en las versiones nuevas de Windows, y el makensis.cmd del paquete 3.12 rompe los
// acentos de la línea de comandos, así que se llama directamente a makensis.exe.
const path = require('path');
const fs = require('fs');
const { getMakeNsisPath } = require('app-builder-lib/out/toolsets/windows');
const builder = require('electron-builder');

(async () => {
  await require('./piper').main();   // la voz natural va dentro del instalador
  const pkg = require('../package.json');
  const cmd = await getMakeNsisPath(pkg.build.toolsets.nsis);
  const root = path.dirname(cmd.path), dir = path.join(root, 'windows');
  if (!fs.existsSync(path.join(dir, 'elevate.exe'))) fs.copyFileSync(path.join(root, 'elevate.exe'), path.join(dir, 'elevate.exe'));
  process.env.ELECTRON_BUILDER_NSIS_DIR = dir;
  await builder.build({ targets: builder.Platform.WINDOWS.createTarget('nsis', builder.Arch.x64), publish: 'never' });
})().catch((e) => { console.error(e); process.exit(1); });
