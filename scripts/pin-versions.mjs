import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
for (const section of ["dependencies", "devDependencies"])
  for (const name of Object.keys(pkg[section]))
    pkg[section][name] = JSON.parse(
      fs.readFileSync(`node_modules/${name}/package.json`, "utf8"),
    ).version;
pkg.type = "module";
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
