# Garden Ninja: Wild Path media

[Watch the Corsair Labs gameplay trailer](https://youtu.be/wF6j2xFIOpw). It opens on Thornjaw, shows all ten Wild Path challenges and closes with Dragon Crown. Pair these assets with the Wild Path-only build `1.4.0+100052`.

## Artwork

The launcher and splash use the approved [ninja and dragon portrait](../wild-path-icon/Garden-Ninja-Wild-Path-1024.png). The [wide original](garden-ninja-banner.png) supplies the [Play graphic](play-feature.png) and [YouTube thumbnail](youtube-thumbnail.jpg). The same Garden Ninja wordmark appears across all languages.

## Galleries

- [Play](../../fastlane/metadata/android/) has seven phone images for each of eleven languages. English has seven images for each tablet format and three foldable layouts. The other listings can reuse the foldable layouts.
- [Apple](../apple/) has seven English screenshots for each of fourteen sizes. Both Duo proportions share a placement group. Select a mix of the two sizes within the slot limit.
- The 29.5-second [Apple previews](../apple/previews/en-US/) use two distinct encodes. iPhone and both Duo exports share the 886 × 1920 movie. The iPad cut is framed for 1200 × 1600. Use one copy per compatible slot.
- The screenshots and videos use the shared gameplay canvas recorded on Android. The in-game Tour and Demo are marked on screen. For an Apple submission, compare the media with the final signed build on the selected device sizes.
- Use the [English Apple listing](apple-listing.json) and [localized Google Play listings](../../fastlane/metadata/android/) alongside the galleries. Apple Asset Library processing and Google Play draft saves are separate from store publication.

## Rebuilding locally

Keep the original Android recordings `garden-tour.mp4` and `garden-dragon.mp4` under `build/wild-device/`. The scripts select shots by timestamp. The trailer editor uses the original Sound score under `build/wild-trailer/music-*.wav`. See the script headers for software and font requirements.

```sh
node tooling/wild_path_screens.cjs --proof
node tooling/wild_path_screens.cjs
python tooling/wild_path_previews.py
python tooling/wild_path_previews.py --verify-only
python tooling/wild_path_trailer.py
python tooling/wild_path_trailer.py --short
```

Check the proof sheets under `build/wild-path-gallery/` before exporting the full galleries. The landscape trailer and vertical Short go to `build/wild-only/`. Generate screenshots and previews locally without a CI runner.
