import * as T from "three";
import { add, part, box, batch, metal, light } from "./model";
import { glow } from "./universe";

export function companion(flare: T.Texture) {
  const body = new T.Group(),
    head = add(body, new T.Group(), 0, 0.09);
  const alloy = metal(0x737985, 0.29),
    trim = metal(0xb7bcc7, 0.24),
    carbon = metal(0x18191f, 0.45, 0.48),
    glass = metal(0x090710, 0.12, 0.38),
    red = light(0xff1626),
    hot = light(0xffebe1);
  const ring = (r: number, t: number) => new T.TorusGeometry(r, t, 8, 40);
  const shell = (m: T.Material, r: number, start: number, length: number) =>
    part(
      head,
      new T.SphereGeometry(r, 36, 18, 0, Math.PI * 2, start, length),
      m,
    );
  shell(carbon, 0.64, 0, Math.PI);
  shell(alloy, 0.69, 0, 1.16);
  shell(trim, 0.68, 1.17, 0.055);
  shell(alloy, 0.675, 1.93, 0.81);
  shell(carbon, 0.68, 2.76, 0.26);
  for (let i = -2; i <= 2; i++)
    box(head, carbon, 0.052, 0.105, 0.07, 0.014, i * 0.09, 0.41, 0.53);
  part(
    head,
    new T.CylinderGeometry(0.385, 0.45, 0.25, 32),
    carbon,
    0,
    0,
    0.58,
  ).rotation.x = Math.PI / 2;
  part(head, ring(0.354, 0.043), trim, 0, 0, 0.704);
  part(head, ring(0.297, 0.029), red, 0, 0, 0.729);
  part(head, new T.SphereGeometry(0.286, 32, 16), glass, 0, 0, 0.685).scale.z =
    0.48;
  part(head, ring(0.165, 0.033), red, 0, 0, 0.812);
  part(head, new T.SphereGeometry(0.112, 20, 12), hot, 0, 0, 0.84);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    part(
      head,
      new T.CircleGeometry(0.018, 6),
      carbon,
      0.355 * Math.cos(a),
      0.355 * Math.sin(a),
      0.75,
    );
  }
  const jets: T.Sprite[] = [];
  for (const s of [-1, 1]) {
    const x = 0.795 * s;
    part(
      head,
      new T.CylinderGeometry(0.245, 0.245, 0.165, 20),
      carbon,
      s * 0.64,
      0,
      0,
    ).rotation.z = Math.PI / 2;
    box(body, alloy, 0.336, 0.68, 0.51, 0.125, x, -0.08, 0).rotation.z =
      s * 0.14;
    box(body, carbon, 0.21, 0.37, 0.11, 0.04, x, -0.06, 0.238);
    for (let i = 0; i < 3; i++)
      box(
        body,
        i === 0 ? red : trim,
        0.142,
        0.025,
        0.05,
        0.008,
        x,
        0.03 - i * 0.093,
        0.294,
      );
    for (let i = 0; i < 4; i++)
      part(
        body,
        new T.CylinderGeometry(0.15, 0.17, 0.077, 20),
        [carbon, trim, carbon, red][i],
        x,
        -0.38 - i * 0.077,
        0,
      );
    const plume = glow(body, flare, 0xff2010, x, -0.71, 0, 0.62, 1.12, 0.98);
    jets.push(plume);
    glow(body, flare, 0xffdfbc, x, -0.655, 0.02, 0.24, 0.54, 1);
  }
  // Recessed exhaust vents and running lights are visible when leading the camera.
  part(head, ring(0.285, 0.045), trim, 0, 0, -0.61);
  part(head, ring(0.222, 0.025), red, 0, 0, -0.633);
  for (const s of [-1, 1]) {
    box(body, carbon, 0.225, 0.37, 0.085, 0.03, s * 0.795, -0.06, -0.238);
    for (let i = 0; i < 3; i++)
      box(
        body,
        i === 0 ? red : trim,
        0.15,
        0.034,
        0.05,
        0.008,
        s * 0.795,
        0.03 - i * 0.093,
        -0.294,
      );
  }
  batch(head);
  batch(body);
  const eye = glow(head, flare, 0xff1212, 0, 0, 0.97, 1.62, 1.62, 0.88);
  const motes = new T.Float32BufferAttribute(new Float32Array(18 * 3), 3);
  const sparks = add(
    body,
    new T.Points(
      new T.BufferGeometry().setAttribute("position", motes),
      new T.PointsMaterial({
        color: 0xff4637,
        size: 1.35,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
      }),
    ),
  );
  sparks.frustumCulled = false;
  function update(
    t: number,
    bank: number,
    px: number,
    py: number,
    compact: boolean,
    yaw: number,
    pitch: number,
    dock: number,
  ) {
    head.rotation.set(
      0.09 + py * 0.22 * (1 - dock),
      0.29 * dock + px * 0.28 * (1 - dock) + 0.08 * Math.sin(t * 1.04),
      0.055 * Math.sin(t * 1.4),
    );
    body.rotation.set(
      pitch + 0.032 * Math.cos(t * 1.5),
      yaw,
      -bank * 0.24 + (0.065 - 0.045 * dock) * Math.sin(t * 1.9),
    );
    eye.material.opacity = 0.84 + 0.11 * Math.sin(t * 3);
    jets.forEach(
      (jet, i) =>
        (jet.scale.y =
          1.05 + 0.13 * Math.sin(t * 17 + i) + Math.abs(bank) * 1.15),
    );
    sparks.visible = !compact;
    if (!compact) {
      for (let i = 0; i < motes.count; i++) {
        const life = (t * 1.36 + i * 0.618) % 1;
        motes.setXYZ(
          i,
          (i % 2 ? 0.795 : -0.795) + life * 0.14 * Math.sin(i * 21 + t),
          -0.69 - life * 0.64,
          -life * bank * 0.74,
        );
      }
      motes.needsUpdate = true;
    }
  }
  return { body, update };
}

