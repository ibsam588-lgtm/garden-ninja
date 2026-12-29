import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'progress.dart';

const _gold = Color(0xffffde8d);

class WildPathButton extends StatelessWidget {
  const WildPathButton({
    super.key,
    required this.progress,
    required this.onPressed,
  });
  final WildPathProgress progress;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => Material(
    color: const Color(0xff103834),
    clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(22),
      side: const BorderSide(color: _gold, width: 2),
    ),
    child: InkWell(
      onTap: onPressed,
      child: Row(
        children: [
          const SizedBox(width: 7),
          Image.asset(
            'assets/wild_path/art/dragon.webp',
            width: 70,
            height: 70,
            excludeFromSemantics: true,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Wild Path',
                    style: TextStyle(
                      color: _gold,
                      fontFamily: 'Georgia',
                      fontWeight: FontWeight.w900,
                      fontStyle: FontStyle.italic,
                      fontSize: 28,
                    ),
                  ),
                  Text(
                    progress.completed == 0 && progress.level == 0
                        ? '100 levels · 10 challenges'
                        : 'Level ${progress.level + 1}  ·  ${progress.completed}/100 flowers',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const Icon(Icons.play_circle_fill_rounded, color: _gold, size: 42),
          const SizedBox(width: 14),
        ],
      ),
    ),
  );
}

/// The campaign uses the same local canvas engine on both mobile platforms.
/// The host owns saves, purchases, points and all ad decisions.
class WildPathScreen extends StatefulWidget {
  const WildPathScreen({
    super.key,
    required this.progress,
    required this.onExit,
    required this.suspended,
    required this.music,
    required this.onMusic,
    required this.effects,
    required this.onEffects,
    required this.onSelect,
    required this.onFinish,
    required this.onBreak,
    required this.onPurchase,
    required this.onBonus,
  });
  final WildPathProgress progress;
  final VoidCallback onExit, onMusic, onEffects, onSelect;
  final bool suspended, music, effects;
  final ValueChanged<int> onFinish;
  final Future<bool> Function() onBreak;
  final Future<void> Function()? onPurchase;
  final VoidCallback? onBonus;

  @override
  State<WildPathScreen> createState() => _WildPathScreenState();
}

