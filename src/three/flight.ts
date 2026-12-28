import * as T from "three";

// Distance runs along the ship's negative Z axis. All door crossings lie on
// the central spine. The exterior approach is curved away from the engines.
const waypoints = [
  [-94, 40, 46],
  [-62, 25, 61],
  [-22, 11, 54],
  [-3, 2, 31],
  [0, 0, 12],
  [0, 0, 3],
  [0, 0, -3],
  [-0.5, 0.05, -9],
  [0.24, 0.15, -14],
  [-0.15, -0.1, -19],
  [-0.45, 0, -24],
  [0.25, 0.16, -29],
  [0, 0.05, -35],
  [0, 0, -40],
  [0, 0, -44],
  [0.44, 0, -49],
  [0, 0, -55],
  [0, 0, -61],
  [0, 0, -66],
  [-0.42, 0.1, -71],
  [0, 0, -77],
  [0, 0, -82],
  [0, 0, -86],
  [0, 0.1, -90],
  [-0.4, 0, -94],
];
const path = new T.CatmullRomCurve3(waypoints.map((p) => new T.Vector3(...p)));
const look = new T.CatmullRomCurve3(
  waypoints.map(([x, y, z], i) => {
    const exterior = [
      [0, 0, -42],
      [0, 0, -26],
      [0, 0, -9],
      [0, 0, -2],
    ];
    if (i < 4) return new T.Vector3(...exterior[i]);
    return new T.Vector3(
      i === 15 ? -0.8 : [7, 9, 11, 19].includes(i) ? 1.05 : x * 0.3,
      y * 0.2,
      z - 8,
    );
  }),
);

export function pose(
  camera: T.PerspectiveCamera,
  step: number,
  age: number,
  aspect: number,
  x: number,
  y: number,
  time = 0,
  stacked = aspect < 0.88,
  viewportHeight = 900,
) {
  const t = step / (waypoints.length - 1),
    pos = path.getPoint(t),
    aim = look.getPoint(t);
  const opening = 1 - T.MathUtils.smoothstep(step, 0, 3.6);
  // Match the HTML layout at each monitor, including portrait tablets.
  // Blend the lens only, leaving the flight path and door crossings untouched.
  const monitor =
    1 -
    T.MathUtils.smoothstep(
      Math.min(Math.abs(step - 7), Math.abs(step - 9), Math.abs(step - 11)),
      0,
      0.95,
    );
  const narrow = T.MathUtils.lerp(
    1 - T.MathUtils.smoothstep(aspect, 0.66, 1.26),
    stacked ? 1 : 0,
    monitor,
  );
  const intro = Math.pow(1 - age, 3);
  const dock = 1 - T.MathUtils.smoothstep(step, 2.8, 5);
  pos.x += opening * (x * 2.5 - 8 * intro);
  pos.y += opening * (-y * 1.6 + 17 * intro);
  pos.z += opening * (intro * 14 + Math.max(0, 1.55 - aspect) * 44);

  // Work in the vessel frame. The chase rig banks relative to the ship,
  // then locks to its spine before the first physical pressure door.
  pos.x += opening * (-8 + 4.6 * Math.sin(time * 0.38));
  pos.y +=
    opening * (2.85 * Math.sin(time * 0.57) + 0.025 * Math.sin(time * 37));
  pos.z += opening * (9 + 3.6 * Math.sin(time * 0.31));
  aim.y += opening * 1.04 * Math.sin(time * 0.48);
  const room = Math.max(
    ...[7, 9, 11, 15, 19, 24].map(
      (n) => 1 - T.MathUtils.smoothstep(Math.abs(step - n), 0, 0.96),
    ),
  );
  const side = step > 14 && step < 16 ? -1 : 1;
  aim.x += narrow * room * side * (step > 23 ? 0 : 3.55) + x * 0.12;
  aim.y -= y * 0.1;
  camera.position.copy(pos);
  camera.fov =
    T.MathUtils.lerp(62, 44, dock) +
    opening * 4.8 * (1 - narrow) +
    narrow * (25 + room * 4);
  // Maintain enough horizontal field of view for the complete screen.
  const minAspect = stacked ? 0.41 : 1.63;
  const widening = Math.max(1, minAspect / aspect);
  camera.zoom = 1 / T.MathUtils.lerp(1, widening, monitor);
  camera.aspect = aspect;
  camera.lookAt(aim);
  camera.rotateZ(
    opening * (0.125 + 0.048 * Math.sin(time * 0.49) + intro * 0.06) -
      Math.sin(step * Math.PI) * 0.014,
  );
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] =
    opening * (-0.35 * (1 - narrow) + 0.046 * narrow);
  // Leave the mobile header and transmission clear above the bridge crew.
  const bridgeShift =
    0.6 - Math.min(0.18, Math.max(0, 192 / viewportHeight - 0.23));
  camera.projectionMatrix.elements[9] =
    -narrow * (0.5 * opening + (step > 23 ? bridgeShift : 0.508) * room);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return { pos, opening };
}
