import * as T from "three";
import { add, part, batch, metal, box } from "./model";
import { projects } from "../data";
export function laptop(refresh: () => void) {
  const root = new T.Group(),
    deck = add(root, new T.Group(), 0, -1.03, -0.55);
  const alloy = metal(0x90929b),
    trim = metal(0x101115),
    keys = metal(0x08090c, 0.46, 0.15);
  box(deck, alloy, 3.9, 0.11, 2.48, 0.05, 0, 0, 1.14);
  box(deck, trim, 3.53, 0.025, 1.31, 0.01, 0, 0.05, 0.78);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 16; col++) {
      if (row === 5 && col > 4 && col < 11) continue;
      const space = row === 5 && col === 4;
      box(
        deck,
        keys,
        space ? 1.5 : 0.196,
        0.048,
        0.18,
        0.017,
        space ? -0.1 : (col - 7.5) * 0.218,
        0.088,
        0.25 + row * 0.21,
      );
    }
  }
  box(deck, trim, 1.39, 0.01, 0.73, 0.004, 0, 0.055, 1.87);
  box(deck, alloy, 1.37, 0.01, 0.71, 0.004, 0, 0.058, 1.87);
  box(deck, trim, 3.41, 0.13, 0.146, 0.059, 0, 0.05, -0.004);
  batch(deck);
  const lid = add(deck, new T.Group(), 0, 0.1, 0);
  lid.rotation.x = -0.155;
  box(lid, alloy, 3.88, 2.51, 0.09, 0.044, 0, 1.25, 0);
  box(lid, trim, 3.855, 2.49, 0.038, 0.018, 0, 1.25, 0.04);
  part(lid, new T.CircleGeometry(0.018, 16), alloy, 0, 2.45, 0.064);

  const screens = projects.map((p, i) => {
    const map = new T.Texture();
    let disposed = false;
    map.addEventListener("dispose", () => {
      disposed = true;
      (map.image as ImageBitmap | null)?.close?.();
    });
    fetch(p.screen ?? p.image)
      .then((r) => r.blob())
      .then((blob) => createImageBitmap(blob, { imageOrientation: "flipY" }))
      .then((image) => {
        if (disposed) {
          image.close();
          return;
        }
        map.image = image;
        map.needsUpdate = true;
        refresh();
      })
      .catch(() => {
        root.userData.failed = true;
        refresh();
      });
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return part(
      lid,
      new T.PlaneGeometry(3.71, 2.32),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      0,
      1.248,
      0.063 + i * 0.001,
    );
  });
  return { root, screens };
}
