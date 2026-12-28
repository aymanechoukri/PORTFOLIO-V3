import * as T from "three";
import { add, part, box, metal, light, batch } from "./model";
import { glow, imageMap } from "./universe";
import { projects } from "../data";

export function decks(
  scene: T.Scene,
  flare: T.Texture,
  mobile: boolean,
  refresh: () => void,
) {
  const panel = metal(0x51545a, 0.43, 0.52),
    edge = metal(0x9c9da2, 0.32),
    carbon = metal(0x17191f),
    seal = metal(0x07080a, 0.64, 0.22),
    deck = metal(0x262933, 0.26),
    trim = metal(0x8c0a11);
  const red = light(0xff272d),
    white = light(0xfff3e4),
    warm = light(0xf58358),
    slate = light(0x8197aa);
  const rooms: { start: number; end: number; group: T.Group }[] = [];
  const doors: { group: T.Group; leaves: T.Group[]; distance: number }[] = [];

  const shadow = new T.MeshBasicMaterial({
    map: flare,
    color: 0x000000,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const contactShade = (
    group: T.Group,
    width: number,
    depth: number,
    x: number,
    z: number,
  ) => {
    const shade = part(
      group,
      new T.PlaneGeometry(width, depth),
      shadow,
      x,
      -2.52,
      z,
    );
    shade.rotation.x = -Math.PI / 2;
  };
  const maps: T.Texture[] = [];
  let disposed = false;
  const slab = (
    g: T.Group,
    m: T.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => part(g, new T.BoxGeometry(w, h, d), m, x, y, z);
  function line(g: T.Group, m: T.Material, points: number[][], r: number) {
    part(
      g,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        16,
        r,
        6,
        false,
      ),
      m,
    );
  }
  function consoleBank(g: T.Group, x: number, z: number, width: number) {
    const table = add(g, new T.Group(), x, -2.24, z);
    contactShade(g, width * 1.65, 4, x, z);
    box(table, carbon, width, 0.88, 1.32, 0.13, 0, -0.38, 0);
    box(
      table,
      panel,
      width - 0.11,
      0.22,
      1.24,
      0.07,
      0,
      0.17,
      0.02,
    ).rotation.x = 0.29;
    slab(table, seal, width - 0.34, 0.075, 0.87, 0, 0.31, 0.01).rotation.x =
      0.29;
    for (let i = 0; i < Math.floor(width * 6) - 4; i++) {
      const dx = -width / 2 + 0.38 + i * 0.16;
      for (let j = 0; j < 3; j++)
        slab(
          table,
          (i + j * 3) % 7 === 0 ? red : i % 4 ? carbon : slate,
          0.112,
          0.046,
          0.104,
          dx,
          0.43 - j * 0.056,
          -0.17 + j * 0.18,
        ).rotation.x = 0.29;
    }
    slab(table, red, width * 0.72, 0.034, 0.03, 0, -0.28, 0.68);
    batch(table);
  }
  function label(
    g: T.Group,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
  ) {
    const c =
      typeof OffscreenCanvas === "function"
        ? new OffscreenCanvas(512, 100)
        : document.createElement("canvas");
    c.width = 512;
    c.height = 100;
    const ctx = c.getContext("2d")!;
    ctx.font = "bold 54px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ddd8d4";
    ctx.fillText(text, 256, 70);
    const tex = new T.CanvasTexture(c);
    part(
      g,
      new T.PlaneGeometry(w, w / 5),
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      }),
      x,
      y,
      z,
    );
  }
  function screen(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    url: string,
    title: string,
  ) {
    const station = add(g, new T.Group(), x, y, z);
    station.rotation.y = -Math.sign(x) * 0.39;
    box(station, carbon, w + 0.56, h + 0.67, 0.48, 0.17, 0, 0, -0.22);
    box(station, edge, w + 0.25, h + 0.25, 0.18, 0.08, 0, 0, -0.04);
    box(station, seal, w + 0.19, h + 0.19, 0.16, 0.075, 0, 0, -0.014);
    slab(station, red, 0.043, h * 0.85, 0.042, -w / 2 - 0.22, 0, 0.015);
    slab(station, red, w * 0.31, 0.023, 0.04, w * 0.26, h / 2 + 0.205, 0.015);
    label(station, title, -w * 0.25, h / 2 + 0.21, 0.03, 1.68);
    for (const s of [-1, 1]) {
      slab(station, carbon, 0.19, 6.9, 0.26, s * w * 0.4, -y, -0.54);
      slab(station, trim, 0.055, 6.8, 0.07, s * w * 0.4, -y, -0.38);
      line(
        station,
        seal,
        [
          [s * w * 0.37, -h / 2, -0.39],
          [s * w * 0.36, -2.18, -0.6],
          [s * w * 0.49, -2.48, -0.22],
          [s * w * 0.51, -3.15, 0.3],
        ],
        0.06,
      );
    }
    batch(station);
    const mat = new T.MeshBasicMaterial({ color: 0x111318 });
    part(station, new T.PlaneGeometry(w, h), mat, 0, 0, 0.077);

    imageMap(url)
      .then((map) => {
        if (disposed) {
          map.dispose();
          return;
        }
        maps.push(map);
        map.anisotropy = 4;
        mat.color.set(0xffffff);
        mat.map = map;
        mat.needsUpdate = true;
        refresh();
      })
      .catch(() => refresh());
    if (x > 0) consoleBank(station, 0, 0.18, w * 0.87);
  }
  // Modular pressure shell. Narrow service tunnels share the same axial floor
  // and pipe runs with the wider work decks.
  for (const [start, end, half] of [
    [0, 5, 2.65],
    [5, 39, 7.68],
    [39, 45, 2.65],
    [45, 59, 7.68],
    [59, 65, 2.65],
    [65, 81, 7.68],
    [81, 87, 2.65],
    [87, 100, 7.68],
  ]) {
    const g = add(scene, new T.Group()),
      length = end - start,
      mid = -(start + end) / 2;
    rooms.push({ group: g, start, end });
    const narrow = half < 3,
      count = Math.round(length / (narrow ? 1.5 : 3.2)),
      pitch = length / count,
      high = narrow ? 2.4 : 3.6;
    slab(g, seal, half * 2, 0.22, length, 0, -2.79, mid);
    slab(g, seal, half * 2, 0.21, length, 0, high + 0.1, mid);
    for (let i = 0; i < count; i++) {
      const z = -start - (i + 0.5) * pitch;
      slab(g, deck, 3.14, 0.13, pitch - 0.048, 0, -2.64, z);
      slab(g, panel, 2.92, 0.12, pitch - 0.14, 0, high - 0.05, z);
      slab(g, carbon, 2.62, 0.13, pitch * 0.5, 0, high - 0.11, z);
      for (const s of [-1, 1]) {
        slab(
          g,
          carbon,
          half - 1.62,
          0.14,
          pitch - 0.04,
          s * (half / 2 + 0.8),
          -2.65,
          z,
        );
        // Recessed floor joints, tie downs and side-wall instrument trays.
        slab(g, seal, 0.13, 0.035, pitch * 0.9, s * 1.3, -2.568, z);
        slab(g, edge, 0.8, 0.036, 0.038, s * 0.69, -2.573, z + pitch * 0.42);
        if (!narrow) {
          slab(g, seal, 0.1, 1.45, pitch * 0.69, s * (half - 0.18), 1.34, z);
          slab(g, carbon, 0.11, 1.27, pitch * 0.62, s * (half - 0.24), 1.34, z);
          for (let vent = 0; vent < 5; vent++) {
            slab(
              g,
              vent === 0 && i % 3 === 0 ? warm : seal,
              0.08,
              0.064,
              pitch * 0.49,
              s * (half - 0.32),
              1.69 - vent * 0.177,
              z,
            );
          }
          slab(g, edge, 0.26, 0.09, pitch * 0.93, s * (half - 0.36), -0.77, z);
          slab(
            g,
            carbon,
            1.24,
            0.32,
            0.17,
            s * (half - 0.92),
            high - 1.22,
            z,
          ).rotation.z = -s * 0.76;
          slab(g, edge, 0.18, 0.05, 1.08, s * 3.12, -2.59, z);
        }
        slab(g, edge, 0.052, 0.038, pitch - 0.15, s * 1.48, -2.56, z);
        slab(
          g,
          i % 3 === 0 ? red : white,
          0.043,
          0.035,
          pitch * 0.69,
          s * 1.68,
          -2.56,
          z,
        );
        slab(
          g,
          carbon,
          0.08,
          high + 2.8,
          pitch,
          s * half,
          (high - 2.8) * 0.5,
          z,
        );
        slab(
          g,
          panel,
          0.16,
          high + 1.36,
          pitch - 0.14,
          s * (half - 0.06),
          (high - 2.74) * 0.5,
          z,
        );
        slab(g, carbon, 0.31, 0.43, pitch - 0.09, s * (half - 0.15), 0.06, z);
        slab(g, red, 0.029, 0.037, pitch - 0.24, s * (half - 0.32), 0.06, z);
        slab(
          g,
          carbon,
          half - 1.4,
          0.18,
          pitch - 0.12,
          s * (half / 2 + 0.7),
          high - 0.07,
          z,
        );
        slab(
          g,
          edge,
          0.42,
          1.27,
          pitch - 0.1,
          s * (half - 0.47),
          high - 0.51,
          z,
        ).rotation.z = -s * 0.83;
        slab(
          g,
          carbon,
          0.54,
          1.21,
          pitch - 0.13,
          s * (half - 0.43),
          -2.24,
          z,
        ).rotation.z = s * 0.76;
        slab(
          g,
          panel,
          0.42,
          high + 2.2,
          0.19,
          s * (half - 0.23),
          0.1,
          z - pitch * 0.44,
        );
        slab(g, seal, 0.34, 0.13, pitch - 0.11, s * 1.14, high - 0.21, z);
        slab(
          g,
          i % 4 === 2 ? red : white,
          0.15,
          0.052,
          pitch * 0.68,
          s * 1.14,
          high - 0.29,
          z,
        );
        for (let j = 0; j < (mobile ? 3 : 7); j++)
          slab(
            g,
            seal,
            0.47,
            0.031,
            0.06,
            s * 0.97,
            -2.563,
            z + pitch * 0.32 - j * 0.105,
          );
        if (!narrow) {
          slab(g, carbon, 1.48, 0.49, pitch - 0.1, s * 4.95, high - 0.29, z);
          slab(g, red, 0.052, 0.03, pitch - 0.22, s * 5.22, high - 0.544, z);
        }
      }
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++)
        line(
          g,
          j === 2 ? trim : carbon,
          [
            [s * (half - 0.52 - j * 0.19), high - 0.87, -start],
            [s * (half - 0.62 - j * 0.19), high - 1.08, mid],
            [s * (half - 0.52 - j * 0.19), high - 0.87, -end],
          ],
          0.083,
        );
    batch(g);
  }
  for (const distance of [0, 5, 39, 45, 59, 65, 81, 87]) {
    const g = add(scene, new T.Group(), 0, 0, -distance);
    const leaves: T.Group[] = [];
    doors.push({ distance, group: g, leaves });
    for (const s of [-1, 1]) {
      box(g, carbon, 6.05, 7.62, 0.66, 0.15, s * 5.12, 0.53, 0);
      box(g, panel, 5.76, 6.82, 0.3, 0.15, s * 5.34, 0.42, 0.31);
      box(g, edge, 0.24, 5.08, 0.49, 0.06, s * 2.12, -0.1, 0.49);
      box(g, red, 0.058, 4.4, 0.09, 0.02, s * 2.09, 0, 0.76);
      for (let i = 0; i < 7; i++)
        slab(g, carbon, 0.74, 0.1, 0.12, s * 3.12, 1.54 - 0.29 * i, 0.5);
      const leaf = add(g, new T.Group());
      leaves.push(leaf);
      box(leaf, panel, 2.07, 4.88, 0.24, 0.055, 0, -0.15, 0);
      box(leaf, carbon, 1.77, 4.44, 0.13, 0.055, 0, -0.15, 0.14);
      slab(leaf, trim, 1.83, 0.42, 0.048, 0, -0.08, 0.217);
      slab(leaf, red, 0.041, 4.4, 0.045, -s * 0.89, -0.15, 0.26);
      slab(leaf, white, 0.48, 0.047, 0.041, 0, 0.06, 0.26);
      for (const y of [-1, 1])
        slab(leaf, panel, 0.89, 0.96, 0.088, s * 0.22, y * 1.47, 0.245);
      batch(leaf);
    }
    box(g, carbon, 5.8, 2.12, 0.56, 0.08, 0, 3.29, 0);
    slab(g, white, 3.81, 0.075, 0.24, 0, 2.28, 0.42);
    label(
      g,
      distance === 0
        ? "AC  /  AIRLOCK"
        : distance < 39
          ? "01  COMMAND"
          : distance < 59
            ? "02  QUARTERS"
            : distance < 81
              ? "03  REACTOR"
              : "04  COMMS",
      0,
      2.82,
      0.33,
      3,
    );
    batch(g);
  }

  const command = rooms[1].group;
  projects.forEach((p, i) =>
    screen(
      command,
      4.1,
      0.33,
      -16 - i * 10,
      5.45,
      p.screen ? 3.41 : 3.07,
      p.screen ?? p.image,
      "AC  /  0" + (i + 1),
    ),
  );
  for (const distance of [13, 23, 33, 52, 74, 98]) {
    const parent = rooms.find(
      (r) => distance > r.start && distance < r.end,
    )!.group;
    const bank = add(parent, new T.Group(), -5.68, 0, -distance);
    bank.rotation.y = 0.72;
    consoleBank(bank, 0, 0, 3.18);
    for (let k = 0; k < 3; k++) {
      box(bank, seal, 0.94, 1.1, 0.15, 0.06, (k - 1) * 1.03, -0.72, 0);
      for (let i = 0; i < 9; i++)
        slab(
          bank,
          i % 4 === 0 ? red : slate,
          0.09 + 0.63 * Math.abs(Math.sin(50 * i + k)),
          0.022,
          0.02,
          (k - 1) * 1.03,
          -0.38 - i * 0.08,
          0.092,
        );
    }
    batch(bank);
  }
  screen(
    rooms[3].group,
    -4.11,
    0.14,
    -56,
    3.7,
    4.05,
    "/img-about.webp",
    "PILOT  /  AC",
  );
  const lab = rooms[5].group,
    reactor = add(lab, new T.Group(), 3.9, 0, -78);
  contactShade(lab, 7, 6, 3.9, -78);
  const rotors: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++)
      part(
        reactor,
        new T.CylinderGeometry(1.08 + k * 0.166, 1.18 + k * 0.156, 0.25, 48),
        k === 2 ? red : k % 2 ? carbon : panel,
        0,
        s * (1.64 + k * 0.25),
        0,
      );
    for (let k = 0; k < 3; k++)
      line(
        reactor,
        carbon,
        [
          [s * 0.9, 1.76, k * 0.17],
          [s * 2.01, 1.45, k * 0.17],
          [s * 2.01, -1.4, k * 0.17],
          [s * 0.9, -1.86, k * 0.17],
        ],
        0.072,
      );
  }
  batch(reactor);
  for (let i = 0; i < 4; i++)
    rotors.push(
      part(
        reactor,
        new T.TorusGeometry(0.9 + i * 0.18, 0.026, 6, 72),
        i % 2 ? red : edge,
      ),
    );
  part(
    reactor,
    new T.IcosahedronGeometry(0.68, 3),
    new T.MeshBasicMaterial({ color: 0xff3a35, wireframe: true }),
  );
  part(reactor, new T.SphereGeometry(0.48, 24, 16), white);
  glow(reactor, flare, 0xff1212, 0, 0, 0.81, 5.3, 5.3, 0.94);
  glow(reactor, flare, 0xff3825, 0, 0, 0.92, 10, 0.19, 1);
  const bridge = rooms[7].group;
  for (const s of [-1, 1]) {
    box(bridge, panel, 1.25, 8, 1, 0.25, s * 7.07, 0.22, -99.55);
    slab(bridge, edge, 0.16, 6.7, 0.35, s * 4.9, 0.34, -99.54).rotation.z =
      -0.13 * s;
    box(bridge, carbon, 15, 0.76, 0.76, 0.15, 0, s * 2.94, -99.54);
    slab(bridge, white, 12.5, 0.034, 0.17, 0, s * 2.59, -99.17);
  }
  consoleBank(bridge, 0, -98.8, 6.8);
  batch(bridge);
  const stand = add(bridge, new T.Group(), -2, -2.55, -98.06);
  for (const [y, r, m] of [
    [0.1, 0.88, carbon],
    [0.3, 0.74, red],
    [0.47, 0.79, panel],
    [0.72, 0.63, seal],
  ] as const)
    part(stand, new T.CylinderGeometry(r * 0.82, r, 0.31, 36), m, 0, y, 0);
  batch(stand);
  return {
    dispose() {
      disposed = true;
      maps.forEach((m) => m.dispose());
    },
    update(distance: number, time: number, small: boolean) {
      stand.position.x = small ? -1.04 : -2.06;
      stand.scale.set(small ? 0.64 : 1, small ? 2.23 : 1, small ? 0.64 : 1);
      for (const room of rooms)
        room.group.visible =
          distance > room.start - 16 && distance < room.end + 2;
      for (const door of doors) {
        door.group.visible =
          distance > (door.distance === 0 ? -110 : door.distance - 40) &&
          distance < door.distance + 3;
        const open =
          1 -
          T.MathUtils.smoothstep(Math.abs(distance - door.distance), 1.8, 7.4);
        door.leaves.forEach(
          (leaf, i) => (leaf.position.x = (i ? 1 : -1) * (1.042 + open * 2.28)),
        );
      }
      rotors.forEach((ring, i) =>
        ring.rotation.set(
          time * 0.35 + i * 0.78,
          i * 1.04 + time * 0.34,
          time * 0.23,
        ),
      );
    },
  };
}
