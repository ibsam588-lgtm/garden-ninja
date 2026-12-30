import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:garden_ninja/src/ads/ad_service_mobile.dart';
import 'package:garden_ninja/src/ads/banner_slot.dart';
import 'package:unity_levelplay_mediation/unity_levelplay_mediation.dart';

class _Listener extends Fake implements LevelPlayBannerAdViewListener {}

class _Channel extends Fake implements MethodChannel {
  bool detached = false;

  @override
  void setMethodCallHandler(Future<dynamic> Function(MethodCall)? handler) {
    detached = handler == null;
  }
}

class _Banners {
  _Banners(WidgetTester tester)
    : retry = BannerRetry(now: tester.binding.clock.now);
  final BannerRetry retry;
  final loaded = <VoidCallback>[];
  final failed = <VoidCallback>[];
  static const viewKey = ValueKey('test-banner');
  static const bodyKey = ValueKey('game-menu');

  Widget host({double width = 390, bool enabled = true}) => MaterialApp(
    home: Center(
      child: SizedBox(
        width: width,
        height: 500,
        child: Column(
          children: [
            const Expanded(child: SizedBox.expand(key: bodyKey)),
            if (enabled)
              BannerSlot(
                retry: retry,
                size: const Size(320, 50),
                createView: (onLoaded, onFailed) {
                  loaded.add(onLoaded);
                  failed.add(onFailed);
                  return const SizedBox(key: viewKey);
                },
              ),
          ],
        ),
      ),
    ),
  );
}

void main() {
  final banner = find.byKey(_Banners.viewKey);
  final menu = find.byKey(_Banners.bodyKey);

  testWidgets('an ineligible host never creates a LevelPlay view', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Column(
          children: [GardenNinjaBannerAd(placementName: 'home_bottom_banner')],
        ),
      ),
    );
    expect(find.byType(LevelPlayBannerAdView), findsNothing);
    expect(find.byType(BannerSlot), findsNothing);
  });

  testWidgets('one menu banner, separated from controls, only when it fits', (
    tester,
  ) async {
    final ads = _Banners(tester);
    await tester.pumpWidget(ads.host(width: 319));
    expect(ads.loaded, isEmpty);
    expect(tester.getSize(menu).height, 500);
    await tester.pumpWidget(ads.host(width: 320));
    ads.loaded.single();
    await tester.pumpWidget(ads.host());
    await tester.pump(const Duration(minutes: 2));
    expect(ads.loaded, hasLength(1));
    expect(tester.getSize(banner), const Size(320, 50));
    expect(tester.getTopLeft(banner).dy - tester.getBottomLeft(menu).dy, 8);
    expect(tester.getCenter(banner).dx, tester.getCenter(menu).dx);
    await tester.pumpWidget(ads.host(enabled: false));
    expect(banner, findsNothing);
    expect(tester.getSize(menu).height, 500);
    ads.failed.single();
    await tester.pump(const Duration(minutes: 1));
    expect(ads.loaded, hasLength(1));
  });

  testWidgets('no fill releases the slot, with one retry across remounts', (
    tester,
  ) async {
    final ads = _Banners(tester);
    await tester.pumpWidget(ads.host());
    ads.failed.first();
    ads.failed.first();
    await tester.pump();
    expect(tester.getSize(menu).height, 500);
    expect(banner, findsNothing);
    await tester.pumpWidget(ads.host(enabled: false));
    await tester.pump(const Duration(seconds: 10));
    await tester.pumpWidget(ads.host());
    expect(banner, findsNothing);
    expect(ads.loaded, hasLength(1));
    await tester.pump(const Duration(seconds: 10));
    expect(ads.loaded, hasLength(2));
    ads.failed.last();
    ads.loaded.first();
    expect(ads.retry.remaining, const Duration(seconds: 40));
    await tester.pump(const Duration(seconds: 40));
    ads.loaded.last();
    expect(ads.loaded, hasLength(3));
    ads.failed.last();
    expect(ads.retry.remaining, const Duration(seconds: 20));
    await tester.pumpWidget(ads.host(enabled: false));
  });

  testWidgets('missing callbacks time out and no retries run in background', (
    tester,
  ) async {
    final ads = _Banners(tester);
    await tester.pumpWidget(ads.host());
    await tester.pump(const Duration(seconds: 30));
    expect(banner, findsNothing);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    await tester.pump();
    await tester.pump(const Duration(minutes: 2));
    expect(ads.loaded, hasLength(1));
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(ads.loaded, hasLength(2));
    ads.loaded.last();
    await tester.pumpWidget(ads.host(enabled: false));
  });

  testWidgets(
    'a dialog removes the ad and stale callbacks cannot affect its replacement',
    (tester) async {
      final ads = _Banners(tester);
      await tester.pumpWidget(ads.host());
      ads.loaded.single();
      final context = tester.element(menu);
      final dialog = showDialog<void>(
        context: context,
        builder: (_) => const AlertDialog(title: Text('Settings')),
      );
      await tester.pumpAndSettle();
      expect(banner, findsNothing);
      Navigator.of(context).pop();
      await tester.pumpAndSettle();
      await dialog;
      expect(banner, findsOneWidget);
      expect(ads.loaded, hasLength(2));
      ads.loaded.last();
      ads.failed.first();
      await tester.pump(const Duration(minutes: 1));
      expect(ads.retry.remaining, Duration.zero);
      expect(ads.loaded, hasLength(2));
      expect(banner, findsOneWidget);
    },
  );

  testWidgets('the plugin releases its callback channel on disposal', (
    tester,
  ) async {
    final key = GlobalKey<LevelPlayBannerAdViewState>();
    final channel = _Channel();
    await tester.pumpWidget(
      MaterialApp(
        home: LevelPlayBannerAdView(
          key: key,
          adUnitId: 'test-only',
          adSize: LevelPlayAdSize.BANNER,
          listener: _Listener(),
        ),
      ),
    );
    key.currentState!.channel = channel;
    await tester.pumpWidget(const SizedBox.shrink());
    expect(channel.detached, isTrue);
  });
}
