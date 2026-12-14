# Parity harness

Runs upstream Jellify's own Maestro suite against the pinned upstream app and against Re-Jellify on the same device, then reports:

1. Maestro pass/fail per run and per flow area, classified like upstream's CI (`passed`, `assertion`, `crash`, `infra`, plus `known-failure`).
2. Screenshot pairs: every `takeScreenshot` from both runs, side by side with a pixel diff.
3. Request diff: the Jellyfin requests (method, path, query) each app made in each flow.

`maestro/` is a byte-identical copy of upstream's `maestro/` at the SHA in `parity/upstream.json`. Never edit it: when a flow fails on Re-Jellify, fix the app. Each run copies it to `parity-work/` and rewrites every `appId:` to the id of the app under test.

Port-only steps (`parity/lib/overrides.ts`) are the one exception, applied to the rewrite's copy and never to `maestro/`. There are five. On Android, the rewrite defaults to the Allo typeface, so before the Home flow it selects Settings > Appearance > Figtree, which with neutral adjustments renders like upstream (#691). On iOS, before `flows/quick-actions/flow.yaml` taps `home-tab-button` and `flows/discover/flow.yaml` asserts `discover-tab-button` while the Search tab is active, the rewrite taps Close: the native search tab replaces the tab bar with one pill and a Close button while it is active, so no `home-tab-button` exists until Search is left. Before `library-tab-button` in the quick-actions flow the rewrite taps the collapsed pill (optional), as the next one does: on iOS, before `flows/settings/flow.yaml` taps `settings-tab-button` to return to the hub, the rewrite taps the collapsed pill by its label, which expands the bar. Its native iOS 26 tab bar (a deliberate change, not upstream's JS bar) collapses to a pill while Storage scrolls, and the pill has no test id. The run fails if upstream changes the anchor comment.

## Running it

Requirements: bun, [Maestro](https://maestro.mobile.dev) (`maestro` on `PATH` or `~/.maestro/bin/maestro`), and for Android the SDK with one running emulator, for iOS Xcode with a simulator runtime.

Build both apps once (cached in `parity-work/builds/`):

```sh
bun parity/build.ts --platform android --app rewrite --abi arm64-v8a
bun parity/build.ts --platform android --app upstream --abi arm64-v8a --upstream-dir <upstream checkout at the pinned SHA>
bun parity/build.ts --platform ios --app rewrite
bun parity/build.ts --platform ios --app upstream --upstream-dir <upstream checkout>
```

`build.ts` sets `OTA_UPDATE_ENABLED=false IS_MAESTRO_BUILD=true` the way upstream's CI does (and restores Re-Jellify's `.env` afterwards). Instead of building, any `.apk` or `.app` can be passed with `--upstream-build` / `--rewrite-build`.

Then run:

```sh
bun parity/run.ts --platform android --device emulator-5554
bun parity/run.ts --platform ios                     # creates and deletes a throwaway simulator
bun parity/run.ts --platform ios --device <udid>     # or uses yours and leaves it running
bun parity/run.ts --platform android --device emulator-5580 --adb-port 5038   # emulator on another adb server
bun parity/run.ts --platform android --device 127.0.0.1:15033 --adb-port 5038 --app-server http://10.0.2.2:8096 --no-proxy   # tunnelled cloud emulator
```

Maestro only lists devices of the adb server on port 5037. For an Android emulator on another adb server, pass `--adb-port` or set `ANDROID_ADB_SERVER_PORT`, and Maestro connects to the emulator's adbd directly. A tunnelled emulator (`127.0.0.1:<port>`) is its own adbd port. `--app-server` sets the address the apps use instead of the proxy's, for a device that cannot reach the proxy port (the cloud emulators only see the fixture on 8096); combine it with `--no-proxy`, which has no request diff. If Maestro cannot find or reach the device during the first Maestro run of an iteration, that iteration stops as `infra`.

Options:

