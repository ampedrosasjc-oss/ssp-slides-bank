// Sets the app icon and version info on the Windows .exe without Wine.
const fs = require("fs"), path = require("path");
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== "win32") return;
  const ResEdit = await import("resedit");
  const R = ResEdit.default || ResEdit;
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + ".exe");
  const data = fs.readFileSync(exe);
  const pe = R.NtExecutable.from(data, { ignoreCert: true });
  const res = R.NtExecutableResource.from(pe);
  const ico = R.Data.IconFile.from(fs.readFileSync(path.join(__dirname, "build", "icon.ico")));
  const groups = R.Resource.IconGroupEntry.fromEntries(res.entries);
  const g = groups[0];
  R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g ? g.id : 1, g ? g.lang : 1033, ico.icons.map(i => i.data));
  const vi = R.Resource.VersionInfo.fromEntries(res.entries)[0];
  if (vi) {
    vi.setFileVersion(1, 0, 0, 0, 1033); vi.setProductVersion(1, 0, 0, 0, 1033);
    vi.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: "SSP Slides Bank", FileDescription: "SSP Slides Bank", CompanyName: "SSP", OriginalFilename: "SSP Slides Bank.exe", InternalName: "SSP Slides Bank" });
    vi.outputToResourceEntries(res.entries);
  }
  res.outputResource(pe);
  fs.writeFileSync(exe, Buffer.from(pe.generate()));
  console.log("  • icon and version set on", path.basename(exe));
};
