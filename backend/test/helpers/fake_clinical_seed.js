export function createFakeClinicalSeedState() {
  return {
    encounters: [
      {
        id: 1,
        patient_id: 1,
        doctor_id: 1,
        appointment_id: null,
        visit_date: "2026-12-07",
        record_file_name: "visit-2026-12-07.pdf",
        record_content_type: "application/pdf",
        record_storage_key: "encounters/1/demo.pdf",
      },
    ],
    prescriptions: [
      {
        id: 1,
        encounter_id: 1,
        prescribed_on: "2026-12-07",
        doctor_id: 1,
        doctor_name: "Dr. Hana Mostafa",
        items: [
          {
            medication: "Amoxicillin",
            dosage: "500 mg",
            instructions: "Every 8 hours",
          },
        ],
      },
    ],
    labTests: [
      { id: 1, code: "CBC", name: "Complete Blood Count", is_active: true },
      { id: 2, code: "LFT", name: "Liver Function Test", is_active: true },
    ],
    labOrders: [
      {
        id: 1,
        encounter_id: 1,
        lab_test_id: 1,
        ordered_at: "2026-12-07T08:00:00.000Z",
        test_name: "Complete Blood Count",
        ordered_on: "2026-12-07",
        status: "released",
        released_at: "2026-12-09T09:00:00Z",
        released_on: "2026-12-09",
        result_file_name: "cbc.pdf",
        result_storage_key: "lab-results/1/demo.pdf",
      },
    ],
    labResults: [
      {
        id: 1,
        lab_order_id: 1,
        uploaded_by_user_id: 7,
        uploaded_at: "2026-12-08T10:00:00.000Z",
        released_by_doctor_id: 1,
        released_at: "2026-12-09T09:00:00Z",
        result_file_name: "cbc.pdf",
        result_storage_key: "lab-results/1/demo.pdf",
      },
    ],
    nextEncounterId: 2,
    nextPrescriptionId: 2,
    nextLabOrderId: 2,
    nextLabResultId: 2,
  };
}
