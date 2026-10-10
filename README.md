# Protocol Zero / Blockchain Research Lab

Next.js static research site with an explorable Three.js protocol space. The four research narratives, manifesto, contact link, and original protocol design values are retained.

## Development

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm test
pnpm build
pnpm preview
```

`preview` serves the production export on localhost port 4314 and reads its basePath from the build manifest. Override `PORT` if necessary. `next start` does not serve `output: "export"`; use the preview command or any static host.

## GitHub Pages

The existing workflow builds with `NEXT_PUBLIC_BASE_PATH=/blockchain-research-lab`. It uses static export, trailing slashes, and unoptimized images. Local PowerShell equivalent:

```powershell
$env:NEXT_PUBLIC_BASE_PATH = '/blockchain-research-lab'
pnpm build
pnpm preview
```

For a root build, remove the environment variable before building. A basePath is compiled into the export, so switching between deployments requires a new build.

## Research And Data

`data/research.ts` owns node IDs, research descriptions, illustrative spatial positions, research relations, and retained design metrics. No chain RPC, live telemetry, wallet connection, or transaction submission exists. Original numeric values are explicitly labeled as illustrative and unverified.

The 3D scene uses local procedural models, R3F, Drei, and Three.js. It depicts a neutral research lab with workbenches, screens, a back frame, and four research facilities. Only the selected or hovered node has a full label; other nodes use compact numbered markers. Node selection updates research detail and the corresponding research card. DOM selectors expose the same selection to keyboards. Camera controls support overview, top, focus, orbit, and zoom. Camera drag is opt-in so the default mobile gesture scrolls the page; the drag toggle explicitly switches to camera gestures. Static topology is server-rendered and remains available when WebGL is unavailable, when a renderer throws, or after context loss. The 3D mode control can retry a failed context.

The research catalog supports text search, category filtering, and an empty state with reset. Following a research link from node details clears filters and scrolls to the selected article, preserving navigation when a previous filter hid it.

Low quality caps DPR at 1, disables shadows/antialiasing, and reduces geometry. Mobile and reduced motion default to low quality. Reduced motion starts paused and applies camera commands without interpolation. Hidden tabs and offscreen scenes stop continuous rendering. Selecting static mode unmounts the renderer.

## Browser Regression

`scripts/verify-browser.cjs` uses Playwright and an installed Chrome. Configure `CHROME_PATH` on other systems. The desktop bundle can be used without adding a runtime dependency by setting `PLAYWRIGHT_MODULE_ROOT` to its Node package directory; otherwise install Playwright as a local development tool.

The script expects both root and Pages exports to be served at `PREVIEW_URL` (default `http://127.0.0.1:4314`). This development session preserves the root snapshot in `../work/root-export` and serves it with `../work/serve.cjs`, alongside the Pages build in `out`.

Checks include actual mesh selection, DOM keyboard selection, reciprocal research navigation, search/filter/reset, camera pixel changes, explicit orbit dragging, animation/pause, quality selection, correct script basePath, 1440x900, 390x844 and 360x800 layouts, native touch page scrolling versus camera gestures, WebGL-disabled fallback, context loss, reduced motion, and server-rendered narratives. Reports/screenshots are written to `QA_OUTPUT` (default `../outputs`).

## Limits

Desktop/mobile screenshot checks use Chrome with software WebGL. Physical phone GPU performance and assistive-technology behavior still require device testing. The 3D package loads separately and is larger than the DOM-only path. The inherited contact address has not been verified. The inherited Next.js version is unchanged; this task does not perform dependency upgrades or a security audit.
