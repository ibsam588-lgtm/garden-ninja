import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'level_catalog.dart';
import 'progress.dart';

const _gold = Color(0xffffd271);
const _cream = Color(0xfffff5d9);
const _mint = Color(0xffa4f0c4);
const _ink = Color(0xff062925);
const _shadow = Shadow(
  blurRadius: 7,
  offset: Offset(0, 2),
  color: Colors.black,
);
const _scenes = [8, 5, 0, 9, 3, 7, 1, 4, 6, 11];
const _chapterSize = 10;

class LevelBrowser extends StatefulWidget {
  const LevelBrowser({
    required this.progress,
    this.paused = false,
    required this.onChoose,
    required this.onDemo,
    super.key,
  });

  final WildPathProgress progress;
  final bool paused;
  final ValueChanged<int> onChoose, onDemo;

  @override
  State<LevelBrowser> createState() => _LevelBrowserState();
}

class _LevelBrowserState extends State<LevelBrowser> {
  late int _selected = widget.progress.level;
  int get _chapter => _selected ~/ _chapterSize;
  late final PageController _pages = PageController(initialPage: _chapter);
  final _selections = <int, int>{};

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  int _firstLevel(int chapter) {
    final start = chapter * _chapterSize;
    for (var i = start; i < start + _chapterSize; i++) {
      if (widget.progress.starsAt(i) == 0) return i;
    }
    return start;
  }

  void _changeChapter(int chapter) {
    if (chapter == _chapter) return;
    _selections[_chapter] = _selected;
    setState(() => _selected = _selections[chapter] ?? _firstLevel(chapter));
  }

