# Re-Jellify

Jellify, the free and open source music player for [Jellyfin](https://jellyfin.org), rewritten on [NitroUI](https://github.com/margelo/react-nitro) instead of React Native. It runs on iOS and Android and needs a Jellyfin server.

The goal is exact behavioural parity with [Jellify](https://github.com/Jellify-Music/App) at commit [`1a189101`](https://github.com/Jellify-Music/App/tree/1a189101a75c185fbe9875e5d1c898469b5d52a3): the same screens, strings, Jellyfin requests, gestures and persisted settings. The work is split into issues that each port one screen or feature; see [AGENTS.md](AGENTS.md) for what parity means and [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute.

## Run it

Requires an Apple Silicon Mac with [Bun](https://bun.sh) 1.4.2, Xcode 27 for iOS, and JDK 17, Android SDK 36, NDK 29.0.14206865 and CMake 3.22.1 for Android.

```sh
bun install
bun run ios        # or: bun run android
```

`bun run start` starts the dev server alone; press `i` or `a` in it to build and open the app. The app id is `com.cosmonautical.jellify.nitro`, so it installs next to Jellify for side-by-side comparison.

## Checks

```sh
bun run typecheck
bun run lint
bun run format:check
bun run test
bun run nitro-ui test --platform ios --device <simulator UDID>
bun run nitro-ui test --platform android --device <adb serial>
```

`bun run test` runs the `*.test.ts(x)` files under `src/`, `Modules/` and `parity/`, each in its own process, with native modules mocked in `tests/setup.ts`. Anything that renders, navigates, stores data or uses a native module is tested on a device with `*.harness.ts(x)` files (`*.ios.harness.ts` and `*.android.harness.ts` run on one platform), through the last two commands. Both kinds live in the `__tests__` folder of the main folder they test.

Pull requests run typecheck, lint, format check and `bun run test`; see [.github/workflows/README.md](.github/workflows/README.md) for the self-hosted CI, including Android and iOS builds and harness runs.

## Where things are

| Path                                               | What                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------ |
| `src/`                                             | The app, laid out like upstream's `src/`                                       |
| `Modules/`                                         | App-local Nitro modules replacing React Native libraries                       |
| `ios/`, `android/`                                 | App-owned native projects                                                      |
| `patches/`                                         | Patches to dependencies, each recorded in `patches/UPSTREAM-NOTES.md`          |
| [`docs/dependency-map.md`](docs/dependency-map.md) | Upstream dependency to Re-Jellify replacement                                  |
| [`parity/`](parity/README.md)                      | Runs upstream's Maestro suite against both apps and diffs screens and requests |
| `maestro/`                                         | Byte-identical copy of upstream's Maestro flows; never edited                  |

## Parity

Re-Jellify is checked against Jellify by running upstream's own Maestro suite on both apps and diffing the screenshots and the Jellyfin requests they make. See [parity/README.md](parity/README.md) for how to run it, read the report and accept a known difference.

## Features

The rewrite targets Jellify's feature set at the pinned commit; the current list below is the parity checklist, and each item is ported by its own issue.

### Current

- Available via [Play Store](https://play.google.com/store/apps/details?id=com.cosmonautical.jellify), [App Store](https://apps.apple.com/us/app/jellify/id6736884612), [Testflight](https://testflight.apple.com/join/etVSc7ZQ), and Android APKs
    - APKs are associated with each [release](https://github.com/Jellify-Music/App/releases)
- Light and Dark modes (and different theme colors)
- Home screen access to previously played tracks, artists, and your playlists
- Quick access to similar artists and items for discovering music in your library
- Jellyfin playback reporting and [Last.FM Plugin](https://github.com/jesseward/jellyfin-plugin-lastfm) support
- Quick Connect Support
- Full Library Browsing
- Playlist support, including creating, updating, and reordering
- Offline Playback
- Support for Jellyfin Instant Mixes
- Over-the-Air Updates
    - Powered by [nitro-ota](https://github.com/riteshshukla04/react-native-nitro-ota), incremental app updates are automatically fetched and applied from our [App Bundles Repository](https://github.com/Jellify-Music/App-Bundles)
- Shuffling
- Switching Music Libraries
- Google Cast Support (still in early stages)
- Storage UI Manager
- Gapless Playback
- Android Auto / CarPlay Support

### Roadmap

#### 1.4 - If You Plant Ice, You're Gonna Harvest Wind - December '26

- Websocket Support (Server online status)
- Collaborative Playlists
- EQ Controls
- Allow Self-Signed Certificates

#### 1.5 - March '27

- App Customization Options

#### 2.0.0 - December '27

- Watch Support
- Desktop Support (Experimental)
- Tablet Support

#### 3.0.0 - TBD

- Seerr (formerly Jellyseerr) Integration
- Autoplay Integration
- tvOS (Apple and Android)
- JellyJam (Collaborative Queue)

\*This is subject to change

## Downloading

Re-Jellify has no store releases yet. Build it from source (see [Run it](#run-it)), or take the Android APK or iOS simulator build that CI attaches to a run (kept for 7 days; see [.github/workflows/README.md](.github/workflows/README.md)).

To use Jellify itself:

- Android: [Google Play](https://play.google.com/store/apps/details?id=com.cosmonautical.jellify), or the `.apk` from [releases](https://github.com/Jellify-Music/App/releases) (also installable with [Obtainium](https://github.com/ImranR98/Obtainium) using `https://github.com/Jellify-Music/App` as the source URL and "prereleases" toggled on)
- iOS: [App Store](https://apps.apple.com/us/app/jellify/id6736884612), [TestFlight](https://testflight.apple.com/join/etVSc7ZQ), or the `.ipa` from [releases](https://github.com/Jellify-Music/App/releases) sideloaded with [AltStore](https://altstore.io) or similar

## Recommended Additions

These projects are **not** required to use _Jellify_, but are recommended to enrich your Jellyfin music experience!

- [Apple Music Plugin](https://github.com/lyarenei/jellyfin-plugin-itunes)
    - Really good at fetching missing artist artwork for obscure / less popular artists
- [LrcLib Plugin](https://repo.jellyfin.org/files/plugin/manifest.json)
    - Available in the default plugins catalog
    - Really good at fetching song lyrics
- [Jellyfin Rewind](https://github.com/Chaphasilor/jellyfin-rewind)
    - Gives a recap of your year in music listening similar to other music streaming services
    - [A hosted version is provided here](https://jellyfin-rewind.chaphasilor.xyz/)
- [Spotify Playlist Imports](https://github.com/Viperinius/jellyfin-plugin-spotify-import)
    - Imports a user's Spotify playlists into Jellyfin
    - Can run as a scheduled task
- [AudioMuse-AI](https://github.com/NeptuneHub/AudioMuse-AI) and it's [associated plugin](https://github.com/NeptuneHub/audiomuse-ai-plugin)
    - Performs sonic analysis on your music
    - Creates "smart playlists" based on tempo and mood
- [Jellyfin-RPC](https://github.com/Radiicall/jellyfin-rpc)
    - Displays the content you're currently playing on Discord

## Opt-In Monitoring

All logging and metrics gathering is _opt-in_ **by default**, and completely anonymized. No data can be traced back to you.

Unhandled exceptions and captured errors are reported to the SaaS [GlitchTip](https://glitchtip.com/) instance through the Sentry SDK (`@sentry/core`, set up in [`src/utils/logging/sentry.ts`](src/utils/logging/sentry.ts)). Reporting is **disabled** unless you have opted in to sending metrics.

All logging goes through three shared utilities in [`src/utils/logging/index.ts`](src/utils/logging/index.ts), each tagged with a `LoggingContext` (e.g. `Initialization`, `Playback Reporting`, `Queue`, `Favorites`):

| Function                                   | Severity | Sentry behaviour                                                |
| ------------------------------------------ | -------- | --------------------------------------------------------------- |
| `captureError(error, context, message?)`   | Error    | Reports the exception when metrics are enabled                  |
| `captureWarning(context, message, error?)` | Warning  | Reports the message at `warning` level when metrics are enabled |
| `captureInfo(context, message)`            | Info     | Console-only, never sent to Sentry                              |

In production builds, all `console.*` methods are replaced with no-ops so that no debug output leaks; logs only surface through the explicit capture call path.

## Support the Project

_Jellify_ is free, open source, and always will be. You can support development via [Patreon](https://patreon.com/anultravioletaurora), [GitHub Sponsors](https://github.com/sponsors/anultravioletaurora), or [Ko-Fi](https://ko-fi.com/jellify) starting at $1.

All publicly paid supporters on GitHub and Patreon get their name displayed in the app's Settings as a thank-you.

### 🎁 Sticker Club

Patreon supporters on the **$5 or $10 tier** who stay subscribed for **3 months** get a _Jellify_ sticker mailed to them. A small, physical thank-you for supporting a passion project.

## Special Thanks

- The [Jellyfin Team](https://jellyfin.org/) for making this possible with their software, SDKs, and unequivocal helpfulness.
    - Extra thanks to [Niels](https://github.com/nielsvanvelzen) and [Bill](https://github.com/thornbill)
        - They taught me the ways of the AudioAPI and how to do audio transcoding with Jellyfin
- [James](https://github.com/jmshrv), [Chaphasilor](https://github.com/Chaphasilor) and all other contributors of [Finamp](https://github.com/jmshrv/finamp) - another music app for Jellyfin
    - James’ [API Blog Post](https://jmshrv.com/posts/jellyfin-api/) proved to be exceptionally valuable during development
    - Chaphasilor taught me everything they know about audio normalization and LUFS, and their math was referenced in _Jellify_'s audio normalization algorithm
- Marc and the rest of the [Margelo Community](https://discord.com/invite/6CSHz2qAvA) for their amazing modules and support
- [Nicolas Charpentier](https://github.com/charpeni) for his [React Native URL Polyfill](https://github.com/charpeni/react-native-url-polyfill) module and for his assistance with getting Jest working
- The team behind [Podverse](https://github.com/podverse/podverse-rn) for their incredible open source project, of which was used as a reference extensively during development
- My fellow [contributors](https://github.com/anultravioletaurora/Jellify/graphs/contributors) who have poured so much heart and a lot of sweat into making _Jellify_ a great experience
    - Extra thanks to [John](https://github.com/johngrantdev), [Vali-98](https://github.com/Vali-98), and [Erik](https://github.com/felinusfish) for shaping and designing the user experience
    - Shout out to [skalthoff](https://github.com/skalthoff) for championing many features:
        - Gapless Playback
        - Library Selection
        - Quality Selection
    - Many thanks to PDB3D for the logo design!
    - Huge thank you to [Ritesh](https://github.com/riteshshukla04) for literally so many things:
        - Over-the-Air Updates
        - Cast Support
- The friends we made along the way that have been critical in fostering an amazing community around _Jellify_
    - [Thalia](https://github.com/thaliadavar)
    - [BotBlake](https://github.com/BotBlake)
    - [Neptune1987](https://github.com/NeptuneHub)
- My long time friends that have heard me talk about _Jellify_ for literally **eons**. Thank you for testing _Jellify_ during it's infancy and for supporting me all the way back at the beginning of this project
    - Tony (iOS, Android)
    - Trevor (Android)
    - [Laine](https://github.com/lainie-ftw) (Android)
    - [Jordan](https://github.com/jordanbleu) (iOS)
- My best(est) friend [Alyssa](https://www.instagram.com/uhh.lyssarae), for your design knowledge and for making various artwork for _Jellify_.
    - You’ve been instrumental in shaping it’s user experience, my rock during development, and an overall inspiration in my life

## License

MIT, like Jellify. See [LICENSE](LICENSE).
