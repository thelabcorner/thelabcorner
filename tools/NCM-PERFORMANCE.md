# NCM performance architecture

The README uses a quality-gated, optimized SVG image rather than the instance-per-cell renderer. All 8,678 source sites remain animated, including 7,142 additional hair marks. The normal hero samples the wave field at 12 Hz and interpolates at the display's animation cadence. Forward/reverse traversal avoids the abrupt nonperiodic wrap.

The previous architecture is retained as a separate fidelity reference, not loaded by the README. The capture workflow regenerates it with independent texels and 120 discrete samples from WebGL2; performance candidates deliberately group hair by spatial tile and original cell motion by low-error temporal cohorts.

Three candidates are compiled from the same shader samples:

- maskpaint: one animated coverage mask, 485 compound paths, 13 static source-color paths. Authored vector geometry is retained; opacity approximates the area of shrinking/growing source dots.
- paint: inherited fill-opacity on groups of original compound paths.
- stroke: square-cap paths using a 0.25 source-pixel width lattice, with true geometric size modulation.

The benchmark measures actual Chromium image-context motion, a reduced-motion fallback, paired seek-plus-screenshot latency on desktop/mobile, source-rest pixel error, and page rAF responsiveness. It selects the fastest candidate meeting visual and motion gates and rejects publishing if no candidate improves the baseline. The previous hero is pinned by commit; it is not silently replaced by the regenerated fidelity reference. These timings are not pure GPU raster time or user-device FPS.

The GPU capture workflow uses Ubuntu 24.04 because Playwright 1.56.1 does not support Ubuntu 26.04. Only a passing GPU capture, benchmark and image playback check may publish.
