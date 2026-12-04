# CI

GitHub Actions workflows for Re-Jellify. Work that needs no native toolchain
runs on the Jellify organisation's self-hosted Linux runners; Android and iOS
builds and device tests run on the self-hosted Macs.

## Workflows

Workflows are grouped by filename prefix and display name (`Build / ...`).

| Workflow                                   | Runs on                                                | Trigger                                                          |
| ------------------------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------- |
| [CI](ci.yml)                               | self-hosted Linux (checks), self-hosted macOS (builds) | Checks on every PR; builds only on manual dispatch with `builds` |
| [Build / JS Bundle](build-bundle.yml)      | self-hosted Linux (fork PRs: `ubuntu-latest`)          | Every PR; manual                                                 |
| [Build / Android APK](build-android.yml)   | self-hosted macOS                                      | Manual, or called by `ci.yml` when `builds` is true              |
| [Build / iOS simulator app](build-ios.yml) | self-hosted macOS, only in `Jellify-Music/Re-Jellify`  | Manual, or called by `ci.yml` when `builds` is true              |
| [Harness tests](harness.yml)               | self-hosted macOS                                      | Manual                                                           |
| [Device tests](device-test.yml)            | self-hosted macOS with a physical phone                | Manual                                                           |

`test-unit.yml` and `test-parity.yml` are not part of this set yet; the
issues that add them extend this table.

Required status checks are job IDs, not workflow names or filenames, so
renaming a workflow file is safe; renaming a job is not.

| Job ID          | Workflow            | Notes                                        |
| --------------- | ------------------- | -------------------------------------------- |
| `checks`        | `ci.yml`            | Typecheck, format check and unit tests       |
| `build-bundle`  | `build-bundle.yml`  | Release JS bundles for iOS and Android       |
| `android`       | `ci.yml`            | Skipped unless dispatched with `builds=true` |
| `ios`           | `ci.yml`            | Skipped unless dispatched with `builds=true` |
| `build-android` | `build-android.yml` | Reusable; not required on PRs                |
| `build-ios`     | `build-ios.yml`     | Reusable; not required on PRs                |

Build the apps on a branch with:

```sh
gh workflow run ci.yml --ref <branch> -f builds=true
```

### Build artifacts

| Artifact                           | Contents                                                       |
| ---------------------------------- | -------------------------------------------------------------- |
| `jellify-android-pr-<n>-<version>` | `app-arm64-v8a-release.apk` and `app-x86_64-release.apk`       |
| `jellify-ios-pr-<n>-<version>`     | `Jellify-Release-Simulator.zip`, the unsigned simulator `.app` |

Runs that do not belong to a PR (dispatches) name the artifact
`jellify-android-run-<run id>-<version>` or `jellify-ios-run-<run id>-<version>`
instead. Artifacts are kept for 7 days. The Android build uploads whatever it
produced even when it fails.

Release signing reads `ANDROID_SIGNING_BASE64` (the keystore, decoded to the
gitignored `android/app/jellify.keystore`), `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Without them the APKs are
signed with the debug keystore.

### Shared actions

| Action                                               | What it does                                                                                                                                                               |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`install-deps`](../actions/install-deps/action.yml) | Sets up bun (everywhere but the self-hosted Macs) and Node (self-hosted Linux only), runs `bun install --frozen-lockfile` (with `--backend=copyfile` on self-hosted Linux) |
| [`setup-xcode`](../actions/setup-xcode/action.yml)   | Selects the Xcode version on GitHub-hosted runners and checks that Xcode is available                                                                                      |
| [`set-env`](../actions/set-env/action.yml)           | Appends `GLITCHTIP_DSN` and `TELEMETRYDECK_APPID` to `.env` when set and, for a platform, the GlitchTip CLI config to `<platform>/sentry.properties`                       |

There is no CocoaPods step: NitroUI resolves iOS dependencies with Swift Package Manager.

## Self-hosted runners

| Labels                          | Pick with                       |
| ------------------------------- | ------------------------------- |
| `self-hosted`, `macOS`, `ARM64` | `runs-on: [self-hosted, macOS]` |
| `self-hosted`, `Linux`, `X64`   | `runs-on: [self-hosted, Linux]` |

Two jobs of each OS run at once; more wait in the queue.

### Fork PRs

Code from forks never runs on these hosts: `pull_request` jobs that use the
Linux runners pick `ubuntu-latest` for a fork PR (the `runs-on` expression in
`build-bundle.yml`; a deleted fork counts as a fork). Copy it into any new
`pull_request` job. The workflows cannot enforce this themselves, since a fork
PR runs its own copy of them: the enforcement is the repository's
**Settings > Actions > General > Approval for running fork pull request
workflows**, set to require approval for all external contributors. Check
that a fork's run does not touch `.github/` before approving it.

### Toolchain

The Macs come with bun, Node, JDK 17, the Android SDK and Xcode installed, so
jobs on them must not set these up themselves. The Linux runners are a bare
image: `install-deps` installs bun and Node 24 there.
