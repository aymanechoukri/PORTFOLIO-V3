# AYMANE V4 · Digital Universe

Aymane Chokri’s portfolio is a Vite single page application built with React, strict TypeScript, Three.js, React Three Fiber, GSAP, ScrollTrigger and Lenis. It uses local fonts, CSS custom properties and a single reusable WebGL canvas.

The local branch `backup-v3-3d894e4` points to the original static site. To inspect it alongside V4, run `git worktree add ../portfolio-v3-reference backup-v3-3d894e4` from this repository.

## Development

Use Node.js 24 LTS or newer and npm. Development was tested on Node 26.15.0.

```sh
npm ci
npm run dev
```

The first dev or production build downloads the official variable Clash Display and Satoshi WOFF2 packages from [Fontshare](https://www.fontshare.com/faq) using scripts/fonts.mjs. Allow access to api.fontshare.com on a clean build. The unmodified files and their ITF Free Font Licenses stay in the ignored public/fonts directory for this site's use. Keep them out of source control. JetBrains Mono comes from Fontsource. Once downloaded, all three fonts are served locally.

Vite prints the local URL. To replay the four-second sequence, open the root URL in a new browser session or run `sessionStorage.removeItem("ac-intro")` in the browser console, remove any section hash and refresh at the top. Skip, Escape, Tab and scrolling finish the sequence. Reduced motion and direct section links bypass it.

| Command | Purpose |
| --- | --- |
| `npm run check` | Check TypeScript |
| `npm test` | Run validation boundary tests with Node |
| `npm run format` | Format source and test files with Prettier |
| `npm run build` | Check types and generate the production site in `dist/` |
| `npm run preview` | Serve the production output locally |

## Editing

- `src/main.tsx` contains navigation, the hero and footer. `src/Links.tsx` shares contact and CV links.
- `src/data.ts` holds personal links, the Formspree endpoint and the ordered project list. The PDF URL retains its original filename. The download uses a clean filename. The contact email follows the original site. The original PDF lists a different email and an older portfolio URL.
- `src/Projects.tsx` renders the showcase and searchable archive from the same data. To add a project, put a WebP overview in `public/` and add a `Project` record with a unique ID. Use the category values defined by the type. Use a 16:10 image for `screen`, a 16:9 overview for `image` and a verified repository for `link`. Omit `demo` when no live deployment exists. The overview doubles as the screen when needed. No project is currently classified as backend-only.
- `src/Profile.tsx` contains the biography, education, skills, orbit and form. Keep the readable list in sync with the icon set. Update the name in the hero and HTML metadata when changing identity.
- `src/cinema.css` contains the crimson lighting, camera fades and contact field states. `src/style.css` contains typography, color tokens, layouts, focus styles and motion preferences. `src/motion.ts` coordinates the introduction, scroll, cursor and observers.
- `public/image/` preserves the V3 originals. Optimized images are in `public/`. The first two laptop screens are captures of the demos linked from the CV. DevScope uses the original overview. The social preview is a capture of the rendered hero.

## Robot and laptop

`src/three/scene.ts` tracks the currently visible stage. Where supported, an OffscreenCanvas worker runs the renderer in `src/three/render.ts`. The same renderer runs on the main thread when the worker API is unavailable. React Three Fiber advances the scene manually with the existing frame scheduler. Desktop camera moves use a depth texture and a short aperture sampling pass in src/three/focus.ts. The renderer skips this pass on mobile, under reduced motion and when adaptive quality drops. The laptop and screen textures are created on demand. The robot uses procedural armor, joints and emissive eyes in `src/three/model.ts`. The globe uses CSS perspective and a spherical distribution, independent of WebGL. When WebGL is unavailable the original robot artwork and project images remain visible.

To replace the robot, implement the same `robot(mobile)` return contract in `model.ts`. Keep the root centered, +Y up, +Z facing the camera and the head pivot near Y=0.47. Preserve the two independently scalable eye groups and their glow sprites, or adapt the corresponding animation code in `render.ts`. For a licensed GLB, load it asynchronously with Three’s GLTFLoader and release all owned materials, textures and geometries during teardown. Keep the fallback until the first successful frame.

`public/studio.webp` contains precomputed Three.js RoomEnvironment reflections for the pinned renderer. It stores six faces per row at 256, 128, 64, 32, 16 and 8 pixels in linear color scaled by 1/8. Check the cube mipmap format when upgrading Three.js.

## Contact

The original public Formspree endpoint works without a local environment file. To change it, set `VITE_CONTACT_URL` in `.env.local` or Vercel and restart or rebuild. Vite exposes all VITE-prefixed variables to browsers. Never place secrets there.

The form sends `fullName`, `email` and `message` as multipart POST fields with a JSON Accept header. Success requires an HTTP success response. On failure the form keeps the draft. When testing, intercept POSTs with a browser test runner before submitting. Confirm the destination account and allowed domains in Formspree before launch.

## Vercel

1. Import the repository with the Vite preset and the repository root as the working directory.
2. Use `npm ci`, `npm run build` and output directory `dist`.
3. Set the optional contact URL and verify the destination domain. The canonical, social metadata, Person schema, sitemap and robots file use the supplied V3 production domain. Replace that domain in `index.html`, `public/sitemap.xml` and `public/robots.txt` if the production address changes.
4. Review a preview build with keyboard navigation, reduced motion, WebGL disabled, mobile menu, search filters, demo links and the PDF download. Promote to production only with the owner’s approval.

## Local verification

For the crimson design, Lighthouse 13.9.1 ran against the production preview in headless Chrome. These are individual lab runs. The audit includes the introduction, so the paint times do not indicate when all hero controls become visible.

| Profile | Performance | Accessibility | SEO | LCP | Total blocking time | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 92 | 100 | 100 | 0.8 s | 290 ms | 0 |
| Desktop | 99 | 100 | 100 | 0.2 s | 70 ms | 0 |

After the opening, the worker acknowledged approximately 30 frames per second at 390 × 844 with touch emulation and 59 at 1440 × 900 over 3.5 seconds. Mobile rendering is rate limited. Physical device performance will vary.

Chrome layout checks covered 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 and 2560 CSS pixels. The direct renderer stabilized at 12 textures, 115 buffers, 7 programs and 5 framebuffers on the last two of three section cycles. This short check does not measure long-term heap behavior. Browser checks included session skipping, deep links, the mobile dialog, PDF download, project filters, reduced motion and blocked WebGL. Contact responses were intercepted locally. Live inbox delivery remains unverified.