  void _go(int chapter) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _pages.jumpToPage(chapter);
    } else {
      _pages.animateToPage(
        chapter,
        curve: Curves.easeOutCubic,
        duration: const Duration(milliseconds: 290),
      );
    }
  }

  Future<void> _browseChapters() async {
    final chapter = await showModalBottomSheet<int>(
      context: context,
      backgroundColor: _ink,
      useSafeArea: true,
      isScrollControlled: true,
      builder: (context) => SafeArea(
        top: false,
        child: FractionallySizedBox(
          heightFactor: .9,
          child: Column(
            children: [
              Row(
                children: [
                  const SizedBox(width: 18),
                  const Expanded(
                    child: Text(
                      'Chapters',
                      style: TextStyle(
                        color: _cream,
                        fontSize: 23,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close chapters',
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(Icons.close_rounded, color: _cream),
                  ),
                ],
              ),
              Expanded(
                child: GridView.builder(
                  padding: const EdgeInsets.fromLTRB(14, 6, 14, 16),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: MediaQuery.sizeOf(context).width < 310
                        ? 1
                        : 2,
                    mainAxisExtent:
                        ((MediaQuery.sizeOf(context).height * .9 - 152) / 5)
                            .clamp(76, 104),
                    crossAxisSpacing: 10,
                    mainAxisSpacing: 10,
                  ),
                  itemCount: _scenes.length,
                  itemBuilder: (context, i) {
                    final first = i * _chapterSize;
                    final name = pathLevel(first).chapterName;
                    var stars = 0;
                    for (var k = first; k < first + _chapterSize; k++) {
                      stars += widget.progress.starsAt(k);
                    }
                    return Semantics(
                      selected: i == _chapter,
                      button: true,
                      label: 'Chapter ${i + 1}, $name, $stars of 30 stars',
                      excludeSemantics: true,
                      onTap: () => Navigator.pop(context, i),
                      child: Material(
                        color: _ink,
                        borderRadius: BorderRadius.circular(16),
                        clipBehavior: Clip.antiAlias,
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            _Landscape(i),
                            const DecoratedBox(
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                  colors: [
                                    Color(0x14011715),
                                    Color(0xf0011715),
                                  ],
                                ),
                              ),
                            ),
                            Positioned(
                              top: 6,
                              right: 7,
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  color: const Color(0xcc062925),
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 5,
                                    vertical: 1,
                                  ),
                                  child: Row(
                                    children: [
                                      const Icon(
                                        Icons.star_rounded,
                                        color: _gold,
                                        size: 14,
                                      ),
                                      Text(
                                        '$stars/30',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          color: _cream,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            Container(
                              alignment: Alignment.bottomLeft,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 10,
                              ),
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                  color: i == _chapter ? _gold : Colors.white24,
                                  width: i == _chapter ? 2 : 1,
                                ),
                              ),
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Levels ${first + 1}–${first + _chapterSize}',
                                      style: const TextStyle(
                                        color: _gold,
                                        fontWeight: FontWeight.w800,
                                        shadows: [_shadow],
                                        fontSize: 12,
                                      ),
                                    ),
                                    Text(
                                      name,
                                      style: const TextStyle(
                                        color: _cream,
                                        fontSize: 19,
                                        fontWeight: FontWeight.w900,
                                        shadows: [_shadow],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            Material(
                              color: Colors.transparent,
                              child: InkWell(
                                key: ValueKey('chapter-${i + 1}'),
                                onTap: () => Navigator.pop(context, i),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
    if (mounted && chapter != null) _pages.jumpToPage(chapter);
  }

  @override
  Widget build(BuildContext context) {
    final level = pathLevel(_selected);
    return ColoredBox(
      color: _ink,
      child: LayoutBuilder(
        builder: (context, box) {
          final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
          final height = math.max(
            box.maxHeight,
            336 + 62 * (scale.clamp(1.0, 2.0) - 1),
          );
          final compact = height < 435;
          return SingleChildScrollView(
            child: SizedBox(
              height: height,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  PageView.builder(
                    key: const ValueKey('chapter-map'),
                    controller: _pages,
                    itemCount: _scenes.length,
                    onPageChanged: _changeChapter,
                    itemBuilder: (context, chapter) => Stack(
                      fit: StackFit.expand,
                      children: [
                        _Landscape(chapter),
                        const DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topCenter,
                              end: Alignment.bottomCenter,
                              colors: [
                                Color(0xd802201d),
                                Color(0x30021b17),
                                Color(0x43021b17),
                                _ink,
                              ],
                              stops: [0, .21, .58, .89],
                            ),
                          ),
                        ),
                        Padding(
                          padding: EdgeInsets.fromLTRB(
                            6,
                            compact ? 56 : 78,
                            6,
                            compact ? 128 : 159,
                          ),
                          child: Center(
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(
                                maxWidth: 620,
                                maxHeight: 640,
                              ),
                              child: _ChapterTrail(
                                chapter: chapter,
                                selected: _selected,
                                progress: widget.progress,
                                onTap: (i) => setState(() => _selected = i),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Align(
                    alignment: Alignment.topCenter,
                    child: SizedBox(
                      height: compact ? 56 : 76,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          IconButton(
                            tooltip: 'Previous chapter',
                            onPressed: _chapter > 0
                                ? () => _go(_chapter - 1)
                                : null,
                            icon: const Icon(
                              Icons.chevron_left_rounded,
                              size: 34,
                              shadows: [_shadow],
                            ),
                            color: _cream,
                            disabledColor: Colors.white30,
                          ),
                          Flexible(
                            child: TextButton(
                              key: const ValueKey('choose-chapter'),
                              style: TextButton.styleFrom(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                ),
                                foregroundColor: _cream,
                                minimumSize: Size(205, compact ? 52 : 64),
                              ),
                              onPressed: _browseChapters,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        const Icon(
                                          Icons.map_rounded,
                                          color: _gold,
                                          size: 15,
                                        ),
                                        const SizedBox(width: 6),
                                        Text(
                                          'CHAPTER ${_chapter + 1} / ${_scenes.length}',
                                          style: const TextStyle(
                                            color: _gold,
                                            letterSpacing: 1.4,
                                            fontWeight: FontWeight.w900,
                                            shadows: [_shadow],
                                            fontSize: 12,
                                          ),
                                        ),
                                        const Icon(
                                          Icons.arrow_drop_down_rounded,
                                          color: _gold,
                                          size: 20,
                                        ),
                                      ],
                                    ),
                                    Text(
                                      level.chapterName,
                                      style: TextStyle(
                                        color: _cream,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: -.5,
                                        fontSize: compact ? 24 : 29,
                                        shadows: const [_shadow],
                                        height: 1.04,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                          IconButton(
                            tooltip: 'Next chapter',
                            onPressed: _chapter < _scenes.length - 1
                                ? () => _go(_chapter + 1)
                                : null,
                            icon: const Icon(
                              Icons.chevron_right_rounded,
                              size: 34,
                              shadows: [_shadow],
                            ),
                            color: _cream,
                            disabledColor: Colors.white30,
                          ),
                        ],
                      ),
                    ),
                  ),
                  Align(
                    alignment: Alignment.bottomCenter,
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 610),
                      child: _MissionPanel(
                        index: _selected,
                        best: widget.progress.bestTenthsAt(_selected),
                        resume:
                            widget.paused && _selected == widget.progress.level,
                        compact: compact,
                        onChoose: () => widget.onChoose(_selected),
                        onDemo: () => widget.onDemo(_selected),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

/// A chapter uses one quadrant of the game's 2-by-2 scenery atlas.
class _Landscape extends StatelessWidget {
  const _Landscape(this.chapter);
  final int chapter;

  @override
  Widget build(BuildContext context) {
    final i = _scenes[chapter];
    return ClipRect(
      child: FittedBox(
        fit: BoxFit.cover,
        alignment: Alignment.topCenter,
        child: ClipRect(
          child: Align(
            alignment: Alignment(i.isEven ? -1 : 1, i % 4 < 2 ? -1 : 1),
            widthFactor: .5,
            heightFactor: .5,
            child: Image.asset(
              'assets/wild_path/art/land${i ~/ 4}.webp',
              width: 640,
              height: 960,
              fit: BoxFit.fill,
              excludeFromSemantics: true,
            ),
          ),
        ),
      ),
    );
  }
}

class _ChapterTrail extends StatelessWidget {
  const _ChapterTrail({
    required this.chapter,
    required this.selected,
    required this.progress,
    required this.onTap,
  });
  final int chapter, selected;
  final WildPathProgress progress;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) {
      // The trail folds to two rows when a banner leaves little vertical space.
      final rows = box.maxHeight < 215
          ? 2
          : box.maxHeight < 326
          ? 3
          : 4;
      final layout = switch (rows) {
        2 => [5, 5],
        3 => [3, 4, 3],
        _ => [3, 2, 2, 3],
      };
      final rowHeight = box.maxHeight / rows;
      final diameter = math
          .min(
            62.0,
            math.min(rowHeight - 27, box.maxWidth / (rows == 2 ? 5.7 : 5.1)),
          )
          .clamp(40.0, 62.0);
      final points = <Offset>[];
      for (var row = 0; row < rows; row++) {
        final count = layout[row];
        for (var j = 0; j < count; j++) {
          final column = row.isEven ? j : count - 1 - j;
          final edge = rows == 2
              ? .1
              : rows == 3
              ? (count == 3 ? .18 : .115)
              : count == 2
              ? .224
              : .15;
          final dx = edge + column / (count - 1) * (1 - 2 * edge);
          final dy =
              rowHeight * (row + .5) +
              ((j + row).isEven ? 1 : -1) * rowHeight * .055;
          points.add(Offset(dx * box.maxWidth, dy - 5));
        }
      }
      final first = chapter * _chapterSize;
      return Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned.fill(child: CustomPaint(painter: _PathPaint(points))),
          for (var i = 0; i < _chapterSize; i++)
            Positioned(
              left: points[i].dx - diameter / 2 - 4,
              top: points[i].dy - diameter / 2 - 5,
              width: diameter + 8,
              height: diameter + 22,
              child: _Stage(
                index: first + i,
                selected: first + i == selected,
                stars: progress.starsAt(first + i),
                diameter: diameter,
                onTap: () => onTap(first + i),
              ),
            ),
        ],
      );
    },
  );
}

class _PathPaint extends CustomPainter {
  const _PathPaint(this.points);
  final List<Offset> points;

  @override
  void paint(Canvas canvas, Size size) {
    final trail = Path()..moveTo(points.first.dx, points.first.dy);
    for (var i = 1; i < points.length; i++) {
      final a = points[i - 1], b = points[i], mid = (a + b) * .5;
      if ((a.dy - b.dy).abs() > (a.dx - b.dx).abs()) {
        final bend = a.dx < size.width / 2 ? -1 : 1;
        trail.quadraticBezierTo(
          mid.dx + bend * size.width * .18,
          mid.dy,
          b.dx,
          b.dy,
        );
      } else {
        trail.quadraticBezierTo(mid.dx, mid.dy - 11, b.dx, b.dy);
      }
    }
    canvas.drawPath(
      trail,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 5
        ..color = const Color(0x70042723),
    );
    final paint = Paint()..color = const Color(0xffffdf98);
    for (final curve in trail.computeMetrics()) {
      for (double s = 0; s < curve.length; s += 9) {
        canvas.drawCircle(curve.getTangentForOffset(s)!.position, 1.8, paint);
      }
    }
  }

  @override
  bool shouldRepaint(_PathPaint oldDelegate) => false;
}

class _Stage extends StatelessWidget {
  const _Stage({
    required this.index,
    required this.selected,
    required this.stars,
    required this.diameter,
    required this.onTap,
  });
  final int index, stars;
  final bool selected;
  final double diameter;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final complete = stars > 0;
    final color = selected
        ? _gold
        : complete
        ? _mint
        : const Color(0xffe8dfbb);
    return Semantics(
      label: 'Level ${index + 1}, ${pathLevel(index).name}, $stars of 3 stars',
      selected: selected,
      button: true,
      onTap: onTap,
      excludeSemantics: true,
      child: GestureDetector(
        key: ValueKey('level-${index + 1}'),
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Stack(
          alignment: Alignment.topCenter,
          clipBehavior: Clip.none,
          children: [
            Positioned(
              top: 5,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 175),
                width: diameter,
                height: diameter,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: selected
                        ? const [Color(0xffffec99), Color(0xffffa530)]
                        : complete
                        ? const [Color(0xff219979), Color(0xff0c5048)]
                        : const [Color(0xff23574c), Color(0xff052422)],
                  ),
                  border: Border.all(width: selected ? 3 : 2, color: color),
                  boxShadow: [
                    const BoxShadow(
                      offset: Offset(0, 4),
                      blurRadius: 0,
                      color: Color(0xc8021915),
                    ),
                    if (selected)
                      const BoxShadow(
                        blurRadius: 15,
                        spreadRadius: 4,
                        color: Color(0xcbffae29),
                      )
                    else
                      const BoxShadow(blurRadius: 6, color: Colors.black45),
                  ],
                ),
                alignment: Alignment.center,
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    '${index + 1}',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      color: selected ? _ink : _cream,
                      fontSize: diameter * (index == 99 ? .4 : .51),
                      height: 1,
                    ),
                  ),
                ),
              ),
            ),
            if (diameter >= 44)
              Positioned(
                top: 0,
                right: -2,
                width: diameter * .42,
                height: diameter * .42,
                child: DecoratedBox(
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(color: Colors.black54, blurRadius: 4),
                    ],
                  ),
                  child: _MissionArt(pathLevel(index).kind),
                ),
              ),
            Positioned(
              top: diameter - 3,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: const Color(0xff082b27),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 1.5,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      for (int i = 0; i < 3; i++)
                        Icon(
                          i < stars
                              ? Icons.star_rounded
                              : Icons.star_outline_rounded,
                          color: i < stars ? _gold : Colors.white60,
                          size: diameter < 49 ? 12 : 15,
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MissionPanel extends StatelessWidget {
  const _MissionPanel({
    required this.index,
    required this.resume,
    required this.best,
    required this.compact,
    required this.onDemo,
    required this.onChoose,
  });
  final int index, best;
  final bool resume;
  final bool compact;
  final VoidCallback onChoose, onDemo;

  @override
  Widget build(BuildContext context) {
    final level = pathLevel(index);
    final imageSize = compact ? 55.0 : 73.0;
    return Padding(
      padding: EdgeInsets.fromLTRB(16, 0, 16, compact ? 6 : 12),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            height: imageSize,
            child: Row(
              children: [
                AnimatedSwitcher(
                  duration: const Duration(milliseconds: 190),
                  child: SizedBox.square(
                    key: ValueKey(index),
                    dimension: imageSize,
                    child: _MissionArt(level.kind),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FittedBox(
                    alignment: Alignment.centerLeft,
                    fit: BoxFit.scaleDown,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.timer_outlined,
                              size: 15,
                              color: _gold,
                            ),
                            Text(
                              ' ${level.seconds}s',
                              style: const TextStyle(
                                fontSize: 13,
                                color: _gold,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            if (best > 0)
                              Text(
                                '   •   Best ${(best / 10).toStringAsFixed(1)}s',
                                style: const TextStyle(
                                  fontSize: 13,
                                  color: _mint,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                          ],
                        ),
                        Text(
                          level.name,
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w900,
                            height: 1.15,
                            color: _cream,
                          ),
                        ),
                        Text(
                          level.task,
                          style: const TextStyle(
                            color: Color(0xffc4e4d9),
                            fontSize: 15,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: compact ? 7 : 12),
          SizedBox(
            height: compact ? 48 : 54,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  flex: 2,
                  child: OutlinedButton(
                    key: const ValueKey('level-demo'),
                    onPressed: onDemo,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _cream,
                      side: const BorderSide(color: Color(0x779ce6cc)),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                    ),
                    child: const FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        children: [
                          Icon(Icons.ondemand_video_rounded, size: 22),
                          SizedBox(width: 7),
                          Text(
                            'Demo',
                            style: TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 17,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 3,
                  child: FilledButton(
                    key: const ValueKey('level-play'),
                    onPressed: onChoose,
                    style: FilledButton.styleFrom(
                      backgroundColor: _gold,
                      foregroundColor: _ink,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                    ),
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        children: [
                          const Icon(Icons.play_arrow_rounded, size: 28),
                          const SizedBox(width: 3),
                          Text(
                            resume
                                ? 'Resume ${index + 1}'
                                : 'Play ${index + 1}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 20,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _MissionArt extends StatelessWidget {
  const _MissionArt(this.kind);
  final int kind;

  @override
  Widget build(BuildContext context) {
    final (name, cols, rows, slot) = switch (kind) {
      1 => ('cast', 2, 1, 1),
      2 => ('flora', 3, 2, 5),
      4 => ('jaw', 1, 1, 0),
      6 => ('lily', 2, 2, 1),
      7 => ('flora', 3, 2, 4),
      8 => ('cast', 2, 1, 0),
      9 => ('dragon', 1, 1, 0),
      5 => ('lily', 2, 2, 3),
      _ => ('hero', 3, 1, kind == 3 ? 2 : 0),
    };
    final hero = name == 'hero';
    return FittedBox(
      child: ClipRect(
        child: Align(
          alignment: Alignment(
            cols == 1 ? 0 : (slot % cols) / (cols - 1) * 2 - 1,
            hero && slot == 2
                ? 1
                : rows == 1
                ? 0
                : (slot ~/ cols) * 2.0 - 1,
          ),
          widthFactor: hero ? (slot == 0 ? .265 : .295) : 1 / cols,
          heightFactor: hero && slot == 2 ? .671 : 1 / rows,
          child: Image.asset(
            'assets/wild_path/art/$name.webp',
            width: cols * 74.0,
            height: rows * 74.0,
            excludeFromSemantics: true,
            fit: BoxFit.fill,
          ),
        ),
      ),
    );
  }
}
