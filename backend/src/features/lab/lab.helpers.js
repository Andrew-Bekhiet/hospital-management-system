export function toLabOrderDto(row) {
  return {
    id: Number(row.id),
    status: row.status,
    ordered_at: new Date(row.ordered_at).toISOString(),
    released_at: row.released_at
      ? new Date(row.released_at).toISOString()
      : null,
    lab_test: {
      code: row.lab_test_code,
      name: row.lab_test_name,
    },
    patient: {
      id: Number(row.patient_id),
      name: row.patient_name,
    },
  };
}
