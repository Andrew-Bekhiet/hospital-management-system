import 'package:hms_mobile/core/networking/mock/mock_route.dart';

const notificationsTable = 'notifications';

final notificationsMockRoutes = <MockRoute>[
  MockRoute(
    'GET',
    '/notifications',
    requirePatient(
      (_, patient) => MockResponse(200, patient.rowsOf(notificationsTable)),
    ),
  ),
];
