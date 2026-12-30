import 'dart:async';

import 'package:flutter/material.dart';

/// Only keep the delay between attempts across menu changes, never a view.
class BannerRetry {
  BannerRetry({DateTime Function()? now}) : _now = now ?? DateTime.now;

  final DateTime Function() _now;
  DateTime? _retryAt;
  int _seconds = 20;

  Duration get remaining {
    final delay = _retryAt?.difference(_now());
    if (delay == null || delay.isNegative) return Duration.zero;
    return delay > const Duration(minutes: 2)
        ? const Duration(minutes: 2)
        : delay;
  }

  void fail() {
    _retryAt = _now().add(Duration(seconds: _seconds));
    _seconds = (_seconds * 2).clamp(20, 120);
  }

  void reset() {
    _retryAt = null;
    _seconds = 20;
  }
}

/// Keeps a real, fixed-size platform view in the normal column layout.
/// A failed attempt unmounts its view and takes no space during backoff.
class BannerSlot extends StatelessWidget {
  const BannerSlot({
    required this.retry,
    required this.size,
    required this.createView,
    super.key,
  });

  final BannerRetry retry;
  final Size size;
  final Widget Function(VoidCallback loaded, VoidCallback failed) createView;

  @override
  Widget build(BuildContext context) {
    if (ModalRoute.isCurrentOf(context) == false) {
      return const SizedBox.shrink();
    }
    return LayoutBuilder(
      builder: (_, constraints) {
        if (constraints.maxWidth < size.width ||
            constraints.maxHeight < size.height + _gutter) {
          return const SizedBox.shrink();
        }
        return _BannerAttempt(slot: this);
      },
    );
  }
}

const double _gutter = 8;

class _BannerAttempt extends StatefulWidget {
  const _BannerAttempt({required this.slot});
  final BannerSlot slot;

  @override
  State<_BannerAttempt> createState() => _BannerAttemptState();
}

class _BannerAttemptState extends State<_BannerAttempt>
    with WidgetsBindingObserver {
  Widget? _view;
  Timer? _timer;
  int _attempt = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    final state = WidgetsBinding.instance.lifecycleState;
    if (state == null || state == AppLifecycleState.resumed) _activate();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      if (_view == null && !(_timer?.isActive ?? false)) setState(_activate);
      return;
    }
    // A paused engine can stop painting before the next frame. Invalidate the
    // request and cancel any retry immediately, rather than waiting for build.
    _timer?.cancel();
    _attempt++;
    if (_view != null) setState(() => _view = null);
  }

  void _activate() {
    final delay = widget.slot.retry.remaining;
    if (delay == Duration.zero) {
      _start();
    } else {
      _retryIn(delay);
    }
  }

  void _retryIn(Duration delay) {
    _timer = Timer(delay, () => setState(_start));
  }

  void _start() {
    final attempt = ++_attempt;
    void loaded() {
      if (!mounted || attempt != _attempt) return;
      _timer?.cancel();
      widget.slot.retry.reset();
    }

    void failed() {
      if (!mounted || attempt != _attempt) return;
      _attempt++;
      _timer?.cancel();
      widget.slot.retry.fail();
      setState(() => _view = null);
      _retryIn(widget.slot.retry.remaining);
    }

    // Some network adapters time out without delivering a failure callback.
    _timer = Timer(const Duration(seconds: 30), failed);
    _view = widget.slot.createView(loaded, failed);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_view == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: _gutter),
      child: Center(
        heightFactor: 1,
        child: SizedBox.fromSize(size: widget.slot.size, child: _view),
      ),
    );
  }
}
