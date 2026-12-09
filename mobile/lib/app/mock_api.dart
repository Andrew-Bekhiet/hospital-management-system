import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/features/appointments/data/mock/appointments_mock_routes.dart';
import 'package:hms_mobile/features/auth/data/mock/auth_mock_routes.dart';
import 'package:hms_mobile/features/health_records/data/mock/health_records_mock_routes.dart';
import 'package:hms_mobile/features/notifications/data/mock/notifications_mock_routes.dart';
import 'package:hms_mobile/features/profile/data/mock/profile_mock_routes.dart';

final mockRoutes = <MockRoute>[
  ...appointmentsMockRoutes,
  ...authMockRoutes,
  ...profileMockRoutes,
  ...healthRecordsMockRoutes,
  ...notificationsMockRoutes,
];

/// A fictional patient, so the demo can log in without registering first.
MockStore seededMockStore() => MockStore()
  ..addAccount(
    email: 'mariam@example.com',
    password: 'password123',
    profile: {
      'name': 'Mariam Adel',
      'phone': '+20 100 000 0001',
      'address': '12 Nile Street, Cairo',
      'emergency_contact': {
        'name': 'Youssef Adel',
        'relationship': 'Brother',
        'phone': '+20 100 000 0002',
      },
    },
    rows: {
      encountersTable: [
        {'id': 1, 'visit_date': '2026-11-20', 'doctor': _hanaMostafa},
        {'id': 2, 'visit_date': '2026-09-03', 'doctor': _omarSaleh},
      ],
      queueTicketsTable: [
        {
          'id': 1,
          'queue_number': 24,
          'status': 'checked_in',
          'estimated_wait_minutes': 5,
        },
      ],
      appointmentsTable: [
        {
          'id': 1,
          'doctor': {
            'id': 3,
            'name': 'Dr. Ahmed Hassan',
            'specialty': 'Cardiologist',
          },
          'starts_at': '2026-12-10T10:30:00',
          'status': 'confirmed',
        },
      ],
      prescriptionsTable: [
        {
          'id': 1,
          'prescribed_on': '2026-11-20',
          'doctor': _hanaMostafa,
          'items': [
            {
              'medication': 'Amoxicillin',
              'dosage': '500 mg',
              'instructions': 'One capsule every 8 hours for 7 days',
            },
            {
              'medication': 'Paracetamol',
              'dosage': '1 g',
              'instructions': 'When needed for fever, at most 4 a day',
            },
          ],
        },
      ],
      labOrdersTable: [
        {
          'id': 1,
          'test_name': 'Complete blood count',
          'ordered_on': '2026-11-20',
          'doctor': _hanaMostafa,
          'status': 'in_progress',
          'result': {'released_on': '2026-11-28'},
        },
        {
          'id': 2,
          'test_name': 'Lipid profile',
          'ordered_on': '2026-09-03',
          'doctor': _omarSaleh,
          'status': 'released',
          'result': {'released_on': '2026-09-06'},
        },
      ],
      notificationsTable: [
        {
          'id': 2,
          'type': 'booking',
          'title': 'Appointment confirmed',
          'body': 'Your visit with Dr. Hana Mostafa on Nov 20 is confirmed.',
          'created_at': '2026-11-18T09:00:00',
          'is_read': false,
        },
        {
          'id': 1,
          'type': 'lab_result',
          'title': 'Lab result released',
          'body': 'Your Lipid profile result is ready to view.',
          'created_at': '2026-09-06T14:15:00',
          'is_read': true,
        },
      ],
    },
  );

const Map<String, Object> _hanaMostafa = {'id': 1, 'name': 'Dr. Hana Mostafa'};
const Map<String, Object> _omarSaleh = {'id': 2, 'name': 'Dr. Omar Saleh'};
