/// In-memory stand-in for the backend's database. Lives as long as the app
/// process, so a restart forgets registrations and invalidates tokens.
class MockStore {
  final Map<String, MockAccount> _accountsByEmail = {};
  final Map<String, MockAccount> _accountsByToken = {};
  int _lastId = 0;

  MockAccount? accountByEmail(String email) =>
      _accountsByEmail[email.toLowerCase()];

  MockAccount? accountByToken(String? token) => _accountsByToken[token];

  MockAccount addAccount({
    required String email,
    required String password,
    required Map<String, Object?> profile,
  }) {
    final id = ++_lastId;
    final account = MockAccount(
      password: password,
      profile: {...profile, 'id': id, 'email': email},
    );
    _accountsByEmail[email.toLowerCase()] = account;
    return account;
  }

  String issueToken(MockAccount account) {
    final token =
        'mock-token-${account.profile['id']}-${_accountsByToken.length}';
    _accountsByToken[token] = account;
    return token;
  }
}

class MockAccount {
  new({required this.password, required this.profile});

  final String password;

  /// The patient profile exactly as the API returns it.
  Map<String, Object?> profile;
}
