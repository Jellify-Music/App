# Contributing

Re-Jellify ports [Jellify](https://github.com/Jellify-Music/App) to NitroUI one issue at a time and must behave exactly like Jellify at the pinned commit. Read [AGENTS.md](AGENTS.md) first: it defines parity, the code rules and how to pick up an issue. This file covers setup and the pull request flow.

## Getting started

1. Fork the repository and clone it.
2. Pick an open issue labelled `status:ready` whose "Blocked by" issues are closed. Claim it by assigning yourself (or commenting `Claiming this`) and swapping `status:ready` for `status:in-progress`.
3. Branch from `main` as `issue-<number>-<short-name>`.
4. Read the upstream files the issue lists at the pinned commit; the code is the specification.

## Setup

- macOS on Apple Silicon, [Bun](https://bun.sh) 1.4.2 (pinned by `packageManager` in `package.json`) and Node 24 (used by `bun run lint`).
- iOS: Xcode 27 and an iOS Simulator runtime. Dependencies resolve through Swift Package Manager; there is no CocoaPods step.
- Android: JDK 17, Android SDK 36, NDK 29.0.14206865 and CMake 3.22.1, installed through Android Studio's SDK Manager, with `ANDROID_HOME` set.

```sh
bun install
bun run ios        # or: bun run android
```

`bun install` also runs `nitro-ui prepare`, which generates the Nitro bindings; rerun `bun run nitro-ui prepare` after changing a module's spec or configuration. `bun run start` starts the dev server alone.

To read upstream locally:

```sh
git clone https://github.com/Jellify-Music/App.git ../jellify-upstream
git -C ../jellify-upstream checkout 1a189101a75c185fbe9875e5d1c898469b5d52a3
```

## Project structure

```
src/             Mirrors upstream's src/: api, components, screens, stores, player, ...
Modules/         App-local Nitro modules (workspace packages named app-*)
ios/, android/   App-owned native projects
patches/         Dependency patches and UPSTREAM-NOTES.md
docs/            dependency-map.md
parity/          Parity harness (see parity/README.md)
maestro/         Upstream's Maestro flows, copied byte for byte
tests/           bun test setup and native mocks
```

## NitroUI

- Replace React Native libraries with NitroUI packages or an app-local module in `Modules/` (`bun run nitro-ui module FeatureName`). [`docs/dependency-map.md`](docs/dependency-map.md) lists each upstream dependency and its replacement. Where upstream imports `react-native-nitro-player`, import `nitro-ui-player`.
- When NitroUI or another dependency has a bug, patch it with `bun patch <package>` so the change lives in `patches/` and is applied on install. Keep the patch minimal, add an entry to [`patches/UPSTREAM-NOTES.md`](patches/UPSTREAM-NOTES.md) (package and version, the bug, how the patch fixes it, the patch file) and open an issue labelled `upstream:nitro-ui`.
- Do not edit `node_modules/` or `.nitro/`.
- NitroUI skills for porting and native code are in `.agents/skills/`.

## React Compiler

This project uses the [React Compiler](https://react.dev/learn/react-compiler), so manual memoization is unnecessary: do not use `useMemo` or `useCallback`. ESLint currently warns on them rather than failing, because 23 existing uses (gestures, `AnimatedValue`, bind and ref callbacks) are tracked in [#266](https://github.com/Jellify-Music/Re-Jellify/issues/266); do not add new ones.

## Code style

Prettier (tabs, no semicolons, single quotes, width 100), ESLint and TypeScript, enforced by a pre-commit hook (lint-staged) and by CI.

```sh
bun run format        # fix formatting
bun run format:check
bun run lint
bun run typecheck
```

No comments that narrate the code. Strings, testIDs, storage keys, Jellyfin request parameters and defaults are copied exactly from upstream, and so are its quirks; to change one, open a `parity-deviation` issue first.

## Translations

User-facing strings live in `src/i18n/locales/en.json` and are rendered with `react-i18next`:

```tsx
const { t } = useTranslation()

<Filter label={t('filters.favorites')} />
```

- Only add or change keys in `en.json`, and only to match upstream's. The other locale files come from upstream, where Weblate manages them, so don't edit them by hand
- Keys are type-checked, so `t('home.typo')` fails `bun run typecheck`
- Use i18next's `_one` / `_other` suffixes for plurals
- Outside of components, use `i18n.t()` from `src/i18n`

## Testing

- Pure logic: port upstream's Jest tests to `*.test.ts(x)`, run with `bun run test`. `src/api/queries/album/x.ts` is tested in `src/api/__tests__/queries/album/x.test.ts`, `Modules/Foo/src/x.ts` in `Modules/Foo/__tests__/x.test.ts`. A test file must not rely on `mock.module` calls made in another file; shared native mocks go in `tests/mocks` and `tests/setup.ts`.
- Anything that renders, navigates, stores data, uses a native module or the player: `*.harness.ts(x)` in the same `__tests__` folders, run on a simulator or emulator:

    ```sh
    bun run nitro-ui test --platform ios --device <simulator UDID>
    bun run nitro-ui test --platform android --device <adb serial>
    ```

- Parity against upstream's Maestro suite: [`parity/README.md`](parity/README.md).

## Submitting a pull request

- Open one pull request per issue against `main`, titled like the issue, with `Closes #<number>`. Work outside the issue's scope becomes a new issue.
- Fill out the [pull request template](.github/pull_request_template.md). Pull requests that change UI need side-by-side screenshots or video (Jellify left, Re-Jellify right) on Android and iOS.
- CI must be green: typecheck, lint, format check and unit tests run on every PR. Harness tests and the Android and iOS builds are dispatched manually; see [`.github/workflows/README.md`](.github/workflows/README.md). Pull requests from forks run on GitHub-hosted runners and need a maintainer's approval before they start.
- Bugs and parity deviations are reported through the [issue templates](https://github.com/Jellify-Music/Re-Jellify/issues/new/choose).
