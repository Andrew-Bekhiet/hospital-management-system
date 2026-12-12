import 'package:hms_mobile/core/networking/mock/mock_pdf.dart';
import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

const encountersTable = 'encounters';
const prescriptionsTable = 'prescriptions';
const labOrdersTable = 'lab_orders';

final healthRecordsRoutes = <MockRoute>[
  MockRoute('GET', '/patients/{id}/medical', requirePatient(_medicalSummary)),
  MockRoute('GET', '/encounters/{id}/record', requirePatient(_downloadRecord)),
  MockRoute('GET', '/lab-orders/{id}/result', requirePatient(_downloadResult)),
];

MockResponse _medicalSummary(MockRequest request, MockAccount patient) {
  if (request.pathParameters['id'] != '${patient.profile['id']}') {
    return const MockResponse(403, {
      'message': 'You do not have permission to access medical information.',
    });
  }
  return MockResponse(200, {
    'patient_id': patient.profile['id'],
    'patient_number': 'P-1001',
    'encounters': patient.rowsOf(encountersTable),
    'prescriptions': patient.rowsOf(prescriptionsTable),
    // The backend hides a result from the patient until the doctor
    // releases it.
    'lab_orders': [
      for (final order in patient.rowsOf(labOrdersTable))
        {...order, 'result': _isReleased(order) ? order['result'] : null},
    ],
  });
}

MockResponse _downloadRecord(MockRequest request, MockAccount patient) {
  final encounter = patient.rowById(
    encountersTable,
    request.pathParameters['id'],
  );
  if (encounter == null || encounter['record_file_name'] == null) {
    return notFound('Visit record');
  }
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
