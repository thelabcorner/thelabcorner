# NCM performance architecture

The README uses a quality-gated, optimized SVG image rather than the instance-per-cell renderer. All 8,678 source sites remain animated, including 7,142 additional hair marks. The normal hero samples the wave field at 12 Hz and interpolates at the display's animation cadence. Forward/reverse traversal avoids the abrupt nonperiodic wrap.

The previous architecture is retained as a separate fidelity reference, not loaded by the README. The capture workflow regenerates it with independent texels and 120 discrete samples from WebGL2; performance candidates deliberately group hair by spatial tile and original cell motion by low-error temporal cohorts.

The initial three candidates are compiled from the same shader samples:

- maskpaint: one animated coverage mask, 485 compound paths, 13 static source-color paths. Authored vector geometry is retained; opacity approximates the area of shrinking/growing source dots.
- paint: inherited fill-opacity on groups of original compound paths.
- stroke: square-cap paths using a 0.25 source-pixel width lattice, with true geometric size modulation.

The benchmark measures actual Chromium image-context motion, a reduced-motion fallback, paired seek-plus-screenshot latency on desktop/mobile, source-rest pixel error, and page rAF responsiveness. It selects the fastest candidate meeting visual and motion gates and retains the incumbent if no candidate improves the baseline. The previous hero is pinned by commit; it is not silently replaced by the regenerated fidelity reference. These timings are not pure GPU raster time or user-device FPS.

The GPU capture workflow uses Ubuntu 24.04 because Playwright 1.56.1 does not support Ubuntu 26.04. Only a passing GPU capture, benchmark and image playback check may publish.

## Incumbent-relative optimization experiments

The renderer tournament includes runmask (horizontal and vertical coverage-run union), compactmask (minimum-link temporal simplification), coarsemask (6×6 hair cohorts), and clipmask (alpha mask with an inverse face clip). All retain the source color geometry. The incumbent is the published SVG, not a regenerated historical candidate. Eight controlled phases at each of two sizes compare challenger pixels to that incumbent; both rest and image-context motion gates also apply. A challenger must improve the weighted median/p95 seek-and-capture score by at least 5%; otherwise publication retains the incumbent. These measurements include screenshot readback and are not pure FPS measurements. Keyframe simplification bounds the sample-domain opacity error to 0.0015 before key-time serialization, preserves the endpoint and turnaround, and only uses the compact encoding when it reduces bytes.

## Exact temporal encoding and viewport culling

The CSS candidates use a shared two-keyframe animation and per-path CSS linear() timing function containing the original 120 forward opacity samples. Native alternate playback reconstructs the reverse traversal without serializing the same 119 samples again. A CSS support query leaves the rest image intact on unsupported browsers; reduced-motion disables the CSS animations. No scripting or raster artwork is required.

The crop candidate removes only rectangular subpaths wholly outside the authored art clip with an eight-source-pixel safety margin and normalizes decimal spelling. The full authored SVG and independent shader reference remain unchanged. The csscrop candidate combines both optimizations. Experimental nested SVG images are measured locally but are not eligible for publication: they add bytes and caching the color plane failed visual fidelity.

The static fallback is generated separately from the authored profile-still.svg by removing its explicitly hidden source master and transplanting the one externally referenced clip. It is compared pixel-for-pixel with the master before publication. The authored master remains the compiler input.

Local evidence in assets/ncm-encoding-local.json covers nine phases at 800@1, 342@2 and 1100@2. CI uses one live document for timing (no tab-switch or simultaneous renderer interference), three balanced-order rounds, a warmup, and per-resolution median/p95 regression guards in addition to the 5% aggregate threshold. Timing includes PNG readback, and does not establish display FPS.

## Free-running FPS certification

The prior seek-and-screenshot score is not an FPS measurement. The FPS harness now runs the SVG as a normal image in a single active page, records timestamped Chromium compositor DrawFrame and GPU DrawAndSwap events without screenshots during tracing, then separately measures changing image payload delivery via CDP screencast. The full-profile configurations use the actual README HTML and all 14 project cards with responsive image sources. The benchmark records asset hashes, browser, OS, CPU, GPU and marked trace duration. The measured compositor/swap rates are not physical monitor scanout; screencast delivery is also subject to capture overhead.

Local Chrome 159 tests on the Windows workstation:

| Case | Draw FPS | P95 draw gap (ms) |
| --- | ---: | ---: |
| Old SMIL coverage mask (image) | 12.76 | 127.82 |
| Published CSS coverage mask (image) | 41.63 | 44.77 |
| Published CSS coverage mask (inline) | 60.04 | 16.79 |
| Minimal CSS rectangle (image) | 45.62 | 40.06 |
| Minimal CSS rectangle (inline) | 60.01 | 16.82 |
| Full README desktop | 43.35 | 42.61 |
| Full README mobile viewport | 42.08 | 42.86 |

These results identify a major SVG-as-image scheduling constraint in this Chromium configuration; they do not establish a universal browser ceiling. Reducing circles into compound paths approximately halved measured document paint and raster work but did not improve frame delivery and changed the facial detail. The weighted Ward trajectory clustering, direct-color CSS renderer, index-coded vector filter and precomputed raster coverage atlas are retained as reproducible experiments, not as the published image. No tested alternative demonstrated a repeatable fidelity-qualified FPS improvement across the full README.

The CI publication gate now checks two reversed-order free-running frame-delivery trials at desktop/mobile hero and full-profile sizes. It requires at least 95% of incumbent draw and swap throughput, no more than 110% of incumbent P95 draw gap, and at least 90% of incumbent changing screencast delivery. Missing or mismatched evidence fails closed; a rejected candidate is restored to the previously published SVG. The thresholds are conservative noise margins rather than claims of statistical significance.

Reproduce:
```sh
node tools/benchmark-ncm-fps.mjs --variants=incumbent,controlcss,controlsmil --configs=800@1-hero,800@1-inlineplay --seconds=4
node tools/build-ncm-vector-fps.mjs
node tools/build-ncm-ward.mjs
node tools/build-ncm-lut.mjs
node tools/build-ncm-atlas.mjs
node tools/build-ncm-circle-batches.mjs
```

The experiment builders consume .preview/ncm-maskpaint.svg (and related candidates) from capture-ncm-webgl.mjs. Local evidence: assets/ncm-fps-local.json. The current primary asset remains fully vector; the experimental atlas samples only the coverage mask and was not published because it failed fidelity checks.
