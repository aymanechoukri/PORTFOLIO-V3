import { focusPass } from "./focus";
import { createRoot } from "@react-three/fiber";
import { createElement } from "react";
import * as T from "three";
import { robot, add } from "./model";
import { laptop } from "./laptop";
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
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 40);

  const environment = studio().catch(() => null);
  const bot = robot(mobile);
  // Fiber owns the character and the scene. The scroll driver advances the root
  // explicitly so the worker never starts a second requestAnimationFrame loop.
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
    createElement("primitive", { object: bot.root, dispose: null }),
  );
  await root.ready;
  const key = add(scene, new T.DirectionalLight(0xfff6f1, 3), -4, 5, 2);
  const rim = add(scene, new T.DirectionalLight(0xff1017, 6), 4, 2, -2);
  const strip = add(scene, new T.DirectionalLight(0xff3c39, 3), -4, 0.8, -2);
  const fill = add(scene, new T.PointLight(0xff1317, 7), 1, -1, 2);

  scene.environment = await environment;
  await renderer.compileAsync(scene, camera);
  let x = 0,
    y = 0,
    last = 0,
    nod = 0,
    quality = mobile ? 1.15 : 1.45,
    slow = 0;
  let lens: ReturnType<typeof focusPass> | undefined;
  let previousZ = 0;
  let previous = "",
    device: ReturnType<typeof laptop> | undefined;
  function draw(data: Frame) {
    const {
      now,
      w,
      h,
      work,
      contact,
      index,
      still,
      age,
      active,
      cta,
      scroll,
      dpr,
    } = data;
    if (contact && previous !== "contact") nod = now;
    previous = data.stage;
    const dt = Math.min(0.1, (now - last) / 1000) || 0.016;
    last = now;
    if (dt > 0.036 && ++slow > 25 && quality > 0.85) {
      quality = Math.max(0.8, quality - 0.25);
      slow = 0;
    }
    const ratio = Math.min(dpr, quality, 1950 / w);
    if (
      canvas.width !== Math.floor(w * ratio) ||
      canvas.height !== Math.floor(h * ratio)
    ) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    const t = still ? 0 : now * 0.001;
    x = damp(x, active ? data.x : 0, 5, dt);
    y = damp(y, active ? data.y : 0, 5, dt);
    const reveal = smooth(age, 0.84, 2.26),
      turn = smooth(age, 2.85, 3.95);
    scene.environmentIntensity = (0.008 + 0.46 * reveal) * 8;
    key.intensity = 2.25 * (1 - scroll * 0.65) * smooth(age, 1.08, 1.86);
    rim.intensity = (6 + scroll * 4 + data.blend * 2) * smooth(age, 0.57, 1.48);
    strip.intensity = 3.25 * smooth(age, 1.42, 2.12);
    fill.intensity = (3.8 + 2 * x + scroll * 5) * reveal;
    fill.position.x = 1 + x * 2;
    key.position.x = -4 + x * 2;
    bot.root.visible = !work;
    if (device) device.root.visible = work;
    if (work) {
      if (!device) {
        device = laptop(refresh);
        scene.add(device.root);
      }
      if (device.root.userData.failed) {
        return false;
      }
      device.screens.forEach(
        (screen, i) =>
          (screen.material.opacity = damp(
            screen.material.opacity,
            +(i === index),
            still ? 10000 : 9,
            dt,
          )),
      );
      device.root.rotation.set(
        0.132 + y * 0.15 + data.blend * 0.115,
        damp(
          device.root.rotation.y,
          (index % 2 ? 0.22 : -0.22) + x * 0.32 + data.pan * 0.1,
          5,
          dt,
        ),
        -0.032,
      );
      camera.position.set(
        0,
        0.19 - data.blend * 0.18,
        Math.max(7.25, (9.32 * h) / w) + data.blend * 0.72,
      );
      device.root.position.y = data.pan * 0.09;
    } else {
      const proximity = active ? Math.max(0, 1 - Math.hypot(x, y)) : 0;
      const bow =
        contact && !still
          ? 0.2 * Math.sin(Math.PI * smooth(now - nod, 220, 1200))
          : 0;
      bot.root.rotation.y = -0.21 * turn + x * 0.05;
      bot.root.position.y = 0.018 * Math.sin(t * 1.65);
      const head = bot.head;
      head.rotation.y = damp(
        head.rotation.y,
        -0.16 * turn +
          x * 0.42 -
          0.36 * scroll +
          (active && cta ? -0.14 : 0) +
          0.035 * Math.sin(t * 0.77),
        6,
        dt,
      );
      head.rotation.x = damp(
        head.rotation.x,
        0.09 * (1 - reveal) +
          0.035 +
          y * 0.23 +
          0.36 * scroll +
          bow +
          0.016 * Math.sin(t),
        7,
        dt,
      );
      head.rotation.z = -0.042 * turn + 0.055 * proximity;
      const blink = 1 - 0.97 * Math.exp(-Math.pow(((t % 5.13) - 4.6) * 20, 2));
      bot.eyes.forEach((eye, i) => {
        eye.scale.y = Math.max(0.001, blink * smooth(age, 0.44, 1.11));
        eye.position.x = (i ? 1 : -1) * 0.445 + x * 0.032;
        bot.glows[i].material.opacity = 0.72 + proximity * 0.28;
      });
      const distance = Math.max(
        contact ? 7.4 : 8.7,
        ((contact ? 8.3 : 7.5) * h) / w,
      );
      camera.position.set(
        0,
        0.36 * (1 - reveal) - 0.08 * turn + 0.53 * scroll,
        (mobile ? 4.5 : 3.95) +
          (distance - (mobile ? 4.95 : 4.4)) * reveal +
          0.45 * turn +
          (contact ? data.blend * 2.1 : -scroll * 3.1) -
          proximity * 0.13,
      );
    }
    const renderWorld = () => store.getState().advance(now / 1000, false);
    const z = camera.position.z;
    const velocity = Math.min(
      1,
      Math.abs(z - previousZ) / Math.max(0.001, dt) / 9,
    );
    previousZ = z;
    const defocus = work || contact ? data.blend : Math.max(scroll, 1 - reveal);
    if (
      !mobile &&
      !still &&
      quality >= 1 &&
      age > 1.18 &&
      defocus > 0.1 &&
      w * h < 1700000
    ) {
      lens ??= focusPass();
      lens.render(
        renderer,
        renderWorld,
        z - (work ? -0.55 : 1.03),
        defocus * 3.5,
        velocity * 1.4,
      );
    } else renderWorld();

    return true;
  }
  return {
    draw,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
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
