import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/health_records/data/models/lab_order.dart';
import 'package:hms_mobile/features/health_records/data/models/medical_summary.dart';

void main() {
  test('reads the medical summary exactly as the backend sends it', () {
    final summary = MedicalSummary.fromJson(
      summaryPayload(
        recordFileName: 'visit-2026-12-07.pdf',
        labOrder: {
          'status': 'released',
          'result': {'released_on': '2026-12-09', 'file_name': 'cbc.pdf'},
        },
      ),
    );

    final encounter = summary.encounters.single;
    expect(encounter.visitDate, DateTime(2026, 12, 7));
    expect(encounter.doctor.name, 'Dr. Hana Mostafa');
    expect(encounter.recordFileName, 'visit-2026-12-07.pdf');
    final item = summary.prescriptions.single.items.single;
    expect('${item.medication} ${item.dosage}', 'Amoxicillin 500 mg');
    expect(item.instructions, 'Every 8 hours');
    final order = summary.labOrders.single;
    expect(order.status, LabOrderStatus.released);
    expect(order.result?.releasedOn, DateTime(2026, 12, 9));
    expect(order.result?.fileName, 'cbc.pdf');
  });

  test('reads a visit with no record file and a test with no result', () {
    final summary = MedicalSummary.fromJson(
      summaryPayload(
        recordFileName: null,
        labOrder: {'status': 'in_progress', 'result': null},
      ),
    );

    expect(summary.encounters.single.recordFileName, isNull);
    expect(summary.labOrders.single.status, LabOrderStatus.inProgress);
    expect(summary.labOrders.single.result, isNull);
  });
}

/// The `GET /patients/{id}/medical` body from the API contract, with the
/// parts that vary between patients filled in.
Map<String, Object?> summaryPayload({
  required String? recordFileName,
  required Map<String, Object?> labOrder,
}) {
  const doctor = {'id': 1, 'name': 'Dr. Hana Mostafa'};
  return {
    'patient_id': 1,
    'patient_number': 'P-1001',
    'encounters': [
      {
        'id': 1,
        'visit_date': '2026-12-07',
        'doctor': doctor,
        'record_file_name': recordFileName,
      },
    ],
    'prescriptions': [
      {
        'id': 1,
        'prescribed_on': '2026-12-07',
        'doctor': doctor,
        'items': [
          {
            'medication': 'Amoxicillin',
            'dosage': '500 mg',
            'instructions': 'Every 8 hours',
          },
        ],
      },
    ],
    'lab_orders': [
      {
        'id': 1,
        'test_name': 'Complete Blood Count',
        'ordered_on': '2026-12-07',
        'doctor': doctor,
        ...labOrder,
      },
    ],
  };
}
