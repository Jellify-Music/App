# Benchmark: Re-Jellify vs upstream Jellify

Measures the port (`com.cosmonautical.jellify.nitro`) against upstream Jellify at the pinned commit (`com.cosmonautical.jellify`) on the same device, interleaved, and prints a table with the ratio and PASS where the port takes at most 0.5x of upstream's time (the 2x target).

Outputs (`raw.json`, step videos, traces) go to `--out` (default: a temporary folder). Keep them out of the repo.

## Prerequisites

- Release builds of both apps and the local fixture (`http://10.0.2.2:8096` on Android, `http://127.0.0.1:8096` on iOS, user `demo`, empty password).
    - Android: `tools/remote-build.sh --release --abi x86_64` in the worktree, then `adb install` the APK from `.nitro/android/apks/` and the upstream x86_64 APK (`tools/slot.sh install-upstream android <serial>`). Both must be installed; the script signs them in.
    - iOS: `tools/build.sh bun run nitro-ui ios --build-only --release`, copy the `.app` out of `.nitro/build/Build/Products/Release-iphonesimulator/` (and delete `.nitro/build`); upstream is `re-jellify-reference/Jellify-upstream-sim.app`. Pass both with `--port-app` and `--upstream-app`.
- `adb` (Android, `ANDROID_ADB_SERVER_PORT=5038` for the cloud emulators), `agent-device` (iOS taps), `ffmpeg`, Python 3.
- Both apps share one Jellyfin device id, so signing in one revokes the other's token. Before every app run the script resets the app (`pm clear` on Android, uninstall and install on iOS) and signs in as `demo`. This reads from the fixture only; it never runs the fixture's reset.
- Media volume is set to 0 by the script (it only ever lowers it). The play metric is not measured on iOS.
- The script plays tracks and changes no data.

## Run

```sh
python3 -I tools/bench/bench.py android --out /path/to/out   # defaults to the perf emulator
python3 -I tools/bench/bench.py ios --device <UDID> --port-app /path/Port.app --upstream-app /path/Upstream.app --out /path/to/out
```

`--keep-data` (Android and iOS) leaves the port installed with its data, like the upstream install on a physical phone, so both apps open the Library from their cached lists; without it the port is cleared and signed in before every run, and its first visit to each Library tab includes the network fetch.

Options: `--runs N` (interleaved runs per app for the interaction metrics, default 5), `--cold-runs N` (cold start and trace metrics, default 10), `--only cold,trace,warm,library,jank,open,search,play`, `--apps upstream,port`, `--check-only`.

Runs alternate order (upstream first, then port first) so drift hits both equally.

## Noise (cloud emulators)

Each pool VM (`vm-1`..`vm-3`) runs three emulators on four vCPUs, so a busy sibling distorts wall times. Android timing runs therefore default to the dedicated quiet emulator `vm-4-1` (`127.0.0.1:15041`, the only emulator on its VM):

```sh
read LEASE SERIAL < <(tools/slot.sh acquire-perf <owner>)
# install both apps and sign in (see Prerequisites), then
python3 -I tools/bench/bench.py android
tools/slot.sh release $LEASE
```

It is shared by every perf agent: hold it for the measurement only, and do builds, install checks and sign-in rehearsals on the general pool. On a pool emulator the script samples the CPU of the sibling emulators and refuses to run when one is busier than `--max-sibling-busy` (default 25 %); `--allow-busy` overrides it and the sibling load at start and end is stored in `raw.json`. The table reports the median and the inter-quartile range, and the trace metrics do not depend on wall time.

## Metrics and how they are measured

Wall-clock steps (Android: `screenrecord`, iOS: `simctl io recordVideo`) are measured on the recorded video, so no accessibility polling or screenshot loop runs inside the app. The action is issued two seconds into the recording; the result is the time from the action until the screen region of interest equals the final settled frame for good (artwork and text included). Frames are decoded at 30 fps, so the resolution is 33 ms plus a constant ~0.2 s for the `input`/`am` helper to start, the same for both apps.

| Metric                                                                               | Method                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cold start to process displayed                                                      | `am start -W` TotalTime after `force-stop`                                                                                                                                                                                                            |
| Cold start to first Home content                                                     | video: launch until the first Home row (artwork and text) is final                                                                                                                                                                                    |
| Warm start                                                                           | HOME, then `am start`; video until the screen is final                                                                                                                                                                                                |
| First item on Library Artists / Albums / Tracks / Playlists                          | video: tab tap until the first rows are final                                                                                                                                                                                                         |
| Open Album / Artist / Playlist to content                                            | video: tap on the first item until the screen is final                                                                                                                                                                                                |
| Search results after typing                                                          | video: `input text blue` until the result list is final                                                                                                                                                                                               |
| Play track to audio start                                                            | `dumpsys audio` polled until an `AudioTrack` with `USAGE_MEDIA` is `started` (volume 0)                                                                                                                                                               |
| Scroll jank                                                                          | `dumpsys gfxinfo` after twelve fixed flings on Library > Tracks: p95 frame time and share of janky frames                                                                                                                                             |
| Memory after a fixed browse                                                          | `dumpsys meminfo` total PSS after opening an album, artist and playlist                                                                                                                                                                               |
| RenderThread CPU time, DrawFrame sum, drawLayer events, main thread in `postAndWait` | one cold start under `atrace` (gfx view wm am dalvik res ss), 20 s window: RenderThread utime+stime from `/proc`, sum of `DrawFrame*` slices of the app process, count of slices named `drawLayer*`, total of `postAndWait` slices on the main thread |
| DrawFrame sum to first-content settle                                                | the same trace, summed up to the last `DrawFrame` longer than 150 ms                                                                                                                                                                                  |

Android screen coordinates are for a 1080x2400 screen and scale to the device size; the Pixel 8 emulator is the reference.

## Physical Android device

`bench.py android --device <serial>` also works on a USB phone (a serial without a colon): the fixture is reached through `adb reverse tcp:8096 tcp:8096` (removed at the end), temporary files live in `/data/local/tmp/issue-749` (removed at the end), the media volume is only read (play-to-audio runs only when it is 0), and the atrace metrics are skipped without root. The port is reset with `pm clear`; an upstream that is the user's own install is never cleared or reinstalled: it is force-stopped and cold-started, and signed out and in through the UI when the shared device id has revoked its session.

## iOS notes

- Taps go through `agent-device press x y`, whose latency is not part of the result: the action time is the first visible change in the recording. The numbers therefore exclude the app's own tap-to-first-frame latency, and the resolution is 33 ms; sub-second iOS results are close to that floor.
- Tab bar geometry differs between the apps (the port has a separate Search button), so coordinates are per app in `bench_ios.py`.
- Cold start to process displayed: first change until the screen is white (the app's first frame).
- Scroll jank: `ffprobe` packet timestamps of a recording during twelve swipes; p95 interval and share of intervals above 20 ms.
- Memory: `footprint` of the app process.

## Limits

- Wall times on the cloud emulators are software rendered; compare ratios, not absolute numbers.
- The frame check cannot tell a loaded image from a placeholder of the same pixels.
- Trace metrics exist on Android only.
