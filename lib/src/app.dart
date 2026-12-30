import 'dart:async';
import 'dart:convert';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:garden_ninja/src/ads/ad_break_policy.dart';
import 'package:garden_ninja/src/ads/ad_placement_config.dart';
import 'package:garden_ninja/src/ads/ad_service.dart';
import 'package:garden_ninja/src/ads/ad_age_gate.dart';
import 'package:garden_ninja/src/audio/audio_assets.dart';
import 'package:garden_ninja/src/game_center/game_center_service.dart';
import 'package:garden_ninja/src/purchases/purchase_controller.dart';
import 'package:garden_ninja/src/purchases/store_purchase_gateway.dart';
import 'package:garden_ninja/src/purchases/remove_ads_panel.dart';
import 'package:garden_ninja/src/review/play_review_gateway.dart';
import 'package:garden_ninja/src/review/review_prompt_policy.dart';
import 'package:garden_ninja/src/review/shared_preferences_review_prompt_store.dart';
import 'package:garden_ninja/src/updates/ios_store_update.dart';
import 'package:garden_ninja/src/wild_path/progress.dart';
import 'package:garden_ninja/src/wild_path/screen.dart';
import 'package:in_app_update/in_app_update.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _ink = Color(0xff081f1d);
const _gold = Color(0xffffde8d);

class GardenNinjaApp extends StatelessWidget {
  const GardenNinjaApp({super.key, this.purchaseGateway});
  final PurchaseGateway? purchaseGateway;

  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'Garden Ninja: Wild Path',
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: _gold,
        brightness: Brightness.dark,
      ),
      scaffoldBackgroundColor: _ink,
      useMaterial3: true,
    ),
    home: AdAgeGate(
      enabled: AdService.requiresAgeChoice,
      onResolved: AdService.setAgeRange,
      child: GardenNinjaScreen(purchaseGateway: purchaseGateway),
    ),
  );
}

enum ForceUpdateState { idle, checking, updating, blocked }

@visibleForTesting
bool debugForcePlayUpdateChecks = false;

class GardenNinjaScreen extends StatefulWidget {
  const GardenNinjaScreen({super.key, this.purchaseGateway});
  final PurchaseGateway? purchaseGateway;

  @override
  State<GardenNinjaScreen> createState() => _GardenNinjaScreenState();
}

