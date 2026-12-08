import 'package:hms_mobile/core/networking/mock/mock_pdf.dart';
import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

const encountersTable = 'encounters';
const prescriptionsTable = 'prescriptions';
const labOrdersTable = 'lab_orders';

final healthRecordsMockRoutes = <MockRoute>[
  MockRoute(
    'GET',
    '/patients/me/encounters',
    requirePatient(
      (_, patient) => MockResponse(200, patient.rowsOf(encountersTable)),
    ),
  ),
  MockRoute('GET', '/encounters/{id}/record', requirePatient(_downloadRecord)),
  MockRoute(
    'GET',
    '/patients/me/prescriptions',
    requirePatient(
      (_, patient) => MockResponse(200, patient.rowsOf(prescriptionsTable)),
    ),
  ),
  MockRoute('GET', '/patients/me/lab-orders', requirePatient(_listLabOrders)),
  MockRoute('GET', '/lab-orders/{id}/result', requirePatient(_downloadResult)),
];

MockResponse _downloadRecord(MockRequest request, MockAccount patient) {
  final encounter = patient.rowById(
    encountersTable,
    request.pathParameters['id'],
  );
  if (encounter == null) return notFound('Visit record');
  final doctor = encounter['doctor']! as Map<String, Object?>;
  return MockResponse(
    200,
    mockPdf([
      'Visit record (fictional demo data)',
      'Patient: ${patient.profile['name']}',
      'Visit date: ${encounter['visit_date']}',
      'Doctor: ${doctor['name']}',
    ]),
  );
}

// The real backend hides a result until the doctor releases it; the mock
// does the same so the app is built to show only what the API sends.
MockResponse _listLabOrders(MockRequest request, MockAccount patient) {
  return MockResponse(200, [
    for (final order in patient.rowsOf(labOrdersTable))
      {...order, 'result': _isReleased(order) ? order['result'] : null},
  ]);
}

MockResponse _downloadResult(MockRequest request, MockAccount patient) {
  final order = patient.rowById(labOrdersTable, request.pathParameters['id']);
  if (order == null || !_isReleased(order)) return notFound('Lab result');
  return MockResponse(
    200,
    mockPdf([
      'Lab result (fictional demo data)',
      'Patient: ${patient.profile['name']}',
      'Test: ${order['test_name']}',
      'All values within the normal range.',
    ]),
  );
}

bool _isReleased(Map<String, Object?> order) => order['status'] == 'released';
