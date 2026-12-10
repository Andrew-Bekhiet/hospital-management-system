import 'package:hms_mobile/core/networking/mock/mock_route.dart';

/// The directory the tests browse: two departments and three doctors.
final browseRoutes = <MockRoute>[
  MockRoute(
    'GET',
    '/departments',
    requirePatient(
      (_, _) => const MockResponse(200, {'departments': _departments}),
    ),
  ),
  MockRoute(
    'GET',
    '/departments/{id}',
    requirePatient((request, _) {
      final id = int.tryParse(request.pathParameters['id'] ?? '');
      final department = _departments
          .where((item) => item['id'] == id)
          .firstOrNull;
      return department == null
          ? notFound('Department')
          : MockResponse(200, department);
    }),
  ),
  MockRoute(
    'GET',
    '/doctors',
    requirePatient((request, _) {
      final departmentId = int.tryParse(
        '${request.queryParameters['department_id']}',
      );
      return MockResponse(200, {
        'doctors': [
          for (final doctor in _doctors)
            if (departmentId == null ||
                (doctor['department']! as Map)['id'] == departmentId)
              doctor,
        ],
      });
    }),
  ),
  MockRoute(
    'GET',
    '/doctors/{id}',
    requirePatient((request, _) {
      final id = int.tryParse(request.pathParameters['id'] ?? '');
      final doctor = _doctors.where((item) => item['id'] == id).firstOrNull;
      return doctor == null ? notFound('Doctor') : MockResponse(200, doctor);
    }),
  ),
  MockRoute(
    'GET',
    '/doctors/{doctorId}/slots',
    requirePatient((request, _) {
      final date = request.queryParameters['date'] as String? ?? '2026-12-14';
      return MockResponse(200, {
        'doctor_id': int.tryParse(request.pathParameters['doctorId'] ?? ''),
        'date': date,
        'timezone': 'Africa/Cairo',
        'slots': [
          {
            'starts_at': '${date}T07:00:00.000Z',
            'ends_at': '${date}T07:30:00.000Z',
            'slot_minutes': 30,
          },
          {
            'starts_at': '${date}T07:30:00.000Z',
            'ends_at': '${date}T08:00:00.000Z',
            'slot_minutes': 30,
          },
        ],
      });
    }),
  ),
  MockRoute(
    'POST',
    '/appointments',
    requirePatient((request, _) {
      final doctorId = int.tryParse('${request.body['doctor_id']}');
      final doctor = _doctors
          .where((item) => item['id'] == doctorId)
          .firstOrNull;
      if (doctor == null) return notFound('Doctor');
      return MockResponse(201, {
        'id': 900,
        'doctor': {
          'id': doctor['id'],
          'name': doctor['name'],
          'specialty': doctor['specialty'],
        },
        'starts_at': request.body['starts_at'],
        'status': 'confirmed',
      });
    }),
  ),
];

const List<Map<String, Object?>> _departments = [
  {
    'id': 1,
    'code': 'CARD',
    'name': 'Cardiology',
    'description': 'Heart and blood vessel care.',
    'phone': null,
    'is_active': true,
  },
  {
    'id': 2,
    'code': 'DERM',
    'name': 'Dermatology',
    'description': 'Skin, hair and nail care.',
    'phone': null,
    'is_active': true,
  },
  {
    'id': 3,
    'code': 'ADMIN',
    'name': 'Administration',
    'description': null,
    'phone': null,
    'is_active': true,
  },
  {
    'id': 4,
    'code': 'LAB',
    'name': 'Laboratory',
    'description': 'Blood tests and other analyses.',
    'phone': null,
    'is_active': true,
  },
];

const Map<String, Object> _cardiology = {
  'id': 1,
  'code': 'CARD',
  'name': 'Cardiology',
};
const Map<String, Object> _dermatology = {
  'id': 2,
  'code': 'DERM',
  'name': 'Dermatology',
};

final List<Map<String, Object?>> _doctors = [
  _doctor(
    id: 1,
    name: 'Dr. Hana Mostafa',
    gender: 'female',
    specialty: 'Cardiology',
    department: _cardiology,
    workingDays: [1, 2, 3, 4, 5],
  ),
  _doctor(
    id: 2,
    name: 'Dr. Omar Saleh',
    gender: 'male',
    specialty: 'Dermatology',
    department: _dermatology,
    workingDays: [1, 3, 5],
  ),
  _doctor(
    id: 3,
    name: 'Dr. Yasmine Khaled',
    gender: 'female',
    specialty: 'Cardiology',
    department: _cardiology,
    workingDays: [2, 4, 6],
  ),
];

Map<String, Object?> _doctor({
  required int id,
  required String name,
  required String gender,
  required String specialty,
  required Map<String, Object> department,
  required List<int> workingDays,
}) => {
  'id': id,
  'name': name,
  'email': 'doctor$id@example.com',
  'phone': null,
  'gender': gender,
  'specialty': specialty,
  'license_number': 'LIC-$id',
  'department': department,
  'working_days': workingDays,
  'schedules': <Object?>[],
};
