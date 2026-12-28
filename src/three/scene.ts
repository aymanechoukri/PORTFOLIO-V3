export interface Frame {
  now: number;
  w: number;
  h: number;
  stage: string;
  work: boolean;
  contact: boolean;
  index: number;
  still: boolean;
  age: number;
  active: boolean;
  cta: boolean;
  scroll: number;
  blend: number;
  pan: number;
  dpr: number;
  x: number;
  y: number;
}
function shotTime(time: number, first?: number) {
  if (time >= 3.25) return time;
  if (first === undefined) return Math.min(time, 1.04);
  if (first <= 1.04) return time;
  const progress = (time - first) / (3.25 - first);
  return 1.04 + progress * 2.21;
}
export function mountScene(
  canvas: HTMLCanvasElement,
  clock: { time: number },
  still: boolean,
) {
  const mobile = innerWidth <= 800,
    slots = [...document.querySelectorAll<HTMLElement>("[data-stage]")];
  const entries = [...document.querySelectorAll<HTMLElement>(".entry")];
  const showcase = document.querySelector<HTMLElement>(".showcase")!;
  const projects = document.querySelector<HTMLElement>("#projects")!;
  const events = new AbortController(),
    options = { signal: events.signal };
  let target: HTMLElement | undefined,
    raf = 0,
    px = 0,
    py = 0,
    cta = false,
    last = 0,
    moved = 0;
  let worker: Worker | undefined,
    direct:
      Awaited<ReturnType<typeof import("./render").createRenderer>> | undefined;
  let firstFrame: number | undefined;
  let ready = false,
    waiting = false,
    dirty = false;
  const wake = () => {
    if (!ready || document.hidden) return;
    if (waiting) {
      dirty = true;
      return;
    }
    if (!raf) raf = requestAnimationFrame(draw);
  };
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function lost() {
    stop();
    target?.classList.remove("live");
    canvas.hidden = true;
    ready = false;
    worker?.terminate();
    direct?.dispose();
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
    if (visible && firstFrame === undefined) firstFrame = clock.time;
    canvas.hidden = !visible;
    target?.classList.toggle("live", visible);
    if (!still || dirty) wake();
  }
  function draw(now: number) {
    raf = 0;
    if (!still && mobile && now - last < 1000 / 46) {
      wake();
      return;
    }
    last = now;
    // Match the two shots on the same optical axis before the sticky stage begins.
    const cinematic = !still && innerWidth > 800;
    const travel = 1 - projects.getBoundingClientRect().top / innerHeight;
    const next =
      cinematic && travel >= 0.84 && showcase.getBoundingClientRect().top > 0
        ? slots[1]
        : slots.find((node) => {
            const b = node.getBoundingClientRect();
            return b.width && b.bottom > 0 && b.top < innerHeight;
          });
    if (next !== target) {
      target?.classList.remove("live");
      target = next;
      canvas.hidden = true;
    }
    if (!target) return;
    const rect = target.getBoundingClientRect(),
      w = rect.width,
      h = rect.height;
    const stage = target.dataset.stage!,
      work = stage === "work",
      contact = stage === "contact";
    let top = rect.top;
    let opacity = 1;
    if (cinematic && stage === "hero") {
      top *= 0.32;
      opacity = Math.min(1, Math.max(0, (0.84 - travel) / 0.36));
    }
    if (cinematic && work) {
      top = Math.min(top, (innerHeight - h) / 2);
      opacity = Math.min(
        1,
        Math.max(0, (travel - 0.84) / 0.16),
        Math.max(0, (rect.bottom - h * 0.15) / (0.75 * h)),
      );
    }
    canvas.style.setProperty("--shot", String(opacity));
    const transform = "translate3d(" + rect.left + "px," + top + "px,0px)";
    if (canvas.style.transform !== transform)
      canvas.style.transform = transform;
    if (canvas.style.width !== w + "px") canvas.style.width = w + "px";
    if (canvas.style.height !== h + "px") canvas.style.height = h + "px";
    const name = work ? "device" : "bot";
    if (canvas.className !== name) canvas.className = name;
    const clamp = (v: number) => Math.max(-1, Math.min(v, 1));
    const progress = Math.max(0, clamp(-rect.top / h / 0.82));
    const index = Number(target.dataset.index ?? 0);
    const entry = work ? entries[index]?.getBoundingClientRect() : undefined;
    const pan =
      entry && !still
        ? clamp((innerHeight - 2 * entry.top - entry.height) / entry.height)
        : 0;
    const firstShot = index === 0 && pan < 0;
    const lastShot = index === entries.length - 1 && pan > 0;
    const tilt = firstShot
      ? Math.max(0, Math.min(1, (1.48 - travel) / 0.62))
      : lastShot
        ? Math.max(0, Math.min(1, -rect.top / h))
        : Math.pow(Math.abs(pan), 4);
    const blend = still
      ? 0
      : work
        ? tilt
        : contact
          ? Math.max(
              0,
              clamp((rect.top - innerHeight * 0.22) / (innerHeight * 0.78)),
            )
          : 0;
    const data: Frame = {
      pan,
      blend,
      now,
      w,
      h,
      stage,
      work,
      contact,
      index,
      still,
      // A late GPU should still show the eye close-up, without delaying the page.
      age: shotTime(clock.time, firstFrame),
      cta,
      dpr: devicePixelRatio,
      active: !still && moved > 0 && now - moved < 2800,
      scroll:
        work || contact || still ? 0 : progress * progress * (3 - 2 * progress),
      x: clamp(((px - rect.left) / w) * 2 - 1),
      y: clamp(((py - rect.top) / h) * 2 - 1),
    };
    dirty = false;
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
  slots.forEach((s) => observer.observe(s));
  canvas.addEventListener("webglcontextlost", lost, options);
  window.addEventListener(
    "pointermove",
    (e) => {
      px = e.clientX;
      py = e.clientY;
      moved = performance.now();
      cta = !!(e.target as Element).closest(".btn");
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
