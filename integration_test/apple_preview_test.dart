// A local simulator can record this opt-in tour with simctl. Never publish test UI.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:garden_ninja/src/app.dart';
import 'package:integration_test/integration_test.dart';
import 'package:garden_ninja/src/wild_path/screen.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('Wild Path opens directly and shows a ten-part tour', (
    tester,
  ) async {
    await tester.pumpWidget(const GardenNinjaApp());
    bool started = false;
    for (int i = 0; i < 150 && !started; i++) {
      await tester.pump(const Duration(milliseconds: 200));
      final view = find.byType(WildPathScreen);
      if (view.evaluate().isEmpty) continue;
      started = await tester
          .state<WildPathScreenState>(view)
          .startTourForCapture();
    }
    expect(started, isTrue);
    await tester.pump(const Duration(seconds: 50));
    expect(find.text('Terrace Garden'), findsNothing);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
