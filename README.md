# REPLAY

A static, browser-local YouTube watch history retrospective. REPLAY reads Google Takeout’s `watch-history.json`. The built-in demo covers three calendar years and all 17 playback slides.

## Development

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The development server and production preview use port 3000. Stop the development server before starting the preview.

## GitHub Pages

1. Push the project to the repository’s `main` branch.
2. Open **Settings → Pages**, then set **Source** to **GitHub Actions**.
3. Run **Deploy REPLAY to GitHub Pages** from the Actions tab if it has not already run.

The workflow runs the test suite, builds the application, and publishes `dist/`. Vite uses relative asset URLs. Hash routes such as `#/import` and `#/stats` work under a repository subdirectory without rewrite rules. Refreshing a data-dependent route starts a new session, since personal history lives in memory. The workflow supplies the GitHub repository link and absolute social preview URL. For custom builds, set `VITE_REPOSITORY_URL` and `REPLAY_SITE_URL` as appropriate.

## Import and privacy

Open the in-app import manual for Takeout instructions. The Worker validates, normalizes, indexes, and aggregates the file without network access. History lives in memory until you clear it, reload the page, or close the tab. Valid video and channel links navigate to YouTube only when opened. Exports are generated locally.

## How counts work

- A watch event is one recognized row in the export. Repeat rows remain separate, even when timestamps match.
- Unique videos and repeat-view ratios use rows with supported YouTube video IDs. Identifiable channels use a stable identifier when available, with normalized names used for name-only records.
- Date boundaries, week rhythms, and streaks use calendar dates in the selected timezone. Daily average and median use every date in the selected period, including dates with zero activity. The peak-day comparison uses the mean on active days.
- Channel discovery uses the earliest matching event in the available history. Period and product filters affect comparisons. The preceding calendar year is shown when present.
- The YouTube Music toggle uses source metadata and music.youtube.com URLs. Entries without an identifiable product remain in scope.
- For a multi-year period, the calendar shows one year at a time. Cells outside the selected dates are empty. Each calendar scales to its own peak day.
- Takeout coverage varies. Recorded rows provide no reliable measure of watch duration, completion, or lifetime viewing.

## Source layout

`src/data/` contains the importer, Worker protocol, validation, normalization, timezone logic, aggregation, and demo generator. `src/components/` contains the import workspace, charts, playback, library, and local PNG exporter. `tests/` exercises the statistics and record format independently of the browser.
