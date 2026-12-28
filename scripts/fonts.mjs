import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { unzipSync } from "fflate";

// Keep the original web fonts local to each installation, outside source control.
await mkdir("public/fonts", { recursive: true });
await Promise.all(
  [
    ["clash-display", "ClashDisplay"],
    ["satoshi", "Satoshi"],
  ].map(async ([slug, name]) => {
    const destination = "public/fonts/" + name + "-Variable.woff2";
    if (existsSync(destination)) return;
    const response = await fetch(
      "https://api.fontshare.com/v2/fonts/download/" + slug,
    );
    if (!response.ok) throw Error("Fontshare download failed for " + slug);
    const files = unzipSync(new Uint8Array(await response.arrayBuffer()), {
      filter: ({ name }) => name.endsWith(".woff2") || name.endsWith("FFL.txt"),
    });
    const prefix = name + "_Complete/";
    await writeFile(
      "public/fonts/" + name + "-FFL.txt",
      files[prefix + "License/FFL.txt"],
    );
    await writeFile(
      destination,
      files[prefix + "Fonts/WEB/fonts/" + name + "-Variable.woff2"],
    );
  }),
);
