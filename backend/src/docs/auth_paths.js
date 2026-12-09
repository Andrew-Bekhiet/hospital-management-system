const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const authPaths = {
  "/auth/register": {
    post: {
      tags: ["Auth"],
      security: [],
      summary: "Register a patient account",
      description:
        "Creates the Firebase account, the PostgreSQL user, and the patient profile in one flow. Available to the public; the role is always patient.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/RegisterRequest" },
          },
        },
      },
      responses: {
        201: {
          description: "Account created and signed in",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuthSession" },
            },
          },
        },
        400: jsonError,
        409: jsonError,
      },
    },
  },
  "/auth/login": {
    post: {
      tags: ["Auth"],
      security: [],
      summary: "Sign in with email and password",
      description:
        "Authenticates through Firebase Identity Toolkit, verifies the ID token, then loads the role and permissions from PostgreSQL. Deactivated accounts are rejected.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/LoginRequest" },
          },
        },
      },
      responses: {
        200: {
          description: "Signed in",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuthSession" },
            },
          },
        },
        400: jsonError,
        401: jsonError,
        403: jsonError,
        429: jsonError,
      },
    },
  },
  "/auth/logout": {
    post: {
      tags: ["Auth"],
      summary: "Sign out the current token session",
      description:
        "Revokes the user's Firebase refresh tokens and, because tokens are verified with revocation checks, invalidates existing ID tokens for this API.",
      responses: {
        200: {
          description: "Signed out",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/MessageResponse" },
            },
          },
        },
        401: jsonError,
        403: jsonError,
      },
    },
  },
  "/auth/me": {
    get: {
      tags: ["Auth"],
      summary: "Get the current user, role and permissions",
      responses: {
        200: {
          description: "Current user",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CurrentUser" },
            },
          },
        },
        401: jsonError,
        403: jsonError,
      },
    },
  },
  "/auth/password-reset": {
    post: {
      tags: ["Auth"],
      security: [],
      summary: "Request a Firebase password-reset email",
      description:
        "Always returns the same message so the endpoint cannot be used to discover registered emails.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/PasswordResetRequest" },
          },
        },
      },
      responses: {
        200: {
          description: "Reset request accepted",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/MessageResponse" },
            },
          },
        },
        400: jsonError,
      },
    },
  },
};
