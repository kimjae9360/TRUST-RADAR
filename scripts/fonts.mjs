import { mkdir, writeFile } from "node:fs/promises";
const fonts = [
  [
    "InterVariable.woff2",
    "https://raw.githubusercontent.com/rsms/inter/master/docs/font-files/InterVariable.woff2",
  ],
  [
    "PretendardVariable.woff2",
    "https://raw.githubusercontent.com/orioncactus/pretendard/main/packages/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  ],
];
await mkdir("public/fonts", { recursive: true });
for (const [name, url] of fonts) {
  const r = await fetch(url);
  if (!r.ok) throw Error(`${name} ${r.status}`);
  const bytes = Buffer.from(await r.arrayBuffer());
  await writeFile(`public/fonts/${name}`, bytes);
  console.log(name, bytes.length);
}
for (const [name, url] of [
  [
    "Inter-LICENSE.txt",
    "https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt",
  ],
  [
    "Pretendard-LICENSE.txt",
    "https://raw.githubusercontent.com/orioncactus/pretendard/main/LICENSE",
  ],
]) {
  const r = await fetch(url);
  if (r.ok) await writeFile(`public/fonts/${name}`, await r.text());
}
