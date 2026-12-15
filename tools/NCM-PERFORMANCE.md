# NCM performance architecture

The README uses the batched stroke renderer. All 8,678 source sites remain animated, including 7,142 additional hair marks. The normal hero samples the wave field at 12 Hz and interpolates at the display's animation cadence. A forward/reverse traversal avoids the abrupt nonperiodic wrap.

The previous instance-per-cell architecture is retained as a separate fidelity reference, not loaded by the README. The capture workflow regenerates that reference with independent texels and 120 discrete samples using WebGL2; the primary performance image deliberately groups hair by spatial tile and original cell motion by low-error temporal cohorts. A 0.25 source-pixel stroke width lattice permits compound square-cap paths with shared inherited stroke width. Original cell scale approximation error and width quantization are recorded in provenance.

The optional paint renderer preserves authored cell geometry and approximates subpixel size changes with fill opacity. It is benchmarked but not automatically substituted. Chromium benchmarks measure paired seek-plus-screenshot latency, image-context motion, reduced-motion fallback and outer-page rAF responsiveness. Those numbers are not direct measurements of GPU-only raster time or user-device FPS.

The GPU capture workflow is pinned to Ubuntu 24.04 because Playwright 1.56.1 does not support the new Ubuntu 26.04 runner image. The workflow must pass dense/sparse sample comparison, image playback and benchmark checks before replacing the existing primary hero.
