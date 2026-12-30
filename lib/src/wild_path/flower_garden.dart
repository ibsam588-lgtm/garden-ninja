import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'progress.dart';

/// One lily per level. A row corresponds to a chapter on the map.
class FlowerGarden extends StatelessWidget {
  const FlowerGarden({
    required this.progress,
    required this.onPlay,
    this.paused = false,
    super.key,
  });

  final WildPathProgress progress;
  final bool paused;
  final ValueChanged<int> onPlay;

  @override
  Widget build(BuildContext context) {
    final flowers = progress.completed;
    final stars = progress.totalStars;
    final next = progress.nextChallenge;
    final label = paused && next == progress.level
        ? 'Resume'
        : flowers < 100
        ? 'Grow a flower'
        : stars < 300
        ? 'Earn more stars'
        : 'Play again';
    return LayoutBuilder(
      builder: (context, constraints) {
        final height = math.max(constraints.maxHeight, 435.0);
        final side = math.min(constraints.maxWidth, height * .62);
        return SingleChildScrollView(
          child: SizedBox(
            height: height,
            child: Stack(
              fit: StackFit.expand,
              children: [
                FittedBox(
                  fit: BoxFit.cover,
                  alignment: Alignment.topCenter,
                  child: ClipRect(
                    child: Align(
                      widthFactor: .5,
                      heightFactor: .5,
                      alignment: Alignment.topRight,
                      child: Image.asset(
                        'assets/wild_path/art/land0.webp',
                        excludeFromSemantics: true,
                      ),
                    ),
                  ),
                ),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      stops: [0, .23, .40, .72, 1],
                      colors: [
                        Color(0xb4052121),
                        Color(0x00052121),
                        Color(0xae044749),
                        Color(0xdc043636),
                        Color(0xff042421),
                      ],
                    ),
                  ),
                ),
                Column(
                  children: [
                    const SizedBox(height: 14),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Container(
                        margin: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          color: const Color(0xeb062925),
                          borderRadius: BorderRadius.circular(40),
                          border: Border.all(color: const Color(0xaaffdb82)),
                        ),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 15,
                          vertical: 8,
                        ),
                        child: DefaultTextStyle.merge(
                          style: const TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                            color: Color(0xfffff6da),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.local_florist_rounded,
                                color: Color(0xffffa3b4),
                              ),
                              const SizedBox(width: 7),
                              Text('$flowers/100 flowers'),
                              const SizedBox(width: 18),
                              const Icon(
                                Icons.star_rounded,
                                color: Color(0xffffd271),
                              ),
                              const SizedBox(width: 4),
                              Text('$stars/300'),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const Spacer(flex: 3),
                    SizedBox(
                      width: side,
                      height: side * .87,
                      child: _Pond(
                        stars: List.generate(
                          WildPathProgress.levelCount,
                          progress.starsAt,
                        ),
                      ),
                    ),
                    const Spacer(),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          flowers == 100
                              ? stars == 300
                                    ? 'Every flower has three stars!'
                                    : 'Keep all three hearts to grow a golden bloom.'
                              : 'Each level grows a flower. Three stars turn it gold.',
                          style: const TextStyle(
                            color: Color(0xffd7eee1),
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 410),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        child: SizedBox(
                          width: double.infinity,
                          height: 53,
                          child: FilledButton(
                            key: const ValueKey('garden-play'),
                            onPressed: () => onPlay(next),
                            style: FilledButton.styleFrom(
                              foregroundColor: const Color(0xff392009),
                              backgroundColor: const Color(0xffffce64),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(17),
                              ),
                            ),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                '$label   ·   Level ${next + 1}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w900,
                                  fontSize: 18,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _Pond extends StatefulWidget {
  const _Pond({required this.stars});
  final List<int> stars;

  @override
  State<_Pond> createState() => _PondState();
}

class _PondState extends State<_Pond> {
  ImageStream? _stream;
  ImageInfo? _sprite;
  late final _listener = ImageStreamListener((image, _) {
    _sprite?.dispose();
    setState(() => _sprite = image);
  });

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final stream = const AssetImage(
      'assets/wild_path/art/lily.webp',
    ).resolve(createLocalImageConfiguration(context));
    if (stream.key == _stream?.key) return;
    _stream?.removeListener(_listener);
    _stream = stream..addListener(_listener);
  }

  @override
  void dispose() {
    _stream?.removeListener(_listener);
    _sprite?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => _sprite == null
      ? const SizedBox.shrink()
      : RepaintBoundary(
          child: CustomPaint(
            painter: _LilyPainter(_sprite!.image, widget.stars),
          ),
        );
}

class _LilyPainter extends CustomPainter {
  const _LilyPainter(this.sheet, this.stars);
  final ui.Image sheet;
  final List<int> stars;

  @override
  void paint(Canvas canvas, Size size) {
    final cell = size.width / 10.6;
    final half = sheet.width / 2;
    final brush = Paint()..filterQuality = FilterQuality.medium;
    final ripple = Paint()
      ..style = PaintingStyle.stroke
      ..color = const Color(0x446ae8e2);
    final shadow = Paint()..color = const Color(0x7703201c);
    // The atlas contains a pad, pink lotus, golden lotus and blue lotus.
    const tiles = [0, 1, 3, 2];
    for (var i = 0; i < stars.length; i++) {
      final row = i ~/ 10;
      final perspective = .86 + .015 * row;
      final x =
          size.width / 2 +
          ((i % 10) - 4.5 + (row.isEven ? -.12 : .12)) * cell * perspective;
      final y = (row + .62) * size.height / 10 + math.sin(i * 3.8) * cell * .06;
      final center = Offset(x, y);
      final d = cell * perspective;
      Rect oval(double w, double h) =>
          Rect.fromCenter(center: center, width: w * d, height: h * d);
      void draw(int tile, Rect rect, double opacity) {
        brush.color = Color.fromRGBO(255, 255, 255, opacity);
        canvas.drawImageRect(
          sheet,
          Rect.fromLTWH(
            (tile % 2) * half,
            (tile ~/ 2) * half,
            half,
            half,
          ).deflate(1),
          rect,
          brush,
        );
      }

      final tile = tiles[stars[i]];
      canvas.drawOval(oval(.98, .5), ripple);
      canvas.drawOval(oval(.79, .41), shadow);
      draw(0, oval(.86, .61), tile == 0 ? 0.56 : 1);
      if (tile != 0) {
        canvas.drawOval(oval(1.1, .64), ripple);
        draw(tile, oval(.92, .86).shift(Offset(0, -.19 * d)), 1);
      }
    }
  }

  @override
  bool shouldRepaint(_LilyPainter oldDelegate) =>
      oldDelegate.sheet != sheet || oldDelegate.stars != stars;
}
