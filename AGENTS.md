# Re-Jellify

Re-Jellify is Jellify rewritten on NitroUI. Jellify ([Jellify-Music/App](https://github.com/Jellify-Music/App)) is a React Native music player for Jellyfin. The rewrite must behave exactly like Jellify: the same screens, strings, Jellyfin requests, gestures, persisted settings and edge cases. A user who switches from Jellify to Re-Jellify should not be able to tell a behavioural difference.

## The reference

Upstream is pinned at [`1a189101a75c185fbe9875e5d1c898469b5d52a3`](https://github.com/Jellify-Music/App/tree/1a189101a75c185fbe9875e5d1c898469b5d52a3). Every issue links the upstream files it covers at that commit. Read those files in full before writing code; the issue summarises them but the code is the specification. If an issue and the upstream code disagree, the code wins, and say so in the pull request.

To read upstream locally:

```sh
git clone https://github.com/Jellify-Music/App.git ../jellify-upstream
git -C ../jellify-upstream checkout 1a189101a75c185fbe9875e5d1c898469b5d52a3
```

The reference moves only through a pull request that changes this file and lists the upstream changes to port as new issues.

## Picking an issue

1. Pick an open issue with the `status:ready` label. Skip issues with `status:in-progress` or `status:blocked`, and issues whose "Blocked by" issues are still open.
2. Claim it: assign yourself (or comment `Claiming this` if you cannot be assigned), swap `status:ready` for `status:in-progress`.
3. Branch from `main` as `issue-<number>-<short-name>`.
4. Open one pull request per issue, titled like the issue, with `Closes #<number>` in the body. Keep it to that issue's scope. Work you notice outside it becomes a new issue, not part of the pull request.
5. When an issue you depend on turns out to be wrong or incomplete, comment on it and open a follow-up issue instead of working around it.

When you finish an issue that others were blocked on, swap `status:blocked` for `status:ready` on each issue it unblocks if nothing else blocks them.

## What 1:1 means

- **Strings**: copy every user-visible string verbatim, including punctuation and casing.
- **Jellyfin requests**: same endpoints, parameters, fields, sort order, limits and page sizes, and the same caching and refetch behaviour. The parity harness diffs request logs between both apps.
- **testIDs**: keep every `testID` from upstream. Upstream's Maestro suite runs against this app unchanged except for its `appId`.
- **Persisted state**: same storage keys, value shapes and defaults, so migration code reads the same way.
- **Gestures, haptics, navigation**: same thresholds, directions, haptic types, routes, sheet types and detents.
- **Quirks**: reproduce upstream behaviour even when it looks like a bug. An issue marks these as "Upstream quirk (match 1:1)". To change one, open an issue labelled `parity-deviation` and wait for a maintainer to approve it.
- **Visuals**: match layout, spacing, colours, typography and artwork sizes. Attach side-by-side screenshots (upstream left, Re-Jellify right) on Android and iOS to every pull request that changes UI.

## Code

- Mirror upstream's `src/` layout (`src/api`, `src/stores`, `src/components`, `src/screens`, `src/player`, `src/services`, `src/utils`, ...) and file names where NitroUI allows, so a reviewer can put an upstream file and its port side by side.
- Reuse pure-JS libraries upstream uses (`@jellyfin/sdk`, `@tanstack/react-query`, `zustand`, `lodash`, ...) when they run on NitroUI. Replace React Native libraries with NitroUI packages (see the dependency map issue).
- The audio engine is [`nitro-ui-player`](https://www.npmjs.com/package/nitro-ui-player), the NitroUI port of `react-native-nitro-player` with the same API. Where upstream imports `react-native-nitro-player`, import `nitro-ui-player`.
- Formatting follows upstream's Prettier config (tabs, no semicolons, single quotes, width 100). Run `bun run format` before committing.
- No comments that narrate the code. Keep upstream's doc comments when they still describe the port.
- Ask the `nitro-ui-missing-api` skill before writing native code for something NitroUI seems to lack. If NitroUI itself needs a fix, open an issue labelled `upstream:nitro-ui` describing it, then work around it in the smallest way and link the issue in the code.

## Tests and CI

- Port upstream's Jest tests for the logic you port to `bun test` (`*.test.ts` in the `__tests__` folder of the main folder, e.g. `src/api/queries/album/x.ts` is tested in `src/api/__tests__/queries/album/x.test.ts`, `Modules/Foo/src/x.ts` in `Modules/Foo/__tests__/x.test.ts`).
- `bun run typecheck`, `bun run format:check` and `bun test` must pass.
- CI (`.github/workflows/ci.yml`) runs on the Jellify organisation's self-hosted runners: checks on `[self-hosted, Linux]`, Android and iOS release builds on `[self-hosted, macOS]`. A pull request merges only when CI is green.
- Device tests (`*.harness.ts(x)`) live in the same `__tests__` folders and run with `bun run nitro-ui test --platform ios|android`. The parity harness (its own issue) adds Maestro, screenshot and request-log checks.

## NitroUI

Before working on this app, run `bun run nitro-ui upgrade --json` to check whether an SDK upgrade needs native project changes. When migrations are pending, read the skill and guides returned by that command. Apply them within the requested scope, or report the pending work. Do not mark migrations complete until their native changes have been validated.

Use the [nitro-ui skill](.agents/skills/nitro-ui/SKILL.md) to find and read the SDK package documentation relevant to the task.

Use [nitro-ui-migrate-react-native](.agents/skills/nitro-ui-migrate-react-native/SKILL.md) when porting React Native code from upstream.

Use [nitro-ui-performance](.agents/skills/nitro-ui-performance/SKILL.md) when adding remote images, reviewing a feature for performance, or profiling the app.

`ios/` and `android/` are permanent, app-owned native projects. Native app settings and delegate customizations belong in those projects. Local Nitro modules live in `Modules/`, with their specs, Swift and Kotlin implementations, and native build manifests. `.nitro/` contains disposable build metadata and links to those sources. Run `bun run nitro-ui prepare` after changing module configuration or specs; do not edit generated files in `.nitro/`.

When NitroUI seems to be missing a feature, prop, or API, start with [nitro-ui-missing-api](.agents/skills/nitro-ui-missing-api/SKILL.md). For app-specific native functionality, use [nitro-ui-native-code](.agents/skills/nitro-ui-native-code/SKILL.md) to create or extend an app-local module or native view. The CLI scaffolds modules with `bun run nitro-ui module FeatureName`.
