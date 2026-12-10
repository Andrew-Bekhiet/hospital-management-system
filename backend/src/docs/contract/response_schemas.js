export const contractSchemas = {
  HealthResponse: {
    type: "object",
    required: ["status"],
    properties: { status: { type: "string", example: "ok" } },
  },
  PatientListResponse: {
    type: "object",
    required: ["patients"],
    properties: {
      patients: {
        type: "array",
        items: { $ref: "#/components/schemas/PatientProfile" },
      },
    },
  },
  DepartmentListResponse: {
    type: "object",
    required: ["departments"],
    properties: {
      departments: {
        type: "array",
        items: { $ref: "#/components/schemas/Department" },
      },
    },
  },
  DoctorListResponse: {
    type: "object",
    required: ["doctors"],
    properties: {
      doctors: {
        type: "array",
        items: { $ref: "#/components/schemas/DoctorProfile" },
      },
    },
  },
  Schedule: {
    type: "object",
    properties: {
      id: { type: "integer" },
      day_of_week: { type: "integer", minimum: 1, maximum: 7 },
      day_name: { type: "string" },
      start_time: { type: "string", example: "09:00" },
      end_time: { type: "string", example: "11:00" },
      slot_minutes: { type: "integer" },
      valid_from: { type: "string", format: "date" },
      valid_to: { type: "string", format: "date", nullable: true },
      is_active: { type: "boolean" },
    },
  },
  DoctorSchedule: {
    type: "object",
    properties: {
      doctor_id: { type: "integer" },
      doctor_name: { type: "string" },
      specialty: { type: "string" },
      department: {
        $ref: "#/components/schemas/Department",
        nullable: true,
      },
      timezone: { type: "string", example: "Africa/Cairo" },
      working_days: { type: "array", items: { type: "integer" } },
      schedules: {
        type: "array",
        items: { $ref: "#/components/schemas/Schedule" },
      },
    },
  },
  MedicalSummary: {
    type: "object",
    properties: {
      patient_id: { type: "integer" },
      patient_number: { type: "string" },
      encounters: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "integer" },
            visit_date: { type: "string", format: "date" },
            doctor: {
              type: "object",
              properties: {
                id: { type: "integer" },
                name: { type: "string" },
              },
            },
            record_file_name: { type: "string" },
          },
        },
      },
      prescriptions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "integer" },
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
              items: {
                type: "object",
                properties: {
                  medication: { type: "string" },
                  dosage: { type: "string" },
                  instructions: { type: "string" },
                },
              },
            },
          },
        },
      },
      lab_orders: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "integer" },
            test_name: { type: "string" },
            ordered_on: { type: "string", format: "date" },
            status: { type: "string" },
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
      },
    },
  },
  AppointmentSchedule: {
    type: "object",
    properties: {
      view: { type: "string", enum: ["daily", "weekly"] },
      start_date: { type: "string", format: "date" },
      end_date: { type: "string", format: "date" },
      timezone: { type: "string", example: "Africa/Cairo" },
      appointments: {
        type: "array",
        items: { $ref: "#/components/schemas/Appointment" },
      },
    },
  },
  QueueListResponse: {
    type: "object",
    properties: {
      queue_date: { type: "string", format: "date" },
      timezone: { type: "string", example: "Africa/Cairo" },
      entries: {
        type: "array",
        items: { $ref: "#/components/schemas/QueueEntry" },
      },
    },
  },
};
