# AYMANE — BEYOND EARTH

Aymane Chokri’s portfolio is a Vite single page application built with React, strict TypeScript, Three.js, React Three Fiber, GSAP, ScrollTrigger and Lenis. It uses local fonts, CSS custom properties and a single reusable WebGL canvas.

The redesign lives on `beyond-earth`. Commit `e552ccb` preserves the preceding Crimson version. The local branch `backup-v3-3d894e4` points to the original static site. To inspect it alongside V4, run `git worktree add ../portfolio-v3-reference backup-v3-3d894e4` from this repository.

## Development

Use Node.js 24 LTS or newer and npm. Development was tested on Node 26.15.0.

```sh
npm ci
npm run dev
```

The first dev or production build downloads the official variable Satoshi WOFF2 package from [Fontshare](https://www.fontshare.com/faq) using scripts/fonts.mjs. Allow access to api.fontshare.com on a clean build. The unmodified files and their ITF Free Font Licenses stay in the ignored public/fonts directory for this site's use. Keep them out of source control. Anybody (variable width and weight) and JetBrains Mono come from Fontsource. Once downloaded, all three fonts are served locally.

Open the URL printed by Vite. Scroll in either direction to fly through the ship, or jump to any chapter from the navigation. Simple view removes the canvas and travel distances. The browser saves this choice locally. Reduced motion and WebGL failure default to the HTML experience.

| Command | Purpose |
| --- | --- |
| `npm run check` | Check TypeScript |
| `npm test` | Test camera clearance, framing and form validation |
| `npm run format` | Format source and test files with Prettier |
| `npm run build` | Check types and generate the production site in `dist/` |
| `npm run preview` | Serve the production output locally |

## Editing

- `src/main.tsx` contains navigation, the hero and footer. `src/Links.tsx` shares contact and CV links.
- `src/data.ts` holds personal links, the Formspree endpoint and the ordered project list. The PDF URL retains its original filename. The download uses a clean filename. The contact email follows the original site. The original PDF lists a different email and an older portfolio URL.
- `src/Projects.tsx` renders the showcase and searchable archive from the same data. To add a project, put a WebP overview in `public/` and add a `Project` record with a unique ID. Use the category values defined by the type. Use a 16:10 image for `screen`, a 16:9 overview for `image` and a verified repository for `link`. Omit `demo` when no live deployment exists. The overview doubles as the screen when needed. No project is currently classified as backend-only.
- `src/Profile.tsx` contains the biography, education, skills, orbit and form. Keep the readable list in sync with the icon set. Update the name in the hero and HTML metadata when changing identity.
- `src/cinema.css` contains the crimson lighting, camera fades and contact field states. `src/style.css` contains typography, color tokens, layouts, focus styles and motion preferences. `src/motion.ts` coordinates the introduction, scroll, cursor and observers.
- `public/image/` preserves the V3 originals. Optimized images are in `public/`. The first two project screens are captures of the demos linked from the CV. DevScope uses the original overview. The social preview is a capture of the rendered hero.

## Flight and rendering

Run `npm run model` to rebuild the two original Meshopt-compressed hulls `public/odyssey.glb` and `public/odyssey-lite.glb` from `scripts/hull.mjs`. Both files include vertex ambient occlusion baked from 24 directions by `scripts/occlusion.mjs`. The mobile renderer selects the lighter hull and 512px brushed finish. Desktop uses a 2048px finish. The orbit still and social image are browser captures. Refresh them after a hull change.

The chase camera moves in ship coordinates. Its banking and drift decay before docking so the pressure doors and room geometry always align. `src/three/propulsion.ts` integrates four instanced plasma plumes and animates dust and ejecta in shader time. The distortion is local to the plasma. Additive sprites provide selective glow. The renderer adapts pixel ratio and caps the drawing buffer width at 1960px. `src/three/universe.ts` lights the exterior and planets. Earth and cloud WebPs derive from the [Three.js planetary texture examples](https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets). Check upstream texture usage terms before commercial redistribution.

`src/three/decks.ts` builds the connected rooms and pressure doors. Keep physical positions in sync with the two Catmull-Rom splines in `src/three/flight.ts` and the DOM stops measured by ScrollTrigger in `src/motion.ts`. The current flight visits three project displays. Both the showcase and decks iterate over the project list. For a fourth project, either extend the camera path and move the archive stop beyond the new display, or limit both display loops to the first three entries and keep the complete archive. `src/voyage.css` handles chapter layouts alongside Tailwind utilities.

`src/three/scene.ts` tracks the currently visible stage. Where supported, an OffscreenCanvas worker runs the renderer in `src/three/render.ts`. The same renderer runs on the main thread when the worker API is unavailable. React Three Fiber advances the scene manually with the existing frame scheduler. Desktop camera moves use a depth texture and a short aperture sampling pass in src/three/focus.ts. The renderer skips this pass on mobile, under reduced motion and when adaptive quality drops. The robot uses procedural armor, joints and emissive eyes in `src/three/model.ts`. The globe uses CSS perspective and a spherical distribution, independent of WebGL. When WebGL is unavailable the orbital still and project images remain visible.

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

## Local verification before the propulsion upgrade

The production preview was audited in headless Chrome with Lighthouse. These are individual lab runs. The initial orbital still keeps the page visible while the 3D renderer starts. Paint timing does not measure when the ship becomes interactive.

| Profile | Performance | Accessibility | SEO | Largest contentful paint | Blocking time | Layout shift |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 96 | 100 | 100 | 2.2 s | 150 ms | 0 |
| Desktop | 100 | 100 | 100 | 0.2 s | 20 ms | 0 |

Chrome checks covered widths from 320 to 2560 CSS pixels, forward and reverse airlock crossings, project previews and filters, navigation, reduced motion, WebGL failure and CV download. Worker acknowledgements reached about 60 frames per second at 1280 x 800 and 30 at 375 x 812 in brief local samples. These are emulated viewports. Physical mobile hardware and sustained thermal performance remain untested. Formspree responses were intercepted locally, so live delivery remains unverified.

Vite warns about the size of the separate worker and main-thread renderer bundles and Lucide client directives. Only one rendering path is needed in normal operation. The current Fiber dependency also emits a Three.Clock deprecation warning. There is no separate lint script.

## Propulsion upgrade checks

Five Node tests cover camera clearance, idle motion, display framing and form validation. Local Chrome samples at 1440 x 900 recorded about 60 worker acknowledgements per second while the page remained at scroll position zero. Successive frames changed visibly. Browser checks also covered the 390px layout and forward and reverse passage through the ship. All four download controls returned the same unchanged 126982-byte source PDF. No replacement CV was present during verification.

## Supabase visitor analytics

The app uses the [Supabase Postgres transaction pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) from a Vercel Node function. Local Vite dev and preview serve the same handler. Hosting only the static dist directory disables analytics. With missing credentials the eye stays hidden and the original PDF links work.

1. Run [the migration](supabase/migrations/202612280001_visitors.sql) once in the intended Supabase project through the SQL editor or migrations. Keep portfolio_stats outside exposed Data API schemas. The migration creates a restricted login with no initial password.
2. In a secure administrative Postgres session set a unique strong password with the psql command `\password portfolio_tracker`. Keep it out of SQL history and source control.
3. Set server variables in Vercel and optionally in ignored .env.local for a separate development database. Use SUPABASE_DB_URL with the transaction pooler host from Connect and the restricted login, for example `postgresql://portfolio_tracker.PROJECT_REF:URL_ENCODED_PASSWORD@POOLER_HOST:6543/postgres`. TLS verification is enabled for remote connections. Set VISITOR_SECRET to an independent random secret generated by a password manager or `openssl rand -hex 32`. Keep it stable. Never use VITE_ prefixes, a project admin password or a service role key.
4. Restart the server after changes. Open the site in a browser, reload, then check `select * from portfolio_stats.summary;` in the Supabase SQL editor. Only the unique total is returned to browsers. Keep preview and test traffic separate from production.

The signed first-party HttpOnly cookie identifies one browser profile for up to a year. Clearing cookies, switching profiles or rotating the signing key can add another visitor. Blocking cookies prevents registration. Anonymous IDs and timestamps persist. Visible tabs send a heartbeat every 30 seconds. Active visitors have checked in within 90 seconds. The download count measures PDF requests from the shared CV controls after registration, with one counted per visitor per minute. Direct file requests, offline visits and clicks before registration are excluded. A browser cannot confirm that a user saved the file.

The server ignores client-supplied totals and uses the [Vercel forwarded address](https://vercel.com/docs/headers/request-headers) for rotating keyed rate limits. The database receives no raw IP. Ten-minute buckets admit up to 12 new profiles, 30 downloads and 600 events per address. Expired buckets are cleared on subsequent writes. Shared addresses may undercount. Block abusive traffic at the hosting firewall as well. Anonymous counts cannot guarantee one human per record. Include this cookie and retention information in the site's privacy disclosures.
