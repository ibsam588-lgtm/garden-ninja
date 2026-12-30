/// Campaign records persist across launches. A run belongs to one game view.
class WildPathProgress {
  WildPathProgress.fromJson(Object? data) {
    if (data is! Map) return;
    final selected = data['level'];
    if (selected is int && _validLevel(selected)) _level = selected;
    _readRecords(data['stars'], _stars, 3);
    _readRecords(data['best'], _best, 600);
  }

  static const int levelCount = 100;
  final _stars = List<int>.filled(levelCount, 0);
  final _best = List<int>.filled(levelCount, 0);
  int _level = 0;
  int _lastRun = 0;
  int? _activeRun;

  int get level => _level;
  int get lastRun => _lastRun;
  int starsAt(int index) => _stars[index];
  int bestTenthsAt(int index) => _best[index];

  /// Continue from the selected challenge, skipping flowers already grown.
  /// Once the garden is full, suggest improving an imperfect star record.
  int get nextChallenge {
    final target = completed == levelCount ? 3 : 1;
    for (var offset = 0; offset < levelCount; offset++) {
      final index = (_level + offset) % levelCount;
      if (_stars[index] < target) return index;
    }
    return _level;
  }

  // A new canvas starts its run sequence at one, including after a WebView retry.
  void resetSession() {
    _lastRun = 0;
    _activeRun = null;
  }

  int get totalStars => _stars.fold(0, (sum, value) => sum + value);
  int get completed => _stars.where((value) => value > 0).length;

  static bool _validLevel(int index) => index >= 0 && index < levelCount;

  static void _readRecords(Object? raw, List<int> out, int maxValue) {
    if (raw is! List) return;
    for (var i = 0; i < raw.length && i < out.length; i++) {
      final value = raw[i];
      if (value is int && value >= 0 && value <= maxValue) out[i] = value;
    }
  }

  Map<String, Object> toJson() => {
    'level': _level,
    'stars': _stars.toList(),
    'best': _best.toList(),
  };

  bool select(int level) {
    if (!_validLevel(level)) return false;
    _level = level;
    _activeRun = null;
    return true;
  }

  bool start(int run, int level) {
    if (run <= _lastRun || !_validLevel(level)) return false;
    _level = level;
    _lastRun = run;
    _activeRun = run;
    return true;
  }

  /// Returns null for an invalid event, or earned points for a completed run.
  int? finish(int run, int level, int stars, int tenths) {
    if (_activeRun != run ||
        level != _level ||
        stars < 0 ||
        stars > 3 ||
        tenths < 1 ||
        tenths > 600) {
      return null;
    }
    _activeRun = null;
    if (stars == 0) return 0;

    if (_best[level] == 0 || tenths < _best[level]) _best[level] = tenths;
    final improvement = stars - _stars[level];
    if (improvement <= 0) return 0;
    _stars[level] = stars;
    return improvement * 10;
  }
}
