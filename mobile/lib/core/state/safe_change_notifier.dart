import 'package:flutter/foundation.dart';

/// Drops notifications after [dispose]: a request can finish after logout
/// or a 401 has already torn the page down.
abstract class SafeChangeNotifier extends ChangeNotifier {
  bool _isDisposed = false;

  @protected
  bool get isDisposed => _isDisposed;

  @override
  void notifyListeners() {
    if (!_isDisposed) super.notifyListeners();
  }

  @override
  void dispose() {
    _isDisposed = true;
    super.dispose();
  }
}
