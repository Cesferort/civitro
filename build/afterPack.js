// Mete icono y metadatos en Civitro.exe con resedit (sin rcedit ni wine)
const fs = require('fs'), path = require('path');

exports.default = async (ctx) => {
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = (await import('resedit')).default ?? (await import('resedit'));
  const png2icons = require('png2icons');
  const info = ctx.packager.appInfo;
  const [maj, min, pat] = info.version.split('.').map(Number);
  const exe = path.join(ctx.appOutDir, `${info.productFilename}.exe`);
  const root = path.join(__dirname, '..');

  const ico = png2icons.createICO(fs.readFileSync(path.join(root, 'icon.png')), png2icons.BICUBIC, 0, false, true);
  const exeObj = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const r = ResEdit.NtExecutableResource.from(exeObj);
  const iconFile = ResEdit.Data.IconFile.from(ico);
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(r.entries);
  const id = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(r.entries, id, lang, iconFile.icons.map(i => i.data));

  const vi = ResEdit.Resource.VersionInfo.fromEntries(r.entries)[0];
  if (vi) {
    vi.setStringValues({ lang: 1033, codepage: 1200 }, {
      FileDescription: info.productName, ProductName: info.productName, CompanyName: info.companyName || '',
      LegalCopyright: info.copyright, InternalName: info.productName, OriginalFilename: `${info.productFilename}.exe`,
      FileVersion: info.version, ProductVersion: info.version,
    });
    vi.setFileVersion(maj, min, pat, 0, 1033);
    vi.setProductVersion(maj, min, pat, 0, 1033);
    vi.outputToResourceEntries(r.entries);
  }
  r.outputResource(exeObj);
  fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
};
