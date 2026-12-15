# profile artwork build

The root README intentionally renders only one image. The animated image and accessible static alternative are precompiled native SVG, with outlined Inter typography from Satori, approved NCM V32 geometry from the portfolio's static and live variants, PHASOR scale/opacity tracks, and a SIEVE blue-noise wave. No browser runtime is embedded. The traveling wave is a new closed-loop interpretation of the portfolio effect, not a frame-exact export of its WebGL shader.

## reproduce

- Node 20 or newer; run `npm ci` in this repository.
- Build the sibling PHASOR and SIEVE checkouts (the commit IDs are recorded in `assets/profile-provenance.json`). Override their paths with `PHASOR_DIR` and `SIEVE_DIR`.
- Set `NCM_DIR` to the directory containing the two source artwork files, if the portfolio checkout is not adjacent. The source hashes are in the provenance record.
- Set `INTER_FONT_DIR` to a directory with installed Inter Regular and SemiBold TTF files if not using the default Windows font directory.
- Run `node tools/build-profile.mjs`. The browser verification tool uses the SIEVE checkout's Playwright and PNG dependencies and installed Chromium.
- Run `node tools/verify-profile.mjs` for desktop, mobile, and reduced-motion image playback checks. Screenshots are local-only in `.preview/`.

The rendered animation is deliberately restrained and retains the original portrait's resting geometry. The static alternative uses the linked iOS artwork directly. Source duplicate IDs are disambiguated without deleting painted geometry.
