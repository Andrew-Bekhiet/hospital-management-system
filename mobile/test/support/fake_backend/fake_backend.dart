import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

import 'appointments_routes.dart';
import 'auth_routes.dart';
import 'browse_routes.dart';
import 'chat_routes.dart';
import 'health_records_routes.dart';
import 'notifications_routes.dart';
import 'profile_routes.dart';

const seededPatientEmail = 'mariam@example.com';
const seededPatientPassword = 'password123';

/// The backend as the tests see it: in-memory [store], real response shapes.
MockBackendAdapter fakeBackendFor(MockStore store) => MockBackendAdapter(
  routes: [
    ...authRoutes,
    ...profileRoutes,
    ...appointmentsRoutes,
    ...browseRoutes,
    ...chatRoutes,
    ...notificationsRoutes,
    ...healthRecordsRoutes,
  ],
  store: store,
);

MockStore seededStore() => MockStore()
  ..addAccount(
    email: seededPatientEmail,
    password: seededPatientPassword,
    profile: {
      'name': 'Mariam Adel',
      'phone': '+20 100 000 0001',
      'address': '12 Nile Street, Cairo',
      'emergency_contact': null,
    },
  );

/// A token the fake backend accepts for the seeded patient.
String issueSeededPatientToken(MockStore store) =>
    store.issueToken(store.accountByEmail(seededPatientEmail)!);

/// Where the app reads the seeded patient's medical summary.
String medicalSummaryPathOf(MockStore store) {
  final patientId = store.accountByEmail(seededPatientEmail)!.profile['id'];
  return '/patients/$patientId/medical';
}