| Option                           | Default                                                                         |                                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--apps`                         | `upstream,rewrite`                                                              | Apps to run.                                                                                                                                                                 |
| `--iterations`                   | same as `--apps`                                                                | Run order. `upstream,rewrite,upstream` runs upstream twice so anything that changes between two upstream runs is marked `unstable`.                                          |
| `--flows`                        | all                                                                             | Flow areas to keep from `flow-full.yaml`, e.g. `setup,home`. Keep `setup`: it signs in.                                                                                      |
| `--no-proxy`                     | off                                                                             | Point the apps at the real server, exactly like upstream's CI. No request diff.                                                                                              |
| `--server`, `--username`         | `parity/upstream.json` (`MAESTRO_SERVER_ADDRESS`, `MAESTRO_USERNAME` also work) | Jellyfin server and user.                                                                                                                                                    |
| `--proxy-port`, `--control-port` | `8096`, `8097`                                                                  | Change them when a local Jellyfin already uses 8096.                                                                                                                         |
| `--out`                          | `parity-out`                                                                    | Output root.                                                                                                                                                                 |
| `--adb-port`                     | `ANDROID_ADB_SERVER_PORT`, else 5037                                            | adb server that runs the `--device` emulator. On any other port than 5037 Maestro connects to the emulator's adbd (console port + 1), as it only finds devices through 5037. |

Each run:

1. Checks the server (`GET /System/Info/Public`, `POST /Users/AuthenticateByName`, 3 attempts) and starts the proxy.
2. Sets the device up: light mode, font scale 1.0, frozen status bar (Android demo mode, `simctl status_bar`), `en_US` on throwaway simulators.
3. For each iteration: uninstalls and installs the app, captures device logs, launches it and runs `parity-flow-full.yaml` with Maestro from `parity-out/<platform>/<n>-<app>/`. That file is upstream's `flow-full.yaml` with a mark before each `runFlow` (and `end` after the last) that tells the proxy which flow is running.
4. Collects crash and ANR evidence like upstream's CI scripts, then writes the report.

The run exits non-zero when the rewrite crashes or an area differs from upstream (see below); with no upstream run, when a Re-Jellify run is not `passed`. Screenshot and request differences are reported only.

Some steps fail on upstream itself at the pinned SHA. They are listed in `parity/known-failures.yaml` (flow, subflow, platform, step, reason, upstream run). A run that fails exactly there is reported as `known-failure` and does not fail the job. Re-Jellify must fail the same step the same way: a rewrite run that passes it fails, because upstream's behaviour is the spec, except for entries with `rewriteMayPass: true` (the header-link entries: upstream leaves the player open after the header link, so its close button stays visible on iOS (where it is also flaky) and the tab bar stays covered on Android, and the rewrite closes the player, reproducibly on iOS 27.0 and 27.2 and on Android 16), where a rewrite pass is reported as parity. Maestro stops at the failure, so the harness then runs the remaining flow areas in another Maestro invocation on the same install (`parity-flow-continue-<n>.yaml`). This is its one recovery, applied the same way to both apps: relaunch the app (stopped, state not cleared) so it is signed in with no player open, then mark and run the remaining areas. A failure inside a continuation is matched against the same list, and the areas after it run in a further continuation. Any area that still did not run is listed with its reason under "Partial coverage".

Upstream's outcome per area (passed, or the step it failed) is the reference. The rewrite has parity in an area when it ends the same way, passing or failing the same step; any other outcome fails the run. The summary names every area upstream itself fails. Those reference outcomes come from the recovery state (relaunched, no playback), so an area upstream fails after a recovery may pass in upstream's own full run. A green job means parity, not that the rewrite works: read the per-area table.

On CI, dispatch **Parity** (`.github/workflows/test-parity.yml`) with the platform, iterations and flows. It runs on the self-hosted Macs, caches both builds and uploads `parity-<platform>-results`.

## Reading the report

`parity-out/<platform>/report.html` (also in the CI artifact), next to `result.json` and `summary.md`:

- **Maestro results**: one row per iteration with the result, the first failing step, the status of each flow area (`passed`, `failed`, `skipped`), the screen recording and the Maestro log. Each iteration folder also has `logcat*.txt` or `simulator.log`, `ui_hierarchy.*`, `crash-reports/`, `debug-output/` and `requests.jsonl`.
- **Screenshot pairs**: subflows overwrite their screenshot each time they run, so every capture is kept as `captures/<screenshot>/<n>.png` and paired by screenshot and occurrence. `same` means at most 0.1% of the pixels differ (pixelmatch, threshold 0.1, anti-aliasing ignored) and no 20×20 px square has more than 100 differing pixels, so a recoloured icon still counts; `different` means either is exceeded or the sizes differ, `missing-upstream` / `missing-rewrite` that one run never got there, `unstable` that the two upstream runs already differ and the rewrite differs only where they do. Those regions are grown by 8 px, the rewrite is compared outside them, and if what still differs passes the same limits the pair is `different`. For these pairs the diff overlay shows only the pixels outside those regions, and the cell gives their share ("outside what changed between the upstream runs"). A capture the second upstream run never reached keeps its `same` or `different` status.
- **Run-to-run content**: every run plays tracks and toggles favourites on the shared demo account, so the next run starts from another "recently played" and favourites state. Two runs of one build therefore differ on screens that show that content (Home, Player, queue, Discover, Artist) and in the mini player's progress line, while the other screens stay `same`. A second upstream run (`--iterations upstream,rewrite,upstream`) turns some of these pairs `unstable`, but not all of them: when the rewrite's run shows content neither upstream run showed (Home almost always), or the progress line or the launch screen is caught at another moment, the pair stays `different`. Check those pairs by eye.
- **Request diff**: per flow (requests the app makes after a successful sign-in, such as the Home queries that start before the Home flow's mark, are recorded under `home`), requests only upstream made, only Re-Jellify made, and requests both made a different number of times. Queries are sorted and volatile values (`parity/request-normalization.json`) become placeholders. Requests whose count differs between the two upstream runs are `unstable`. Each flow has an aligned view of the first 200 requests and a "copy as issue text" box. The headers check flags a `Client`, `Version` or `Device`/`DeviceId` that differs from upstream.

Tokens never reach the logs: `api_key`/`ApiKey`/`Token` query values are replaced by `<redacted>`, the `Authorization` header is reduced to client, version and device, and request bodies are not stored (sign-ins and session reports keep only their key names).

## Checking the harness itself

**Stability.** `--iterations upstream,upstream` runs the pinned upstream twice and compares run 2 with run 1. Run 2 is also the "again" run, so every differing screenshot and request is `unstable` by definition and only two things can fail the run: an area that ends differently, and a screenshot pair one run never reached (`missing-*`). The result shows under "Checks" in the report and in `result.json` (`stability`).

**Deliberate changes.** `parity/mutate.ts` applies three changes to a copy of the upstream checkout (never to the reference checkout):

| Name     | Change                                                             | Must show up as                                               |
| -------- | ------------------------------------------------------------------ | ------------------------------------------------------------- |
| `testid` | `recently-played-${index}` becomes `recently-played-item-${index}` | the `home` area failing where upstream passes                 |
| `limit`  | `ApiLimits.Recents` 50 becomes 40                                  | the same Jellyfin request with another `Limit` under one flow |
| `move`   | 24 px top margin on the "Play it again" row                        | a `different` Home screenshot pair with a diff overlay        |

```sh
cp -cR <upstream checkout> parity-work/mutated-upstream
bun parity/mutate.ts --dir parity-work/mutated-upstream
bun parity/build.ts --platform android --app upstream --upstream-dir parity-work/mutated-upstream
mv parity-work/builds/android-upstream parity-work/builds/android-mutated
bun parity/run.ts --platform android --apps upstream,rewrite --upstream-build <unmodified build> --rewrite-build parity-work/builds/android-mutated --expect-detected testid,limit,move
```

With `--expect-detected` the run exits 0 only when every named change is visible in the report ("Deliberate changes" table), and non-zero otherwise.

**Screenshot times.** Each screenshot cell links the recording at the moment the screenshot was taken (`#t=<seconds>`), computed from the timestamps in Maestro's per-flow `commands.json` relative to its `startRecording` step.

## Accepting a difference

Add an entry to `parity/expected-differences.yaml` with a reason and the issue that tracks it:

```yaml
screenshots:
    - path: settings/settings_hub
      platform: ios
      reason: Native switch renders 1px taller
      issue: https://github.com/Jellify-Music/Re-Jellify/issues/<n>
requests:
    - flow: home
      request: GET /Items/Latest?*
      reason: ...
      issue: https://github.com/Jellify-Music/Re-Jellify/issues/<n>
```

Regions that change between two runs of the same app, or that differ for a reason no screenshot can show otherwise (such as the native tab bar), go in `parity/screenshot-masks.yaml` as rectangles in fractions of the image, each with a reason and optionally a `platform`. A mask without a reason, or an accepted difference without a reason and an issue, fails the run.

## Updating the upstream SHA

Change `sha` in `parity/upstream.json` (through the pull request that moves the reference, see `AGENTS.md`), then copy the flows and refresh `parity/maestro.lock.json`:

```sh
bun parity/sync-maestro.ts --from <upstream checkout>
bun parity/sync-maestro.ts --check --from <upstream checkout>
```

`bun run test` fails when `maestro/` no longer matches `maestro.lock.json`, and the workflow checks it against the upstream checkout.
