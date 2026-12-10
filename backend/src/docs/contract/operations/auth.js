import { authSession, currentUser } from "../examples.js";

const review = { status: "in-review", reviewPr: 13 };

export const authOperations = {
  "POST /auth/register": {
    ...review,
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
    ],
  },
  "POST /auth/login": {
    ...review,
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
      "Firebase Identity Toolkit checks the password; the API then loads the role and permissions from PostgreSQL.",
      "A deactivated account returns 403 even when the password is correct.",
    ],
  },
  "POST /auth/password-reset": {
    ...review,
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
    ],
  },
  "POST /auth/logout": {
    ...review,
    operationId: "logout",
    auth: "token",
    permissions: [],
    scope: "Self",
    request: null,
    response: { status: 200, body: { message: "Signed out." } },
    errors: [],
    notes: [
      "Revokes Firebase refresh tokens. Because ID tokens are verified with a revocation check, the current token stops working immediately.",
    ],
  },
  "GET /auth/me": {
    ...review,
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
