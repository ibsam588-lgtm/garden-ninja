import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:garden_ninja/src/app.dart';
import 'package:garden_ninja/src/wild_path/screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  for (final size in [
    const Size(320, 568),
    const Size(393, 852),
    const Size(768, 1024),
  ]) {
    testWidgets('iOS launches Wild Path and exposes Game Center at $size', (
      tester,
    ) async {
      SharedPreferences.setMockInitialValues({});
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      tester.view.padding = const FakeViewPadding(top: 47, bottom: 34);
      const channel = MethodChannel('de.ffuf.in_app_update/methods');
      final messenger =
          TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
      var playChecks = 0;
      messenger.setMockMethodCallHandler(channel, (_) async {
        playChecks++;
        return null;
      });
      debugDefaultTargetPlatformOverride = TargetPlatform.iOS;
      debugForcePlayUpdateChecks = true;
      try {
        await tester.pumpWidget(const GardenNinjaApp());
        await tester.pump(const Duration(milliseconds: 200));
        await tester.pump();
        expect(playChecks, 0);
        expect(find.byType(WildPathScreen), findsOneWidget);
        await tester.tap(find.byKey(const ValueKey('path-settings')));
        await tester.pumpAndSettle();
        expect(find.byKey(const ValueKey('game-center')), findsOneWidget);
        expect(
          find.byKey(const ValueKey('settings-ad-privacy')),
          findsOneWidget,
        );
        final report = find.byKey(const ValueKey('settings-report-ad'));
        await tester.scrollUntilVisible(
          report,
          150,
          scrollable: find.byType(Scrollable).last,
        );
        await tester.pumpAndSettle();
        expect(report, findsOneWidget);
        expect(tester.takeException(), isNull);
      } finally {
        messenger.setMockMethodCallHandler(channel, null);
        debugDefaultTargetPlatformOverride = null;
        debugForcePlayUpdateChecks = false;
        tester.view.reset();
      }
    });
  }
}
