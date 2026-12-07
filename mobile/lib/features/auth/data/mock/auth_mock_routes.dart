import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

const authMockRoutes = <MockRoute>[
  MockRoute('POST', '/auth/register', _register),
  MockRoute('POST', '/auth/login', _logIn),
  MockRoute('POST', '/auth/password-reset', _requestPasswordReset),
];

const _requiredRegisterFields = {
  'name': 'Name is required.',
  'email': 'Email is required.',
  'phone': 'Phone is required.',
  'password': 'Password is required.',
};

MockResponse _register(MockRequest request, MockStore store) {
  final body = request.body;
  final missing = {
    for (final MapEntry(key: field, value: message)
        in _requiredRegisterFields.entries)
      if (_isBlank(body[field])) field: [message],
  };
  if (missing.isNotEmpty) return _validationError(missing);

  final email = body['email']! as String;
  if (store.accountByEmail(email) != null) {
    return _validationError({
      'email': ['An account with this email already exists.'],
    });
  }

  final account = store.addAccount(
    email: email,
    password: body['password']! as String,
    profile: {
      'name': body['name'],
      'phone': body['phone'],
      'address': null,
      'emergency_contact': null,
    },
  );
  return _signedIn(account, store);
}

MockResponse _logIn(MockRequest request, MockStore store) {
  final email = request.body['email'];
  final account = email is String ? store.accountByEmail(email) : null;
  if (account == null || account.password != request.body['password']) {
    return const MockResponse(401, {
      'message': 'Email or password is incorrect.',
    });
  }
  return _signedIn(account, store);
}

// Answers the same for every email so the screen never reveals whether an
// account exists.
MockResponse _requestPasswordReset(MockRequest request, MockStore store) =>
    const MockResponse(200, {
      'message':
          'If an account exists for that email, we have sent a reset link.',
    });

MockResponse _signedIn(MockAccount account, MockStore store) =>
    MockResponse(200, {
      'access_token': store.issueToken(account),
      'user': {
        'id': account.profile['id'],
        'name': account.profile['name'],
        'role': 'patient',
      },
    });

MockResponse _validationError(Map<String, List<String>> errors) => MockResponse(
  400,
  {'message': 'Please correct the highlighted fields.', 'errors': errors},
);

bool _isBlank(Object? value) => value is! String || value.trim().isEmpty;
