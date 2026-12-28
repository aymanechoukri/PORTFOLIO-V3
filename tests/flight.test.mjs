import assert from "node:assert/strict";
import test from "node:test";
import { escort } from "../src/three/escort.ts";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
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

test("project screen edges fit the stacked and split layouts", () => {
  const camera = new PerspectiveCamera();
  for (const [width, height] of [
    [320, 800],
    [390, 844],
    [768, 1024],
    [801, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    const stacked = width <= 800;
    for (let i = 0; i < 3; i++) {
      for (const pointer of [-1, 1]) {
        pose(camera, 7 + i * 2, 1, width / height, pointer, 0, 0, stacked);
        camera.updateMatrixWorld();
        for (const side of [-1, 1]) {
          const offset = (side * 5.45) / 2;
          const corner = new Vector3(
            4.1 + offset * Math.cos(0.39),
            0.33,
            -16 - i * 10 + offset * Math.sin(0.39),
          ).project(camera);
          assert(corner.x > (stacked ? -1 : 0) && corner.x < 1);
        }
      }
    }
  }
});

test("AC-01 stays in front of the camera and clears every door in both directions", () => {
  const doors = [0, 5, 39, 45, 59, 65, 81, 87];
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [768, 1024],
    [801, 960],
    [1440, 900],
    [1920, 1080],
  ]) {
    const camera = new PerspectiveCamera();
    const fly = escort();
    const seen = new Set();
    for (let frame = 0; frame <= 4800; frame++) {
      const step = 24 - Math.abs(2400 - frame) / 100;
      const t = frame / 60;
      pose(
        camera,
        step,
        1,
        width / height,
        Math.sin(t),
        Math.cos(t),
        t,
        width <= 800,
      );
      camera.updateMatrixWorld();
      const { position, scale } = fly(camera, step, t, 1 / 60, width <= 800);
      const projected = position.clone().project(camera);
      assert(
        Math.abs(projected.x) < 1 &&
          Math.abs(projected.y) < 1 &&
          projected.z < 1,
        `outside frame at ${width}, step ${step}`,
      );
      const distance = camera.position.distanceTo(position);
      assert(
        distance > 1.7 && distance < 4.5,
        `separation ${distance} at step ${step}`,
      );
      for (const door of doors) {
        if (Math.abs(position.z + door) > 0.51) continue;
        seen.add(door);
        const opening =
          1 -
          MathUtils.smoothstep(Math.abs(camera.position.z + door), 1.8, 7.4);
        assert(Math.abs(position.x) + scale < Math.min(1.96, opening * 2.28));
        assert(Math.abs(position.y) + scale < 2.15);
      }
    }
    assert.equal(seen.size, doors.length);
  }
});

test("bridge arrival restores the same berth and heading after reversing", () => {
  for (const aspect of [0.46, 1.6]) {
    const camera = new PerspectiveCamera(),
      fly = escort();
    const sample = (step, t) => {
      pose(camera, step, 1, aspect, 0, 0, t);
      const state = fly(camera, step, t, 1 / 60, aspect < 0.88);
      return { ...state, position: state.position.clone() };
    };
    const berth = sample(24, 0);
    const idle = sample(24, 1);
    assert(idle.position.distanceTo(berth.position) <= 0.019);
    assert(sample(23.999, 1.016).position.distanceTo(idle.position) < 0.01);
    for (let i = 0; i <= 120; i++)
      sample(24 - 2 * Math.sin((i * Math.PI) / 120), i / 60 + 2);
    const returned = sample(24, 5);
    assert.equal(returned.position.x, berth.position.x);
    assert.equal(returned.position.z, berth.position.z);
    assert.equal(returned.scale, berth.scale);
    assert.equal(returned.yaw, berth.yaw);
    assert.equal(Math.abs(returned.bank), 0);
    assert.equal(Math.abs(returned.pitch), 0);
  }
});