class _GardenNinjaScreenState extends State<GardenNinjaScreen>
    with WidgetsBindingObserver {
  final _adBreakPolicy = AdBreakPolicy();
  final _gameCenter = GameCenterService();
  final _playReviewGateway = PlayReviewGateway();
  final _iosStoreUpdates = IosStoreUpdateGateway();
  final String _session = DateTime.now().microsecondsSinceEpoch.toString();
  ReviewPromptPolicy? _reviews;
  Timer? _reviewTimer;
  late final PurchaseController _purchases;
  AudioPlayer? _player;
  bool _startedMusic = false, _foreground = true, _loaded = false;
  Future<void> _audioQueue = Future.value();
  Future<void> _writes = Future.value();
  SharedPreferences? _prefs;
  var _progress = WildPathProgress.fromJson(null);
  int _points = 0, _energy = 0;
  bool _shield = false;
  bool _musicEnabled = true, _effectsEnabled = true;
  bool _advertising = false, _rewardClaimed = false;
  ForceUpdateState _forceUpdateState = ForceUpdateState.idle;
  bool _forceUpdateCheckInFlight = false;
  DateTime? _lastIosUpdateCheck;
  String _forceUpdateMessage = 'Checking for the latest update...';

  bool get _supportsPlayInAppUpdates =>
      !kIsWeb &&
      defaultTargetPlatform == TargetPlatform.android &&
      (kReleaseMode || debugForcePlayUpdateChecks);
  bool get _forceUpdateVisible => _forceUpdateState != ForceUpdateState.idle;
  bool get _canShowStore =>
      _purchases.supported &&
      (AdService.canOfferAdRemoval || _purchases.ownsRemoveAds);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _purchases = PurchaseController(
      widget.purchaseGateway ?? StorePurchaseGateway(),
    );
    _purchases.addListener(_purchaseChanged);
    AdService.setAutomaticAdsSuppressed(true);
    AdService.availability.addListener(_refresh);
    unawaited(_load());
    unawaited(_startServices());
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) unawaited(_checkRequiredStoreUpdate());
    });
  }

  Future<void> _startServices() async {
    await _purchases.initialize();
    if (mounted) await AdService.initialize();
  }

  static const _saveKey = 'garden_ninja_wild_path_v1';

  Future<void> _load() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (!mounted) return;
      _prefs = prefs;
      _gameCenter.initialize(prefs);
      _reviews = ReviewPromptPolicy(
        store: SharedPreferencesReviewPromptStore(prefs),
        clock: DateTime.now,
      );
      // One-way import. Leave the previous record untouched for rollback.
      final old = prefs.get('garden_ninja_garden_v4');
      final raw = prefs.get(_saveKey) ?? old;
      if (old != null && !prefs.containsKey(_saveKey)) {
        unawaited(_retireReminders());
      }
      final data = raw is String ? jsonDecode(raw) : null;
      if (data is Map) {
        _progress = WildPathProgress.fromJson(data['wildPath']);
        _gameCenter.recordWildPathStars(_progress.totalStars);
        _musicEnabled = data['musicEnabled'] != false;
        _effectsEnabled = data['sfxEnabled'] != false;
        _points = _balance(data['points'] ?? data['seeds']);
        _shield = data['shield'] == true;
        _energy = _balance(data['energy'] ?? data['sunDrops']);
      }
    } catch (_) {
      // A damaged save or unavailable preferences should not prevent play.
    }
    if (!mounted) return;
    setState(() => _loaded = true);
    _save();
    _syncMusic();
  }

  static int _balance(Object? v) => v is int && v > 0 ? v : 0;

  Future<void> _retireReminders() async {
    try {
      final notifications = FlutterLocalNotificationsPlugin();
      await notifications.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings('@mipmap/ic_launcher'),
          iOS: DarwinInitializationSettings(
            requestAlertPermission: false,
            requestBadgePermission: false,
            requestSoundPermission: false,
          ),
        ),
      );
      for (final id in [1, 2, 3]) {
        await notifications.cancel(id: id);
      }
    } catch (_) {
      /* No previous reminders on unsupported devices. */
    }
  }

  void _save() {
    final prefs = _prefs;
    if (!_loaded || prefs == null) return;
    final value = jsonEncode({
      'wildPath': _progress.toJson(),
      'points': _points,
      'energy': _energy,
      'shield': _shield,
      'musicEnabled': _musicEnabled,
      'sfxEnabled': _effectsEnabled,
    });
    _writes = _writes
        .then((_) async {
          await prefs.setString(_saveKey, value);
        })
        .catchError((Object _) {});
  }

  void _syncMusic() {
    _audioQueue = _audioQueue
        .then((_) async {
          if (!mounted || !_loaded || kIsWeb) return;
          if (!_musicEnabled ||
              !_foreground ||
              _forceUpdateVisible ||
              _advertising) {
            await _player?.pause();
            return;
          }
          final player = _player ??= AudioPlayer(
            playerId: 'garden-ninja-music',
          );
          if (_startedMusic) {
            await player.resume();
            return;
          }
          await player.setReleaseMode(ReleaseMode.loop);
          if (!mounted) return;
          await player.play(
            AssetSource(platformAudioAsset('audio/music/wild_path.ogg')),
            volume: .34,
          );
          _startedMusic = true;
        })
        .catchError((Object _) {
          _startedMusic = false;
        });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _foreground = state == AppLifecycleState.resumed;
    if (_foreground) {
      unawaited(_purchases.refresh());
      unawaited(_gameCenter.flush());
      unawaited(AdService.initialize());
      unawaited(_checkRequiredStoreUpdate());
    } else {
      _reviewTimer?.cancel();
      _save();
    }
    _syncMusic();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  void _purchaseChanged() {
    AdService.setAutomaticAdsSuppressed(_purchases.automaticAdsSuppressed);
    _refresh();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    AdService.availability.removeListener(_refresh);
    _purchases.removeListener(_purchaseChanged);
    _purchases.dispose();
    _reviewTimer?.cancel();
    unawaited(_player?.dispose().catchError((Object _) {}));
    super.dispose();
  }

  void _finish(int points) {
    setState(() {
      _points += points;
      _rewardClaimed = false;
    });
    _adBreakPolicy.recordRunCompleted();
    _save();
    if (points > 0) {
      _gameCenter.recordWildPathStars(_progress.totalStars);
      unawaited(_reviews?.recordSuccessfulSession(_session));
    }
  }

  bool get _canPresent =>
      mounted &&
      _foreground &&
      !_forceUpdateVisible &&
      !_advertising &&
      (ModalRoute.of(context)?.isCurrent ?? false);

  Future<bool> _onBreak(bool won) async {
    if (!_canPresent) return false;
    if (_adBreakPolicy.isInterstitialDue &&
        !_purchases.automaticAdsSuppressed &&
        AdService.isInterstitialReady) {
      setState(() => _advertising = true);
      _syncMusic();
      try {
        final shown = await AdService.showInterstitial(
          placementName: 'after_wild_path',
        );
        if (shown) _adBreakPolicy.recordAdExperience();
        return shown;
      } catch (_) {
        return false;
      } finally {
        _closeAd();
      }
    }
    if (won) {
      _reviewTimer?.cancel();
      _reviewTimer = Timer(const Duration(milliseconds: 1200), () {
        if (_canPresent) {
          unawaited(
            _reviews?.requestIfDue(
              sessionId: _session,
              safeToPresent: MediaQuery.viewInsetsOf(context).bottom == 0,
              launch: _playReviewGateway.requestReview,
            ),
          );
        }
      });
    }
    return false;
  }

  void _closeAd() {
    if (!mounted) return;
    setState(() => _advertising = false);
    _syncMusic();
  }

  void _notice(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  void _adError(Object error) {
    _closeAd();
    _notice('The video is unavailable. Try again later.');
  }

  void _bonus() {
    if (!_canPresent || _rewardClaimed || !AdService.hasRewardedAds) return;
    _reviewTimer?.cancel();
    setState(() => _advertising = true);
    _syncMusic();
    AdService.loadRewarded(
      onLoaded: (ad) {
        if (!mounted || !_foreground || _forceUpdateVisible) {
          unawaited(ad.dispose());
          _closeAd();
          return;
        }
        const offer = RewardedAdPlacement.levelComplete;
        unawaited(
          ad
              .show(
                placementName: offer.levelPlayName,
                onRewarded: () async {
                  if (!mounted || _rewardClaimed) return;
                  setState(() {
                    _rewardClaimed = true;
                    _points += offer.pointReward;
                    _energy += offer.energyReward;
                  });
                  _adBreakPolicy.recordAdExperience();
                  _save();
                  _notice('+150 points and +1 energy');
                },
                onClosed: _closeAd,
                onFailedToShow: _adError,
              )
              .catchError(_adError),
        );
      },
      onFailed: _adError,
    );
  }

  Future<void> _checkRequiredStoreUpdate() async {
    if (IosStoreUpdateGateway.supported) {
      if (_forceUpdateCheckInFlight) return;
      final now = DateTime.now();
      if (_forceUpdateState == ForceUpdateState.idle &&
          _lastIosUpdateCheck != null &&
          now.difference(_lastIosUpdateCheck!) < const Duration(minutes: 10)) {
        return;
      }
      _forceUpdateCheckInFlight = true;
      _lastIosUpdateCheck = now;
      try {
        final update = await _iosStoreUpdates.check();
        if (!mounted) return;
        setState(() {
          _forceUpdateState = update == null
              ? ForceUpdateState.idle
              : ForceUpdateState.blocked;
          if (update != null) {
            _forceUpdateMessage =
                'Garden Ninja ${update.version} is available. '
                'Update from the App Store to keep playing.';
          }
        });
        if (update != null) _syncMusic();
      } finally {
        _forceUpdateCheckInFlight = false;
        if (mounted) _syncMusic();
      }
      return;
    }
    await _checkForcedPlayUpdate();
  }

  Future<void> _openRequiredUpdate() async {
    if (IosStoreUpdateGateway.supported) {
      final opened = await _iosStoreUpdates.openStore();
      if (!opened && mounted) {
        setState(
          () => _forceUpdateMessage =
              'Could not open the App Store. Please open it and update Garden Ninja.',
        );
      }
      return;
    }
    await _checkForcedPlayUpdate();
  }

  Future<void> _openAdPrivacy() async {
    final opened = await AdService.showPrivacyOptions();
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Privacy options are unavailable. Please try again when connected.',
          ),
        ),
      );
    }
  }

  Future<void> _reportAd() async {
    final opened = await AdService.reportAd();
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Report the ad at corsairlabs.com/garden-ninja.'),
        ),
      );
    }
  }

  Future<void> _checkForcedPlayUpdate() async {
    if (!_supportsPlayInAppUpdates ||
        _forceUpdateCheckInFlight ||
        _forceUpdateState == ForceUpdateState.updating) {
      return;
    }

    _forceUpdateCheckInFlight = true;
    final bool retryingFromBlock =
        _forceUpdateState == ForceUpdateState.blocked;
    if (retryingFromBlock && mounted) {
      setState(() {
        _forceUpdateState = ForceUpdateState.checking;
        _forceUpdateMessage = 'Checking for the latest update...';
      });
    }

    try {
      final AppUpdateInfo updateInfo = await InAppUpdate.checkForUpdate();
      if (!mounted) {
        return;
      }

      final bool updateRequired =
          updateInfo.updateAvailability == UpdateAvailability.updateAvailable ||
          updateInfo.updateAvailability ==
              UpdateAvailability.developerTriggeredUpdateInProgress;

      if (!updateRequired) {
        setState(() {
          _forceUpdateState = ForceUpdateState.idle;
        });
        return;
      }

      final bool canStartImmediate =
          updateInfo.immediateUpdateAllowed ||
          updateInfo.updateAvailability ==
              UpdateAvailability.developerTriggeredUpdateInProgress;

      if (!canStartImmediate) {
        setState(() {
          _forceUpdateState = ForceUpdateState.blocked;
          _forceUpdateMessage =
              'A new Garden Ninja version is required. Update from Google Play to continue.';
        });
        return;
      }

      setState(() {
        _forceUpdateState = ForceUpdateState.updating;
        _forceUpdateMessage =
            'Installing the latest Garden Ninja update from Google Play...';
      });
      _syncMusic();

      final AppUpdateResult result = await InAppUpdate.performImmediateUpdate();
      if (!mounted) {
        return;
      }

      if (result == AppUpdateResult.success) {
        setState(() {
          _forceUpdateState = ForceUpdateState.idle;
        });
        return;
      }

      setState(() {
        _forceUpdateState = ForceUpdateState.blocked;
        _forceUpdateMessage = result == AppUpdateResult.userDeniedUpdate
            ? 'Update required. Install the latest version to keep playing.'
            : 'The required update could not start. Please try again.';
      });
    } on MissingPluginException {
      _clearForcedUpdateForNonPlayBuild();
    } on PlatformException catch (error) {
      _handleForcedUpdateCheckFailure(error.message);
    } catch (error) {
      _handleForcedUpdateCheckFailure(error.toString());
    } finally {
      _forceUpdateCheckInFlight = false;
      if (mounted) _syncMusic();
    }
  }

  void _handleForcedUpdateCheckFailure(String? reason) {
    if (!mounted) {
      return;
    }
    if (!_supportsPlayInAppUpdates) {
      _clearForcedUpdateForNonPlayBuild();
      return;
    }
    // On direct installs and offline launches Play can fail before reporting
    // any newer version. Retry on resume. Once an update has been confirmed,
    // a failed install or a failed recheck must keep the existing block.
    if (_forceUpdateState == ForceUpdateState.idle) return;
    setState(() {
      _forceUpdateState = ForceUpdateState.blocked;
      _forceUpdateMessage = reason == null || reason.trim().isEmpty
          ? 'Could not verify the latest Play Store version. Update from Google Play to continue.'
          : 'Could not verify the latest Play Store version. Open Google Play, update Garden Ninja, then try again.';
    });
  }

  void _clearForcedUpdateForNonPlayBuild() {
    if (!mounted) {
      return;
    }
    setState(() {
      _forceUpdateState = ForceUpdateState.idle;
    });
  }

  Future<void> _openPurchases() async {
    if (!_canShowStore || _advertising || _forceUpdateVisible) return;
    unawaited(_purchases.refresh());
    await showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      backgroundColor: _ink,
      showDragHandle: true,
      builder: (context) => ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(context).height * .8,
        ),
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 28),
          child: RemoveAdsPanel(purchases: _purchases),
        ),
      ),
    );
  }

  Future<void> _settings() async {
    if (!_canPresent) return;
    _reviewTimer?.cancel();
    await showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      backgroundColor: _ink,
      showDragHandle: true,
      builder: (ctx) => ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(ctx).height * .81,
        ),
        child: SafeArea(
          top: false,
          child: ListView(
            shrinkWrap: true,
            padding: const EdgeInsets.symmetric(horizontal: 18),
            children: [
              Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(15),
                    child: Image.asset(
                      'assets/images/icons/app_icon_b.png',
                      width: 64,
                      height: 64,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Wild Path',
                          style: TextStyle(
                            fontWeight: FontWeight.w900,
                            fontStyle: FontStyle.italic,
                            color: _gold,
                            fontSize: 24,
                          ),
                        ),
                        Text(
                          '${_progress.completed}/100 flowers   ·   ${_progress.totalStars}/300 stars',
                        ),
                        Text(
                          '$_points points   ·   $_energy energy',
                          style: const TextStyle(color: _gold),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.pop(ctx),
                    tooltip: 'Close',
                    icon: const Icon(Icons.close),
                  ),
                ],
              ),
              const Divider(height: 26),
              ListTile(
                leading: const Icon(Icons.eco_outlined),
                title: Text(
                  _shield ? 'Leaf shield ready' : 'Equip leaf shield',
                ),
                subtitle: Text(
                  _shield
                      ? 'Blocks the next hit. Demos keep your shield.'
                      : 'Block one hit for ${_energy > 0 ? '1 energy' : '100 points'}',
                ),
                enabled: !_shield && (_energy > 0 || _points >= 100),
                onTap: () {
                  if (_shield || (_energy < 1 && _points < 100)) return;
                  setState(() {
                    if (_energy > 0) {
                      _energy--;
                    } else {
                      _points -= 100;
                    }
                    _shield = true;
                  });
                  _save();
                  Navigator.pop(ctx);
                },
              ),
              if (_canShowStore)
                ListTile(
                  leading: const Icon(Icons.shield_outlined),
                  title: Text(
                    _purchases.ownsRemoveAds ? 'Manage purchase' : 'Remove Ads',
                  ),
                  subtitle: const Text('Purchase or restore'),
                  onTap: () {
                    Navigator.pop(ctx);
                    unawaited(_openPurchases());
                  },
                ),
              if (GameCenterService.supported)
                ListTile(
                  key: const ValueKey('game-center'),
                  leading: const Icon(Icons.emoji_events_outlined),
                  title: const Text('Game Center'),
                  subtitle: Text(
                    'Arcade high score: ${_gameCenter.arcadeScore}\n'
                    '${GameCenterService.pointsPerStar} per star',
                  ),
                  onTap: () async {
                    Navigator.pop(ctx);
                    if (!await _gameCenter.openDashboard()) {
                      _notice(
                        'Game Center is unavailable. Your progress is saved locally.',
                      );
                    }
                  },
                ),
              if (PlayReviewGateway.supportsStoreListing)
                ListTile(
                  key: const ValueKey('rate-app'),
                  leading: const Icon(Icons.star_outline),
                  title: const Text('Rate Garden Ninja'),
                  onTap: () async {
                    Navigator.pop(ctx);
                    if (!await _playReviewGateway.openStoreListing()) {
                      _notice(
                        'The store is unavailable. Please try again later.',
                      );
                    }
                  },
                ),
              ListTile(
                key: const ValueKey('settings-ad-privacy'),
                leading: const Icon(Icons.privacy_tip_outlined),
                title: const Text('Ad privacy'),
                onTap: () {
                  Navigator.pop(ctx);
                  unawaited(_openAdPrivacy());
                },
              ),
              ListTile(
                key: const ValueKey('settings-report-ad'),
                leading: const Icon(Icons.flag_outlined),
                title: const Text('Report an ad'),
                onTap: () {
                  Navigator.pop(ctx);
                  unawaited(_reportAd());
                },
              ),
              if (AdService.hasBannerAds)
                const GardenNinjaBannerAd(placementName: 'home_bottom_banner'),
            ],
          ),
        ),
      ),
    );
  }

  Widget _updateOverlay() {
    final blocked = _forceUpdateState == ForceUpdateState.blocked;
    return PopScope(
      canPop: false,
      child: Material(
        color: _ink,
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(28),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.system_update_alt_rounded,
                    size: 60,
                    color: _gold,
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'Update Required',
                    style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 14),
                  Text(_forceUpdateMessage, textAlign: TextAlign.center),
                  const SizedBox(height: 24),
                  if (blocked)
                    FilledButton(
                      onPressed: _openRequiredUpdate,
                      child: const Text('UPDATE NOW'),
                    )
                  else
                    const CircularProgressIndicator(),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      if (_loaded)
        WildPathScreen(
          progress: _progress,
          suspended: _forceUpdateVisible || _advertising,
          music: _musicEnabled,
          effects: _effectsEnabled,
          onSettings: _settings,
          shield: _shield,
          onBlock: () {
            if (!_shield) return;
            setState(() => _shield = false);
            _save();
          },
          onMusic: () {
            setState(() => _musicEnabled = !_musicEnabled);
            _save();
            _syncMusic();
          },
          onEffects: () {
            setState(() => _effectsEnabled = !_effectsEnabled);
            _save();
          },
          onSelect: () {
            _reviewTimer?.cancel();
            _save();
          },
          onFinish: _finish,
          onBreak: _onBreak,
          onPurchase: _canShowStore && !_purchases.ownsRemoveAds
              ? _openPurchases
              : null,
          onBonus: AdService.hasRewardedAds && !_rewardClaimed ? _bonus : null,
        )
      else
        const ColoredBox(
          color: _ink,
          child: Center(child: CircularProgressIndicator(color: _gold)),
        ),
      if (_forceUpdateVisible) _updateOverlay(),
    ],
  );
}
