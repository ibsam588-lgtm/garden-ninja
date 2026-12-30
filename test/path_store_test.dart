import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:garden_ninja/src/purchases/purchase_controller.dart';
import 'package:garden_ninja/src/purchases/remove_ads_panel.dart';
import 'package:garden_ninja/src/wild_path/path_store.dart';
import 'purchases_test.dart' show FakeStore;

void main() {
  final shieldButton = find.byKey(const ValueKey('store-equip-shield'));
  final buy = find.byKey(const ValueKey('buy-remove-ads'));
  final restore = find.byKey(const ValueKey('restore-purchases'));
  late FakeStore gateway;
  late PurchaseController purchases;
  var equipped = 0;

  setUp(() async {
    equipped = 0;
    gateway = FakeStore();
    purchases = PurchaseController(gateway);
    await purchases.initialize();
  });
  tearDown(() => purchases.dispose());

  Future<void> showStore(
    WidgetTester tester, {
    int points = 0,
    int energy = 0,
    bool shield = false,
    bool eligible = true,
    Size size = const Size(390, 640),
    double scale = 1,
  }) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xffffde8d),
            brightness: Brightness.dark,
          ),
          scaffoldBackgroundColor: const Color(0xff062925),
        ),
        home: Scaffold(
          body: MediaQuery(
            data: MediaQueryData(textScaler: TextScaler.linear(scale)),
            child: PathStore(
              points: points,
              energy: energy,
              shield: shield,
              onEquip: () => equipped++,
              purchases: eligible ? purchases : null,
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  }

  testWidgets('a shield costs one energy before spending points', (
    tester,
  ) async {
    await showStore(tester, points: 150, energy: 1);
    expect(find.text('Equip for 1 energy'), findsOneWidget);
    await tester.tap(shieldButton);
    await tester.pump();
    expect(equipped, 1);
    await showStore(tester, points: 150, shield: true);
    expect(find.text('Shield equipped'), findsOneWidget);
    await tester.tap(shieldButton);
    expect(equipped, 1);
  });

  testWidgets('the point threshold works even without purchase eligibility', (
    tester,
  ) async {
    await showStore(tester, points: 90, eligible: false);
    expect(find.text('90 / 100 points'), findsOneWidget);
    expect(find.byType(RemoveAdsPanel), findsNothing);
    expect(find.textContaining('video'), findsNothing);
    await tester.ensureVisible(shieldButton);
    await tester.tap(shieldButton);
    expect(equipped, 0);
    await showStore(tester, points: 100, eligible: false);
    expect(find.text('Equip for 100 points'), findsOneWidget);
    await tester.tap(shieldButton);
    expect(equipped, 1);
  });

  testWidgets('small phones show a local price and wait for entitlement', (
    tester,
  ) async {
    await showStore(tester, size: const Size(320, 370));
    expect(find.text('Remove Ads · €2,99'), findsOneWidget);
    expect(find.textContaining('150 points and 1 energy'), findsOneWidget);
    await tester.ensureVisible(buy);
    await tester.pumpAndSettle();
    await tester.tap(buy);
    await tester.pump();
    expect(gateway.buys, 1);
    gateway.events.add(StoreUpdate.pending);
    await tester.pumpAndSettle();
    expect(find.text('Payment pending'), findsOneWidget);
    gateway.events.add(StoreUpdate.owned);
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('remove-ads-owned')), findsOneWidget);
    expect(buy, findsNothing);
  });

  testWidgets('restoration is accessible on a tablet and at large text sizes', (
    tester,
  ) async {
    await showStore(tester, size: const Size(920, 510));
    expect(
      tester.getTopLeft(buy).dx,
      greaterThan(tester.getTopLeft(shieldButton).dx),
    );
    await showStore(tester, size: const Size(320, 340), scale: 2);
    await tester.ensureVisible(restore);
    await tester.pumpAndSettle();
    gateway.ownership = StoreOwnership.owned;
    await tester.tap(restore);
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('remove-ads-owned')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
