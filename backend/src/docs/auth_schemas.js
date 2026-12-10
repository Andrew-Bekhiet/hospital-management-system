export const authSchemas = {
  AuthUser: {
    type: "object",
    properties: {
      id: { type: "integer", example: 12 },
      name: { type: "string", example: "Mariam Adel" },
      email: { type: "string", format: "email" },
      role: {
        type: "string",
        enum: [
          "patient",
          "doctor",
          "receptionist",
          "administrator",
          "lab_technician",
        ],
      },
      permissions: {
        type: "array",
        items: { type: "string" },
        example: ["patients.read_own", "appointments.create"],
      },
    },
    required: ["id", "name", "email", "role", "permissions"],
  },
  AuthSession: {
    type: "object",
    properties: {
      access_token: {
        type: "string",
        description:
          "Firebase ID token. In dev mode this is a `dev:<firebase_uid>` token.",
      },
      token_type: { type: "string", example: "Bearer" },
      expires_in: {
        type: "integer",
        nullable: true,
        description: "Token lifetime in seconds; null for dev tokens.",
      },
      user: { $ref: "#/components/schemas/AuthUser" },
    },
    required: ["access_token", "token_type", "expires_in", "user"],
  },
  RegisterRequest: {
    type: "object",
    required: ["name", "email", "phone", "password"],
    properties: {
      name: { type: "string", example: "Mariam Adel" },
      email: { type: "string", format: "email", example: "mariam@example.com" },
      phone: { type: "string", example: "+20 100 000 0001" },
      password: { type: "string", minLength: 8, format: "password" },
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
  LoginRequest: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string", format: "password" },
    },
  },
  PasswordResetRequest: {
    type: "object",
    required: ["email"],
    properties: {
      email: { type: "string", format: "email" },
    },
  },
  MessageResponse: {
    type: "object",
    properties: { message: { type: "string" } },
    required: ["message"],
  },
  CurrentUser: {
    type: "object",
    properties: {
      id: { type: "integer" },
      name: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string", nullable: true },
      gender: { type: "string", nullable: true },
      role: {
        type: "string",
        enum: [
          "patient",
          "doctor",
          "receptionist",
          "administrator",
          "lab_technician",
        ],
      },
      is_active: { type: "boolean" },
      permissions: { type: "array", items: { type: "string" } },
      patient_id: { type: "integer", nullable: true },
      doctor_id: { type: "integer", nullable: true },
    },
    required: ["id", "name", "email", "role", "is_active", "permissions"],
  },
};
