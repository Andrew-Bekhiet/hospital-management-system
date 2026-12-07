import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

class Session extends ChangeNotifier {
  new(this._tokens);

  final TokenStore _tokens;
  bool _isSignedIn = false;

  bool get isSignedIn => _isSignedIn;

  Future<void> restore() async {
    _setSignedIn(await _tokens.read() != null);
  }

  Future<void> signIn(String accessToken) async {
    await _tokens.save(accessToken);
    _setSignedIn(true);
  }

  Future<void> signOut() async {
    await _tokens.clear();
    _setSignedIn(false);
  }

  void _setSignedIn(bool value) {
    if (_isSignedIn == value) return;
    _isSignedIn = value;
    notifyListeners();
  }
}
