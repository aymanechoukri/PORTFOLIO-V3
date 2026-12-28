import { mkdir, writeFile, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { unzipSync } from "fflate";

// Keep the original web fonts local to each installation, outside source control.
await mkdir("public/fonts", { recursive: true });
for (const [pkg, name] of [
  ["@fontsource-variable/anybody", "Anybody"],
  ["@fontsource/jetbrains-mono", "JetBrainsMono"],
]) {
  await copyFile(
    "node_modules/" + pkg + "/LICENSE",
    "public/fonts/" + name + "-OFL.txt",
  );
}
await copyFile(
  "node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2",
  "public/fonts/Anybody-Latin.woff2",
);
const destination = "public/fonts/Satoshi-Variable.woff2";
if (!existsSync(destination)) {
  const response = await fetch(
    "https://api.fontshare.com/v2/fonts/download/satoshi",
  );
  if (!response.ok) throw Error("Fontshare download failed for Satoshi");
  const files = unzipSync(new Uint8Array(await response.arrayBuffer()), {
    filter: ({ name }) => name.endsWith(".woff2") || name.endsWith("FFL.txt"),
  });
  const prefix = "Satoshi_Complete/";
  await writeFile(
    "public/fonts/Satoshi-FFL.txt",
    files[prefix + "License/FFL.txt"],
  );
  await writeFile(
    destination,
    files[prefix + "Fonts/WEB/fonts/Satoshi-Variable.woff2"],
  );
}
