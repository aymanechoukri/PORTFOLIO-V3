import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const metal = (color: number, roughness = 0.32, metalness = 0.78) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
export const light = (color: number) => new T.MeshBasicMaterial({ color });
export function add<P extends T.Object3D>(
  parent: T.Object3D,
  obj: P,
  x = 0,
  y = 0,
  z = 0,
) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
export function part(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  m: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  return add(parent, new T.Mesh(geo, m), x, y, z);
}
export function box(
  parent: T.Object3D,
  m: T.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
) {
  return part(parent, new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z);
}
// Bake static subassemblies into one draw call per finish.
export function batch(group: T.Group) {
  const sets = new Map<T.Material, T.BufferGeometry[]>();
  for (const child of [...group.children]) {
    if (!(child instanceof T.Mesh)) continue;
    child.updateMatrix();
    const g = child.geometry.index
      ? child.geometry.toNonIndexed()
      : child.geometry;
    g.applyMatrix4(child.matrix);
    if (!sets.has(child.material)) sets.set(child.material, []);
    sets.get(child.material)!.push(g);
    child.removeFromParent();
    child.geometry.dispose();
  }
  sets.forEach((list, m) => {
    part(group, mergeGeometries(list), m);
    list.forEach((g) => g.dispose());
  });
}

export function robot(mobile: boolean) {
  const root = new T.Group(),
    body = add(root, new T.Group()),
    head = add(root, new T.Group(), 0, 0.47, 0);
  const carbon = metal(0x100e0f, 0.35),
    shell = metal(0x363437, 0.36),
    silver = metal(0x747273, 0.33),
    black = metal(0x080708, 0.48, 0.45),
    glass = metal(0x13080a, 0.13, 0.52);
  const ember = light(0xff3030),
    white = light(0xffd5c9);

  const arms: T.Group[] = [];
  const steps = mobile ? 24 : 56;
  function wheel(
    group: T.Group,
    m: T.Material,
    r: number,
    d: number,
    x: number,
    y: number,
    z: number,
    axis = "x",
  ) {
    const a = part(group, new T.CylinderGeometry(r, r, d, steps), m, x, y, z);
    if (axis === "x") a.rotation.z = Math.PI / 2;
    if (axis === "z") a.rotation.x = Math.PI / 2;
    return a;
  }
  function wire(group: T.Group, m: T.Material, r: number, points: number[][]) {
    part(
      group,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        mobile ? 12 : 24,
        r,
        mobile ? 5 : 8,
        false,
      ),
      m,
    );
  }
  // Each row describes height, horizontal radius, depth and the drop at the center seam.
  function hull(
    group: T.Group,
    m: T.Material,
    rows: number[][],
    from = -Math.PI,
    to = Math.PI,
  ) {
    const vertices: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    rows.forEach(([y, w, d, drop = 0], j) => {
      for (let i = 0; i <= steps; i++) {
        const a = from + ((to - from) * i) / steps,
          s = Math.sin(a),
          c = Math.cos(a);
        vertices.push(
          w * s,
          y - drop * Math.pow(Math.max(c, 0), 5),
          d * c * (1 + 0.17 * s * s),
        );
        uv.push(i / steps, j / (rows.length - 1));
        const k = j * (steps + 1) + i;
        if (j && i)
          indices.push(
            k - steps - 2,
            k - steps - 1,
            k,
            k - steps - 2,
            k,
            k - 1,
          );
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    part(group, g, m);
  }
  hull(head, carbon, [
    [-1, 0.38, 0.61],
    [-0.88, 0.56, 0.82],
    [-0.39, 0.89, 0.97],
    [0.12, 1, 1],
    [0.55, 0.96, 0.95],
    [0.9, 0.7, 0.68],
    [1.08, 0.32, 0.32],
    [1.1, 0, 0],
  ]);
  hull(
    head,
    glass,
    [
      [-0.35, 0.9, 1, 0.09],
      [-0.16, 1, 1.08, 0.1],
      [0.2, 1.02, 1.09, 0.12],
      [0.43, 1, 1.04, 0.12],
    ],
    -1.43,
    1.43,
  );
  const dome = [
    [0.23, 1.025, 1.11, 0.145],
    [0.255, 1.04, 1.127, 0.145],
    [0.32, 1.045, 1.12, 0.14],
    [0.55, 0.981, 1.03, 0.095],
    [0.76, 0.87, 0.89, 0.06],
    [0.935, 0.68, 0.69, 0.02],
    [1.07, 0.43, 0.45],
    [1.135, 0.2, 0.21],
    [1.15, 0, 0],
  ];

  // Split crown, raised sagittal keel and inset brow gaskets.
  hull(head, carbon, dome, -0.76, 0.76);
  for (const side of [-1, 1]) {
    const plated = dome.map(([h, w, d, drop]) => [
      h + 0.016,
      w * 1.023,
      d * 1.028,
      drop ?? 0,
    ]);
    hull(
      head,
      shell,
      plated,
      side < 0 ? -0.73 : 0.165,
      side < 0 ? -0.165 : 0.73,
    );
  }
  hull(
    head,
    silver,
    dome.map(([h, w, d, drop]) => [h + 0.03, w * 1.05, d * 1.05, drop ?? 0]),
    -0.115,
    0.115,
  );
  for (let i = 0; i < 6; i++) {
    const row = dome[2 + i];
    box(
      head,
      black,
      row[1] * 0.19,
      0.035,
      0.039,
      0.006,
      0,
      row[0] - (row[3] ?? 0) + 0.035,
      row[2] * 1.05,
    );
  }
  hull(
    head,
    silver,
    [
      [0.219, 1.03, 1.113, 0.145],
      [0.235, 1.035, 1.12, 0.145],
    ],
    -0.95,
    0.95,
  );
  hull(head, carbon, dome, 2.76, Math.PI * 2 - 2.76);
  hull(
    head,
    shell,
    [
      [-1.02, 0.38, 0.75],
      [-0.99, 0.44, 0.82],
      [-0.81, 0.57, 0.94],
      [-0.43, 0.84, 1.06, 0.13],
      [-0.255, 0.96, 1.095, 0.19],
      [-0.22, 0.96, 1.095, 0.19],
    ],
    -0.73,
    0.73,
  );
  hull(
    head,
    black,
    [
      [-0.97, 0.46, 0.84],
      [-0.88, 0.53, 0.92],
      [-0.61, 0.73, 1.04, 0.08],
    ],
    -0.29,
    0.29,
  );
  for (let i = 0; i < 3; i++)
    box(
      head,
      carbon,
      0.32 - i * 0.043,
      0.024,
      0.033,
      0.01,
      0,
      -0.73 - i * 0.065,
      1 - i * 0.032,
    );
  const eyes: T.Group[] = [],
    glows: T.Sprite[] = [];
  const texture =
    typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(128, 128)
      : document.createElement("canvas");
  texture.width = texture.height = 128;
  const ctx = texture.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#ff3525");
  grad.addColorStop(0.28, "#ff080899");
  grad.addColorStop(1, "#df000000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(texture);
  for (const s of [-1, 1]) {
    const arc = (m: T.Material, rows: number[][], a: number, b: number) =>
      hull(head, m, rows, s === 1 ? a : -b, s === 1 ? b : -a);
    arc(silver, dome, 0.77, 1.26);
    arc(
      black,
      [
        [0.38, 1.062, 1.116, 0.12],
        [0.412, 1.056, 1.109, 0.118],
      ],
      0.79,
      1.23,
    );
    arc(
      ember,
      [
        [0.391, 1.063, 1.117, 0.12],
        [0.405, 1.06, 1.115, 0.12],
      ],
      0.82,
      1.05,
    );
    arc(
      black,
      [
        [0.78, 0.868, 0.886, 0.053],
        [0.805, 0.84, 0.864, 0.049],
      ],
      0.81,
      1.22,
    );
    arc(
      black,
      [
        [0.56, 0.998, 1.04, 0.09],
        [0.78, 0.87, 0.89, 0.054],
        [0.96, 0.665, 0.687, 0.02],
        [1.09, 0.415, 0.448],
      ],
      0.53,
      0.552,
    );
    arc(
      carbon,
      [
        [-0.77, 0.63, 0.978],
        [-0.66, 0.716, 1.033, 0.036],
        [-0.42, 0.873, 1.085, 0.13],
        [-0.315, 0.97, 1.103, 0.18],
      ],
      0.58,
      0.62,
    );
    arc(shell, dome, 1.29, 2.76);
    arc(black, dome, 0.74, 0.77);
    arc(black, dome, 1.26, 1.29);
    arc(
      carbon,
      [
        [-0.97, 0.48, 0.82],
        [-0.81, 0.63, 0.95],
        [-0.4, 0.92, 1.05, 0.08],
        [-0.18, 1, 1.1, 0.19],
        [0.085, 1.04, 1.08, 0.26],
      ],
      0.76,
      1.65,
    );
    arc(
      silver,
      [
        [-0.9, 0.56, 0.89],
        [-0.82, 0.63, 0.95],
        [-0.48, 0.91, 1.07, 0.1],
      ],
      0.78,
      1.06,
    );

    // Overlapping cheek lames, mandibular pivots and breathing grille.
    for (let i = 0; i < 3; i++) {
      const cheek = box(
        head,
        i === 1 ? carbon : silver,
        0.19,
        0.48 - i * 0.048,
        0.12,
        0.036,
        s * (0.35 + i * 0.147),
        -0.627 + i * 0.084,
        1.015 - i * 0.052,
      );
      cheek.rotation.set(-0.32, s * 0.45, -s * 0.54);
      wheel(
        head,
        black,
        0.051,
        0.05,
        s * (0.45 + i * 0.135),
        -0.51 + i * 0.076,
        1.094 - i * 0.052,
        "z",
      );
    }
    const brow = box(
      head,
      silver,
      0.84,
      0.087,
      0.18,
      0.026,
      s * 0.484,
      0.1,
      1.041,
    );
    brow.rotation.order = "YXZ";
    brow.rotation.set(0.09, s * 0.36, s * 0.275);
    box(
      head,
      shell,
      0.133,
      0.45,
      0.129,
      0.033,
      s * 0.103,
      -0.384,
      1.113,
    ).rotation.z = s * 0.21;
    for (let j = 0; j < 5; j++)
      box(
        head,
        j === 0 ? ember : black,
        0.127,
        0.027,
        0.06,
        0.008,
        s * 0.1,
        -0.283 - j * 0.066,
        1.18,
      ).rotation.z = s * 0.15;
    const eye = add(head, new T.Group(), s * 0.445, -0.062, 1.036);
    eye.rotation.order = "YXZ";
    eye.rotation.y = s * 0.355;
    eye.rotation.z = s * 0.26;
    eyes.push(eye);
    for (const [m, w, h, z] of [
      [black, 0.735, 0.135, 0],
      [ember, 0.65, 0.078, 0.028],
      [white, 0.58, 0.04, 0.041],
    ] as const) {
      box(eye, m, w, h, 0.076, h / 2, 0, 0, z);
    }
    const halo = add(
      eye,
      new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
      0,
      0,
      0.13,
    );
    halo.scale.set(1.41, 0.64, 1);
    glows.push(halo);
    for (let i = 0; i < 5; i++)
      box(
        head,
        black,
        0.041,
        0.145,
        0.025,
        0.009,
        s * (0.728 + i * 0.027),
        0.49 + i * 0.015,
        0.778 - i * 0.05,
      ).rotation.set(-0.5, s * 0.85, -s * 0.27);
    for (const [m, r, x, d] of [
      [black, 0.58, 0.946, 0.26],
      [silver, 0.532, 1.054, 0.089],
      [carbon, 0.511, 1.105, 0.079],
      [black, 0.451, 1.164, 0.06],
      [ember, 0.383, 1.203, 0.029],
      [carbon, 0.362, 1.225, 0.034],
      [shell, 0.311, 1.249, 0.035],
      [black, 0.248, 1.271, 0.02],
      [carbon, 0.23, 1.286, 0.017],
    ] as const)
      wheel(head, m, r, d, s * x, 0.044, -0.055);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      box(
        head,
        i % 6 === 0 ? silver : black,
        0.028,
        0.068,
        0.029,
        0.005,
        s * 1.201,
        0.044 + 0.446 * Math.cos(a),
        -0.055 + 0.446 * Math.sin(a),
      ).rotation.x = a;
    }
    box(head, silver, 0.017, 0.038, 0.184, 0.007, s * 1.299, 0.044, -0.055);
    for (let i = 0; i < 3; i++)
      wire(body, i === 1 ? silver : carbon, 0.045, [
        [s * (0.53 + i * 0.12), -0.21, -0.33],
        [s * (0.65 + i * 0.15), -0.75, -0.28],
        [s * (0.94 + i * 0.12), -0.91, 0.095],
        [s * 1.33, -1.5, 0.1],
      ]);
    const arm = add(body, new T.Group(), s * 1.64, -1.52, -0.18);
    arm.rotation.z = -s * 0.42;
    wheel(arm, carbon, 0.67, 1, 0, -0.34, 0, "y");
    hull(arm, shell, [
      [-0.21, 0.76, 0.81],
      [-0.17, 0.81, 0.85],
      [0.08, 0.77, 0.81],
      [0.33, 0.65, 0.69],
      [0.48, 0.43, 0.49],
      [0.56, 0.12, 0.18],
      [0.56, 0, 0],
    ]);
    hull(arm, black, [
      [-0.34, 0.77, 0.8],
      [-0.22, 0.78, 0.83],
    ]);
    hull(arm, silver, [
      [-0.61, 0.76, 0.8],
      [-0.35, 0.81, 0.84],
    ]);
    wheel(arm, black, 0.31, 0.11, s * 0.72, -0.15, 0);
    wheel(arm, silver, 0.24, 0.12, s * 0.74, -0.15, 0);
    for (let i = 0; i < 4; i++)
      box(
        arm,
        black,
        0.045,
        0.19,
        0.08,
        0.014,
        s * (0.14 + i * 0.078),
        0.005,
        0.79 - i * 0.025,
      ).rotation.z = -s * 0.34;

    arms.push(arm);
    // Upper arm ram and forked elbow. The forearm folds toward the console.
    for (const side of [-1, 1]) {
      const x = side * 0.315;
      wheel(arm, black, 0.166, 0.82, x, -0.93, 0, "y");
      wheel(arm, silver, 0.092, 0.55, x, -1.44, 0, "y");
      for (let j = 0; j < 4; j++)
        wheel(
          arm,
          j === 2 ? silver : shell,
          0.184,
          0.049,
          x,
          -0.93 - j * 0.085,
          0,
          "y",
        );
    }
    wheel(arm, shell, 0.34, 1.03, 0, -1.72, 0);
    wheel(arm, black, 0.25, 1.05, 0, -1.72, 0);
    wheel(arm, silver, 0.135, 1.08, 0, -1.72, 0);
    wire(arm, carbon, 0.063, [
      [0.21 * s, -0.51, 0.35],
      [0.44 * s, -1.23, 0.41],
      [0.33 * s, -1.74, 0.23],
      [0, -1.72, 0.61],
    ]);
    const wrist = add(arm, new T.Group(), 0, -1.72, 0);
    wrist.rotation.order = "YXZ";
    wrist.rotation.set(s > 0 ? -0.82 : -0.42, -s * 0.35, 0);
    wheel(wrist, carbon, 0.313, 1.54, 0, 0, 0.78, "z");
    box(wrist, shell, 0.745, 0.67, 1.13, 0.19, 0, 0, 0.75);
    box(wrist, silver, 0.48, 0.07, 0.89, 0.029, 0, 0.33, 0.75);
    for (let i = 0; i < 3; i++)
      wheel(
        wrist,
        i === 1 ? silver : black,
        0.284,
        0.098,
        0,
        0,
        1.39 + i * 0.104,
        "z",
      );
    box(wrist, carbon, 0.66, 0.32, 0.55, 0.083, 0, 0, 1.92);
    for (let f = 0; f < 4; f++) {
      const x = (f - 1.5) * 0.165;
      box(wrist, shell, 0.144, 0.115, 0.42, 0.035, x, 0.13, 1.94);
      let y = 0,
        z = 2.18;
      for (let j = 0; j < 3; j++) {
        const len = (f === 3 ? 0.166 : 0.2) - j * 0.022,
          angle = 0.28 + j * 0.63;
        wheel(wrist, silver, 0.073, 0.14, x, y, z);
        box(
          wrist,
          shell,
          0.124,
          0.14,
          len,
          0.037,
          x,
          y - len * 0.5 * Math.sin(angle),
          z + len * 0.5 * Math.cos(angle),
        ).rotation.x = angle;
        y -= len * Math.sin(angle);
        z += len * Math.cos(angle);
      }
    }
    wheel(wrist, silver, 0.117, 0.17, -s * 0.33, 0, 1.88);
    box(wrist, carbon, 0.18, 0.18, 0.36, 0.06, -s * 0.41, -0.09, 2).rotation.x =
      0.54;
    box(
      wrist,
      shell,
      0.16,
      0.16,
      0.28,
      0.053,
      -s * 0.33,
      -0.24,
      2.21,
    ).rotation.y = s * 0.54;
    batch(wrist);
    batch(arm);
    for (let i = 0; i < 3; i++) {
      wire(body, black, 0.072, [
        [s * 0.49, -0.95 + i * 0.115, 0.28],
        [s * 0.81, -0.98 + i * 0.115, 0.27],
        [s * 1.12, -1 + i * 0.115, 0.15],
        [s * 1.51, -1.36 + i * 0.115, 0.14],
      ]);
    }
    box(
      body,
      carbon,
      0.16,
      0.77,
      0.18,
      0.06,
      s * 0.515,
      -0.658,
      0.19,
    ).rotation.z = s * 0.24;
    box(
      body,
      silver,
      0.064,
      0.73,
      0.085,
      0.026,
      s * 0.506,
      -0.69,
      0.292,
    ).rotation.z = s * 0.24;
  }
  for (let i = 0; i < 9; i++)
    wheel(
      body,
      i === 6 ? ember : i % 2 ? silver : black,
      i % 2 ? 0.456 : 0.421,
      0.082,
      0,
      -0.34 - i * 0.079,
      0,
      "y",
    );
  hull(body, carbon, [
    [-3, 1.1, 0.69],
    [-1.7, 1.59, 0.91],
    [-1.22, 1.42, 0.82],
    [-0.9, 0.81, 0.64],
    [-0.87, 0.53, 0.52],
  ]);
  hull(body, silver, [
    [-1.18, 1.27, 0.93, 0.22],
    [-0.99, 1.08, 0.869, 0.23],
    [-0.82, 0.78, 0.721, 0.17],
    [-0.81, 0.54, 0.545, 0.14],
  ]);
  hull(body, black, [
    [-2.7, 1.33, 0.91],
    [-1.6, 1.57, 1, 0.33],
    [-1.08, 1.37, 0.9, 0.31],
  ]);
  hull(
    body,
    shell,
    [
      [-1.79, 1.49, 1.01, 0.5],
      [-1.51, 1.6, 1.07, 0.44],
      [-1.17, 1.49, 0.968, 0.31],
      [-1.1, 1.36, 0.923, 0.31],
    ],
    -1.2,
    1.2,
  );
  hull(
    body,
    carbon,
    [
      [-1.65, 1.63, 1.112, 0.43],
      [-1.4, 1.63, 1.075, 0.39],
    ],
    -1.1,
    1.1,
  );
  hull(
    body,
    ember,
    [
      [-1.52, 1.651, 1.113, 0.39],
      [-1.49, 1.651, 1.113, 0.39],
    ],
    -0.65,
    0.65,
  );
  for (const [m, r, z] of [
    [black, 0.31, 1.05],
    [silver, 0.259, 1.1],
    [carbon, 0.225, 1.14],
    [ember, 0.168, 1.2],
    [black, 0.14, 1.22],
    [white, 0.096, 1.24],
  ] as const)
    wheel(body, m, r, 0.06, 0, -1.86, z, "z");

  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (0.37 + i * 0.115);
      wheel(
        body,
        i === 0 ? silver : black,
        0.059,
        0.7,
        x,
        -0.681,
        0.414,
        "y",
      ).rotation.z = side * 0.38;
      wheel(
        body,
        carbon,
        0.078,
        0.285,
        x + side * 0.065,
        -0.817,
        0.414,
        "y",
      ).rotation.z = side * 0.38;
      box(
        body,
        silver,
        0.55,
        0.053,
        0.18,
        0.021,
        side * 0.907,
        -1.34 - i * 0.124,
        0.899,
      ).rotation.z = side * 0.37;
    }
  }
  batch(head);
  batch(body);
  return { root, head, eyes, glows, arms };
}
