# Garden Ninja: Wild Path

Garden Ninja is a portrait game for Android and iOS. Version `1.4.0+100052`
opens directly on the player's selected Wild Path level. The campaign has
100 timed levels across ten chapters.

## Play

Tap **Play** to start, **Demo** to watch the selected level, or **Tour** to
see all ten challenges. **Levels** lets you jump to any level and see the
flowers you've grown. Each first win grows one flower. Finish with all
three hearts for three stars, or replay to improve your best time.

| Challenge | How to play |
| --- | --- |
| Bamboo Dash | Jump over weeds and duck under vines. |
| Leaf Volley | Bounce a leaf blade around obstacles. |
| Bamboo Spring | Rotate pipes to water the flowers. |
| Night Watch | Move when the eye looks away. |
| Thornjaw | Cut vines and deflect thorns. |
| Golden Current | Guide a koi past whirlpools. |
| Lotus Echo | Repeat the sequence of glowing flowers. |
| Seed Slide | Draw a vine to roll a seed into a pot. |
| Sakura Siege | Guard the cherry tree against attacking weeds. |
| Sun Dragon | Dodge beams and defeat the dragon in the Dragon Crown finale. |

## Code and saves

The shared canvas game and artwork live in [assets/wild_path](assets/wild_path/).
The [Flutter host](lib/src/app.dart) manages local saves, music, purchases,
ads and store updates. The [WebView bridge](lib/src/wild_path/) validates
run results. Demos and tours never earn stars.

On the first launch after an upgrade, the app imports Wild Path progress,
best times, audio preferences and balances from `garden_ninja_garden_v4`.
It writes new saves to `garden_ninja_wild_path_v1` and leaves the old record
intact. Progress stays on the device.

## Run and test

Connect an Android device or start an emulator. For iPhone and iPad setup,
see the [iOS guide](docs/ios-release.md).

```sh
flutter pub get
flutter run
```

Run the Flutter checks and the campaign simulations from the project root.

```sh
flutter analyze
flutter test
node --test tooling/wild_path_test.cjs
```

## Releases

**Mobile Release** uses the pull request label to select a platform.
`release:ios` validates iOS and uploads to TestFlight on merge to `main`.
`release:android` validates Android and uploads to Google Play internal
testing. This also applies to shared changes. With no label, neither app
builds or uploads. With both labels, selection fails. For a documentation-only
change, leave the PR unlabelled.

- [Store media and local rendering](store-assets/wild-path/README.md)
- [Google Play listing](docs/play-store-listing.md)
- [Remove Ads and purchase tests](docs/in-app-purchases.md)
- [GitHub secrets and variables](docs/github-credentials.md)
