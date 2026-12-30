import 'package:flutter/material.dart';

import '../ads/ad_placement_config.dart';
import '../purchases/purchase_controller.dart';
import '../purchases/remove_ads_panel.dart';

const _gold = Color(0xffffd271);
const _ivory = Color(0xfffff5d6);
const _mint = Color(0xff98edba);
const _ink = Color(0xff062925);

/// The host owns the wallet and only supplies the store when it can be shown.
class PathStore extends StatelessWidget {
  const PathStore({
    required this.points,
    required this.energy,
    required this.shield,
    required this.onEquip,
    required this.purchases,
    super.key,
  });

  final int points, energy;
  final bool shield;
  final VoidCallback onEquip;
  final PurchaseController? purchases;

  @override
  Widget build(BuildContext context) {
    final store = purchases;
    final gear = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _shieldCard(context),
        const SizedBox(height: 12),
        const _Hint(
          icon: Icons.star_rounded,
          color: _gold,
          text: 'Earn 10 points for each new star, including on replays.',
        ),
        if (store != null)
          _Hint(
            icon: Icons.ondemand_video_rounded,
            color: _mint,
            text:
                'After a win, an optional video may offer '
                '${RewardedAdPlacement.levelComplete.pointReward} points and '
                '${RewardedAdPlacement.levelComplete.energyReward} energy.',
          ),
      ],
    );
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      child: Center(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final wide =
                store != null &&
                constraints.maxWidth >= 680 &&
                MediaQuery.textScalerOf(context).scale(16) <= 22;
            return ConstrainedBox(
              constraints: BoxConstraints(maxWidth: wide ? 900 : 490),
              child: wide
                  ? Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: gear),
                        const SizedBox(width: 14),
                        Expanded(child: RemoveAdsPanel(purchases: store)),
                      ],
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        gear,
                        if (store != null) ...[
                          const SizedBox(height: 12),
                          RemoveAdsPanel(purchases: store),
                        ],
                      ],
                    ),
            );
          },
        ),
      ),
    );
  }

  Widget _shieldCard(BuildContext context) {
    final useEnergy = energy > 0;
    final ready = useEnergy || points >= 100;
    final price = useEnergy ? '1 energy' : '100 points';
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: const Color(0xff103d34),
        border: Border.all(color: const Color(0xff9caa6b)),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Stack(
            alignment: Alignment.center,
            children: [
              const Positioned.fill(child: _Grove()),
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 12, 6, 8),
                child: Row(
                  children: [
                    Expanded(
                      flex: 5,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Leaf Shield',
                            style: TextStyle(
                              fontSize: 26,
                              fontWeight: FontWeight.w900,
                              color: _ivory,
                              height: 1.1,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            shield
                                ? 'Your next hit is covered.'
                                : 'Take one hit without losing a heart.',
                            style: const TextStyle(color: _ivory, height: 1.35),
                          ),
                        ],
                      ),
                    ),
                    Flexible(
                      flex: 4,
                      child: Center(
                        child: TweenAnimationBuilder<double>(
                          tween: Tween(begin: .82, end: 1),
                          duration: const Duration(milliseconds: 360),
                          curve: Curves.easeOutBack,
                          builder: (_, scale, child) =>
                              Transform.scale(scale: scale, child: child),
                          child: const CustomPaint(
                            size: Size.square(144),
                            painter: _LeafCrest(),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (!shield && !ready) ...[
                  Text(
                    '$points / 100 points',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      color: _ivory,
                    ),
                  ),
                  const SizedBox(height: 6),
                  LinearProgressIndicator(
                    value: points / 100,
                    color: _gold,
                    backgroundColor: _ink,
                    borderRadius: BorderRadius.circular(6),
                    minHeight: 7,
                  ),
                  const SizedBox(height: 12),
                ],
                FilledButton.icon(
                  key: const ValueKey('store-equip-shield'),
                  onPressed: ready && !shield ? onEquip : null,
                  style: FilledButton.styleFrom(
                    backgroundColor: _gold,
                    foregroundColor: _ink,
                    disabledBackgroundColor: _ink,
                    disabledForegroundColor: shield
                        ? _mint
                        : const Color(0xffbfd2bd),
                    minimumSize: const Size(0, 50),
                    padding: const EdgeInsets.symmetric(
                      vertical: 12,
                      horizontal: 14,
                    ),
                    textStyle: Theme.of(context).textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                      fontSize: 16,
                    ),
                  ),
                  icon: Icon(
                    shield
                        ? Icons.check_circle_rounded
                        : !ready
                        ? Icons.lock_outline_rounded
                        : useEnergy
                        ? Icons.bolt_rounded
                        : Icons.toll_rounded,
                  ),
                  label: Text(shield ? 'Shield equipped' : 'Equip for $price'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Hint extends StatelessWidget {
  const _Hint({required this.icon, required this.color, required this.text});
  final IconData icon;
  final Color color;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 21, color: color),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(color: Color(0xffd2e7d4), height: 1.35),
          ),
        ),
      ],
    ),
  );
}

