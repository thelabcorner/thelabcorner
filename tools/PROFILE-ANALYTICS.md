# Profile analytics

Two first-party, scriptless vector cards match the project mosaic. The desktop and mobile variants are generated from the same aggregate snapshot. Inter text is converted to outlines, so no external font or image requests are required.

- WakaTime: last seven complete days in America/Chicago; daily tracked time and top language durations. The initial historical fallback is the already-public weekly language chart in the output branch (2026-11-01), not current tracking or a daily series. Cached and archived snapshots are explicitly labeled.
- GitHub: public owned repositories (including forks), original public repositories, stars and forks received on originals, non-archived originals pushed within 30 days, and primary language counts among non-archived originals. Push recency is repository activity, not a count of personal commits. No private repositories or private project names are included.

The daily workflow in .github/workflows/waka.yml replaces the obsolete third-party chart action. GitHub uses the workflow token; WakaTime now requires an OAuth access token for reads. Create a personal OAuth token at https://wakatime.com/oauth and save it in the repository Actions secret WAKATIME_OAUTH_TOKEN. Do not put it in the README, the snapshot, or a command-line argument. The legacy WAKATIME_API_KEY is a write-only plugin credential and is not used.

If either source is unavailable, the previous aggregate snapshot is retained. Only aggregate durations, dates and language counts are persisted; no WakaTime project, machine, file, editor or account identifiers are published.

Local generation and verification:

    npm ci
    npm install --no-save --package-lock=false --ignore-scripts @fontsource/inter@5.3.2 playwright@1.56.1
    npx playwright install chromium
    node tools/collect-profile-stats.mjs
    node tools/build-profile-stats.mjs
    node tools/verify-profile-stats.mjs

Use --strict on the collector to make any source refresh failure exit nonzero. The generator also accepts --snapshot= and --output= for isolated fixture verification. The mosaic README generator retains both stats cards on future refreshes.
