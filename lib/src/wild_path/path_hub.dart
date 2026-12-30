import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../ads/ad_service.dart';
import '../purchases/purchase_controller.dart';
import 'flower_garden.dart';
import 'level_browser.dart';
import 'level_catalog.dart';
import 'path_store.dart';
import 'progress.dart';

const _ink = Color(0xff062925);
const _gold = Color(0xffffd271);
const _cream = Color(0xfffff6da);
const _mint = Color(0xff9beabe);

enum HubTab {
  home('Home', Icons.home_rounded),
  levels('Levels', Icons.map_rounded),
  garden('Garden', Icons.local_florist_rounded),
  store('Store', Icons.storefront_rounded);

  const HubTab(this.label, this.icon);
  final String label;
  final IconData icon;
}

enum PathLaunch { play, demo, tour, resume }

class PathHub extends StatelessWidget {
  const PathHub({
    required this.tab,
    required this.progress,
    required this.resume,
    required this.points,
    required this.energy,
    required this.purchases,
    required this.shield,
    required this.music,
    required this.suspended,
    required this.onPurchase,
    required this.onMusic,
    required this.onSettings,
    required this.onEquip,
    required this.onTab,
    required this.onLaunch,
    super.key,
  });
  final HubTab tab;
  final WildPathProgress progress;
  final int points, energy;
  final bool shield, music, resume, suspended;
  final PurchaseController? purchases;
  final VoidCallback? onPurchase;
  final VoidCallback onMusic, onSettings, onEquip;
  final ValueChanged<HubTab> onTab;
  final void Function(PathLaunch action, int level) onLaunch;

