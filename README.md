<p align="center">
  <img alt='Jellify logo' src='assets/transparent-banner.png' width="600" height="300" />
</p>

[![Latest Version](https://img.shields.io/github/package-json/version/anultravioletaurora/jellify?label=Latest%20Version&color=indigo)](https://github.com/anultravioletaurora/Jellify/releases) [![iTunes App Store](https://img.shields.io/itunes/v/6736884612?logo=app-store&logoColor=white&label=Apple%20App%20Store&labelColor=%60&color=blue)](https://apps.apple.com/us/app/jellify/id6736884612) [![Google Play](https://img.shields.io/badge/Google%20Play-Download-red?logo=googleplay&logoColor=white)](https://play.google.com/store/apps/details?id=com.cosmonautical.jellify) [![Github All Releases](https://img.shields.io/github/downloads/Jellify-Music/App/total.svg)](https://github.com/Jellify-Music/App/releases)

[![Sponsors](https://img.shields.io/github/sponsors/anultravioletaurora?label=Project%20Sponsors&color=magenta)](https://github.com/sponsors/anultravioletaurora) [![Patreon](https://img.shields.io/badge/Patreon-F96854?logo=patreon&logoColor=white)](https://patreon.com/anultravioletaurora) [![Ko-Fi](<https://img.shields.io/badge/ko--fi-rgb(94%2C94%2C94)?logo=ko-fi&logoColor=white&color=rgb(243%2C110%2C60)>)](https://ko-fi.com/jellify)

[![Discord](<https://img.shields.io/discord/1351285328400351344?logo=discord&logoColor=white&label=Discord&labelColor=rgb(94%2C%2094%2C%2094)&color=rgb(89%2C100%2C238)>)](https://discord.gg/yf8fBatktn)

## Contents

- [Info](#info)
- [Downloading](#downloading)
- [Screenshots](#screenshots)
- [Features and Roadmap](#features)
- [Built with](#built-with-good-stuff)
- [Translations](#translations)
- [Support](#support-the-project)
- [Special Thanks](#special-thanks)

## Info

> **jellify** (verb) - _to make gelatinous_ <br>
> [see also](https://www.merriam-webster.com/dictionary/jellify)

_Jellify_ is a free and open source music player for the [Jellyfin Media Server](https://jellyfin.org/). Built with [NitroUI](https://github.com/margelo/nitro-ui) and [React 19](https://react.dev/), it is available for both iOS and Android.

> _Jellify_ requires a connection to a [Jellyfin Media Server](https://jellyfin.org/) server to work. [See also](https://jellyfin.org/docs/)

Showcasing the artwork of your library, it has a user interface congruent to what _the big guys_ do. _Jellify_ also provides algorithmic curation of your music, driven by Jellyfin's Instant Mix and Suggestions APIs.

<details>
<summary>Background</summary>

This app was designed with me and my dad in mind. I wanted us to have a sleek, one stop shop for live recordings of bands we like (read: the Grateful Dead). The UI was designed so that we'd find it instantly familiar and useful. CarPlay / Android Auto support was also a must for us, as we both use CarPlay religiously.

</details>

### Recommended Additions

These projects are **not** required to use _Jellify_, but are recommended by us to enrich your Jellyfin music experience!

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

## Downloading

### Android

Download from [![Google Play](https://img.shields.io/badge/Google%20Play-Download-red?logo=googleplay&logoColor=white)](https://play.google.com/store/apps/details?id=com.cosmonautical.jellify)

#### Direct .APK Download

Head to [releases](https://github.com/Jellify-Music/App/releases) to download the required .APK directly.

Also there is [obtanium](https://github.com/ImranR98/Obtainium) to which you can add Jellify as a repo to use the above releases as a repository.

For Obtanium, click "Add App", put "https://github.com/Jellify-Music/App" as the source URL, and on the next screen toggle "prereleases". You'll now be easily able to keep your local copy in sync with new releases.

### iOS

Download from the [![iTunes App Store](https://img.shields.io/itunes/v/6736884612?logo=app-store&logoColor=white&label=Apple%20App%20Store&labelColor=%60&color=blue)](https://apps.apple.com/us/app/jellify/id6736884612)

#### The TestFlight Way

Join the [TestFlight](https://testflight.apple.com/join/etVSc7ZQ) and install the latest version from there

#### The Sideloading Way

Head to [releases](https://github.com/Jellify-Music/App/releases) to download the required .IPA directly.

Install via [Altstore](https://altstore.io) or your favorite sideloading utility

## Screenshots

_Screenshots of Jellify 2.0.0, taken on an iPhone 18 Pro Max, a Pixel 9, and an iPad Pro 13-inch_

---

### Home

<p align="center">
  <img src="screenshots/2.0.0/iphone/01_home.png" alt="Home on iPhone" width="250">
  <img src="screenshots/2.0.0/android/01_home.png" alt="Home on Android" width="250">
</p>

---

### Player

<p align="center">
  <img src="screenshots/2.0.0/iphone/02_player.png" alt="Player on iPhone" width="250">
  <img src="screenshots/2.0.0/android/02_player.png" alt="Player on Android" width="250">
</p>

**Queue**

<p align="center">
  <img src="screenshots/2.0.0/iphone/03_player_queue.png" alt="Queue on iPhone" width="250">
  <img src="screenshots/2.0.0/android/03_player_queue.png" alt="Queue on Android" width="250">
</p>

---

### Library

<p align="center">
  <img src="screenshots/2.0.0/iphone/07_library_artists.png" alt="Library artists on iPhone" width="250">
  <img src="screenshots/2.0.0/iphone/08_library_albums.png" alt="Library albums on iPhone" width="250">
  <img src="screenshots/2.0.0/iphone/09_library_tracks.png" alt="Library tracks on iPhone" width="250">
</p>

**Artist, Album, and Playlist**

<p align="center">
  <img src="screenshots/2.0.0/iphone/05_artist.png" alt="Artist on iPhone" width="250">
  <img src="screenshots/2.0.0/android/04_album.png" alt="Album on Android" width="250">
  <img src="screenshots/2.0.0/iphone/06_playlist.png" alt="Playlist on iPhone" width="250">
</p>

**Track Options**

<p align="center">
  <img src="screenshots/2.0.0/iphone/13_track_options.png" alt="Track options on iPhone" width="250">
  <img src="screenshots/2.0.0/android/13_track_options.png" alt="Track options on Android" width="250">
</p>

---

### Search and Discover

<p align="center">
  <img src="screenshots/2.0.0/iphone/11_search.png" alt="Search on iPhone" width="250">
  <img src="screenshots/2.0.0/android/12_discover.png" alt="Discover on Android" width="250">
</p>

---

### iPad

<p align="center">
  <img src="screenshots/2.0.0/ipad/01_home.png" alt="Home on iPad" width="380">
  <img src="screenshots/2.0.0/ipad/14_lyrics.png" alt="Lyrics on iPad" width="380">
</p>

---

### CarPlay

<p align="center">
  <img src="screenshots/carplay.gif" alt="CarPlay" width="400" height="250">
</p>

---

## Features

### Current

- Available via [Play Store](https://play.google.com/store/apps/details?id=com.cosmonautical.jellify), [App Store](https://apps.apple.com/us/app/jellify/id6736884612), [Testflight](https://testflight.apple.com/join/etVSc7ZQ), and Android APKs
    - APKs are associated with each [release](https://github.com/anultravioletaurora/Jellify/releases)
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
    - Powered by our Nitro OTA module, ported from [react-native-nitro-ota](https://github.com/riteshshukla04/react-native-nitro-ota), incremental app updates are automatically fetched and applied from our [App Bundles Repository](https://github.com/Jellify-Music/App-Bundles)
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

## Built with Good Stuff

[![Made with React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev) [![NitroUI](https://img.shields.io/badge/NitroUI-Margelo-d94a00)](https://github.com/margelo/nitro-ui) [![Made with TypeScript](https://img.shields.io/badge/TypeScript-6-blue?logo=typescript&logoColor=white)](https://typescriptlang.org) [![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg)](https://github.com/prettier/prettier) [![GitHub License](https://img.shields.io/github/license/anultravioletaurora/jellify?color=indigo)](https://github.com/anultravioletaurora/jellify/blob/main/LICENSE)

_Jellify_ is built on [NitroUI](https://github.com/margelo/nitro-ui), which renders React 19 components straight to native views on iOS and Android, without React Native. Anything NitroUI doesn't provide yet lives in an app-local Nitro module under [`Modules/`](Modules).

### Frontend

[NitroUI](https://github.com/margelo/nitro-ui) (`nitro-ui-core`, `nitro-ui-renderer`, `nitro-ui-navigation`, `nitro-ui-glass`)\
[Unistyles](https://unistyl.es/v3/other/nitro-ui)\
[Dorisha](https://anultravioletaurora.github.io/Dorisha/)\
[Figtree](https://github.com/erikdkennedy/figtree)\
[NitroUI Toasts](https://github.com/anultravioletaurora/nitro-ui-toasts)\
[NitroUI Vector Icons](https://github.com/anultravioletaurora/nitro-ui-vector-icons)

- Specifically using [Material Design Icons](https://anultravioletaurora.github.io/nitro-ui-vector-icons/#material-design-icons)

### Backend

[Jellyfin SDK](https://typescript-sdk.jellyfin.org/)\
[Tanstack Query](https://tanstack.com/query/latest/docs/framework/react/overview)\
[Axios](https://axios-http.com/)\
[i18next](https://www.i18next.com/)\
[Nitro MMKV](https://github.com/margelo/nitro-ui)\
[NitroUI App State](https://github.com/animate-react-native/nitro-ui-app-state)\
[NitroUI Clipboard](https://github.com/DewXIT/nitro-ui-clipboard)\
[NitroUI Player](https://github.com/riteshshukla04/react-native-nitro-player)\
[Zustand](https://github.com/pmndrs/zustand)

### Made for Jellify

We built these libraries for _Jellify_, and they're free for anyone to use in their own apps:

[Dorisha](https://github.com/anultravioletaurora/Dorisha)\
[NitroUI Player](https://github.com/riteshshukla04/react-native-nitro-player) (ported from React Native Nitro Player)\
[NitroUI Toasts](https://github.com/anultravioletaurora/nitro-ui-toasts)\
[NitroUI Vector Icons](https://github.com/anultravioletaurora/nitro-ui-vector-icons)

### Opt-In Monitoring

All logging and metrics gathering is _opt-in_ **by default**. This is merely here to help us make _Jellify_ better.

All logs and metrics are completely anonymized. No data can be traced back to you.

#### Error Reporting — [GlitchTip](https://glitchtip.com/)

Unhandled exceptions and captured errors are reported to the SaaS [GlitchTip](https://glitchtip.com/) instance via the Sentry SDK ([`@sentry/core`](https://github.com/getsentry/sentry-javascript/tree/develop/packages/core), set up in [`src/utils/logging/sentry.ts`](src/utils/logging/sentry.ts)). Error reporting is initialized at app startup and is **disabled** unless you have opted in to sending metrics.

All logging goes through three shared utilities in [`src/utils/logging/index.ts`](src/utils/logging/index.ts), each tagged with a `LoggingContext` (e.g. `Initialization`, `Playback Reporting`, `Queue`, `Favorites`):

| Function                                   | Severity | Sentry behaviour                                                |
| ------------------------------------------ | -------- | --------------------------------------------------------------- |
| `captureError(error, context, message?)`   | Error    | Reports the exception when metrics are enabled                  |
| `captureWarning(context, message, error?)` | Warning  | Reports the message at `warning` level when metrics are enabled |
| `captureInfo(context, message)`            | Info     | Console-only — never sent to Sentry                             |

In production builds, all `console.*` methods are replaced with no-ops so that no debug output leaks — logs only surface through the explicit capture call path.

### Love from Wisconsin 🧀

This is undoubtedly a passion project of [mine](https://github.com/anultravioletaurora), and I've learned a lot from working on it (and the many failed attempts before it). I hope you enjoy using it! Feature requests and bug reports are welcome :)

## Translations

_Jellify_ is translated by volunteers on [Weblate](https://hosted.weblate.org/engage/jellify/). Don't see your language, or see one that's missing a few strings? Pitch in there, no coding required!

<a href="https://hosted.weblate.org/engage/jellify/">
  <img src="https://hosted.weblate.org/widget/jellify/app/multi-auto.svg" alt="Translation status" />
</a>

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
- Marc and the rest of the [Margelo Community](https://discord.com/invite/6CSHz2qAvA) for NitroUI, their amazing modules and support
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

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=anultravioletaurora/Jellify,Jellify-Music/App&type=Date)](https://www.star-history.com/#anultravioletaurora/Jellify&Jellify-Music/App&Date)
