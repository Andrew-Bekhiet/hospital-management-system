export const openApiSchemas = {
  ErrorResponse: {
    type: "object",
    properties: {
      message: { type: "string" },
      details: { type: "object" },
    },
    required: ["message"],
  },
  Slot: {
    type: "object",
    properties: {
      starts_at: { type: "string", format: "date-time" },
      ends_at: { type: "string", format: "date-time" },
      slot_minutes: { type: "integer" },
    },
    required: ["starts_at", "ends_at", "slot_minutes"],
  },
  SlotsResponse: {
    type: "object",
    properties: {
      doctor_id: { type: "integer" },
      date: { type: "string", format: "date" },
      timezone: { type: "string", example: "Africa/Cairo" },
      slots: { type: "array", items: { $ref: "#/components/schemas/Slot" } },
    },
  },
  Appointment: {
    type: "object",
    properties: {
      id: { type: "integer" },
      patient_id: { type: "integer" },
      doctor: {
        type: "object",
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          specialty: { type: "string" },
          department: { type: "string", nullable: true },
        },
      },
      patient: {
        type: "object",
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          patient_number: { type: "string" },
        },
      },
      starts_at: { type: "string", format: "date-time" },
      ends_at: { type: "string", format: "date-time" },
      status: {
        type: "string",
        enum: [
          "confirmed",
          "checked_in",
          "in_progress",
          "completed",
          "cancelled",
          "no_show",
        ],
      },
      reason: { type: "string", nullable: true },
      queue_number: { type: "integer", nullable: true },
      queue_status: { type: "string", nullable: true },
    },
  },
  QueueEntry: {
    type: "object",
    properties: {
      id: { type: "integer" },
      appointment_id: { type: "integer", nullable: true },
      queue_date: { type: "string", format: "date" },
      queue_number: { type: "integer" },
      status: {
        type: "string",
        enum: ["waiting", "called", "completed", "skipped", "cancelled"],
      },
      position: { type: "integer", nullable: true },
      ahead_count: { type: "integer" },
      estimated_wait_minutes: { type: "integer" },
      checked_in_at: { type: "string", format: "date-time" },
      called_at: { type: "string", format: "date-time", nullable: true },
      completed_at: { type: "string", format: "date-time", nullable: true },
    },
  },
  QueueTicket: {
    type: "object",
    properties: {
      id: { type: "integer" },
      queue_number: { type: "integer" },
      status: { type: "string", enum: ["waiting", "called"] },
      position: { type: "integer" },
      estimated_wait_minutes: { type: "integer" },
      doctor_name: { type: "string" },
    },
  },
  PatientInput: {
    type: "object",
    required: ["name", "phone"],
    properties: {
      name: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string" },
      gender: {
        type: "string",
        enum: ["female", "male", "other", "unknown"],
        nullable: true,
      },
      date_of_birth: { type: "string", format: "date", nullable: true },
      address: { type: "string", nullable: true },
      emergency_contact: {
        type: "object",
        nullable: true,
        properties: {
          name: { type: "string" },
          relationship: { type: "string" },
          phone: { type: "string" },
        },
      },
    },
  },
  PatientProfile: {
    type: "object",
    properties: {
      id: { type: "integer" },
      patient_number: { type: "string" },
      name: { type: "string" },
      email: { type: "string" },
      phone: { type: "string" },
      gender: { type: "string", nullable: true },
      date_of_birth: { type: "string", format: "date", nullable: true },
      address: { type: "string", nullable: true },
      emergency_contact: { type: "object", nullable: true },
    },
  },
  Encounter: {
    type: "object",
    required: ["id", "visit_date", "doctor"],
    properties: {
      id: { type: "integer" },
      patient_id: { type: "integer" },
      visit_date: { type: "string", format: "date" },
      doctor: {
        type: "object",
        required: ["id", "name"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
        },
      },
      record_file_name: { type: "string" },
    },
  },
  PrescriptionItemInput: {
    type: "object",
    required: ["medication", "dosage", "instructions"],
    properties: {
      medication: { type: "string" },
      dosage: { type: "string" },
      instructions: { type: "string" },
    },
  },
  PrescriptionInput: {
    type: "object",
    required: ["items"],
    properties: {
      prescribed_on: { type: "string", format: "date" },
      items: {
        type: "array",
        minItems: 1,
        items: { $ref: "#/components/schemas/PrescriptionItemInput" },
      },
    },
  },
  Prescription: {
    type: "object",
    properties: {
      id: { type: "integer" },
      encounter_id: { type: "integer" },
      prescribed_on: { type: "string", format: "date" },
      doctor: {
        type: "object",
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
        },
      },
      items: {
        type: "array",
        items: { $ref: "#/components/schemas/PrescriptionItemInput" },
      },
    },
  },
  LabTest: {
    type: "object",
    properties: {
      id: { type: "integer" },
      code: { type: "string" },
      name: { type: "string" },
    },
  },
  LabOrder: {
    type: "object",
    properties: {
      id: { type: "integer" },
      test_name: { type: "string" },
      ordered_on: { type: "string", format: "date" },
      status: {
        type: "string",
        enum: ["pending", "in_progress", "ready_for_review", "released"],
      },
      doctor: {
        type: "object",
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
        },
      },
      result: {
        type: "object",
        nullable: true,
        properties: {
          released_on: { type: "string", format: "date" },
          file_name: { type: "string" },
        },
      },
    },
  },
  Department: {
    type: "object",
    properties: {
      id: { type: "integer" },
      code: { type: "string" },
      name: { type: "string" },
      description: { type: "string", nullable: true },
      phone: { type: "string", nullable: true },
      is_active: { type: "boolean" },
    },
  },
  DoctorProfile: {
    type: "object",
    properties: {
      id: { type: "integer" },
      name: { type: "string" },
      email: { type: "string" },
      phone: { type: "string" },
      gender: { type: "string", nullable: true },
      specialty: { type: "string" },
      license_number: { type: "string", nullable: true },
      department: { $ref: "#/components/schemas/Department", nullable: true },
      working_days: { type: "array", items: { type: "integer" } },
      schedules: { type: "array", items: { type: "object" } },
    },
  },
};