// The waterfall is in the top left of the campaign's 2×2 scenery atlas.
class _Grove extends StatelessWidget {
  const _Grove();

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      ClipRect(
        child: FractionallySizedBox(
          widthFactor: 2.05,
          heightFactor: 2.05,
          alignment: Alignment.topLeft,
          child: Image.asset(
            'assets/wild_path/art/land0.webp',
            fit: BoxFit.cover,
            alignment: Alignment.topLeft,
            excludeFromSemantics: true,
          ),
        ),
      ),
      const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xff062925), Color(0xdf062925), Color(0x40062925)],
            stops: [0, .45, 1],
          ),
        ),
      ),
    ],
  );
}

/// Gold filigree around a faceted jade leaf. All geometry is in a 100-unit box.
class _LeafCrest extends CustomPainter {
  const _LeafCrest();

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.shortestSide / 100;
    canvas.translate(size.width / 2, size.height / 2);
    canvas.scale(scale);
    canvas.rotate(.12);
    final paint = Paint();
    final crest = Path()
      ..moveTo(0, -39)
      ..quadraticBezierTo(12, -30, 32, -27)
      ..quadraticBezierTo(35, 18, 0, 40)
      ..quadraticBezierTo(-35, 18, -32, -27)
      ..quadraticBezierTo(-12, -30, 0, -39)
      ..close();
    canvas.drawShadow(crest, const Color(0xdd001c17), 8, false);
    for (final (factor, colors) in [
      (1.0, const [Color(0xfffff2ae), Color(0xffffba44), Color(0xffa34e16)]),
      (.92, const [Color(0xff173e32), Color(0xff06241d)]),
      (.84, const [Color(0xffb8ef88), Color(0xff159c61), Color(0xff005147)]),
    ]) {
      canvas.save();
      canvas.scale(factor);
      paint.shader = LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: colors,
      ).createShader(crest.getBounds());
      canvas.drawPath(crest, paint);
      canvas.restore();
    }
    paint.shader = null;
    final leaf = Path()
      ..moveTo(-10, 13)
      ..cubicTo(-28, -14, 4, -10, 14, -20)
      ..cubicTo(21, 10, 4, 18, -8, 14)
      ..quadraticBezierTo(-4, 2, 8, -9)
      ..quadraticBezierTo(-5, -2, -10, 13);
    canvas.drawPath(leaf, paint..color = _ivory);
    for (final (x, y, w) in [(30, -25, 10), (-34, -7, 6), (19, 26, 5)]) {
      canvas.save();
      canvas.translate(x.toDouble(), y.toDouble());
      canvas.scale(w.toDouble());
      final shine = Path()
        ..moveTo(0, -1)
        ..quadraticBezierTo(.08, -.1, .8, 0)
        ..quadraticBezierTo(.08, .1, 0, 1)
        ..quadraticBezierTo(-.08, .1, -.8, 0)
        ..quadraticBezierTo(-.08, -.1, 0, -1);
      canvas.drawPath(shine, paint..color = _ivory);
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_LeafCrest oldDelegate) => false;
}
