import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/features/health_records/data/mock/health_records_mock_routes.dart';

final mockRoutes = <MockRoute>[...healthRecordsMockRoutes];

/// Mocks the endpoints the backend does not serve yet and sends every other
/// request to [server].
MockBackendAdapter mockUnreadyEndpoints({
  required HttpClientAdapter server,
  Duration latency = const Duration(milliseconds: 400),
}) => MockBackendAdapter(
  routes: mockRoutes,
  store: MockStore(anyTokenAccount: _fictionalPatient),
  latency: latency,
  server: server,
);

final _fictionalPatient = MockAccount(
  password: '',
  profile: {'name': 'Fictional patient'},
  rows: {
    encountersTable: [
      {'id': 1, 'visit_date': '2026-11-20', 'doctor': _hanaMostafa},
      {'id': 2, 'visit_date': '2026-09-03', 'doctor': _omarSaleh},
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
  },
);

const Map<String, Object> _hanaMostafa = {'id': 1, 'name': 'Dr. Hana Mostafa'};
const Map<String, Object> _omarSaleh = {'id': 2, 'name': 'Dr. Omar Saleh'};
