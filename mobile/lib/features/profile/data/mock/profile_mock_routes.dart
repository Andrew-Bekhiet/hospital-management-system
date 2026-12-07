import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

const profileMockRoutes = <MockRoute>[
  MockRoute('GET', '/patients/me', _fetchProfile),
  MockRoute('PATCH', '/patients/me', _updateProfile),
];

const _editableFields = ['name', 'phone', 'address', 'emergency_contact'];

MockResponse _fetchProfile(MockRequest request, MockStore store) {
  final account = store.accountByToken(request.bearerToken);
  if (account == null) return const MockResponse.unauthorized();
  return MockResponse(200, account.profile);
}

MockResponse _updateProfile(MockRequest request, MockStore store) {
  final account = store.accountByToken(request.bearerToken);
  if (account == null) return const MockResponse.unauthorized();
  final errors = _validate(request.body);
  if (errors.isNotEmpty) {
    return MockResponse.validationError(errors);
  }
  account.profile = {
    ...account.profile,
    for (final field in _editableFields)
      if (request.body.containsKey(field)) field: request.body[field],
  };
  return MockResponse(200, account.profile);
}

Map<String, List<String>> _validate(Map<String, Object?> body) {
  final contact = body['emergency_contact'];
  final hasContact = contact is Map<String, Object?>;
  return {
    if (isBlankField(body['name'])) 'name': ['Name is required.'],
    if (isBlankField(body['phone'])) 'phone': ['Phone is required.'],
    if (hasContact && isBlankField(contact['name']))
      'emergency_contact.name': ['Emergency contact name is required.'],
    if (hasContact && isBlankField(contact['phone']))
      'emergency_contact.phone': ['Emergency contact phone is required.'],
  };
}
