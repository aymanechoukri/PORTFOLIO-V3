// Original long-range orbital vessel. Bake static geometry by finish before export.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { bakeOcclusion } from "./occlusion.mjs";
import fs from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const compact = process.argv.includes("--compact");
const hull = new T.Group();
const finishes = new Map();
function paint(name, color, metalness = 0.62, roughness = 0.39, emissive = 0) {
  const mat = new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    emissive,
  });
  mat.name = name;
  finishes.set(mat, []);
  return mat;
}
const bone = paint("Ceramic", 0x494e56, 0.79, 0.29),
  iron = paint("Titanium", 0x383e48, 0.77, 0.34),
  gun = paint("Carbon", 0x272a32),
  voids = paint("Gaskets", 0x0a0c11, 0.32),
  red = paint("Signal", 0x900b13, 0.4),
  flare = paint("Engine", 0xff2620, 0, 0.6, 0xff1410),
  lamp = paint("Guidance", 0xffeeee, 0, 0.5, 0xffefe0);
function put(m, g, x, y, z, rx = 0, ry = 0, rz = 0) {
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  finishes.get(m).push(g.index ? g.toNonIndexed() : g);
}
const plate = (m, w, h, d, x, y, z, r = 0, angle = 0, roll = 0) =>
  put(
    m,
    r && (!compact || r > 0.24)
      ? new RoundedBoxGeometry(w, h, d, 1, r)
      : new T.BoxGeometry(w, h, d),
    x,
    y,
    z,
    0,
    angle,
    roll,
  );