  @override
  Widget build(BuildContext context) {
    final home = tab == HubTab.home;
    final current = ModalRoute.isCurrentOf(context) ?? true;
    final showBanner =
        (home || tab == HubTab.levels) &&
        current &&
        !suspended &&
        AdService.hasBannerAds;
    final settings = _CircleTool(
      key: const ValueKey('path-settings'),
      label: 'Settings',
      icon: Icons.settings_rounded,
      onTap: onSettings,
    );
    final header = Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      child: Row(
        children: [
          if (home)
            settings
          else ...[
            _CircleTool(
              label: 'Back to home',
              icon: Icons.arrow_back_rounded,
              onTap: () => onTab(HubTab.home),
            ),
            const SizedBox(width: 8),
            Flexible(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(
                  tab.label,
                  style: const TextStyle(
                    fontWeight: FontWeight.w900,
                    color: _cream,
                    fontSize: 23,
                  ),
                ),
              ),
            ),
          ],
          if (home && onPurchase != null) ...[
            const SizedBox(width: 4),
            Flexible(
              flex: 4,
              child: TextButton(
                key: const ValueKey('open-purchases'),
                style: TextButton.styleFrom(
                  foregroundColor: _gold,
                  backgroundColor: const Color(0xd404211f),
                  side: const BorderSide(color: Color(0x66ffda8e)),
                  padding: const EdgeInsets.symmetric(horizontal: 9),
                ),
                onPressed: onPurchase,
                child: const FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    'Remove Ads',
                    maxLines: 1,
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
            ),
          ],
          if (home && onPurchase == null) const Spacer(flex: 4),
          const SizedBox(width: 6),
          Expanded(
            flex: home ? 5 : 2,
            child: Align(
              alignment: Alignment.centerRight,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  children: [
                    _Balance(
                      value: points,
                      unit: 'points',
                      icon: Icons.toll_rounded,
                      color: _gold,
                    ),
                    const SizedBox(width: 7),
                    _Balance(
                      value: energy,
                      unit: 'energy',
                      icon: Icons.bolt_rounded,
                      color: _mint,
                    ),
                    if (shield)
                      const Padding(
                        padding: EdgeInsets.only(left: 5),
                        child: Icon(
                          Icons.shield_rounded,
                          size: 21,
                          color: _mint,
                          semanticLabel: 'Leaf shield equipped',
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(width: 5),
          if (home)
            _CircleTool(
              label: music ? 'Mute music' : 'Play music',
              icon: music ? Icons.music_note_rounded : Icons.music_off_rounded,
              onTap: onMusic,
            )
          else
            settings,
        ],
      ),
    );
    final body = switch (tab) {
      HubTab.home => _Home(
        progress: progress,
        resume: resume,
        onLaunch: onLaunch,
        onGarden: () => onTab(HubTab.garden),
      ),
      HubTab.levels => LevelBrowser(
        progress: progress,
        paused: resume,
        onChoose: (i) => onLaunch(PathLaunch.play, i),
        onDemo: (i) => onLaunch(PathLaunch.demo, i),
      ),
      HubTab.store => PathStore(
        points: points,
        energy: energy,
        shield: shield,
        onEquip: onEquip,
        purchases: purchases,
      ),
      HubTab.garden => FlowerGarden(
        progress: progress,
        paused: resume,
        onPlay: (i) => onLaunch(PathLaunch.play, i),
      ),
    };
    return ColoredBox(
      color: _ink,
      child: Column(
        children: [
          Expanded(
            child: home
                ? Stack(
                    fit: StackFit.expand,
                    children: [
                      body,
                      Positioned(top: 0, left: 0, right: 0, child: header),
                    ],
                  )
                : Column(
                    children: [
                      header,
                      Expanded(child: body),
                    ],
                  ),
          ),
          _TrailNavigation(selected: tab, onTab: onTab),
          if (showBanner)
            const GardenNinjaBannerAd(placementName: 'home_bottom_banner'),
        ],
      ),
    );
  }
}

class _Balance extends StatelessWidget {
  const _Balance({
    required this.value,
    required this.unit,
    required this.icon,
    required this.color,
  });
  final int value;
  final String unit;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) => Semantics(
    label: '$value $unit',
    excludeSemantics: true,
    child: Tooltip(
      message: '$value $unit',
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: const Color(0xd404211f),
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: color.withValues(alpha: .42)),
        ),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(6, 4, 11, 4),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, color: color, size: 21),
              const SizedBox(width: 3),
              Text(
                '$value',
                style: const TextStyle(
                  fontSize: 15,
                  color: _cream,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _CircleTool extends StatelessWidget {
  const _CircleTool({
    super.key,
    required this.label,
    required this.icon,
    required this.onTap,
  });
  final String label;
  final IconData icon;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => IconButton(
    tooltip: label,
    icon: Icon(icon, size: 23),
    onPressed: onTap,
    style: IconButton.styleFrom(
      minimumSize: const Size.square(44),
      foregroundColor: _cream,
      backgroundColor: const Color(0xb3072b27),
      side: const BorderSide(color: Color(0x66ffda8e)),
    ),
  );
}

class _TrailNavigation extends StatelessWidget {
  const _TrailNavigation({required this.selected, required this.onTab});
  final HubTab selected;
  final ValueChanged<HubTab> onTab;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(
      border: Border(top: BorderSide(color: Color(0x66ffe5a4))),
      gradient: LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [Color(0xff103c35), Color(0xff051f1d)],
      ),
    ),
    child: Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 650),
        child: Row(
          children: [
            for (final tab in HubTab.values)
              Expanded(
                child: Semantics(
                  selected: selected == tab,
                  button: true,
                  child: Material(
                    color: Colors.transparent,
                    child: InkWell(
                      key: ValueKey('tab-${tab.name}'),
                      onTap: () => onTab(tab),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 190),
                        decoration: BoxDecoration(
                          border: Border(
                            top: BorderSide(
                              color: selected == tab
                                  ? _gold
                                  : Colors.transparent,
                              width: 3,
                            ),
                          ),
                          gradient: selected == tab
                              ? const LinearGradient(
                                  colors: [
                                    Color(0x32ffd271),
                                    Color(0x00ffd271),
                                  ],
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                )
                              : null,
                        ),
                        padding: const EdgeInsets.fromLTRB(4, 8, 4, 9),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              tab.icon,
                              size: 27,
                              color: selected == tab
                                  ? _gold
                                  : const Color(0xffbfdad0),
                            ),
                            const SizedBox(height: 2),
                            FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                tab.label,
                                style: TextStyle(
                                  fontSize: 13,
                                  color: selected == tab
                                      ? _gold
                                      : const Color(0xffd1e5de),
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    ),
  );
}

class _Home extends StatelessWidget {
  const _Home({
    required this.progress,
    required this.resume,
    required this.onLaunch,
    required this.onGarden,
  });
  final WildPathProgress progress;
  final bool resume;
  final void Function(PathLaunch, int) onLaunch;
  final VoidCallback onGarden;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) {
      final wide = box.maxWidth > box.maxHeight * 1.32 && box.maxWidth >= 620;
      final index = resume ? progress.level : progress.nextChallenge;
      final level = pathLevel(index);
      final height = box.maxHeight;
      final compact = height < 555;
      final heroHeight = (height - (compact ? 201 : 249))
          .clamp(188.0, math.max(188.0, box.maxWidth * 1.25))
          .toDouble();
      final play = _LaunchPanel(
        compact: compact,
        level: level,
        index: index,
        progress: progress,
        onGarden: onGarden,
        playLabel: resume
            ? 'Resume'
            : (progress.completed > 0 ? 'Continue' : 'Play'),
        onPlay: () =>
            onLaunch(resume ? PathLaunch.resume : PathLaunch.play, index),
        onDemo: () => onLaunch(PathLaunch.demo, index),
        onTour: () => onLaunch(PathLaunch.tour, index),
      );
      if (wide) {
        return Row(
          children: [
            const Expanded(child: _KeyArt()),
            Expanded(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.only(top: 56),
                  child: play,
                ),
              ),
            ),
          ],
        );
      }
      return SingleChildScrollView(
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: height),
          child: Column(
            children: [
              SizedBox(
                width: double.infinity,
                height: heroHeight,
                child: const _KeyArt(),
              ),
              ConstrainedBox(
                constraints: BoxConstraints(
                  minHeight: math.max(0, height - heroHeight),
                ),
                child: Center(child: play),
              ),
            ],
          ),
        ),
      );
    },
  );
}

