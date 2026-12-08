import 'dart:async';

import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';

/// A [LoadNotifier] that has already started its first fetch, for a
/// provider's `create`.
LoadNotifier<T> startLoading<T>(Future<T> Function() fetch) {
  final notifier = LoadNotifier<T>(fetch);
  unawaited(notifier.load());
  return notifier;
}

/// Loads one read-only resource from the API and keeps the last result.
class LoadNotifier<T> extends SafeChangeNotifier {
  new(this._fetch);

  final Future<T> Function() _fetch;

  LoadState<T> _state = Loading<T>();

  LoadState<T> get state => _state;

  Future<void> load() async {
    _setState(Loading<T>());
    try {
      _setState(Loaded(await _fetch()));
    } on ApiException catch (error) {
      _setState(LoadFailed(error.message));
    }
  }

  /// Fetches again, for pull to refresh. A failure throws [ApiException]
  /// and keeps what is on screen, so the patient can still read it offline.
  Future<void> refresh() async {
    if (_state is! Loaded<T>) {
      await load();
      return;
    }
    _setState(Loaded(await _fetch()));
  }

  void _setState(LoadState<T> state) {
    _state = state;
    notifyListeners();
  }
}
