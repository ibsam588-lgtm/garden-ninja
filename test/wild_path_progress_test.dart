import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:garden_ninja/src/wild_path/progress.dart';

void main() {
  late WildPathProgress progress;

  setUp(() => progress = WildPathProgress.fromJson(null));

  test(
    'continue finds an open level then improves stars after all flowers bloom',
    () {
      expect(progress.nextChallenge, 0);
      final records = List.filled(100, 3)
        ..[1] = 2
        ..[3] = 0;
      WildPathProgress restore() =>
          WildPathProgress.fromJson({'level': 99, 'stars': records});
      expect(restore().nextChallenge, 3);
      records[3] = 3;
      expect(restore().nextChallenge, 1);
      records[1] = 3;
      expect(restore().nextChallenge, 99);
    },
  );

  test('missing or invalid saves start at level zero with 100 records', () {
    for (final data in [
      null,
      'bad',
      1,
      [],
      {'level': 100, 'stars': {}},
    ]) {
      final restored = WildPathProgress.fromJson(data);
      expect(restored.completed, 0);
      expect(restored.toJson(), {
        'level': 0,
        'stars': List<int>.filled(100, 0),
        'best': List<int>.filled(100, 0),
      });
    }
  });

  test('salvages valid entries and bounds both arrays independently', () {
    final stars = <Object?>[1, 3, -1, 4, '2', 1.5, null];
    final restored = WildPathProgress.fromJson({
      'level': 99,
      'stars': stars,
      'best': [600, 1, 601, -1, '1', ...List.filled(150, 0)],
    });
    stars[0] = 0;
    final save = restored.toJson();
    expect(save['level'], 99);
    expect(save['stars'], [1, 3, ...List.filled(98, 0)]);
    expect(save['best'], [600, 1, ...List.filled(98, 0)]);
    (save['stars'] as List<int>)[0] = 0;
    expect(restored.completed, 2);
  });

  test('only valid positive increasing runs can replace an active run', () {
    expect(progress.finish(1, 0, 1, 100), isNull);
    expect(progress.start(0, 0), isFalse);
    expect(progress.start(-1, 0), isFalse);
    expect(progress.start(1, -1), isFalse);
    expect(progress.start(1, 100), isFalse);
    expect(progress.start(1, 0), isTrue);
    expect(progress.start(3, 99), isTrue);
    expect(progress.start(2, 0), isFalse);
    expect(progress.start(3, 0), isFalse);
    expect(progress.finish(1, 0, 2, 50), isNull);
    expect(progress.finish(3, 99, 3, 600), 30);
    expect(progress.finish(3, 99, 3, 1), isNull);
    expect(progress.start(3, 99), isFalse);
    expect(progress.completed, 1);
  });

  test('a valid selection cancels even a run of the same level', () {
    expect(progress.start(7, 42), isTrue);
    expect(progress.select(-1), isFalse);
    expect(progress.select(100), isFalse);
    expect(progress.level, 42);
    expect(progress.select(42), isTrue);
    expect(progress.finish(7, 42, 3, 150), isNull);
    expect(progress.start(7, 42), isFalse);
    expect(progress.start(8, 42), isTrue);
    expect(progress.select(4), isTrue);
    expect(progress.finish(8, 42, 3, 150), isNull);
    expect(progress.level, 4);
  });

  test('malformed or mismatched results leave the active run intact', () {
    progress.start(1, 9);
    final before = progress.toJson();
    expect(progress.finish(2, 9, 3, 1), isNull);
    expect(progress.finish(1, 8, 3, 1), isNull);
    expect(progress.finish(1, 100, 3, 1), isNull);
    expect(progress.finish(1, 9, -1, 1), isNull);
    expect(progress.finish(1, 9, 4, 1), isNull);
    expect(progress.finish(1, 9, 3, 0), isNull);
    expect(progress.finish(1, 9, 3, 601), isNull);
    expect(progress.toJson(), before);
    expect(progress.finish(1, 9, 1, 1), 10);
  });

  test('losses consume one run and never improve a record', () {
    progress.start(1, 0);
    final before = progress.toJson();
    expect(progress.finish(1, 0, 0, 50), 0);
    expect(progress.finish(1, 0, 3, 50), isNull);
    expect(progress.toJson(), before);
    expect(progress.completed, 0);
  });

  test('stars reward improvements only and fastest clear is independent', () {
    for (final (run, stars, tenths, points) in [
      (1, 1, 310, 10),
      (2, 3, 430, 20),
      (3, 2, 105, 0),
      (4, 3, 185, 0),
      (5, 0, 50, 0),
    ]) {
      expect(progress.start(run, 0), isTrue);
      expect(progress.finish(run, 0, stars, tenths), points);
    }
    final save = progress.toJson();
    expect(save['stars'], [3, ...List.filled(99, 0)]);
    expect(save['best'], [105, ...List.filled(99, 0)]);
    expect(progress.completed, 1);
  });

  test('reopening the view keeps all records but resets the run sequence', () {
    for (var i = 0; i < 100; i++) {
      progress.start(i + 1, i);
      expect(progress.finish(i + 1, i, 2, 140), 20);
    }
    progress.start(101, 99);
    final restored = WildPathProgress.fromJson(
      jsonDecode(jsonEncode(progress)),
    );
    expect(restored.completed, 100);
    expect(restored.level, 99);
    expect(restored.finish(101, 99, 3, 140), isNull);
    expect(restored.start(1, 99), isTrue);
    expect(restored.finish(1, 99, 3, 120), 10);
  });
}
