# Re-Jellify

Jellify, the free and open source music player for [Jellyfin](https://jellyfin.org), rewritten on [NitroUI](https://github.com/margelo/react-nitro).

The goal is exact behavioural parity with [Jellify](https://github.com/Jellify-Music/App) at commit [`1a189101`](https://github.com/Jellify-Music/App/tree/1a189101a75c185fbe9875e5d1c898469b5d52a3). The work is split into issues that each port one screen or feature; see [AGENTS.md](AGENTS.md) for how to pick one up and what parity means.

## Run it

Requires an Apple Silicon Mac with Bun, Xcode 27 for iOS, and JDK 17, Android SDK 36, NDK 29.0.14206865 and CMake 3.22.1 for Android.

```sh
bun install
bun run start
```

Press `i` or `a` in the dev server to build and open the app. The app id is `com.cosmonautical.jellify.nitro`, so it installs next to Jellify for side-by-side comparison.

## Checks

```sh
bun run typecheck
bun run format:check
bun test
bun run nitro-ui test --platform ios --device <simulator UDID>
bun run nitro-ui test --platform android --device <adb serial>
```

Anything that renders, navigates, stores data or uses a native module is tested on a device: put `*.harness.ts(x)` files in the `__tests__` folder of the main folder they test (`*.ios.harness.ts` and `*.android.harness.ts` run on one platform) and run them with the commands above. Pure logic goes in `*.test.ts` in the same `__tests__` folders and runs with `bun test`, which mocks the native modules in `tests/setup.ts`.

## License

MIT, like Jellify. See [LICENSE](LICENSE).
