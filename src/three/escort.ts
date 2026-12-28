import * as T from "three";

const { smoothstep, lerp, damp } = T.MathUtils;

// Local station marks are in the same ship coordinates as the doors and displays.
// The bridge berth sits just beside the original android, clear of its pedestal.
export function escort() {
  const position = new T.Vector3(),
    outside = new T.Vector3();
  let last: number | undefined,
    thrust = 0,
    yaw = 0,
    pitch = 0,
    sway = 0,
    lag = 0;
  const scale = 0.144;
  function fly(
    camera: T.PerspectiveCamera,
    step: number,
    time: number,
    dt: number,
    stacked: boolean,
  ) {
    const cold = last === undefined;
    const velocity = cold ? 0 : (step - last!) / Math.max(0.01, dt);
    last = step;
    const narrow = 1 - smoothstep(camera.aspect, 0.66, 1.26);
    const compact = stacked ? 1 : narrow;
    const at = (n: number) => 1 - smoothstep(Math.abs(step - n), 0, 0.96);
    const project = Math.max(at(7), at(9), at(11));
    const room = Math.max(project, at(15), at(19));
    const approach = smoothstep(step, 22.35, 24);
    const dock = smoothstep(step, 23, 24);
    const chase = 1 - smoothstep(step, 2.3, 4.45);
    // Bound the inertial displacement instead of chasing the last world
    // position, so even a fast change of scroll direction clears the airlock.
    thrust = damp(thrust, Math.tanh(velocity * 0.48), 6, dt);
    lag = damp(lag, thrust, 7, dt);
    sway = damp(sway, Math.sin(step * 2.1) * 0.105 + thrust * 0.11, 6, dt);
    const bank = thrust * (1 - dock);
    const pos = camera.position;
    const lead = 2.54 + 0.26 * Math.sin(step * 1.31) - lag * 0.35;
    const lane = lerp(-0.64, -0.36, compact);
    let x = lane + 0.16 * Math.sin(step * 1.75) + sway;
    let y = 0.33 + 0.21 * Math.cos(step * 1.3);
    // Arc toward the project monitors, then turn back toward the visitor.
    const right = project * Number(stacked);
    x = lerp(x, -0.18 + 0.13 * (step - 7), project);
    x += right * 0.67;
    x = lerp(x, -0.46 + narrow * -1.23, at(15));
    x = lerp(x, -0.04 + narrow * 0.48, at(19));
    y = lerp(
      y,
      lerp(0.54, -0.76, project > 0 ? Number(stacked) : narrow),
      room,
    );
    const archive = 1 - smoothstep(Math.abs(step - 12), 0, 0.74);
    x = lerp(x, stacked ? -0.56 : -0.34, archive);
    y = lerp(y, stacked ? 1.56 : 0.61, archive);
    position.set(x, y, pos.z - lead);
    if (chase > 0) {
      // Outside the ship the camera makes a wide banking turn. Use its
      // heading for the approach, then hand over to the axial lane.
      const height = Math.tan((camera.fov * Math.PI) / 360) * lead;
      outside
        .set(
          -height * lerp(0.425 * camera.aspect, 0.21, narrow) +
            0.07 * Math.sin(time * 0.81),
          height * lerp(0.39, -0.22, narrow),
          -lead,
        )
        .applyQuaternion(camera.quaternion)
        .add(pos);
      position.lerp(outside, chase);
    }
    const berthX = lerp(-0.88, -0.23, narrow);
    position.x = lerp(position.x, berthX, approach);
    position.y = lerp(position.y, lerp(-0.36, 0.12, narrow), approach);
    position.z = lerp(position.z, pos.z - 3.54, approach);
    position.y += lerp(0.051, 0.018, dock) * Math.sin(time * 2.05);
    position.x += 0.038 * Math.sin(time * 0.94) * (1 - dock);

    const glance = smoothstep(Math.cos(time * 0.85 + step * 0.4), 0.36, 0.98);
    const reverse = smoothstep(-thrust, 0.02, 0.7);
    const travelYaw = lerp(2.98, 0.22, Math.max(reverse, glance * 0.86));
    const stationYaw =
      at(15) > 0 ? lerp(-0.62, 0.13, narrow) : lerp(0.99, -0.1, compact);
    let target = lerp(travelYaw, lerp(stationYaw, 0.22, glance), room);
    target = lerp(target, -0.44, smoothstep(3.15 - step, 0, 2.7));
    target = lerp(target, 0.3, archive);
    target = lerp(target, 0.12, approach);
    yaw = cold ? target : damp(yaw, target, 4.6, dt);
    pitch = damp(pitch, bank * 0.21, 6, dt);
    return {
      position,
      scale,
      bank,
      yaw: lerp(yaw, 0.12, dock),
      pitch: pitch * (1 - dock),
      dock,
    };
  }
  return fly;
}
