# Garden Ninja on iOS

Version `1.4.0+100052` opens directly into Wild Path on iOS and Android.
The shared canvas runs 100 timed levels in ten chapters, with a demo for
each level and a tour of all ten challenges. The iOS app supports portrait
play on iPhone and iPad starting at iOS 15. The bundle ID is
`com.corsairlabs.gardenNinja`.

The device keeps the selected level, best times, stars, balances and audio
preferences. The optional Game Center button in Settings opens Apple's
player authentication and dashboard through GameKit. Wild Path scores
use 100 points per star, reaching 10,000 at 100 stars. Redeeming a shield
or watching an ad never changes the score. The app queues scores locally and retries after
sign-in or when the app resumes. Progress stays on the device.

The Flutter host plays `wild_path.m4a` on iOS and `wild_path.ogg` on Android.
The canvas supplies sound effects independently of the music toggle.

## Release pipelines

**Mobile Release** is the only automatic native release workflow. It runs on
pull requests to the repository's actual default branch (`main`, also supporting
`master`). Changed paths never infer a platform, including shared resources.

| PR labels at merge | Validation before merge | Automatic upload on merge |
| --- | --- | --- |
| `release:ios` | Flutter/Python tests, iOS device/simulator builds and StoreKit checks | iOS to App Store Connect/TestFlight only |
| `release:android` | Flutter/Python tests, Android/native purchase checks | Android to Google Play internal testing only |
| Neither label | Lightweight selection job only | None |
| Both labels | Selection fails; remove one label | None |

Add the selected label **before merging**. The closed/merged PR event builds the
immutable merge commit, even if later commits reach main while it queues. Closing
without merging and changing labels after merge cannot upload. An iOS-labelled
PR containing shared Dart, assets or dependency changes still runs only iOS.
Ship the same shared change to the other store later with a separately selected
release. Platform marker files are obsolete. Direct main pushes do not upload.

The existing native/build/deployment YAML files are reusable helpers called inside
this one Actions entry. They have no independent push or PR triggers. Flutter CI
and LevelPlay SwiftPM checks remain manual. TestFlight's hourly distribution
maintenance can run separately but never compiles or uploads an app.

For manual operations, choose **Actions > Mobile Release > Run workflow**, select
one platform and an operation. `validate` compiles/tests without store secrets.
`upload` uploads the selected platform to testing. Store operations require the
actual main/master default branch. `submit_for_review` is iOS-only and requires an
exact tested Apple version/build; `promote_production` is Android-only and requires
an existing tested internal version code. Neither production operation is automatic.
Release concurrency never cancels a delivery Apple or Google may have received.

### April 2027 build requirements

