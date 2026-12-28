import * as T from "three";
// Sample hemispherical visibility at each armor vertex. Hull meshes are
// unindexed triangles in common ship space, so all parts occlude one another.
export function bakeOcclusion(hull) {
  const size = 1280,
    depth = new Float32Array(size * size);
  const surfaces = hull.children
    .filter((m) => !m.material.emissive.getHex())
    .map(({ geometry: g }) => {
      const count = g.attributes.position.count;
      return {
        g,
        p: g.attributes.position.array,
        n: g.attributes.normal.array,
        uv: new Float32Array(count * 3),
        ao: new Float32Array(count),
        weight: new Float32Array(count),
      };
    });
  for (let k = 0; k < 24; k++) {
    const y = (k + 0.5) / 12 - 1,
      r = Math.sqrt(1 - y * y),
      a = 2.399963 * k;
    const z = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a));
    const u = new T.Vector3(z.z, 0, -z.x).normalize(),
      v = z.clone().cross(u);
    depth.fill(-Infinity);
    for (const { p, uv } of surfaces) {
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i],
          y = p[i + 1],
          d = p[i + 2] + 50;
        uv[i] = 640 + 8 * (u.x * x + u.z * d);
        uv[i + 1] = 640 + 8 * (v.x * x + v.y * y + v.z * d);
        uv[i + 2] = z.x * x + z.y * y + z.z * d;
      }
      for (let i = 0; i < uv.length; i += 9) {
        const x = uv[i],
          y = uv[i + 1],
          d = uv[i + 2],
          ax = uv[i + 3] - x,
          ay = uv[i + 4] - y,
          bx = uv[i + 6] - x,
          by = uv[i + 7] - y,
          det = ax * by - ay * bx;
        if (Math.abs(det) < 0.0001) continue;
        const right = x + Math.max(0, ax, bx),
          bottom = y + Math.max(0, ay, by);
        for (let row = Math.ceil(y + Math.min(0, ay, by)); row <= bottom; row++)
          for (
            let col = Math.ceil(x + Math.min(0, ax, bx));
            col <= right;
            col++
          ) {
            const s = ((col - x) * by - (row - y) * bx) / det,
              t = ((row - y) * ax - (col - x) * ay) / det;
            if (s < 0 || t < 0 || s + t > 1) continue;
            const id = row * size + col;
            depth[id] = Math.max(
              depth[id],
              d + s * (uv[i + 5] - d) + t * (uv[i + 8] - d),
            );
          }
      }
    }
    for (const { n, uv, weight, ao } of surfaces)
      for (let i = 0; i < n.length; i += 3) {
        const w = n[i] * z.x + n[i + 1] * z.y + n[i + 2] * z.z;
        if (w <= 0) continue;
        weight[i / 3] += w;
        if (
          depth[Math.round(uv[i + 1]) * size + Math.round(uv[i])] >
          uv[i + 2] + 0.14 / w
        )
          ao[i / 3] += w;
      }
  }
  for (const { g, ao, weight } of surfaces) {
    const color = new Uint8Array(ao.length * 3);
    ao.forEach((v, i) =>
      color.fill(
        Math.round(255 * (1 - (0.87 * v) / Math.max(0.01, weight[i]))),
        i * 3,
        i * 3 + 3,
      ),
    );
    g.setAttribute("color", new T.BufferAttribute(color, 3, true));
  }
}
