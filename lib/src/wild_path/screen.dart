import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../purchases/purchase_controller.dart';
import 'path_hub.dart';
import 'progress.dart';

const _gold = Color(0xffffde8d);

/// The campaign uses the same local canvas engine on both mobile platforms.
/// The host owns saves, purchases, points and all ad decisions.
class WildPathScreen extends StatefulWidget {
  const WildPathScreen({
    super.key,
    required this.progress,
    required this.points,
    required this.energy,
    required this.purchases,
    required this.onEquip,
    required this.onSettings,
    required this.shield,
    required this.onBlock,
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
  final int points, energy;
  final PurchaseController? purchases;
  final VoidCallback onEquip;
  final Future<void> Function() onSettings;
  final VoidCallback onMusic, onEffects, onSelect, onBlock;
  final bool suspended, music, effects, shield;
  final ValueChanged<int> onFinish;
  final Future<bool> Function(bool won) onBreak;
  final Future<void> Function()? onPurchase;
  final VoidCallback? onBonus;

  @override
  State<WildPathScreen> createState() => WildPathScreenState();
}

class WildPathScreenState extends State<WildPathScreen>
    with WidgetsBindingObserver {
  static const _asset = 'assets/wild_path/index.html';
  WebViewController? _web;
  Timer? _timeout;
  bool _loaded = false, _failed = false, _won = false, _bonus = false;
  bool _playing = false, _canResume = false;
  HubTab _tab = HubTab.home;
  PathLaunch _launch = PathLaunch.play;
  int _index = 0;
  int? _pending;

  @visibleForTesting
  Future<bool> startTourForCapture() async {
    if (!_playing) _enter(PathLaunch.tour, 0);
    return _loaded && !_failed && _web != null;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  void _navigate(HubTab tab) {
    if (widget.suspended) return;
    setState(() => _tab = tab);
    if (tab == HubTab.store) unawaited(widget.purchases?.refresh());
  }

  Future<void> _launchFromHub(PathLaunch action, int index) async {
    if (widget.suspended || _playing) return;
    if (_canResume &&
        action == PathLaunch.play &&
        index == widget.progress.level) {
      action = PathLaunch.resume;
    }
    if (_canResume && action != PathLaunch.resume) {
      final leave = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text('Leave Level ${widget.progress.level + 1}?'),
          content: const Text(
            'Your paused round will end. Earned stars and points are safe.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Stay'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Leave round'),
            ),
          ],
        ),
      );
      if (!mounted || leave != true) return;
    }
    _enter(action, index);
  }

  void _enter(PathLaunch action, int index) {
    if (widget.suspended || _playing) return;
    setState(() {
      _playing = true;
      _canResume = false;
      _launch = action;
      _index = index;
      _bonus = false;
    });
    if (_failed) {
      _retry();
    } else if (_loaded) {
      _launchGame();
    } else if (_web == null) {
      unawaited(_open());
    }
  }

  void _launchGame() {
    if (!_playing || !_loaded) return;
    unawaited(_send("window.gardenHost.enter('${_launch.name}', $_index)"));
  }

  void _home() {
    if (_loaded && !_failed) {
      unawaited(_send('window.gardenHost.home()'));
    } else {
      // Don't let a late load start a game behind the menu.
      _timeout?.cancel();
      _web = null;
      widget.progress.resetSession();
      setState(() {
        _playing = false;
        _canResume = false;
        _tab = HubTab.home;
      });
    }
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
    if (_loaded && widget.shield != oldWidget.shield) {
      unawaited(_send('window.gardenHost.shield(${widget.shield})'));
    }
  }

  void _pause() {
    if (_loaded) unawaited(_send('window.gardenHost.pause()'));
  }

  Future<void> _send(String command) async {
    final web = _web;
    try {
      await web?.runJavaScript(command);
    } catch (_) {
      if (_web == web) _fail();
    }
  }

  void _fail() {
    _timeout?.cancel();
    if (mounted && !_failed) setState(() => _failed = true);
  }

