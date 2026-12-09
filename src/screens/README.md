# screens

This folder contains all navigation screens and navigators for Jellify, built on `nitro-ui-navigation`.

**Relevant docs:**

- [React Navigation — Static API](https://reactnavigation.org/docs/static-configuration)
- `nitro-ui-navigation` (`node_modules/nitro-ui-navigation`, patched in `patches/nitro-ui-navigation@0.4.0.patch`)

---

## Conventions

### Static navigators

All navigators must be defined with a **static config object**, like upstream's React Navigation static API. `static.tsx` provides `createNativeStackNavigator` and `createBottomTabNavigator` with that API on top of NitroUI's navigators. The root navigator is mounted once in `index.tsx`, inside a `NavigationContainer` that takes `navigationRef` and the navigation theme.

```ts
// Good — static config
const MyStack = createNativeStackNavigator({
  screens: { ... },
})

// Bad — dynamic JSX navigator
const MyStack = createStackNavigator()
// <MyStack.Navigator> ... </MyStack.Navigator>  ❌
```

Because static navigators are plain objects with no JSX, files that only define a navigator can use a `.ts` extension. Use `.tsx` only when the file renders JSX (e.g. a bridging wrapper component or a custom header).

### Bridging components

If a screen or navigator requires bridging logic to render correctly (e.g. reading from a store, resolving a theme, or adapting props before passing them to a component), that bridging lives here alongside the screen definition rather than inside the component itself. Components under `src/components/` should remain presentation-focused.

### Sheets

Route sheets use `bottomSheetOptions` from `src/utils/navigating/form-sheet.ts`: a native sheet sized to its content (`sheetAllowedDetents: 'fitToContents'`) with a grabber on iOS, without a grabber, header or rounded corners on Android 15+ (as react-native-screens draws it there), and a full-screen page below Android 15. The app-level sheets (Context, Add to Playlist, Audio specs, Multiple artists) stay out of the navigator, as upstream has them, and use the overlay `Sheet` primitive in `src/components/Global/components/sheet.tsx` (#228).

---

## Base stack

`base-stack.ts` exports `BaseStackScreens` — a plain screen config object that is spread into any tab stack that needs to navigate to shared detail screens.

**Screens included in the base stack:**

| Screen       | Params                                           |
| ------------ | ------------------------------------------------ |
| `Artist`     | `artist: BaseItemDto`                            |
| `Album`      | `album: BaseItemDto`                             |
| `Playlist`   | `playlist: BaseItemDto`, `canEdit?: boolean`     |
| `InstantMix` | `item: BaseItemDto`                              |
| `Tracks`     | `tracksInfiniteQuery: UseInfiniteQueryResult<…>` |

These screens are not mounted in `RootStack`; instead they live inside each tab's own stack so that the back button and header behave correctly within the tab. The corresponding param types are defined in `BaseStackParamList` in `types.ts`.

**Currently consumed by:** `Home`, `Library`, `Discover`, and `Search` tab stacks.

```ts
// Example — spreading BaseStackScreens into a tab stack
import { BaseStackScreens } from '../base-stack'

const HomeStack = createNativeStackNavigator({
	screens: {
		HomeRoot: { screen: HomeScreen },
		...BaseStackScreens, // Artist, Album, Playlist, InstantMix, Tracks
	},
})
```

> If you add a new screen that should be reachable from multiple tabs, add it to `BaseStackScreens` and `BaseStackParamList` rather than duplicating the config in each tab stack.

---

## Structure

| Path              | Description                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `index.tsx`       | Root `RootStack` navigator, mounted in the `NavigationContainer`                                             |
| `static.tsx`      | Static config API (`createNativeStackNavigator`, `createBottomTabNavigator`) on NitroUI's navigators         |
| `base-stack.ts`   | `BaseStackScreens` — shared screen configs spread into each tab stack                                        |
| `navigation.ts`   | `navigationRef` — a typed `NavigationContainerRef` for imperative navigation outside React                   |
| `types.ts`        | Shared param list types (`RootStackParamList`, `BaseStackParamList`) and screen prop types                   |
| `placeholder.tsx` | Stands in for screens another issue owns until they are ported                                               |
| `Tabs/`           | Bottom tab navigator (`HomeTab`, `LibraryTab`, `SearchTab`, `DiscoverTab`, `SettingsTab`) and its JS tab bar |
| `Home/`           | Home tab stack (recents, artists, tracks); spreads `BaseStackScreens`                                        |
| `Library/`        | Library tab stack; spreads `BaseStackScreens`                                                                |
| `Discover/`       | Discover tab stack (albums, artists, playlists); spreads `BaseStackScreens`                                  |
| `Search/`         | Search tab stack; spreads `BaseStackScreens`                                                                 |
| `Settings/`       | Settings tab stack                                                                                           |
| `Login/`          | Login flow stack                                                                                             |