export function projector(flare: T.Texture, compact: boolean) {
  const root = new T.Group(),
    rings = add(root, new T.Group());
  const core = part(
    root,
    new T.SphereGeometry(0.414, 32, 16),
    metal(0xc10e19, 0.18, 0.36),
  );
  (core.material as T.MeshStandardMaterial).emissive.set(0x81000a);
  const arcs = Array.from({ length: 3 }, (_, i) => {
    const arc = part(
      rings,
      new T.TorusGeometry(
        0.65 + i * 0.15,
        i === 1 ? 0.018 : 0.012,
        6,
        64,
        Math.PI * 1.84,
      ),
      light(i === 1 ? 0xffb7ab : 0xff2233),
    );
    arc.rotation.order = "ZXY";
    arc.rotation.x = 0.66 + i * 0.31;
    return arc;
  });
  const points = [];
  for (let i = 0; i < (compact ? 44 : 125); i++) {
    const r = 0.56 + 0.49 * Math.sin(i * 23) ** 2,
      a = i * 2.4;
    points.push(Math.cos(a) * r, Math.sin(a) * r, Math.cos(17 * i) * 0.5);
  }
  const dust = add(
    rings,
    new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(points, 3),
      ),
      new T.PointsMaterial({
        color: 0xff9288,
        size: 1.35,
        sizeAttenuation: false,
      }),
    ),
  );
  glow(root, flare, 0xff1721, 0, 0, 0, 3, 3, 0.79);
  glow(root, flare, 0xff3523, 0, 0, 0.47, 1.7, 1.7, 0.98);
  glow(root, flare, 0xffded2, -0.1, 0.11, 0.5, 0.72, 0.72, 1);
  function update(t: number, power: number, boost: number) {
    rings.scale.setScalar((0.45 + power * 0.55) * (1 + boost * 0.14));
    arcs.forEach((arc, i) => {
      arc.rotation.z =
        i * 2.15 + t * (i === 1 ? -0.5 : 0.42) + boost + i * power;
      arc.rotation.y = 0.48 * Math.sin(t + i);
    });
    dust.rotation.z = -t * 0.27;
    core.scale.setScalar(0.97 + 0.07 * Math.sin(3 * t) + boost * 0.19);
  }
  return { root, update };
}

// A narrow fan of light travels from AC-01's chassis to the projected readout.
// It shares the room depth buffer, so bulkheads can occlude the beam.
export function transmission(scene: T.Scene) {
  const coords = new T.Float32BufferAttribute(new Float32Array(9), 3);
  const material = new T.MeshBasicMaterial({
    color: 0xff3540,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  });
  const fan = add(
    scene,
    new T.Mesh(
      new T.BufferGeometry().setAttribute("position", coords),
      material,
    ),
  );
  fan.frustumCulled = false;
  const target = new T.Vector3(),
    side = new T.Vector3();
  const ray = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineBasicMaterial({
      color: 0xff4751,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  ray.frustumCulled = false;
  scene.add(ray);
  return (
    camera: T.PerspectiveCamera,
    origin: T.Vector3,
    signal: import("./scene").Frame["signal"],
    t: number,
  ) => {
    ray.visible = fan.visible = !!signal && signal.strength > 0;
    if (!signal || !fan.visible) return;
    camera.updateMatrixWorld();
    target.set(signal.x, signal.y, 0.92).unproject(camera);
    side.set(0.026, 0, 0).applyQuaternion(camera.quaternion);
    coords.setXYZ(0, origin.x, origin.y, origin.z);
    coords.setXYZ(1, target.x - side.x, target.y - side.y, target.z - side.z);
    coords.setXYZ(2, target.x + side.x, target.y + side.y, target.z + side.z);
    coords.needsUpdate = true;
    const endpoints = ray.geometry.attributes.position;
    endpoints.setXYZ(0, origin.x, origin.y, origin.z);
    endpoints.setXYZ(1, target.x, target.y, target.z);
    endpoints.needsUpdate = true;
    ray.material.opacity = signal.strength * 0.52;
    material.opacity = signal.strength * (0.105 + 0.025 * Math.cos(t * 5));
  };
}
