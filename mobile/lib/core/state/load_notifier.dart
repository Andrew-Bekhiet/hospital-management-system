import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';

/// Loads one read-only resource from the API and keeps the last result.
class LoadNotifier<T> extends ChangeNotifier {
  new(this._fetch);

  final Future<T> Function() _fetch;

  LoadState<T> _state = Loading<T>();
  bool _isDisposed = false;

  LoadState<T> get state => _state;

  Future<void> load() async {
    _setState(Loading<T>());
    await refresh();
  }

  /// Fetches again without clearing what is on screen, for pull to refresh.
  Future<void> refresh() async {
    try {
      _setState(Loaded(await _fetch()));
    } on ApiException catch (error) {
      _setState(LoadFailed(error.message));
    }
  }

  // A request can finish after logout or a 401 has already torn the page down.
  void _setState(LoadState<T> state) {
    _state = state;
    if (!_isDisposed) notifyListeners();
  }

  @override
  void dispose() {
    _isDisposed = true;
    super.dispose();
  }
}
