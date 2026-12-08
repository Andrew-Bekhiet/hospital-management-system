import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/features/auth/data/mock/auth_mock_routes.dart';
import 'package:hms_mobile/features/health_records/data/mock/health_records_mock_routes.dart';
import 'package:hms_mobile/features/notifications/data/mock/notifications_mock_routes.dart';
import 'package:hms_mobile/features/profile/data/mock/profile_mock_routes.dart';

final mockRoutes = <MockRoute>[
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
  );
