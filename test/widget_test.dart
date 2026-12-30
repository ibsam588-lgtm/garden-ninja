import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:garden_ninja/src/app.dart';
import 'package:garden_ninja/src/wild_path/screen.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'purchases_test.dart' show FakeStore;

Future<void> pumpGardenNinja(
  WidgetTester tester, {
  Map<String, Object> save = const {},
  FakeStore? store,
}) async {
  SharedPreferences.setMockInitialValues(save);
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = const Size(390, 844);
  addTearDown(tester.view.reset);
  await tester.pumpWidget(GardenNinjaApp(purchaseGateway: store));
  await tester.pump(const Duration(milliseconds: 200));
  await tester.pump();
}

void main() {
  testWidgets('the only game is Wild Path, even on an upgraded install', (
    tester,
  ) async {
    final old = jsonEncode({
      'level': 15,
      'seeds': 213,
      'sunDrops': 2,
      'selectedAvatar': 1,
      'musicEnabled': false,
      'sfxEnabled': false,
      'wildPath': {
        'level': 17,
        'stars': [3, 2],
        'best': [89, 113],
      },
    });
    await pumpGardenNinja(tester, save: {'garden_ninja_garden_v4': old});
    final screen = tester.widget<WildPathScreen>(find.byType(WildPathScreen));
    expect(screen.progress.level, 17);
    expect(screen.progress.completed, 2);
    expect(screen.progress.totalStars, 5);
    expect(screen.music, isFalse);
    expect(screen.effects, isFalse);
    for (final text in [
      'Shop',
      'Terrace Garden',
      'Male Ninja',
      'Water',
      'Ice',
      'Planter Rescue',
      'Missions',
      'Return home',
    ]) {
      expect(find.text(text), findsNothing);
    }
    screen.progress.select(42);
    screen.onSelect();
    await tester.pump();
    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getString('garden_ninja_garden_v4'), old);
    final record = jsonDecode(prefs.getString('garden_ninja_wild_path_v1')!);
    expect(record['wildPath']['level'], 42);
    expect(record['points'], 213);
    expect(record.containsKey('selectedAvatar'), isFalse);
    await tester.tap(find.byKey(const ValueKey('path-settings')));
    await tester.pumpAndSettle();
    expect(find.text('213 points   ·   2 energy'), findsOneWidget);
    expect(find.byKey(const ValueKey('settings-ad-privacy')), findsOneWidget);
    expect(find.byKey(const ValueKey('settings-report-ad')), findsOneWidget);
    await tester.tap(find.text('Equip leaf shield'));
    await tester.pumpAndSettle();
    expect(
      tester.widget<WildPathScreen>(find.byType(WildPathScreen)).shield,
      isTrue,
    );
    final equipped = jsonDecode(prefs.getString('garden_ninja_wild_path_v1')!);
    expect(equipped['energy'], 1);
    expect(equipped['points'], 213);
    expect(equipped['shield'], isTrue);
    await tester.pumpAndSettle();
    expect(find.byType(WildPathScreen), findsOneWidget);
  });
  testWidgets(
    'restores Wild Path ahead of any prior garden and keeps Remove Ads available',
    (tester) async {
      await pumpGardenNinja(
        tester,
        store: FakeStore(),
        save: {
          'garden_ninja_garden_v4': '{"wildPath":{"level":2}}',
          'garden_ninja_wild_path_v1': '{"wildPath":{"level":99}}',
        },
      );
      expect(
        tester
            .widget<WildPathScreen>(find.byType(WildPathScreen))
            .progress
            .level,
        99,
      );
      await tester.tap(find.byKey(const ValueKey('open-purchases')));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('restore-purchases')), findsOneWidget);
    },
  );
  testWidgets('malformed save still opens Wild Path and allows local retries', (
    tester,
  ) async {
    await pumpGardenNinja(tester, save: {'garden_ninja_garden_v4': 'garbage'});
    expect(
      tester.widget<WildPathScreen>(find.byType(WildPathScreen)).progress.level,
      0,
    );
    expect(find.text('Try again'), findsNothing);
    await tester.tap(find.byKey(const ValueKey('home-play')));
    await tester.pump();
    await tester.tap(find.text('Try again'));
    await tester.pump();
    await tester.tap(find.byKey(const ValueKey('game-home')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('home-play')), findsOneWidget);
    expect(find.byType(WildPathScreen), findsOneWidget);
  });
  testWidgets('the map, pond and store share the campaign and wallet', (
    tester,
  ) async {
    await pumpGardenNinja(
      tester,
      store: FakeStore(),
      save: {
        'garden_ninja_wild_path_v1': jsonEncode({
          'points': 130,
          'energy': 0,
          'wildPath': {
            'level': 2,
            'stars': [3, 2, 1],
          },
        }),
      },
    );
    Future<void> tap(String id) async {
      await tester.tap(find.byKey(ValueKey(id)));
      await tester.pumpAndSettle();
    }

    expect(find.text('Level 4'), findsOneWidget);
    expect(
      tester.getBottomLeft(find.byKey(const ValueKey('path-settings'))).dy,
      lessThan(65),
    );
    expect(find.text('Continue'), findsOneWidget);
    await tap('tab-levels');
    expect(find.byKey(const ValueKey('chapter-map')), findsOneWidget);
    await tap('tab-garden');
    expect(find.text('3/100 flowers'), findsOneWidget);
    expect(find.text('6/300'), findsOneWidget);
    await tap('tab-store');
    expect(find.byKey(const ValueKey('restore-purchases')), findsOneWidget);
    await tap('store-equip-shield');
    final prefs = await SharedPreferences.getInstance();
    final data = jsonDecode(prefs.getString('garden_ninja_wild_path_v1')!);
    expect(data['points'], 30);
    expect(data['shield'], isTrue);
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('home-play')), findsOneWidget);
    expect(find.text('30'), findsOneWidget);
  });

  testWidgets(
    'small phone retains access to the game, pond, levels and store',
    (tester) async {
      await pumpGardenNinja(tester, store: FakeStore());
      // Reserve the 58 pixels used by a filled LevelPlay slot and its gutter.
      tester.view.physicalSize = const Size(320, 422);
      for (final id in ['home', 'garden', 'store', 'levels', 'home']) {
        await tester.tap(find.byKey(ValueKey('tab-$id')));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      }
      expect(
        find.byKey(const ValueKey('home-play')).hitTestable(),
        findsOneWidget,
      );
    },
  );
  testWidgets('an unavailable Play check does not lock a direct install', (
    tester,
  ) async {
    const channel = MethodChannel('de.ffuf.in_app_update/methods');
    final messenger =
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    debugForcePlayUpdateChecks = true;
    var checks = 0;
    messenger.setMockMethodCallHandler(channel, (call) async {
      checks++;
      throw PlatformException(code: 'TASK_FAILURE', message: 'App not owned');
    });
    try {
      await pumpGardenNinja(tester);
      await tester.pump(const Duration(milliseconds: 200));
      expect(checks, 1);
      expect(find.text('Update Required'), findsNothing);
      expect(find.byType(WildPathScreen), findsOneWidget);
    } finally {
      debugForcePlayUpdateChecks = false;
      debugDefaultTargetPlatformOverride = null;
      messenger.setMockMethodCallHandler(channel, null);
    }
  });

  testWidgets('forced Play update blocks app after cancelled update', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(390, 844);
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    debugForcePlayUpdateChecks = true;
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetPhysicalSize);

    const channel = MethodChannel('de.ffuf.in_app_update/methods');
    final messenger =
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;

    try {
      var immediateUpdateCalls = 0;
      messenger.setMockMethodCallHandler(channel, (call) async {
        switch (call.method) {
          case 'checkForUpdate':
            return {
              'updateAvailability': 2,
              'immediateAllowed': true,
              'immediateAllowedPreconditions': <int>[],
              'flexibleAllowed': false,
              'flexibleAllowedPreconditions': <int>[],
              'availableVersionCode': 2,
              'installStatus': 0,
              'packageName': 'com.gardenninja.garden_ninja',
              'clientVersionStalenessDays': 0,
              'updatePriority': 5,
            };
          case 'performImmediateUpdate':
            immediateUpdateCalls += 1;
            throw PlatformException(code: 'USER_DENIED_UPDATE');
        }
        return null;
      });

      await tester.pumpWidget(const GardenNinjaApp());
      await tester.pump(const Duration(milliseconds: 200));

      expect(find.text('Update Required'), findsOneWidget);
      expect(
        find.text(
          'Update required. Install the latest version to keep playing.',
        ),
        findsOneWidget,
      );
      expect(find.text('UPDATE NOW'), findsOneWidget);
      expect(immediateUpdateCalls, 1);

      await tester.tap(find.text('UPDATE NOW'));
      await tester.pump(const Duration(milliseconds: 200));

      expect(immediateUpdateCalls, 2);
      expect(find.text('Update Required'), findsOneWidget);
      messenger.setMockMethodCallHandler(channel, (call) async {
        throw PlatformException(code: 'TASK_FAILURE', message: 'Offline');
      });
      await tester.tap(find.text('UPDATE NOW'));
      await tester.pump(const Duration(milliseconds: 200));
      expect(find.text('Update Required'), findsOneWidget);
    } finally {
      debugForcePlayUpdateChecks = false;
      debugDefaultTargetPlatformOverride = null;
      messenger.setMockMethodCallHandler(channel, null);
    }
  });
}