function drum(m, r, d, x, y, z, end = r, n = 32) {
  put(
    m,
    new T.CylinderGeometry(r, end, d, compact ? Math.min(n, 18) : n),
    x,
    y,
    z,
    Math.PI / 2,
  );
}
function ring(m, r, t, x, y, z) {
  put(m, new T.TorusGeometry(r, t, 6, 40), x, y, z);
}
// Closed cross-section, open ends for the hangar and panoramic bridge.
for (let n = 0; n < 10; n++) {
  const z = -5 - 10 * n;
  plate(gun, 17, 0.5, 10, 0, 4.7, z);
  plate(gun, 17, 0.5, 10, 0, -4.7, z);
  for (const s of [-1, 1]) {
    plate(gun, 0.52, 9.6, 10, s * 8.25, 0, z);
    plate(
      n === 1 || n === 7 ? red : iron,
      3.6,
      1.6,
      9.76,
      s * 7.35,
      4.7,
      z,
      0.3,
      0,
      -s * 0.47,
    );
    plate(iron, 3.6, 1.4, 9.76, s * 7.35, -4.56, z, 0.25, 0, s * 0.47);
    plate(n % 3 ? bone : iron, 5.22, 0.76, 9.45, s * 2.86, 5.04, z, 0.2);
    plate(iron, 5.25, 0.72, 9.5, s * 2.8, -5, z);
    plate(bone, 1.7, 5.1, 9.65, s * 8.75, 0.22, z, 0.31);
    plate(voids, 0.26, 1.25, 9.55, s * 9.61, 0.38, z);
    plate(red, 0.32, 0.39, 9.43, s * 9.63, 1.6, z);
    for (let i = 0; i < 8; i++) {
      plate(
        (i + n) % 4 ? lamp : gun,
        0.18,
        0.33,
        0.64,
        s * 9.73,
        0.44,
        z - 3.95 + i * 1.04,
      );
      plate(gun, 2.6, 0.18, 0.29, s * 3.1, 5.46, z - 3.4 + 0.58 * i);
    }
    plate(gun, 0.72, 2.8, 1.04, s * 9.93, -1.76, z + 3.99);
  }
  plate(gun, 3.4, 0.72, 9.9, 0, 5.5, z, 0.15);
  plate(n % 3 ? iron : red, 2.9, 0.37, 8.22, 0, 5.98, z, 0.16);
}
for (const s of [-1, 1]) {
  // Terraced dorsal armor with inset heat sinks and segmented observation gallery.
  for (let j = 0; j < 24; j++) {
    const z = -2 - j * 4;
    const x = s * (4.8 + 0.48 * Math.cos(j * 1.7));
    plate(gun, 2.05, 0.54, 3.85, x, 5.59, z, 0.11);
    plate(j % 8 === 0 ? red : bone, 1.81, 0.2, 2.5, x, 5.82, z - 0.46, 0.06);
    for (let k = 0; k < 4; k++)
      plate(iron, 1.63, 0.23, 0.092, x, 5.89, z + 1 + k * 0.212);
    plate(gun, 0.58, 1.46, 3.86, s * 9.7, 1.1, z);
    for (let k = 0; k < 5; k++)
      plate(
        (j + k) % 4 ? lamp : iron,
        0.07,
        0.26,
        0.47,
        s * 10,
        1.21,
        z - 1.47 + k * 0.73,
      );
    plate(bone, 0.43, 0.21, 3.7, s * 9.98, 1.8, z);
    plate(iron, 0.42, 0.42, 4.6, s * 9.94, -1.8, z, 0, 0, 0.34 * s);
  }
  for (let j = 0; j < 9; j++) {
    const z = -36 - j * 4;
    plate(gun, 1.3, 1.14, 4, s * 12.6, 3.1, z);
    put(
      bone,
      new T.BoxGeometry(0.4, 1.94, 4.65),
      s * 12.6,
      3.28,
      z,
      0.44,
      0,
      s * 0.49,
    );
  }
  // swept booms and armored engine nacelles
  plate(gun, 9, 4.3, 40, s * 12, 0, -21, 0.88, s * 0.06);
  plate(iron, 8, 1.2, 35, s * 12, 2.38, -21, 0.46, s * 0.06);
  plate(red, 2, 1.5, 34, s * 11.5, 2.5, -21, 0.15, s * 0.06);
  plate(gun, 4.5, 2, 38, s * 13, 0, -57, 0.64, -s * 0.09);
  plate(bone, 4.1, 1.2, 34, s * 13, 1.28, -58, 0.38, -s * 0.09);
  for (const v of [-1, 1]) {
    const x = s * 15,
      y = 3.75 * v;
    drum(gun, 4.07, 34, x, y, -16, 3.15, 12);
    drum(iron, 3.18, 13, x, y, -39.5, 1.32, 12);
    for (let n = 0; n < 7; n++) {
      const r = 4.1 - n * 0.136;
      drum(
        n === 1 || n === 5 ? red : n === 6 ? bone : iron,
        r,
        4.55,
        x,
        y,
        -1.64 - 4.8 * n,
        r - 0.12,
        12,
      );
      drum(voids, r + 0.08, 0.25, x, y, 0.42 - 4.8 * n);
    }
    for (let a = 0; a < 12; a++) {
      const angle = (a * Math.PI) / 6;
      plate(
        a % 3 ? bone : gun,
        1.49,
        0.36,
        22,
        x - Math.sin(angle) * 3.93,
        y + Math.cos(angle) * 3.93,
        -14,
        0.09,
        0,
        angle,
      );
    }

    // Alternating ceramic shields, feed lines and recessed turbine vanes.
    for (let a = 0; a < 28; a++) {
      const angle = (a * Math.PI) / 14,
        c = Math.cos(angle),
        b = -Math.sin(angle);
      plate(
        a % 3 ? iron : bone,
        0.18,
        0.86,
        0.15,
        x + b * 2.79,
        y + c * 2.79,
        5.24,
        0,
        0,
        angle + 0.48,
      );
      plate(
        gun,
        0.41,
        0.32,
        0.24,
        x + b * 3.54,
        y + c * 3.54,
        5.21,
        0,
        0,
        angle,
      );
      drum(
        a % 7 ? bone : lamp,
        0.061,
        0.11,
        x + b * 3.54,
        y + c * 3.54,
        5.36,
        0.061,
        6,
      );
    }
    for (let a = 0; a < 12; a++) {
      const angle = (a * Math.PI) / 6,
        c = Math.cos(angle),
        b = -Math.sin(angle);
      for (let j = 0; j < 5; j++) {
        const r = 4.13 - j * 0.055;
        plate(
          (a + j) % 7 ? gun : iron,
          1.04,
          0.23,
          3.92,
          x + b * r,
          y + c * r,
          -3 - j * 4.38,
          0,
          0,
          angle,
        );
        plate(
          bone,
          0.67,
          0.06,
          2.63,
          x + b * (r + 0.13),
          y + c * (r + 0.13),
          -3.42 - j * 4.38,
          0,
          0,
          angle,
        );
      }
      if (!compact)
        drum(bone, 0.099, 22, x + b * 4.21, y + c * 4.21, -11, 0.08, 8);
    }
    drum(voids, 3.86, 4.5, x, y, 2.66, 3.92);
    for (let i = 0; i < 4; i++)
      drum(i === 1 ? flare : gun, 4.08, 0.38, x, y, 1.2 + i * 0.86);
    ring(iron, 3.7, 0.26, x, y, 5);
    ring(flare, 3.14, 0.28, x, y, 5.09);
    ring(flare, 2.59, 0.11, x, y, 5.12);
    drum(flare, 2.31, 0.22, x, y, 5.09);
    drum(lamp, 1.77, 0.21, x, y, 5.24);
    for (let a = 0; a < 24; a++) {
      const angle = (a * Math.PI) / 12;
      plate(
        iron,
        0.34,
        0.67,
        2.9,
        x - Math.sin(angle) * 3.82,
        y + Math.cos(angle) * 3.82,
        4,
        0,
        0,
        angle,
      );
    }
  }
  // knife-edge radiators, flight fins and service gantries
  for (let k = 0; k < 4; k++) {
    plate(
      k === 0 ? red : iron,
      1.28,
      0.82,
      28 - k * 3,
      s * (19.5 + k * 1.3),
      0,
      -24 + k * 2,
      0.12,
      -s * 0.39,
    );
    plate(
      voids,
      0.32,
      0.89,
      27 - k * 3,
      s * (19.6 + k * 1.3),
      0,
      -24 + k * 2,
      0,
      -s * 0.39,
    );
  }
  // Tapered vertical stabilizers built from beveled airfoils.
  const fin = new T.Shape();
  fin.moveTo(-22, 0);
  fin.lineTo(-9, 0);
  fin.lineTo(-1, 9);
  fin.lineTo(-4, 9);
  fin.closePath();
  const blade = new T.ExtrudeGeometry(fin, {
    depth: 0.6,
    bevelSize: 0.13,
    bevelThickness: 0.11,
    bevelSegments: 2,
  });
  put(iron, blade, 15 * s, 6.31, 0, 0, -Math.PI / 2, -s * 0.39);
  plate(flare, 0.42, 0.32, 2.85, s * 18.1, 14.59, -2.4, 0, 0, -s * 0.39);
  for (let j = 0; j < 4; j++)
    plate(
      j === 0 ? red : gun,
      0.64,
      0.5,
      9 - j,
      s * (15 + j * 0.36),
      7 + j * 0.88,
      -13.9 + j * 1.18,
      0,
      0,
      -s * 0.39,
    );
  for (let i = 0; i < 18; i++) {
    const z = -29 + i * 1.53;
    plate(voids, 1.6, 0.48, 0.78, s * 8.6, 3.48, z);
    plate(i % 6 ? bone : red, 1.4, 0.3, 0.47, s * 8.6, 3.78, z);
    plate(iron, 0.14, 0.36, 1.45, s * 8.5, 4.13, z);
  }
  for (let k = 0; k < 12; k++) {
    plate(iron, 0.52, 0.36, 2.61, s * 6.5, 2.86, -k * 2.81);
    plate(gun, 1.22, 0.88, 0.16, s * 6.45, 2.35, -k * 2.81);
    plate(lamp, 0.35, 0.09, 0.135, s * 6.6, 2.49, 0.9 - k * 0.24);
  }
  // Detachable sensor and communications arrays along the forward spine.
  for (let j = 0; j < 3; j++) {
    const z = -52 - j * 11,
      x = s * (12.96 - j * 0.92);
    plate(gun, 2.8, 3.1, 9.5, x, 1.41, z, 0.58, -s * 0.09);
    plate(j === 2 ? red : iron, 3.11, 2.81, 7.9, x, 1.85, z, 0.62, -s * 0.09);
    plate(bone, 2.14, 0.44, 6.7, x, 3.32, z, 0.15, -s * 0.09);
    for (let k = 0; k < 9; k++)
      plate(gun, 1.72, 0.18, 0.32, x, 3.56, z + k * 0.61 - 2.54);
  }
  for (let i = 0; i < 10; i++) {
    plate(gun, 0.53, 1.9, 0.68, s * 10.29, 0, -80 - i * 1.9, 0, 0, s * 0.15);
    plate(lamp, 0.15, 0.19, 0.82, s * 10.6, 0.4, -80 - i * 1.9);
  }
  // Stern latches, pressure housings and egress lighting.
  for (const sign of [-1, 1]) {
    plate(gun, 3.93, 3.5, 0.4, s * 6.29, sign * 2.43, 0.72, 0.21);
    plate(iron, 3.49, 3, 0.48, s * 6.29, sign * 2.43, 0.79, 0.17);
    plate(voids, 2.82, 2.23, 0.52, s * 6.29, sign * 2.43, 0.86, 0.16);
    for (let n = 0; n < 8; n++)
      plate(
        n === 1 ? red : gun,
        2.59,
        0.14,
        0.16,
        s * 6.29,
        sign * 2.43 - 0.91 + n * 0.255,
        1.18,
      );
    plate(red, 0.26, 3.36, 0.17, s * 4.03, sign * 2.14, 0.78);
    plate(lamp, 1.7, 0.14, 0.23, s * 2.58, sign * 3.52, 0.88);
  }

  plate(iron, 2.2, 2.2, 26, s * 10, 0, -88, 0.4);
  drum(iron, 0.29, 21, s * 10, 0, -105);
  drum(lamp, 0.24, 0.48, s * 10, 0, -115.45);
  for (let j = 0; j < 6; j++) {
    plate(
      gun,
      0.56,
      5.2,
      10,
      s * (10.22 + j * 0.63),
      0.15,
      -50 + j * 0.95,
      0,
      -s * 0.6,
    );
    plate(
      j % 2 ? bone : iron,
      0.53,
      0.46,
      9.9,
      s * (10.22 + j * 0.63),
      2.75,
      -50 + j * 0.95,
      0,
      -s * 0.6,
    );
  }
  for (const y of [-1, 1]) {
    plate(iron, 5.7, 5.7, 1.4, s * 6.6, y * 2.6, 0, 0.6);
    plate(gun, 8.5, 2.6, 1.4, s * 4.3, y * 4.12, 0, 0.45);
  }
}
for (let i = 0; i < 8; i++) {
  plate(
    i === 5 ? red : i === 4 ? voids : iron,
    10 - i * 0.7,
    1,
    27 - 2.3 * i,
    0,
    6.3 + i * 0.78,
    -30 + i * 0.46,
    0.43,
  );
}
for (let i = -4; i <= 4; i++) {
  plate(lamp, 0.49, 0.33, 0.14, i * 0.69, 9.42, -19.14);
  plate(iron, 0.14, 3 + ((i * i) % 7), 0.24, i * 0.56, 12, -29 + i * 0.45);
}
for (let k = 0; k < 16; k++) {
  plate(k % 4 === 0 ? red : gun, 6, 0.45, 1.3, 0, 6.34, -61 - k * 2.39);
}
for (const [mat, list] of finishes) {
  const mesh = new T.Mesh(mergeGeometries(list), mat);
  mesh.name = mat.name;
  hull.add(mesh);
}
bakeOcclusion(hull);
const binary = await new GLTFExporter().parseAsync(hull, { binary: true });
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const document = await io.readBinary(new Uint8Array(binary));
await document.transform(
  weld(),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
fs.writeFileSync(
  compact ? "public/odyssey-lite.glb" : "public/odyssey.glb",
  await io.writeBinary(document),
);
