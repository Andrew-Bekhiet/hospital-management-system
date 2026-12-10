import { authSession, currentUser } from "../examples.js";

export const authOperations = {
  "POST /auth/register": {
    status: "implemented",
    operationId: "registerPatientAccount",
    auth: "public",
    permissions: [],
    scope: "Public",
    request: {
      name: "Mariam Adel",
      email: "mariam@example.com",
      phone: "+20 100 000 0001",
      password: "correct-horse-battery-staple",
      gender: "female",
      date_of_birth: "1995-05-12",
      address: "12 Nile St, Cairo",
      emergency_contact: {
        name: "Youssef Adel",
        relationship: "Brother",
        phone: "+20 100 000 0099",
      },
    },
    response: { status: 201, body: authSession },
    errors: [400, 409, 502],
    notes: [
      "Creates the Firebase account, the PostgreSQL user, and the patient profile in one flow.",
      "The role is always `patient`; a role cannot be supplied in the body.",
      "Returns `201` with `access_token` and the authenticated user. `user` includes `id`, `name`, `role`, `email`, and `permissions`; a client that only needs `id`, `name`, and `role` may ignore the extra fields.",
    ],
  },
  "POST /auth/login": {
    status: "implemented",
    operationId: "login",
    auth: "public",
    permissions: [],
    scope: "Public",
    request: {
      email: "mariam@example.com",
      password: "correct-horse-battery-staple",
    },
    response: { status: 200, body: authSession },
    errors: [400, 401, 403, 429, 502],
    notes: [
      "Returns `200` with the same session shape as registration: `access_token`, `token_type`, `expires_in`, and `user`. `user` includes `id`, `name`, `role`, `email`, and `permissions`.",
      "Firebase Identity Toolkit checks the password; the API then loads the role and permissions from PostgreSQL.",
      "A deactivated account returns 403 even when the password is correct.",
    ],
  },
  "POST /auth/password-reset": {
    status: "implemented",
    operationId: "requestPasswordReset",
    auth: "public",
    permissions: [],
    scope: "Public",
    request: { email: "mariam@example.com" },
    response: {
      status: 200,
      body: {
        message:
          "If an account exists for that email, we have sent a reset link.",
      },
    },
    errors: [400, 502],
    notes: [
      "The response is identical for registered and unregistered emails so the endpoint cannot be used for enumeration.",
      "The email contains a Firebase password-reset link. There is no OTP step in the API or the app.",
    ],
  },
  "POST /auth/logout": {
    status: "implemented",
    operationId: "logout",
    auth: "token",
    permissions: [],
    scope: "Self",
    request: null,
    response: { status: 200, body: { message: "Signed out." } },
    errors: [],
    notes: [
      "Optional for clients: deleting the stored token on the device signs the user out. Calling this endpoint additionally revokes Firebase refresh tokens, so the token cannot be reused.",
      "Returns `{message}`; there is no session body to keep.",
    ],
  },
  "GET /auth/me": {
    status: "implemented",
    operationId: "getCurrentUser",
    auth: "token",
    permissions: [],
    scope: "Self",
    request: null,
    response: { status: 200, body: currentUser },
    errors: [],
    notes: [
      "Returns the PostgreSQL role, the effective permission codes, and the linked `patient_id` or `doctor_id` when present.",
    ],
  },
};
