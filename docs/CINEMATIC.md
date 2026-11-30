# Sarathi Cinemas · cinematic development preview

## Visual reference and scope

Prasaditya Mall identifies Sarathi Cinemas as the operator and lists Barco laser projection, Dolby Atmos and Little Nap recliners. The operator gallery informed the warm trim and velvet palette. The assets in this branch are original concept studies. Screen geometry, speaker placement, finishes, illumination and the 200 selectable seats follow an illustrative arrangement. A venue survey, seat inventory export and approval of finishes are outstanding. The models do not represent certified speaker products or an as-built Screen 3.

Reference: https://prasadityamall.com/cinemas/

## What happens on a visit

Next prerenders the hero, responsive auditorium picture, navigation, showtimes and facility information. The browser selects the wide or portrait camera render before hydration. On a first eligible wide visit, a muted 37-frame traveller sequence plays behind the hero controls. Reduced motion, small screens, data saver, slow connections, repeat visits and deep links skip the movie. A timeout and scroll listener remove it if playback stalls.

The visitor can book immediately after hydration. The closed panel omits its 200 buttons from initial HTML. Opening the panel uses the same Zustand seat IDs and deterministic availability as the interactive scene. The visitor can enter 3D from either the hero or the booking panel. During loading the seat map stays active. A scene failure or lost WebGL context returns the visitor to the picture and clears the seat-view camera while preserving selections. Browsing the 3D hall activates the existing scroll-directed camera and screen programmes.

The scene loads one seat module per class, expands quantized vertices before applying authoring transforms, and instances these two geometries. The budget tier uses two-segment bevels, a reduced particle/effects stack and a 30 Hz cap while active. Software renderers receive lower resolution. Native high-tier rendering adapts DPR using frame-time observations. Input restarts rendering, idle stops the animation ticker after 3.5 s, and hidden tabs suspend it. Dynamic projection programmes still use a canvas texture so guest names can appear on screen. Stationary upholstery, felt, carpet, light and sign maps load from disk. WebP was selected for these small maps to avoid requiring a second texture decoder. Changes to immutable assets require a new URL directory.

## Audit of the original commit

Baseline commit: `5de38c5574f5fb11ef30fca22ca658c517024eb9`.

| Original source | Finding and intervention |
| --- | --- |
| Curtain, ExperienceLoader | Two disposable canvas probes, immediate 3D import and a 0.6–3 s curtain gate. Removed startup probes and timers gating content. |
| BookingPanel, page | Hidden seat buttons shipped in prerendered HTML. Defer the map until opened. |
| textures, Seats | Dozens of thousands of random paint operations and procedural rounded boxes on scene startup. Bake maps offline and export instanced geometry modules from Blender. |
| Experience, Effects, Screen | Fullscreen bloom and MSAA at high tier, a 1280 × 540 dynamic screen, and continuous 15 Hz idle updates. Isolate the GPU workload behind explicit intent and stop idle draws. Native high-tier cost still requires hardware profiling. |
| ScrollManager, Rail | Two repeating animation loops on the HTML experience. Use native scroll and event-driven rail updates. |
| Scene lifetime | Existing geometry/material disposal in several components. Static texture cache lacked an explicit release. Added cleanup and context-loss fallback. Long-session driver memory growth has not been measured. |
| Layout | Four font families fetched at build time and multiple preloads. Keep Bodoni Moda and the Telugu brand font, use system sans/mono. |
| Existing strengths | Static generation, a shared seat model, instancing, baked shadow updates, dynamic import boundaries and a separate booking UI were retained. |

## Editing and building the assets

Open `studio/Auditorium.blend` for the Cycles master, seat collections, materials, stepped floor, acoustic bays, ceiling and surround speakers, lights, scattering volume and screen typography. Open `studio/Traveller.blend` for the separate velvet scene. Its two animated drops use morph targets with a delayed hem. The shot is art-directed using shape keys. The stills bake Cycles lighting and contact shadows into the images.

The shipped assets build the website directly. To regenerate them on a render machine, run the following from the repository root. Use Blender 4.3, Pillow, FFmpeg with VP9/H.264, and glTF Transform CLI 4.5.1. The pipeline uses temporary PNG sequences in /tmp. Render into a separate checkout while iterating.

~~~sh
blender -b -P studio/build.py
blender -b studio/Auditorium.blend -P studio/mobile.py
blender -b studio/Auditorium.blend -P studio/export_lod.py
blender -b -P studio/curtain.py
python studio/encode.py
for model in stalls club stalls-low club-low; do
  gltf-transform meshopt "public/models/v1/$model.glb" "/tmp/$model.glb"
  cp "/tmp/$model.glb" "public/models/v1/$model.glb"
done
~~~

## Build, preview and deployment

Run `npm ci`, `npm run build`, then `npm start`. Next/font requires access to Google Fonts during an uncached build. Pages and fonts are served by the deployed site. The existing Netlify configuration uses the Next.js adapter and .next output. Open the development PR's Netlify Deploy Preview. Check the HTML home, both model variants, video content types, cache headers and mobile booking on that exact deployment before approval. The PR targets main for review. Merging is the production promotion step when main is the Netlify production branch.

## Acceptance still open

- Obtain the approved auditorium plan, photography, seating manifest and theatre art-direction sign-off.
- Run physical Android and iOS, native desktop GPU, sustained frame pacing, thermal and long-session memory tests. Verify Safari video playback. Collect real-visitor p75 INP and other Web Vitals after controlled traffic is available.
- Booking, payment, showtimes, film titles and event enquiries retain the repository's prototype behavior. Production inventory, transactions and notifications require external services and reconciliation.
