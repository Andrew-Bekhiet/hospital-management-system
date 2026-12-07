import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

class Session extends ChangeNotifier {
  new(this._tokens);

  final TokenStore _tokens;
  bool _isLoggedIn = false;

  bool get isLoggedIn => _isLoggedIn;

  Future<void> restore() async {
    _setLoggedIn(await _tokens.read() != null);
  }

  Future<void> logIn(String accessToken) async {
    await _tokens.save(accessToken);
    _setLoggedIn(true);
  }

  Future<void> logOut() async {
    await _tokens.clear();
    _setLoggedIn(false);
  }

  void _setLoggedIn(bool value) {
    if (_isLoggedIn == value) return;
    _isLoggedIn = value;
    notifyListeners();
  }
}
