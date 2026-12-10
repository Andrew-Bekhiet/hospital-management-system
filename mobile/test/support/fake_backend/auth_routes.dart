import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

import 'blank_field.dart';

const authRoutes = <MockRoute>[
  MockRoute('POST', '/auth/register', _register),
  MockRoute('POST', '/auth/login', _logIn),
  MockRoute('POST', '/auth/password-reset', _requestPasswordReset),
];

MockResponse _register(MockRequest request, MockStore store) {
  final body = request.body;
  for (final field in ['email', 'password', 'name', 'phone']) {
    if (isBlankField(body[field])) {
      return MockResponse(400, {'message': '$field is required.'});
    }
  }
  if ((body['password']! as String).length < 8) {
    return const MockResponse(400, {
      'message': 'password must be at least 8 characters.',
    });
  }
  final email = body['email']! as String;
  if (store.accountByEmail(email) != null) {
    return const MockResponse(409, {
      'message': 'An account with this email already exists.',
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
  return MockResponse(201, _sessionOf(account, store));
}

MockResponse _logIn(MockRequest request, MockStore store) {
  final email = request.body['email'];
  final account = email is String ? store.accountByEmail(email) : null;
  if (account == null || account.password != request.body['password']) {
    return const MockResponse(401, {
      'message': 'Email or password is incorrect.',
    });
  }
  return MockResponse(200, _sessionOf(account, store));
}

MockResponse _requestPasswordReset(MockRequest request, MockStore store) =>
    const MockResponse(200, {
      'message':
          'If an account exists for that email, we have sent a reset link.',
    });

Map<String, Object?> _sessionOf(MockAccount account, MockStore store) => {
  'access_token': store.issueToken(account),
  'token_type': 'Bearer',
  'expires_in': null,
  'user': {
    'id': account.profile['id'],
    'name': account.profile['name'],
    'email': account.profile['email'],
    'role': 'patient',
    'permissions': ['patients.read_own'],
  },
};
