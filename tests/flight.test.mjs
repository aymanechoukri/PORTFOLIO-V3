import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { pose } from "../src/three/flight.ts";

test("airlock and bulkhead crossings stay clear in both directions", () => {
  const camera = new PerspectiveCamera(58, 1, 0.05, 1200);
  const doors = [0, 5, 39, 45, 59, 65, 81, 87];
  const samples = [];
  for (let tick = 0; tick <= 2400; tick++) {
    const { pos } = pose(camera, tick / 100, 1, 1.6, 0, 0);
    if (tick > 400) {
      assert(pos.z < samples.at(-1).z);
      assert(Math.abs(pos.x) < 0.85 && Math.abs(pos.y) < 2.2);
    }
    if (doors.some((d) => Math.abs(d + pos.z) < 1.8)) {
      assert(Math.abs(pos.x) < 0.65 && Math.abs(pos.y) < 0.45);
    }
    samples.push(pos);
  }
  for (let tick = 2400; tick >= 0; tick--)
    assert(
      samples[tick].distanceTo(pose(camera, tick / 100, 1, 1.6, 0, 0).pos) <
        1e-6,
    );
});
test("project centers are visible at all three stops", () => {
  const camera = new PerspectiveCamera(58, 1, 0.05, 1200);
  for (const aspect of [390 / 844, 1, 1.6, 16 / 9]) {
    for (let i = 0; i < 3; i++) {
      pose(camera, 7 + 2 * i, 1, aspect, 0, 0);
      camera.updateMatrixWorld();
      const v = new Vector3(4.1, 0.33, -16 - i * 10).project(camera);
      assert(Math.abs(v.x) < 0.9 && Math.abs(v.y) < 0.9 && v.z < 1);
    }
  }
});

test("chase camera moves at rest and settles before the entrance", () => {
  const camera = new PerspectiveCamera();
  for (const aspect of [0.46, 1.6]) {
    const frame = (step, time) => pose(camera, step, 1, aspect, 0, 0, time).pos;
    assert(frame(0, 1).distanceTo(frame(0, 4)) > 1);
    for (let step = 4; step <= 24; step += 0.25)
      assert(frame(step, 0).equals(frame(step, 35)));
  }
});