  Future<void> _open() async {
    _timeout = Timer(const Duration(seconds: 18), _fail);
    WebViewController? opening;
    try {
      final web = WebViewController();
      opening = web;
      if (!mounted) return;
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
            if (_web == web && e.isForMainFrame == true) _fail();
          },
        ),
      );
      await web.addJavaScriptChannel(
        'WildPath',
        onMessageReceived: (message) {
          if (mounted && _web == web && !_failed) _receive(message.message);
        },
      );
      if (!mounted || web != _web) return;
      setState(() {});
      await web.loadFlutterAsset(_asset);
    } catch (_) {
      if (opening == _web) _fail();
    }
  }

  void _receive(String raw) {
    if (raw.length > 256) return;
    final Object? data;
    try {
      data = jsonDecode(raw);
    } on FormatException {
      return;
    }
    if (data is! Map) return;
    final run = data['run'], level = data['level'];
    switch (data['type']) {
      case 'ready':
        final state = {
          ...widget.progress.toJson(),
          'hub': true,
          'sound': widget.effects,
          'shield': widget.shield,
        };
        unawaited(_send('window.gardenHost.init(${jsonEncode(state)})'));
      case 'loaded':
        _timeout?.cancel();
        setState(() => _loaded = true);
        _launchGame();
        if (widget.suspended ||
            WidgetsBinding.instance.lifecycleState ==
                AppLifecycleState.paused) {
          _pause();
        }
      case 'hub':
        if (!_playing) return;
        final resume = data['resume'] == true;
        final tab = switch (data['tab']) {
          'garden' => HubTab.garden,
          'levels' => HubTab.levels,
          _ => HubTab.home,
        };
        widget.onSelect();
        setState(() {
          _playing = false;
          _canResume = resume;
          _tab = tab;
          _bonus = false;
          _pending = null;
        });
      case 'error':
        _fail();
      case 'exit':
        if (!widget.suspended) unawaited(_exit());
      case 'block':
        if (widget.shield) widget.onBlock();
      case 'effects':
        if (data['enabled'] is bool && data['enabled'] != widget.effects) {
          widget.onEffects();
        }
      case 'demo':
      case 'select':
        if (level is int) widget.progress.select(level);
        widget.onSelect();
        _pending = null;
        if (_bonus) setState(() => _bonus = false);
      case 'start':
        if (run is int && level is int && widget.progress.start(run, level)) {
          widget.onSelect();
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
        unawaited(_afterRound(run));
    }
  }

  Future<void> _afterRound(int run) async {
    final shown = await widget.onBreak(_won);
    if (mounted &&
        _playing &&
        !shown &&
        _won &&
        widget.progress.lastRun == run &&
        _pending == null) {
      setState(() => _bonus = true);
    }
  }

  Future<void> _exit() async {
    if (!(ModalRoute.of(context)?.isCurrent ?? false)) return;
    final close = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Leave Garden Ninja?'),
        content: const Text('Your Wild Path progress is saved on this device.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Stay'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Exit'),
          ),
        ],
      ),
    );
    if (close == true && mounted) await SystemNavigator.pop();
  }

  void _retry() {
    _timeout?.cancel();
    _web = null;
    widget.progress.resetSession();
    setState(() {
      _loaded = false;
      _failed = false;
      _pending = null;
      _bonus = false;
    });
    unawaited(_open());
  }

  void _settings() {
    if (_playing) _pause();
    unawaited(widget.onSettings());
  }

  void _back() {
    if (widget.suspended) return;
    if (_playing) {
      if (_loaded && !_failed) {
        unawaited(_send('window.gardenHost.back()'));
      } else {
        _home();
      }
    } else if (_tab != HubTab.home) {
      _navigate(HubTab.home);
    } else {
      unawaited(_exit());
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope<void>(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) _back();
      },
      child: Scaffold(
        backgroundColor: const Color(0xff081f1d),
        body: SafeArea(
          child: AbsorbPointer(
            absorbing: widget.suspended,
            child: Stack(
              fit: StackFit.expand,
              children: [
                // Keep the same platform view when a player visits the map.
                // The canvas stops its animation loop while parked.
                Offstage(offstage: !_playing, child: _game()),
                if (!_playing)
                  PathHub(
                    tab: _tab,
                    progress: widget.progress,
                    resume: _canResume,
                    points: widget.points,
                    energy: widget.energy,
                    purchases: widget.purchases,
                    shield: widget.shield,
                    music: widget.music,
                    suspended: widget.suspended,
                    onPurchase: widget.onPurchase,
                    onMusic: widget.onMusic,
                    onSettings: _settings,
                    onEquip: widget.onEquip,
                    onTab: _navigate,
                    onLaunch: _launchFromHub,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _game() => Column(
    children: [
      IconTheme(
        data: const IconThemeData(color: _gold),
        child: Row(
          children: [
            IconButton(
              key: const ValueKey('game-home'),
              onPressed: _home,
              tooltip: 'Home',
              icon: const Icon(Icons.home_rounded),
            ),
            Expanded(
              child: Center(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: _bonus && widget.onBonus != null
                      ? TextButton.icon(
                          onPressed: widget.onBonus,
                          icon: const Icon(Icons.ondemand_video_rounded),
                          label: const Text('+150 points · +1 energy'),
                          style: TextButton.styleFrom(foregroundColor: _gold),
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
            IconButton(
              onPressed: widget.onMusic,
              tooltip: widget.music ? 'Mute music' : 'Play music',
              icon: Icon(widget.music ? Icons.music_note : Icons.music_off),
            ),
            IconButton(
              onPressed: _settings,
              tooltip: 'Settings',
              icon: const Icon(Icons.settings_rounded),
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
                  Factory<EagerGestureRecognizer>(EagerGestureRecognizer.new),
                },
              ),
            if (!_loaded || _failed)
              ColoredBox(
                color: const Color(0xff081f1d),
                child: Center(
                  child: _failed
                      ? SingleChildScrollView(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Text(
                                'Unable to open Wild Path.',
                                style: TextStyle(color: Colors.white),
                              ),
                              FilledButton(
                                onPressed: _retry,
                                child: const Text('Try again'),
                              ),
                            ],
                          ),
                        )
                      : Image.asset(
                          'assets/wild_path/art/mark.webp',
                          width: 210,
                        ),
                ),
              ),
          ],
        ),
      ),
    ],
  );
}
