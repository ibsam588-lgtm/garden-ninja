import 'package:flutter/material.dart';
import 'purchase_controller.dart';

class RemoveAdsPanel extends StatelessWidget {
  const RemoveAdsPanel({required this.purchases, super.key});
  final PurchaseController purchases;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: purchases,
    builder: (context, _) => Card(
      color: const Color(0xFF103D34),
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        side: const BorderSide(color: Color(0xFF527A64)),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Icon(
                  purchases.ownsRemoveAds
                      ? Icons.verified_rounded
                      : Icons.shield_outlined,
                  color: const Color(0xFF9AE4AE),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    purchases.ownsRemoveAds
                        ? 'Automatic ads removed'
                        : 'Remove Ads',
                    style: const TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFFFFDE8D),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              purchases.ownsRemoveAds
                  ? 'You can still choose to watch rewarded videos.'
                  : 'Turn off banners and automatic ad breaks. Keep optional videos for rewards.',
              style: const TextStyle(color: Color(0xFFF1F3DB), height: 1.35),
            ),
            const SizedBox(height: 12),
            if (!purchases.ownsRemoveAds)
              FilledButton.icon(
                key: const ValueKey('buy-remove-ads'),
                style: FilledButton.styleFrom(
                  minimumSize: const Size(0, 50),
                  backgroundColor: const Color(0xffffd271),
                  foregroundColor: const Color(0xff062925),
                  textStyle: Theme.of(context).textTheme.labelLarge?.copyWith(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                onPressed: purchases.canBuy ? purchases.buy : null,
                icon: purchases.busy || purchases.checking
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.spa_outlined),
                label: Text(
                  purchases.pending
                      ? 'Payment pending'
                      : purchases.product == null
                      ? purchases.checking
                            ? 'Connecting to store…'
                            : 'Store unavailable'
                      : 'Remove Ads · ${purchases.product!.price}',
                ),
              ),
            if (purchases.ownsRemoveAds)
              const Text(
                'Banners and automatic ad breaks are removed.',
                key: ValueKey('remove-ads-owned'),
                style: TextStyle(
                  color: Color(0xFF9AE4AE),
                  fontWeight: FontWeight.w800,
                ),
              ),
            TextButton(
              key: const ValueKey('restore-purchases'),
              onPressed: purchases.busy || purchases.checking
                  ? null
                  : purchases.restore,
              child: const Text('Restore Purchases'),
            ),
            if (purchases.message != null)
              Text(
                purchases.message!,
                key: const ValueKey('purchase-status'),
                style: const TextStyle(color: Color(0xFFF1F3DB)),
              ),
            const SizedBox(height: 6),
            const Text(
              'One-time purchase. Restores with the same store account.',
              style: TextStyle(fontSize: 12, color: Color(0xFFB2CDC2)),
            ),
          ],
        ),
      ),
    ),
  );
}
