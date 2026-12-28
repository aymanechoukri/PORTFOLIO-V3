import { createRenderer } from "./render";
import type { Frame } from "./scene";
let renderer: Awaited<ReturnType<typeof createRenderer>>;
const refresh = () => self.postMessage("refresh");
const fail = () => self.postMessage("lost");
self.onmessage = async ({
  data,
}: MessageEvent<Frame | { canvas: OffscreenCanvas; mobile: boolean }>) => {
  try {
    if ("canvas" in data) {
      data.canvas.addEventListener("webglcontextlost", fail);
      renderer = await createRenderer(data.canvas, data.mobile, refresh);
      self.postMessage("ready");
    } else self.postMessage(renderer.draw(data) ? "drawn" : "fallback");
  } catch (error) {
    console.error(error);
    fail();
  }
};
