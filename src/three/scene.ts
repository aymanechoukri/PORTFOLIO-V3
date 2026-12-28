export interface Frame {
  now: number;
  w: number;
  h: number;
  dpr: number;
  x: number;
  y: number;
  step: number;
  age: number;
  hover: boolean;
  active: boolean;
  signal?: { x: number; y: number; strength: number };
}
export function mountScene(
  canvas: HTMLCanvasElement,
  clock: { step: number; age: number },
  fallback: () => void,
  onReady: () => void,
) {
  const mobile = innerWidth <= 800;
  const orbs = Array.from(document.querySelectorAll<HTMLElement>(".orb"));
  const events = new AbortController(),
    options = { signal: events.signal };
  let raf = 0,
    px = 0,
    py = 0,
    cta = false,
    last = 0,
    moved = 0;
  let worker: Worker | undefined,
    direct:
      Awaited<ReturnType<typeof import("./render").createRenderer>> | undefined;

  let presented = false;
  let ready = false,
    waiting = false;

  const wake = () => {
    if (!ready || document.hidden) return;
    if (waiting) return;
    if (!raf) raf = requestAnimationFrame(draw);
  };
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function lost() {
    stop();
    document.documentElement.classList.remove("live");
    canvas.hidden = true;
    ready = false;
    worker?.terminate();
    direct?.dispose();
    if (!events.signal.aborted) fallback();
  }
  function receive(message: string) {
    if (events.signal.aborted) return;
    if (message === "lost") {
      lost();
      return;
    }
    if (message === "refresh") {
      wake();
      return;
    }
    if (message === "ready") {
      ready = true;
      wake();
      return;
    }
    waiting = false;
    const visible = message === "drawn";

    if (visible && !presented) {
      presented = true;
      onReady();
    }
    canvas.hidden = !visible;
    document.documentElement.classList.toggle("live", visible);
    wake();
  }

  function draw(now: number) {
    raf = 0;
    if (mobile && now - last < 30) {
      wake();
      return;
    }
    last = now;
    const w = innerWidth,
      h = innerHeight;
    const data: Frame = {
      now,
      w,
      h,
      dpr: devicePixelRatio,
      x: (px / w) * 2 - 1,
      y: (py / h) * 2 - 1,
      step: clock.step,
      age: clock.age,
      hover: cta,
      active: moved > 0 && now - moved < 2600,
    };
    // Project the live HTML readout back into the camera frustum.
    const message = document.querySelector<HTMLElement>(".guideMessage > div");
    if (message) {
      const r = message.getBoundingClientRect();
      data.signal = {
        x: ((r.right - 9) * 2) / w - 1,
        y: 1 - (2 * r.bottom) / h,
        strength: Number(getComputedStyle(message).opacity),
      };
    } else if (clock.step > 5 && clock.step < 12) {
      for (const orb of orbs) {
        const r = orb.getBoundingClientRect();
        if (r.top > 70 && r.bottom < h) {
          data.signal = {
            x: ((r.left + r.width / 2) * 2) / w - 1,
            y: 1 - ((r.top + r.height / 2) * 2) / h,
            strength: Number(orb.dataset.power ?? 0) * 0.65,
          };
          break;
        }
      }
    }
    // Keep at most one frame queued, even when the GPU falls behind.
    if (worker) {
      waiting = true;
      worker.postMessage(data);
    } else if (direct) {
      try {
        receive(direct.draw(data) ? "drawn" : "fallback");
      } catch {
        lost();
      }
    }
  }
  if (
    typeof Worker !== "undefined" &&
    canvas.transferControlToOffscreen &&
    typeof createImageBitmap === "function"
  ) {
    try {
      worker = new Worker(new URL("./worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = (e) => receive(e.data);
      worker.onerror = lost;
      const offscreen = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: offscreen, mobile }, [offscreen]);
    } catch {
      worker?.terminate();
      worker = undefined;
    }
  }
  if (!worker) {
    import("./render")
      .then(({ createRenderer }) => createRenderer(canvas, mobile, wake))
      .then((renderer) => {
        if (events.signal.aborted) {
          renderer.dispose();
          return;
        }
        direct = renderer;
        receive("ready");
      })
      .catch(lost);
  }
  const observer = new ResizeObserver(wake);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", lost, options);
  window.addEventListener(
    "pointermove",
    (e) => {
      px = e.clientX;
      py = e.clientY;
      moved = performance.now();
      cta = !!(e.target as Element).closest(".btn,.screenLink,.globe,.globe *");
    },
    options,
  );
  window.addEventListener("scroll", wake, options);
  document.addEventListener(
    "visibilitychange",
    () => (document.hidden ? stop() : wake()),
    options,
  );
  return () => {
    events.abort();
    observer.disconnect();
    lost();
  };
}