Apple requires SDK 27+ and a minimum deployment target of iOS/iPadOS 15+ from
April 2027. The project and older CocoaPods targets are floored at 15.0, retaining
any newer dependency minimum. iOS workers use GitHub's GA `xcode-27` image and
`tooling/check_apple_sdk.py` rejects SDKs below 27 or any app target below 15.
The signed archive is checked again using its compiled Info.plist before upload.
[Apple requirements](https://developer.apple.com/app-store/submitting/),
[GitHub Xcode 27 image](https://github.blog/changelog/2026-10-15-xcode-27-runner-image-generally-available/).

Use the existing Garden Ninja app record, ID `6834694197`, on team `5MST9WC27Z`.
[App Store Connect](https://appstoreconnect.apple.com/apps/6834694197/distribution).

The Apple workflow uses a macOS/Xcode runner. It fetches signing assets with
the official Flutter-documented Codemagic CLI tools, signs a real IPA, checks
the signing team, saves the IPA/dSYMs and uploads through Fastlane/Transporter.
The API key avoids interactive Apple ID/2FA sessions on CI. An upload is not an
App Store publication: Apple processes it for TestFlight first. External beta
testing can require Beta App Review and export-compliance information.

### Automatic external testing

`testflight-distribution.yml` runs as a job inside the iOS pipeline after a
successful Apple upload, keeping it in the same Actions entry. It also runs hourly
while Apple processes or reviews builds. It attaches the latest valid build to
Garden Ninja Playtest, enables Apple's post-approval notifications, and submits
it for external beta review when the queue is free. A build already waiting for
review is never cancelled or expired. The configured tester receives a first
invitation only when an attached build is approved; invited/accepted testers
are not emailed again. This never creates App Store Connect staff access.
Apple's exact temporary “Please try again later” review response is recorded as
an unconfirmed deferral for the next hourly sync. Other submission validation or
authorization failures still fail the job; no unapproved build triggers invitations.

The workflow uses repository variable `IOS_TESTFLIGHT_GROUP_ID` and encrypted
secret `IOS_TESTFLIGHT_TESTER_EMAILS`, in addition to the existing Apple CI key.
The secret is an explicit comma-separated allowlist for first invitations.
GitHub cron jobs can start late; Apple's `autoNotifyEnabled` is the immediate
approval handoff. App Store production review remains the explicit operation
in the release workflow.

### Store screenshots and preview

The [Apple manifest](../store-assets/apple/manifest.json) lists seven English
screenshots for each of 12 iPhone and iPad sizes. The [Duo manifest](../store-assets/apple/duo-manifest.json)
adds seven each for the 1398 × 2034 outer and 2007 × 2853 inner displays.
That gives 98 local screenshots. Select a mix of both Duo sizes within
the shared media group's slot limit.

The [29.5-second Apple previews](../store-assets/apple/previews/en-US/)
use two encodes. Use the 886 × 1920 portrait file for compatible iPhone
groups and once for the shared Duo group. Use the 1200 × 1600 version for
the large iPad. Keep the [Corsair Labs trailer](https://www.youtube.com/watch?v=wF6j2xFIOpw)
for YouTube and Google Play. Apple preview slots take video files.

The [media guide](../store-assets/wild-path/README.md) explains how to
render these assets locally from Android recordings of the shared Wild Path
canvas. Compare the footage with the signed iOS build before review. To
check the Tour on a local Mac, boot a simulator, run `flutter devices` and
substitute its ID in this command. Use `simctl` separately to record if needed.

```sh
flutter test integration_test/apple_preview_test.dart -d SIMULATOR_ID --dart-define=STORE_SCREENSHOTS=true
```

Verify processing in App Store Connect, then attach the selected media
and [listing copy](../store-assets/wild-path/apple-listing.json) to the
editable Wild Path version. Asset Library staging alone leaves the current
listing unchanged. Keep the Marketing URL on the
[developer website](https://corsairlabs.com/garden-ninja) so ad networks
can discover the root app-ads.txt file.

[Apple screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
and [preview specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications/).

### GitHub configuration

Set these repository **variables**:

| Name | Value |
| --- | --- |
| `APP_STORE_ID` | `6834694197` |
| `APPLE_TEAM_ID` | `5MST9WC27Z` |
| `APP_STORE_CONNECT_ISSUER_ID` | Issuer ID from Apple Integrations |
| `APP_STORE_CONNECT_KEY_ID` | ID of the CI API key |
| `IOS_RELEASE_ENABLED` | `true` after the first signed upload succeeds |

Store these as encrypted repository **secrets**:

| Name | Content |
| --- | --- |
| `APP_STORE_CONNECT_PRIVATE_KEY` | Complete downloaded App Store Connect `.p8` PEM key |
| `IOS_DISTRIBUTION_PRIVATE_KEY` | Reusable RSA PEM private key for the Apple Distribution certificate |

The signing key is persistent: CI reuses the matching Apple certificate and
profile rather than creating a new distribution identity on every build.
Existing distribution private keys can be reused. Apple limits active signing
certificates, so other apps on the same team should share an appropriate
existing distribution identity when its private key is available.

Signing credentials stay in environment variables or the temporary runner
keychain. The uploaded artifacts contain the signed app, public release
configuration and debugging symbols, never the `.p8`, RSA key or `.p12`.
Credentials are not exposed to pull-request workflows.

### Upload and submit

1. Add `release:ios` to the PR and wait for Mobile Release's iOS validation.
   Merge into main. The merged-PR event signs/uploads that commit to TestFlight;
   Apple build numbers are selected from the latest uploaded version and releases
   run serially. No Android build is selected.
2. For a manual upload, run **Mobile Release**, branch **main**, platform **ios**,
   operation **upload**. Leave version blank to use `pubspec.yaml`.
3. Confirm processing and test on a real device. Complete the listing, review
   details, privacy/age/export declarations and initial Remove Ads IAP submission.
4. Run **Mobile Release**, platform **ios**, operation **submit_for_review**, with
   the exact tested version and build number. This submits an existing build,
   without rebuilding. Release remains manual after Apple's approval.

To reproduce an upload from a configured Mac, run the commands in
`.github/workflows/deploy-app-store.yml`. The non-secret input validation is
covered by `python3 -m unittest discover -s tooling/tests -p test_ios_release_config.py`.

## Build and play without an Apple Developer membership

On a Mac with Xcode 27.1, CocoaPods and Flutter 3.47.9:

```sh
flutter pub get
open -a Simulator
flutter run
```

Open `ios/Runner.xcworkspace` to use Xcode. The project uses CocoaPods for
LevelPlay and the native network adapters. Swift Package Manager is disabled
for this project to avoid duplicate plug-in integration.

The selected iOS validation job compiles a release for real devices without
signing, compiles/launches the simulator app, and saves device/simulator bundles
and Podfile.lock. It verifies the first rendered frame and native StoreKit
purchase/restore/refund behaviour. It never captures screenshots on GitHub.
On a Mac, extract `garden-ninja-ios-simulator.tar.gz` and install it with:

```sh
xcrun simctl install booted Runner.app
xcrun simctl launch booted com.corsairlabs.gardenNinja
```

An unsigned device `.app` is a build check, not an installable IPA. Windows
cannot run the Apple simulator. An iPhone needs signing; Xcode supports personal
development signing, while TestFlight/App Store distribution needs an enrolled
Apple Developer account.

## iOS ads

iOS credentials intentionally have no Android fallback. The separate iOS
inventory below was configured on 2026-11-14 and its four values are saved as
GitHub repository variables for the Apple release workflow:

| Setting | Value |
| --- | --- |
| LevelPlay app key | `2990d6595` |
| Banner | `GardenNinja_iOS_Banner` / `8axgv1vdwdx8ocve` |
| Interstitial | `GardenNinja_iOS_Interstitial` / `3lbhtym58gw2nanc` |
| Rewarded | `GardenNinja_iOS_Rewarded` / `mu8oi34r9sk9mr7l` |

ironSource and Unity Ads bidding have all three formats configured. Unity's
iOS game ID is `800438618`, with `BP_Banner_iOS`, `BP_Interstitial_iOS` and
`BP_Rewarded_iOS` placements. Meta's separate iOS placements are saved in
LevelPlay, but Meta reports **Missing app URL** until this iOS app is public:

- Banner: `28274733552202027_28342511198757595`
- Interstitial: `28274733552202027_28342553838753331`
- Rewarded: `28274733552202027_28342600555415326`

Chartboost's separate **Garden Ninja iOS** app is `6af8f452cb4558547efa93b3`.
Its COPPA responsibility acknowledgment was accepted with the owner's approval;
the app remains classified as not directed to children under 13. These bidding
locations are saved in Chartboost and mapped to LevelPlay's All Countries groups:

| Format | Chartboost location | LevelPlay instance |
| --- | --- | --- |
| Banner | `GardenNinja_iOS_Banner` | `Chartboost_iOS_Banner` |
| Interstitial | `GardenNinja_iOS_Interstitial` | `Chartboost_iOS_Interstitial` |
| Rewarded | `GardenNinja_iOS_Rewarded` | `Chartboost_iOS_Rewarded` |

The app signature is stored in LevelPlay and must not be committed. LevelPlay
reports six configured networks for each iOS ad unit, including the InMobi and Liftoff mappings documented in `levelplay-ad-setup.md`. Chartboost explicitly
reports **Developer Mode** until this app is connected to a live App Store listing;
configured inventory does not establish live delivery. The public developer
seller file also includes the verified direct entry `ironsrc.com, 676359, DIRECT`.

The Podfile includes LevelPlay SDK 9.4.0 through Flutter, Meta adapter 5.4.0.0
(FAN 6.22.0), Chartboost adapter 5.10.0.0, and Unity Ads adapter 5.9.0.0
(Unity Ads 4.19.0). Their native integration is separate from network approval
and actual fill. Without an iOS key, ads and consent prompts stay off.

For a local device build, supply the existing iOS inventory using these definitions.

```sh
flutter build ios --release --no-codesign \
  --dart-define=LEVELPLAY_IOS_APP_KEY=YOUR_IOS_APP_KEY \
  --dart-define=LEVELPLAY_IOS_BANNER_AD_UNIT_ID=YOUR_IOS_BANNER_ID \
  --dart-define=LEVELPLAY_IOS_INTERSTITIAL_AD_UNIT_ID=YOUR_IOS_INTERSTITIAL_ID \
  --dart-define=LEVELPLAY_IOS_REWARDED_AD_UNIT_ID=YOUR_IOS_REWARDED_ID
```

The existing optional rewarded videos and interstitial policy (after three
completed wins/losses, at a natural break) are shared. Live delivery must be
verified on a signed device using `--dart-define=LEVELPLAY_TEST_SUITE=true` in
a separate test build; leave this flag off for release. Additional networks
enabled on Android need their own iOS adapters and dashboard setup.

Before SDK initialization, the native bridge waits for an active app and
InMobi CMP 2.4.2 to resolve the published iOS property's GDPR/US choices.
The **Ad privacy** control in Settings reopens those choices. Ad views and
preloaded videos are cleared while choices change. CMP failures leave ads off
and gameplay available. ATT is requested only when consent permits tracking;
declining ATT still permits gameplay and nontracking requests. Meta's tracking
flag follows ATT on older iOS versions; FAN reads ATT directly on iOS 17+.

The CMP property is `com.corsairlabs.gardenNinja` (ID `1150067`), published
under the existing account. It uses the default consent text, worldwide
coverage, GDPR/US regulation settings and no Consent or Pay. No paid
subscription was created. InMobi currently labels the account's properties
with its existing Premium Free Trial. Custom premium options were not added.
Native consent forwards IAB vendor IDs 1549 (Unity) and 1601 (Chartboost),
checked against the IAB GVL on 2026-11-14. Meta receives no invented GDPR
consent grant; it is disabled for personalization where this property has no
matching non-IAB vendor consent. US opt-outs are forwarded to LevelPlay.

Info.plist contains 185 unique SKAdNetwork IDs from the official
[Unity list](https://skan.mz.unity3d.com/v3/partner/skadnetworks.plist.json) and
[Chartboost list](https://a3.chartboost.com/skadnetworkids.json), fetched on
2026-11-14, including ironSource and Meta IDs. The owner-approved Apple privacy
answers in `docs/ios-app-privacy.md` were published in App Store Connect on
2026-11-14. Device ID and Advertising Data are the two declared tracking types.
Test all three ad formats and privacy-choice changes on a signed iPhone.

## Signed device checks

1. Use the existing team and signing profile in Xcode. For a local signed
   build, pass `--dart-define=APP_STORE_ID=6834694197` and the iOS ad
   definitions. StoreKit decides whether to display automatic review prompts.
2. Test fresh installs and upgrades on a real iPhone and iPad. Confirm the
   selected level, stars, best times and audio choices survive a restart.
3. Check Tour, Demo, controls, safe areas, interruptions, Game Center,
   purchase restoration and ad callbacks. Confirm demos award no stars.
4. Check the version's media, age rating, support and privacy URLs, privacy
   disclosures and export-compliance answers before requesting review.

References: [Flutter iOS deployment](https://docs.flutter.dev/deployment/ios),
[LevelPlay Flutter mediation](https://docs.unity.com/en-us/grow/levelplay/sdk/flutter/mediation-networks),
[Unity's SKAdNetwork list](https://docs.unity.com/en-us/grow/levelplay/sdk/ios/skadnetwork-id-manager),
[Apple review guidance](https://developer.apple.com/documentation/StoreKit/requesting-app-store-reviews).

## Deprecation audit (2026-11-14)

### Pinned iOS toolchain (2026-11-16)

Validation and uploads pin the runner image's default Xcode 27.1, with native
tests on its installed iOS 27.0 iPhone runtime. SDK/deployment guards still enforce
SDK 27 or newer and an iOS 15 minimum in both the compiled app/framework and the
signed archive. Flutter derives framework deployment metadata during the build,
so archive checks inspect the compiled framework instead of its source template.
The compiler/runtime pair is pinned for reproducibility. All native test
assertions remain required.
[Runner image toolchains](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md).

The iOS workers use Flutter 3.47.9, which includes upstream Xcode 27 simulator
and debugger fixes. No downloaded SDK files are patched. Android retains its
separate existing Flutter 3.44.2 pin and does not build when the PR selects iOS.
All six ad adapters remain included. Debug simulators select the host Mac's
native architecture; device release archives retain normal architecture settings.
The build checks the actual arm64 binary and records effective simulator settings
before booting the device.
[Flutter stable hotfixes](https://github.com/flutter/flutter/blob/3.47.9/CHANGELOG.md).
All project configurations explicitly support iPhoneOS and iPhoneSimulator.
Native StoreKit tests are built for the generic Apple Silicon simulator with
`build-for-testing`, then executed on the booted iPhone using Apple's compiled
`.xctestrun` configuration and `test-without-building`. The launch-probe app is
uninstalled before XCTest to give purchases a fresh container. A separate
preflight test process initializes `SKTestSession` and verifies the fixture's
product. A second process on the same simulator runs all purchase assertions
without uninstalling the app or resetting its store configuration. This follows
[RevenueCat's iOS 27 CI setup](https://github.com/RevenueCat/purchases-ios/blob/main/fastlane/Fastfile)
for the first process's cached Sandbox connection. App startup has no test hooks.
Binary architecture checks and the named purchase/restore/refund assertions must
still execute and pass.
[Apple's two-phase test workflow](https://developer.apple.com/library/archive/technotes/tn2339/_index.html).
The native `RunnerTests.xctestplan` explicitly selects the local StoreKit file
for XCTest launches. Debug Run selects the same fixture for interactive Xcode
testing. The fixture is included only in the native test bundle.
Signed archive checks reject the fixture or a linked StoreKitTest framework in
the shipping app. Native tests run serially and assert the `.xcode` transaction
environment before checking purchase, restore and refund entitlements. A failed
purchase assertion returns before restore can open an unrelated sandbox sign-in.
[Apple's local StoreKit setup](https://developer.apple.com/documentation/xcode/setting-up-storekit-testing-in-xcode).

Upload logs identified Node 20 action runtimes and Flutter's old Kotlin-plugin
warning. First-party actions use current Node 24 releases. The update plugin
is upgraded to official `in_app_update 5.0.0`. The verified LevelPlay 9.2.0
package is vendored with a small documented Gradle migration because even the
official 9.5.0 package still applies KGP. Its native ad SDK versions are unchanged.
Three deprecated `Color.value` conversions use `toARGB32()` with the same output.
Android PR builds reject the original KGP warning; Apple PR builds still compile
and launch the app. `pub outdated` upgrade suggestions are not deprecations.

### Swift Package Manager compatibility

The official Flutter wrapper's latest 9.5.0 release still lacks Package.swift as
of 2026-11-15. The vendored wrapper now supplies a real SwiftPM package pinned
to Unity's official native LevelPlay 9.4.0, matching its existing CocoaPods SDK.
Both managers share the same Objective-C sources and native-ad templates;
template lookup resolves each manager's resource bundle.

Production keeps the existing CocoaPods mediation adapters. The separate
`LevelPlay SwiftPM compatibility` check compiles an isolated consumer, calls the
actual native SDK bridge, verifies its first frame and packaged native-ad NIBs.
Garden Ninja's normal CocoaPods device build, simulator build and launch also
passed. The iOS-only main merge automatically uploaded 1.1.7 (6), which Apple
processed as VALID. Its upload log no longer contains the former SwiftPM,
Kotlin-plugin or Node-runtime deprecation warnings. No warning suppression or
placeholder manifest is used.

## Required iOS store updates

Release installs check Apple's public listing on startup and resume (at most once
per ten minutes when idle). Only a verified production installation with a newer
numeric version for this app/bundle and a compatible minimum OS shows the blocking
**Update Required** screen. Its button opens this app's App Store listing; a new
check on resume clears the gate once updated. TestFlight, debug/simulator builds,
offline checks, unpublished listings and unsupported OS upgrades remain playable.
StoreKit's signed AppTransaction environment identifies production on iOS 16+;
iOS 15 uses the installed receipt's sandbox status. No login or receipt refresh is
forced. The lookup uses the device region, falling back to US. Existing released
builds without this code cannot acquire a force-update gate remotely.
