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
    Map<String, List<Map<String, Object?>>> rows = const {},
  }) {
    final id = ++_lastId;
    final account = MockAccount(
      password: password,
      profile: {...profile, 'id': id, 'email': email},
      rows: {
        for (final MapEntry(:key, :value) in rows.entries)
          key: [for (final row in value) Map.of(row)],
      },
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
  new({required this.password, required this.profile, this.rows = const {}});

  final String password;

  /// The patient profile exactly as the API returns it.
  Map<String, Object?> profile;

  /// The patient's own rows per table, e.g. `encounters`, keyed by the
  /// feature that owns the table.
  final Map<String, List<Map<String, Object?>>> rows;

  List<Map<String, Object?>> rowsOf(String table) => rows[table] ?? const [];

  Map<String, Object?>? rowById(String table, String? id) =>
      rowsOf(table).where((row) => '${row['id']}' == id).firstOrNull;
}
