# screens

This folder contains all navigation screens and navigators for Jellify, built on `nitro-ui-navigation`.

**Relevant docs:**

- [NitroUI — Navigation components](https://nitro-ui.com/docs/navigation/components)
- `nitro-ui-navigation` (`node_modules/nitro-ui-navigation`, patched in `patches/nitro-ui-navigation@0.5.0.patch`)

---

## Conventions

### Navigators

Navigators use the dynamic JSX API: create the navigator once at module scope, then render its `Navigator` with `Screen` children from a component.

```tsx
const Stack = createStackNavigator<MyStackParamList>()

export default function MyStack() {
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator screenOptions={stackScreenOptions} screenLayout={stackScreenLayout}>
			<Stack.Screen name='MyScreen' component={MyScreen} options={{ title: '…' }} />
		</Stack.Navigator>
	)
}
```

Stacks pass `screenLayout={stackScreenLayout}` (`screen-layout.tsx`), which paints each screen in the theme's background colour as React Navigation's native stack does. The root navigator is mounted once in `index.tsx`, inside a `NavigationContainer` that takes `navigationRef` and the navigation theme.

### Bridging components

If a screen or navigator requires bridging logic to render correctly (e.g. reading from a store, resolving a theme, or adapting props before passing them to a component), that bridging lives here alongside the screen definition rather than inside the component itself. Components under `src/components/` should remain presentation-focused.

### Sheets

Route sheets use `bottomSheetOptions` from `src/utils/navigating/form-sheet.ts`: a native sheet sized to its content (`sheetAllowedDetents: 'fitToContents'`) with a grabber on iOS, without a grabber, header or rounded corners on Android 15+ (as react-native-screens draws it there), and a full-screen page below Android 15. The app-level sheets (Context, Add to Playlist, Audio specs, Multiple artists) stay out of the navigator, as upstream has them, and use the overlay `Sheet` primitive in `src/components/Global/components/sheet.tsx` (#228).

---

## Base stack

`base-stack.tsx` exports `BaseStackScreens(Stack)`, which renders the shared detail screens as a `Stack.Group` inside any tab stack, and `BaseStackOptions`, their screen options.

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

```tsx
// Example — rendering the shared screens in a tab stack
const Stack = createStackNavigator<HomeStackParamList>()

<Stack.Navigator screenOptions={stackScreenOptions} screenLayout={stackScreenLayout}>
	<Stack.Screen name='HomeScreen' component={Home} />
	{BaseStackScreens(Stack)}
</Stack.Navigator>
```

> If you add a new screen that should be reachable from multiple tabs, add it to `BaseStackScreens`, `BaseStackOptions` and `BaseStackParamList` rather than duplicating the config in each tab stack.

---

## Structure

| Path                | Description                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `index.tsx`         | Root `RootStack` navigator, mounted in the `NavigationContainer`                                                                      |
| `screen-layout.tsx` | `stackScreenLayout` — paints stack screens in the theme background                                                                    |
| `base-stack.tsx`    | `BaseStackScreens` — shared detail screens rendered in each tab stack                                                                 |
| `navigation.ts`     | `navigationRef` — a typed `NavigationContainerRef` for imperative navigation outside React                                            |
| `types.ts`          | Shared param list types (`RootStackParamList`, `BaseStackParamList`) and screen prop types                                            |
| `placeholder.tsx`   | Stands in for screens another issue owns until they are ported                                                                        |
| `Tabs/`             | Native bottom tabs (`HomeTab`, `LibraryTab`, `SearchTab`, `DiscoverTab`, `SettingsTab`) with the miniplayer as their bottom accessory |
| `Home/`             | Home tab stack (recents, artists, tracks); renders `BaseStackScreens`                                                                 |
| `Library/`          | Library tab stack; renders `BaseStackScreens`                                                                                         |
| `Discover/`         | Discover tab stack (albums, artists, playlists); renders `BaseStackScreens`                                                           |
| `Search/`           | Search tab stack; renders `BaseStackScreens`                                                                                          |
| `Settings/`         | Settings tab stack                                                                                                                    |
| `Login/`            | Login flow stack                                                                                                                      |
