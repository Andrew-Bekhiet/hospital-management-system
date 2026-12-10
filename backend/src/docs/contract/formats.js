// The one success shape and the one error shape used by every endpoint.
// The generated documentation and the OpenAPI document both read this file.

export const SUCCESS_FORMAT = {
  summary:
    'A successful response is the resource itself, never wrapped in a success/data envelope. Collections use a named array (`{ "patients": [] }`) or, where the resource is already a list, a bare array. Deletes and empty lookups use 204 No Content with no body.',
  kinds: [
    {
      kind: "Single resource",
      example: {
        id: 1,
        code: "CARD",
        name: "Cardiology",
        description: "Heart care",
        phone: "+20 2 0000 1001",
        is_active: true,
      },
    },
    {
      kind: "Named collection",
      example: {
        patients: [
          {
            id: 1,
            patient_number: "P-1001",
            name: "Mariam Adel",
          },
        ],
      },
    },
    {
      kind: "Bare array",
      example: [
        {
          id: 1,
          type: "booking",
          title: "Appointment booked",
          is_read: false,
        },
      ],
    },
    {
      kind: "No content",
      example: null,
      description: "204 No Content. The response has no body.",
    },
  ],
  statuses: [
    { code: 200, meaning: "Read or update succeeded; JSON body." },
    { code: 201, meaning: "Resource created; JSON body." },
    { code: 204, meaning: "Action succeeded; empty body." },
  ],
  rules: [
    "No success response returns a `success`, `data`, `error`, or `errors` wrapper.",
    "JSON field names are `snake_case`; every `id` is an integer, and human-readable numbers such as `patient_number` are separate string fields.",
    "Responses may include read-only fields the client does not use. Clients must ignore unknown keys; removing or renaming a documented field is a breaking change.",
    "Timestamps are ISO 8601 UTC strings (`2026-12-14T07:00:00.000Z`); dates are `YYYY-MM-DD`; times are `HH:MM`.",
    "The API interprets schedules, queue dates, and visit dates in `Africa/Cairo`.",
  ],
};

export const ERROR_FORMAT = {
  summary:
    "Every non-2xx JSON response has exactly this shape. `message` is a human-readable sentence safe to show to the user. `errors` is optional and appears when the server has field-level validation messages: each key is a field path and each value is an array of messages.",
  schema: {
    type: "object",
    required: ["message"],
    properties: {
      message: { type: "string" },
      errors: {
        type: "object",
        additionalProperties: { type: "array", items: { type: "string" } },
      },
    },
  },
  example: { message: "Appointment not found." },
  errorsExample: {
    message: "Request validation failed.",
    errors: {
      "emergency_contact.phone": ["Emergency contact phone is required."],
    },
  },
  statuses: [
    {
      code: 400,
      when: "The body, query string, path parameter, or JSON syntax is invalid.",
    },
    {
      code: 401,
      when: "The Authorization header is missing, malformed, expired, or revoked.",
    },
    {
      code: 403,
      when: "The token is valid but the role, permission, or ownership check denies the action.",
    },
    {
      code: 404,
      when: "The resource does not exist, or it belongs to another user and is intentionally hidden.",
    },
    {
      code: 409,
      when: "The request conflicts with current state: duplicate, double booking, already released.",
    },
    {
      code: 422,
      when: "The requested time does not match an available doctor schedule slot.",
    },
    {
      code: 429,
      when: "Authentication throttling rejected the attempt; back off and retry later.",
    },
    {
      code: 500,
      when: "An unexpected server error occurred; no internal details are exposed.",
    },
    {
      code: 502,
      when: "The Firebase authentication service is unavailable.",
    },
  ],
  rules: [
    "There is no nested `error` object and no `success: false` flag.",
    "`errors` keys are field paths. Nested fields use dotted keys such as `emergency_contact.phone`.",
    "When `errors` is absent, display `message`.",
    "A body that is not valid JSON returns `400` with the same shape.",
    "The API never returns a stack trace, SQL text, or an internal path.",
  ],
};

export const STANDARD_ERRORS = {
  400: "Request validation failed.",
  401: "Authentication is required.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  409: "The request conflicts with the current state of the resource.",
  422: "Requested time does not match an available doctor schedule slot.",
  429: "Too many attempts. Try again later.",
  500: "Internal server error.",
  502: "Authentication service is unavailable.",
};

export function errorBody(status, message = STANDARD_ERRORS[status]) {
  return { message };
}
