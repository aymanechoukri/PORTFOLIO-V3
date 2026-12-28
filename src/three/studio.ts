import { CubeTexture, LinearMipmapLinearFilter } from "three";

// Pre-filtered RoomEnvironment. Store six cube faces per row, largest mip first.
// Baking this once avoids running the PMREM convolution on visitors' devices.
export async function studio() {
  const image = await (await fetch("/studio.webp")).blob();
  const levels = await Promise.all(
    [256, 128, 64, 32, 16, 8].map(async (size) => {
      const faces = await Promise.all(
        Array.from({ length: 6 }, (_, face) =>
          createImageBitmap(image, face * size, 512 - size * 2, size, size),
        ),
      );
      return new CubeTexture(faces);
    }),
  );
  const [map, ...smaller] = levels;
  map.isPMREMTexture = true;
  map.mipmaps = smaller;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  map.addEventListener("dispose", () =>
    levels.forEach((l) => l.images.forEach((f: ImageBitmap) => f.close())),
  );
  return map;
}