class _KeyArt extends StatelessWidget {
  const _KeyArt();
  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) {
      final titleWidth = math.min(box.maxWidth * .60, box.maxHeight * .67);
      return Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/images/icons/app_icon_b.png',
            fit: BoxFit.cover,
            alignment: const Alignment(0, -.45),
            excludeFromSemantics: true,
          ),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                stops: [0, .24, .52, .84, 1],
                colors: [
                  Color(0xe504211d),
                  Color(0x0004211d),
                  Color(0x00062925),
                  Color(0x88062925),
                  _ink,
                ],
              ),
            ),
          ),
          if (!MediaQuery.disableAnimationsOf(context))
            TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: const Duration(seconds: 5),
              builder: (context, t, _) =>
                  IgnorePointer(child: CustomPaint(painter: _SunMotes(t))),
            ),
          Align(
            alignment: Alignment.bottomCenter,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Image.asset(
                  'assets/wild_path/art/mark.webp',
                  width: titleWidth,
                  semanticLabel: 'Garden Ninja',
                ),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final before in [true, false]) ...[
                      if (!before)
                        const Padding(
                          padding: EdgeInsets.symmetric(horizontal: 12),
                          child: Text(
                            'WILD PATH',
                            textScaler: TextScaler.noScaling,
                            style: TextStyle(
                              fontSize: 15,
                              letterSpacing: 4,
                              fontWeight: FontWeight.w900,
                              color: _gold,
                              shadows: [Shadow(blurRadius: 6)],
                            ),
                          ),
                        ),
                      SizedBox(
                        width: titleWidth * .2,
                        height: 2,
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: before
                                  ? const [Color(0x00ffd271), _gold]
                                  : const [_gold, Color(0x00ffd271)],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 4),
              ],
            ),
          ),
        ],
      );
    },
  );
}

class _SunMotes extends CustomPainter {
  const _SunMotes(this.t);
  final double t;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = Color.fromRGBO(255, 236, 136, .8 * math.sin(t * math.pi).abs());
    for (int i = 0; i < 24; i++) {
      final x = (i * .618 + math.sin(5 * t + i) * .06) % 1;
      final y = (i * .377 + .83 - t * (.35 + (i % 3) * .16)) % 1;
      canvas.drawCircle(
        Offset(x * size.width, y * size.height),
        .85 + (i % 3) * .65,
        p,
      );
    }
  }

  @override
  bool shouldRepaint(_SunMotes oldDelegate) => oldDelegate.t != t;
}

