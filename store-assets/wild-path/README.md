# Garden Ninja 1.4.0 media

[Watch the Corsair Labs gameplay trailer](https://youtu.be/fB9k82uuL9A). It opens on Thornjaw, shows the ten Wild Path activities, Planter Rescue and Terrace Garden, then closes with Dragon Crown. The Shop selection applies to the original game. Wild Path draws its own hero.

## Artwork

The launcher and splash use the approved [ninja and dragon portrait](../wild-path-icon/Garden-Ninja-Wild-Path-1024.png). The [wide original](garden-ninja-banner.png) supplies the [Play graphic](play-feature.png) and [YouTube thumbnail](youtube-thumbnail.jpg). The same Garden Ninja wordmark appears across all languages.

## Galleries

- [Play](../../fastlane/metadata/android/) has seven phone images for each of eleven languages. English has seven images for each tablet format and three foldable layouts. The other listings can reuse the foldable layouts.
- [Apple](../apple/) has seven English screenshots for each of fourteen sizes. Both Duo proportions share a placement group. Select a mix of the two sizes within the slot limit.
- The 28.5-second Apple edits use two distinct encodes. iPhone and the two Duo exports share the 886 × 1920 movie. The iPad cut is framed for 1200 × 1600. Use one copy per compatible slot.
- These are shared gameplay captures adapted from Android and Flutter. The in-game Tour and Demo are marked on screen. For an Apple submission, check the selected device sizes and gameplay against the final signed build.
- Only assign these assets to a release that contains Wild Path. Apple Asset Library processing and Google Play draft saves are separate from store publication.

## Rebuilding locally

The scripts use local capture files under `build/wild-device` and `build/marketing`. The editor uses the original Sound score under `build/wild-trailer/music-*.wav`. Retain those inputs with the local project. See the file headers for software and font requirements.

```sh
node tooling/wild_path_screens.cjs --proof
node tooling/wild_path_screens.cjs
python tooling/wild_path_previews.py
python tooling/wild_path_previews.py --verify-only
python tooling/wild_path_trailer.py
python tooling/wild_path_trailer.py --short
```

The two social video exports go to `build/wild-launch`. Screenshot and preview generation runs locally without a CI runner.
