import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

import 'blank_field.dart';

final profileRoutes = <MockRoute>[
  MockRoute(
    'GET',
    '/patients/me',
    requirePatient((_, patient) => MockResponse(200, patient.profile)),
  ),
  MockRoute('PATCH', '/patients/me', requirePatient(_updateProfile)),
];

const _editableFields = ['name', 'phone', 'address', 'emergency_contact'];
const _genders = {'female', 'male', 'other', 'unknown'};

MockResponse _updateProfile(MockRequest request, MockAccount patient) {
  final body = request.body;
  for (final field in ['name', 'phone']) {
    if (isBlankField(body[field])) {
      return MockResponse(400, {'message': '$field is required.'});
    }
  }
  final contact = body['emergency_contact'];
  if (contact is Map<String, Object?> &&
      ['name', 'relationship', 'phone'].any((f) => isBlankField(contact[f]))) {
    return const MockResponse(400, {
      'message': 'emergency_contact requires name, relationship, and phone.',
    });
  }
  final gender = body['gender'];
  if (gender != null && !_genders.contains(gender)) {
    return const MockResponse(400, {
      'message': 'gender must be one of: female, male, other, unknown.',
    });
  }
  patient.profile = {
    ...patient.profile,
    for (final field in _editableFields) field: body[field],
    // The backend keeps the stored gender when the update sends none.
    'gender': gender ?? patient.profile['gender'],
  };
  return MockResponse(200, patient.profile);
}
