import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:garden_ninja/src/wild_path/level_browser.dart';
import 'package:garden_ninja/src/wild_path/level_catalog.dart';
import 'package:garden_ninja/src/wild_path/progress.dart';

void main() {
  test('level catalog matches all playable missions in game.js', () {
    final source = File('assets/wild_path/game.js').readAsStringSync();
    List<dynamic> values(String name) {
      final literal = RegExp(
        'const $name=(.+?);',
        dotAll: true,
      ).firstMatch(source)!.group(1)!;
      return jsonDecode(literal.replaceAll("'", '"')) as List<dynamic>;
    }

    final chapters = values('chapterNames'),
        times = values('timeLimits'),
        order = values('order');
    final names = values('names'), tasks = values('tasks');
    expect(chapters.length * 10, WildPathProgress.levelCount);
    for (var i = 0; i < WildPathProgress.levelCount; i++) {
      final level = pathLevel(i);
      final chapter = i ~/ 10;
      final kind = int.parse(order[chapter][i % 10] as String);
      expect(
        [level.chapterName, level.kind, level.seconds, level.name, level.task],
        [
          chapters[chapter],
          kind,
          times[chapter],
          names[kind][chapter],
          tasks[kind][chapter],
        ],
        reason: 'Level ${i + 1}',
      );
    }
  });

  testWidgets(
    'choose any level, watch the demo or play without changing the save',
    (tester) async {
      final progress = WildPathProgress.fromJson({
        'level': 2,
        'stars': [3, 2, 1],
        'best': [88, 133, 154],
      });
      int? played, watched;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: LevelBrowser(
              progress: progress,
              onChoose: (i) => played = i,
              onDemo: (i) => watched = i,
            ),
          ),
        ),
      );
      expect(find.text('Bamboo Spring'), findsOneWidget);
      expect(find.textContaining('Best 15.4s'), findsOneWidget);
      await tester.tap(find.byKey(const ValueKey('level-5')));
      await tester.pumpAndSettle();
      expect(find.text('Thornjaw'), findsOneWidget);
      await tester.tap(find.byKey(const ValueKey('level-demo')));
      expect(watched, 4);
      expect(played, isNull);
      await tester.tap(find.byKey(const ValueKey('choose-chapter')));
      await tester.pumpAndSettle();
      final finalChapter = find.byKey(const ValueKey('chapter-10'));
      await tester.ensureVisible(finalChapter);
      await tester.tap(finalChapter);
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('level-100')));
      await tester.pumpAndSettle();
      expect(find.text('Dragon Crown'), findsOneWidget);
      expect(find.textContaining('43s'), findsOneWidget);
      await tester.tap(find.byKey(const ValueKey('level-play')));
      expect(played, 99);
      expect(progress.level, 2);
      expect(progress.completed, 3);
    },
  );

  testWidgets(
    'swipe chapters and return to the selected level on a short phone',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(320, 336);
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: LevelBrowser(
              progress: WildPathProgress.fromJson({
                'level': 1,
                'stars': [3],
              }),
              onChoose: (_) {},
              onDemo: (_) {},
            ),
          ),
        ),
      );
      await tester.fling(
        find.byKey(const ValueKey('chapter-map')),
        const Offset(-250, 0),
        900,
      );
      await tester.pumpAndSettle();
      expect(find.text('Afterglow'), findsOneWidget);
      await tester.tap(find.byTooltip('Previous chapter'));
      await tester.pumpAndSettle();
      expect(find.text('Leaf Volley'), findsOneWidget);
      for (var i = 1; i <= 10; i++) {
        final number = find.byKey(ValueKey('level-$i'));
        expect(tester.getSize(number).shortestSide, greaterThanOrEqualTo(44));
        await tester.tap(number);
        await tester.pumpAndSettle();
        expect(find.text('Play $i'), findsOneWidget);
      }
    },
  );
}