class _LaunchPanel extends StatelessWidget {
  const _LaunchPanel({
    required this.compact,
    required this.level,
    required this.index,
    required this.progress,
    required this.onGarden,
    required this.onPlay,
    required this.onDemo,
    required this.onTour,
    required this.playLabel,
  });
  final bool compact;
  final PathLevel level;
  final int index;
  final WildPathProgress progress;
  final VoidCallback onGarden, onPlay, onDemo, onTour;
  final String playLabel;
  @override
  Widget build(BuildContext context) => ConstrainedBox(
    constraints: const BoxConstraints(maxWidth: 470),
    child: Padding(
      padding: EdgeInsets.symmetric(horizontal: compact ? 14 : 23),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(height: compact ? 4 : 12),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              'CHAPTER ${index ~/ 10 + 1}   ·   ${level.chapterName.toUpperCase()}',
              style: const TextStyle(
                color: _mint,
                letterSpacing: 1.7,
                fontWeight: FontWeight.w800,
                fontSize: 12,
              ),
            ),
          ),
          const SizedBox(height: 3),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              level.name,
              style: TextStyle(
                color: _cream,
                fontSize: compact ? 25 : 30,
                fontWeight: FontWeight.w900,
              ),
            ),
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              '${level.task}   ·   ${level.seconds} sec',
              style: const TextStyle(
                color: Color(0xffc2d9cb),
                fontSize: 15,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          SizedBox(height: compact ? 12 : 19),
          SizedBox(
            height: compact ? 54 : 63,
            child: Material(
              elevation: 5,
              borderRadius: BorderRadius.circular(19),
              child: Ink(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(19),
                  border: Border.all(width: 2, color: const Color(0xffffecaa)),
                  gradient: const LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Color(0xffffe78a),
                      Color(0xffffbd41),
                      Color(0xffef8920),
                    ],
                  ),
                  boxShadow: const [
                    BoxShadow(color: Color(0xff954409), offset: Offset(0, 4)),
                  ],
                ),
                child: InkWell(
                  key: const ValueKey('home-play'),
                  onTap: onPlay,
                  borderRadius: BorderRadius.circular(19),
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.play_arrow_rounded,
                              size: 32,
                              color: Color(0xff402303),
                            ),
                            const SizedBox(width: 4),
                            Text(
                              playLabel,
                              style: const TextStyle(
                                fontSize: 24,
                                fontWeight: FontWeight.w900,
                                color: Color(0xff402303),
                              ),
                            ),
                            const SizedBox(width: 12),
                            DecoratedBox(
                              decoration: BoxDecoration(
                                color: const Color(0x26402303),
                                borderRadius: BorderRadius.circular(9),
                              ),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 5,
                                ),
                                child: Text(
                                  'Level ${index + 1}',
                                  style: const TextStyle(
                                    color: Color(0xff442400),
                                    fontSize: 16,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
          SizedBox(height: compact ? 6 : 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              _QuickAction(
                icon: Icons.smart_display_outlined,
                label: 'Demo',
                onTap: onDemo,
              ),
              _QuickAction(
                icon: Icons.movie_filter_outlined,
                label: 'Tour',
                onTap: onTour,
              ),
              _QuickAction(
                icon: Icons.star_rounded,
                label: '${progress.totalStars}/300',
                onTap: onGarden,
              ),
            ],
          ),
          SizedBox(height: compact ? 4 : 8),
        ],
      ),
    ),
  );
}

class _QuickAction extends StatelessWidget {
  const _QuickAction({
    required this.icon,
    required this.label,
    required this.onTap,
  });
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Expanded(
    child: TextButton(
      onPressed: onTap,
      style: TextButton.styleFrom(
        foregroundColor: _cream,
        padding: const EdgeInsets.symmetric(horizontal: 4),
        minimumSize: const Size(44, 48),
      ),
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 21, color: _gold),
            const SizedBox(width: 5),
            Text(
              label,
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
            ),
          ],
        ),
      ),
    ),
  );
}
