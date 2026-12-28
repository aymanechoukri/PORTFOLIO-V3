import { propulsion } from "./propulsion";
import { focusPass } from "./focus";
import { createRoot } from "@react-three/fiber";
import { createElement } from "react";
import * as T from "three";
import { robot, add } from "./model";
import { universe, flareTexture } from "./universe";
import { decks } from "./decks";
import { companion, transmission } from "./companion";
import { escort } from "./escort";
import { pose } from "./flight";
import { extend } from "@react-three/fiber";
import { Stars } from "@react-three/drei/core/Stars.js";
import { Fragment } from "react";
import { studio } from "./studio";
const damp = T.MathUtils.damp;
const smooth = (n: number, a: number, b: number) =>
  T.MathUtils.smoothstep(n, a, b);

import type { Frame } from "./scene";
export async function createRenderer(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  mobile: boolean,
  refresh: () => void,
) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
  }) as WebGL2RenderingContext | null;
  if (!context) throw Error("No WebGL2 context");
  context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, false);
  context.pixelStorei(context.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const hdr = context.getExtension("EXT_color_buffer_float");
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.05, 1200);

  const flare = flareTexture();
  const [world, env] = await Promise.all([
    universe(scene, flare, mobile),
    studio().catch(() => null),
  ]);
  scene.environment = env;
  scene.background = new T.Color(0x030407);
  scene.fog = new T.FogExp2(0x0b0b10, 0);
  const shipDecks = decks(scene, flare, mobile, refresh);

  const engines = propulsion(scene, world.ship, mobile);
  const bot = robot(mobile);
  const ac = companion(flare),
    fly = escort(),
    project = transmission(scene);
  bot.root.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      o.material.isMeshStandardMaterial &&
      !o.material.roughnessMap
    ) {
      o.material.roughnessMap = world.finish;
      o.material.roughness *= 1.28;
      o.material.bumpMap = world.finish;
      o.material.bumpScale = 0.004;
    }
  });
  bot.root.scale.setScalar(0.68);
  bot.root.position.set(-2.06, -0.71, -98.06);
  extend({
    Points: T.Points,
    BufferGeometry: T.BufferGeometry,
    BufferAttribute: T.BufferAttribute,
  });
  const root = createRoot(canvas);
  await root.configure({
    gl: renderer,
    scene,
    camera,
    frameloop: "never",
    flat: true,
    dpr: 1,
    size: { width: 1, height: 1, top: 0, left: 0 },
  });
  const store = root.render(
    createElement(
      Fragment,
      null,
      createElement("primitive", { object: ac.body, dispose: null }),
      createElement("primitive", { object: bot.root, dispose: null }),
      createElement(Stars, {
        radius: 355,
        depth: 100,
        count: mobile ? 4700 : 10700,
        factor: 9,
        saturation: 0.14,
        fade: true,
        speed: 0.14,
      }),
    ),
  );
  await root.ready;

  renderer.toneMapping = T.ACESFilmicToneMapping;
  scene.traverse((o) => {
    if (
      o instanceof T.Sprite ||
      (o instanceof T.Mesh && o.material.isMeshBasicMaterial)
    )
      o.material.toneMapped = false;
  });
  const sun = add(scene, new T.DirectionalLight(0xfff2dc, 3.3), -2, 6, -4);
  const rim = add(scene, new T.DirectionalLight(0x9dbbff, 1.08), -6, -2, 2);
  const lamp = add(scene, new T.PointLight(0xff1c18, 18, 14));
  const key = add(scene, new T.PointLight(0xfff0dd, 27, 16));
  const stars = scene.children.find((o) => o instanceof T.Points);
  const edge = add(
    scene,
    new T.PointLight(0xff3926, 0, 6),
    -0.52,
    0.46,
    -98.94,
  );
  const dustGeo = new T.BufferGeometry();
  const particles = Array.from({ length: mobile ? 240 : 560 }, () => [
    (Math.random() - 0.5) * 12,
    Math.random() * 5 - 2.5,
    -Math.random() * 100,
  ]).flat();
  dustGeo.setAttribute("position", new T.Float32BufferAttribute(particles, 3));
  const dust = add(
    scene,
    new T.Points(
      dustGeo,
      new T.PointsMaterial({
        size: 0.022,
        color: 0xe9d1c2,
        opacity: 0.47,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  let last = 0,
    x = 0,
    y = 0,
    previous = 0,
    quality = mobile ? 1 : 1.35,
    slow = 0,
    fast = 0,
    lens: ReturnType<typeof focusPass> | undefined;
  function draw(data: Frame) {
    const { now, w, h, dpr, step, age, active } = data;
    const t = now * 0.001,
      dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    const lagging = dt > (mobile ? 0.051 : 0.032);
    slow = lagging ? slow + 1 : Math.max(0, slow - 1);
    fast = lagging ? 0 : fast + 1;
    if (fast > 280) {
      quality = Math.min(mobile ? 1 : 1.35, quality + 0.11);
      fast = 0;
    }
    if (slow > 28) {
      quality = Math.max(0.72, quality - 0.22);
      slow = 0;
    }
    const ratio = Math.min(dpr, quality, 1960 / w);
    if (
      canvas.width !== Math.floor(w * ratio) ||
      canvas.height !== Math.floor(h * ratio)
    ) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    }
    x = damp(x, active ? data.x : 0, 5, dt);
    y = damp(y, active ? data.y : 0, 5, dt);
    const { pos, opening } = pose(
      camera,
      step,
      age,
      w / h,
      x,
      y,
      t,
      w <= 800,
      h,
    );
    const formation = fly(camera, step, t, dt, w <= 800);
    ac.body.position.copy(formation.position);
    ac.body.scale.setScalar(formation.scale);
    ac.update(
      t,
      formation.bank,
      x,
      y,
      mobile,
      formation.yaw,
      formation.pitch,
      formation.dock,
    );
    project(camera, ac.body.position, data.signal, t);
    const travel = 1 - smooth(step, 2.5, 4.75);
    engines(t, travel);
    if (stars) stars.rotation.y = 0.045 * Math.sin(t * 0.09);
    world.sky.rotation.y = 0.045 * Math.sin(t * 0.09);
    world.horizon.position.x = 218 + 17 * Math.sin(t * 0.092);
    world.horizon.rotation.y = -1.3 + t * 0.009;
    world.moon.position.x = 285 + 9 * Math.sin(t * 0.061);
    for (const planet of [world.moon, world.horizon])
      planet.userData.air.position.copy(planet.position);
    sun.position.set(
      -2 + opening * 3 * Math.sin(t * 0.49),
      6,
      -4 + opening * 3 * Math.sin(t * 0.43),
    );
    renderer.toneMappingExposure = 1.22 - 0.14 * smooth(step, 3.6, 6);
    const inside = smooth(step, 3.6, 6),
      distance = -pos.z;
    world.sky.position.copy(pos);
    world.earth.visible = world.earth.userData.air.visible = step > 4.6;
    world.ship.visible = distance < 2;
    world.earth.rotation.y = -1.42 + 0.01 * Math.sin(t * 0.035);
    shipDecks.update(distance, t, w / h < 0.88);
    scene.environmentIntensity = 1.09 + inside * 0.14;
    (scene.fog as T.FogExp2).density = inside * 0.027;
    sun.intensity = 3.9 - 3.4 * inside;
    rim.intensity = 1.1 - 0.8 * inside;
    lamp.position.set(3.45, 1.5, pos.z - 5.1);
    lamp.intensity = inside * (16 + 10 * Math.sin(distance * 0.5) ** 2);
    key.position.set(-1.45, 2, pos.z - 2.2);
    key.intensity = inside * (36 + smooth(step, 22, 24) * 30);
    dust.position.y = 0.21 * Math.sin(t * 0.3);
    bot.root.visible = distance > 78;
    bot.root.scale.setScalar(w / h < 0.88 ? 0.29 : 0.46);
    bot.root.position.x = w / h < 0.88 ? -0.96 : -1.81;
    bot.root.position.y =
      (w / h < 0.88 ? 0.26 : -0.48) + 0.021 * Math.sin(t * 1.78);

    edge.intensity = smooth(step, 22, 24) * 16;
    bot.root.rotation.y = 0.28 + 0.036 * Math.sin(t * 0.86);
    bot.arms.forEach((arm, i) => {
      arm.rotation.z = (i ? -0.11 : 0.11) + 0.023 * Math.sin(t * 1.63 + i);
      arm.rotation.x = -0.09 + 0.053 * Math.sin(t * 1.42 + i);
    });
    bot.glows.forEach(
      (g) => (g.material.opacity = 0.94 + 0.06 * Math.sin(t * 9)),
    );

    bot.head.rotation.set(
      0.079 + y * 0.17 + 0.043 * Math.sin(t * 1.31),
      0.08 +
        x * 0.34 +
        0.073 * Math.tanh(3 * Math.sin(t * 0.72)) +
        (data.hover ? 0.16 : 0),
      -0.045 * Math.cos(t * 0.86),
    );
    const blink = 1 - 0.98 * Math.exp(-Math.pow(((t % 5.2) - 4.9) * 18, 2));
    bot.eyes.forEach((eye) => (eye.scale.y = blink));
    const speed = Math.abs(step - previous) / Math.max(dt, 0.01);
    previous = step;
    const drawWorld = () => store.getState().advance(t, false);
    if (
      hdr &&
      !mobile &&
      quality >= 1 &&
      speed > 1.5 &&
      inside > 0.95 &&
      w * h < 1680000
    ) {
      lens ??= focusPass();
      lens.render(
        renderer,
        drawWorld,
        6.3,
        Math.min(2, speed * 0.5),
        Math.min(0.68, speed * 0.11),
      );
    } else drawWorld();
    return true;
  }
  return {
    draw,
    dispose() {
      shipDecks.dispose();
      world.surface.dispose();
      world.cloud.dispose();
      world.finish.dispose();
      flare.dispose();
      scene.traverse((o) => {
        if (
          o instanceof T.Mesh ||
          o instanceof T.Sprite ||
          o instanceof T.Points ||
          o instanceof T.Line
        ) {
          if (o instanceof T.InstancedMesh) o.dispose();
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      scene.environment?.dispose();
      lens?.dispose();
      root.unmount();
      renderer.dispose();
    },
  };
}