class _WildPathScreenState extends State<WildPathScreen>
    with WidgetsBindingObserver {
  static const _asset = 'assets/wild_path/index.html';
  WebViewController? _web;
  Timer? _timeout;
  bool _loaded = false, _failed = false, _won = false, _bonus = false;
  int? _pending;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_open());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timeout?.cancel();
    _web = null;
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) _pause();
  }

  @override
  void didUpdateWidget(WildPathScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.suspended && !oldWidget.suspended) _pause();
  }

  void _pause() {
    if (_loaded) unawaited(_send('window.gardenHost.pause()'));
  }

  Future<void> _send(String command) async {
    try {
      await _web?.runJavaScript(command);
    } catch (_) {
      _fail();
    }
  }

  void _fail() {
    _timeout?.cancel();
    if (mounted && !_failed) setState(() => _failed = true);
  }

  Future<void> _open() async {
    _timeout = Timer(const Duration(seconds: 18), _fail);
    try {
      final web = WebViewController();
      _web = web;
      await web.setJavaScriptMode(JavaScriptMode.unrestricted);
      await web.setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (request) {
            final uri = Uri.tryParse(request.url);
            return uri != null &&
                    uri.scheme == 'file' &&
                    uri.path.endsWith('/$_asset')
                ? NavigationDecision.navigate
                : NavigationDecision.prevent;
          },
          onWebResourceError: (e) {
            if (e.isForMainFrame == true) _fail();
          },
        ),
      );
      await web.addJavaScriptChannel(
        'WildPath',
        onMessageReceived: (message) {
          if (mounted && !_failed) _receive(message.message);
        },
      );
      if (!mounted) return;
      setState(() {});
      await web.loadFlutterAsset(_asset);
    } catch (_) {
      _fail();
    }
  }

  void _receive(String raw) {
    if (raw.length > 256) return;
    Object? data;
    try {
      data = jsonDecode(raw);
    } on FormatException {
      return;
    }
    if (data is! Map) return;
    final run = data['run'], level = data['level'];
    switch (data['type']) {
      case 'ready':
        final state = {...widget.progress.toJson(), 'sound': widget.effects};
        unawaited(_send('window.gardenHost.init(${jsonEncode(state)})'));
      case 'loaded':
        _timeout?.cancel();
        setState(() => _loaded = true);
      case 'error':
        _fail();
      case 'effects':
        if (data['enabled'] is bool && data['enabled'] != widget.effects) {
          widget.onEffects();
        }
      case 'demo':
      case 'select':
        if (level is int && widget.progress.select(level)) widget.onSelect();
        _pending = null;
        if (_bonus) setState(() => _bonus = false);
      case 'start':
        if (run is int && level is int && widget.progress.start(run, level)) {
          _pending = null;
          if (_bonus) setState(() => _bonus = false);
        }
      case 'result':
        final stars = data['stars'], tenths = data['tenths'];
        if (run is! int || level is! int || stars is! int || tenths is! int) {
          return;
        }
        final points = widget.progress.finish(run, level, stars, tenths);
        if (points == null) return;
        _pending = run;
        _won = stars > 0;
        widget.onFinish(points);
      case 'break':
        if (run is! int || _pending != run) return;
        _pending = null;
        unawaited(_afterRound());
    }
  }

  Future<void> _afterRound() async {
    final shown = await widget.onBreak();
    if (mounted && !shown && _won && _pending == null) {
      setState(() => _bonus = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final exit = widget.suspended ? null : widget.onExit;
    return PopScope<void>(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) exit?.call();
      },
      child: Scaffold(
        backgroundColor: const Color(0xff081f1d),
        body: SafeArea(
          child: AbsorbPointer(
            absorbing: widget.suspended,
            child: Column(
              children: [
                IconTheme(
                  data: const IconThemeData(color: _gold),
                  child: Row(
                    children: [
                      IconButton(
                        key: const ValueKey('exit-wild-path'),
                        onPressed: exit,
                        tooltip: 'Home',
                        color: _gold,
                        icon: const Icon(Icons.home_rounded),
                      ),
                      Expanded(
                        child: Center(
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: _bonus && widget.onBonus != null
                                ? TextButton.icon(
                                    onPressed: widget.onBonus,
                                    icon: const Icon(
                                      Icons.ondemand_video_rounded,
                                    ),
                                    label: const Text(
                                      '+150 points · +1 energy',
                                    ),
                                    style: TextButton.styleFrom(
                                      foregroundColor: _gold,
                                    ),
                                  )
                                : const Text(
                                    'Wild Path',
                                    style: TextStyle(
                                      color: _gold,
                                      fontSize: 20,
                                      fontWeight: FontWeight.w800,
                                      fontStyle: FontStyle.italic,
                                    ),
                                  ),
                          ),
                        ),
                      ),
                      if (widget.onPurchase != null && !_bonus)
                        TextButton(
                          onPressed: () {
                            _pause();
                            unawaited(widget.onPurchase!());
                          },
                          style: TextButton.styleFrom(
                            foregroundColor: Colors.white,
                          ),
                          child: const Text('Remove Ads'),
                        ),
                      IconButton(
                        onPressed: widget.onMusic,
                        tooltip: widget.music ? 'Mute music' : 'Play music',
                        color: _gold,
                        icon: Icon(
                          widget.music ? Icons.music_note : Icons.music_off,
                        ),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      if (!_failed && _web != null)
                        WebViewWidget(
                          controller: _web!,
                          gestureRecognizers: {
                            Factory<EagerGestureRecognizer>(
                              EagerGestureRecognizer.new,
                            ),
                          },
                        ),
                      if (!_loaded || _failed)
                        ColoredBox(
                          color: const Color(0xff081f1d),
                          child: Center(
                            child: _failed
                                ? Column(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Text(
                                        'Unable to open Wild Path.',
                                        style: TextStyle(color: Colors.white),
                                      ),
                                      FilledButton(
                                        onPressed: exit,
                                        child: const Text('Return home'),
                                      ),
                                    ],
                                  )
                                : const CircularProgressIndicator(color: _gold),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
