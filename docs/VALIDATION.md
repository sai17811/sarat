# Validation and asset sizes

## Mobile Lighthouse

One cold run per revision of Lighthouse 13.6.0 in headless Chromium with software graphics, default mobile simulation, same host and gzip static server serving the production prerender and compiled chunks. The baseline starts WebGL on this profile. Software rendering and shared-host load strongly penalize the original GPU path. Treat these as lab observations. Field INP and physical-device frame rates remain open.

| Metric | Baseline | Development |
| --- | ---: | ---: |
| Lighthouse performance | 35 | 95 |
| First contentful paint | 0.77 s | 0.77 s |
| Largest contentful paint | 10.19 s | 2.36 s |
| Cumulative layout shift | 0 | 0.00005 |
| Transferred bytes | 976034 | 227247 |
| Next first load JS | 117 kB | 112 kB |

## Cold navigation traces

Playwright Chromium, nine seconds after DOMContentLoaded, fresh contexts, DPR 1. Mobile uses 390 × 844, 4× CPU slowdown, 100 ms network latency and 1.6 Mbit/s downstream. Desktop uses 1440 × 900 without throttling. Resource Timing totals include reported transfer overhead. Desktop requests the first-visit film.

| Profile | Revision | FCP, ms | LCP, ms | Bytes | Mounted 3D canvas |
| --- | --- | ---: | ---: | ---: | --- |
| Mobile | before | 1940 | 1940 | 979333 | True |
| Desktop | before | 2284 | 2284 | 979333 | True |
| Mobile | after | 744 | 744 | 228623 | False |
| Desktop | after | 200 | 200 | 326276 | False |

## Functional checks

Production build and TypeScript checks passed. Browser automation exercised mobile reduced motion, desktop with software WebGL and aborted GLB downloads. Checks covered HTML-first arrival, no early GLB requests, two adjacent seats, 3D seat POV and return, prototype checkout, showtime entry, Escape, recliner selection and event form submission. The map completed checkout with both GLB requests aborted. An initial desktop test exceeded its click timeout on the software renderer. The successful rerun used automatic low-detail geometry and reduced DPR for that renderer.

Re-run with Playwright available in Node resolution: `CHROME_PATH=/path/to/chromium node qa/journey.cjs http://localhost:3000`. Set `CAPTURE_DIR` to an existing directory to record screenshots.

## Asset inventory

| Asset | Bytes |
| --- | ---: |
| `public/cinema/v1/club.webp` | 15,974 |
| `public/cinema/v1/hall-mobile.webp` | 31,010 |
| `public/cinema/v1/hall.webp` | 62,174 |
| `public/cinema/v1/opening.mp4` | 103,020 |
| `public/cinema/v1/opening.webm` | 66,189 |
| `public/models/v1/club-low.glb` | 31,712 |
| `public/models/v1/club.glb` | 73,568 |
| `public/models/v1/maps/carpet.webp` | 32,036 |
| `public/models/v1/maps/exit.webp` | 2,036 |
| `public/models/v1/maps/fabric.webp` | 15,764 |
| `public/models/v1/maps/flare.webp` | 5,220 |
| `public/models/v1/maps/leather.webp` | 5,236 |
| `public/models/v1/maps/panel.webp` | 4,030 |
| `public/models/v1/maps/wash.webp` | 3,392 |
| `public/models/v1/stalls-low.glb` | 28,584 |
| `public/models/v1/stalls.glb` | 66,556 |
| `studio/Auditorium.blend` | 153,750 |
| `studio/Traveller.blend` | 597,349 |

The browser chooses one hero image, at most one movie format, and one GLB pair per quality tier. Blender masters are outside public/.

## Fallback and idle probes

A 360 × 800 Android-UA Chromium touch profile with WebGL disabled loaded the 2D map, handled a failed 3D request, preserved the suggested pair and completed prototype checkout. Document width stayed at 360 px. Event Timing reported durations from 24 to 176 ms during this scripted journey. This short sample cannot establish field INP.

A separate 960 × 640 SwiftShader run observed zero WebGL colour-buffer clears over two idle seconds. During wheel scrolling it recorded 11 clears in 3.94 seconds (about 2.8 per second). This instrument measures clear calls on the low-tier path. The CPU renderer missed the interactive animation target. The default HTML experience avoids this workload completely. Native GPU desktop and physical handset performance remain acceptance items.
