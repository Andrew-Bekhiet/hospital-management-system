import { labOrder } from "../examples.js";

const implemented = { status: "implemented" };

export const laboratoryOperations = {
  "POST /lab-orders/{id}/release": {
    ...implemented,
    operationId: "releaseLabResult",
    auth: "permission",
    mode: "any",
    permissions: ["lab_results.release"],
    scope: "Own patients",
    request: null,
    response: { status: 200, body: labOrder },
    errors: [403, 404, 409],
    errorMessages: {
      409: "Lab result has already been released.",
    },
    notes: [
      "Only the doctor who ordered the test can release it, and only after a result file has been uploaded.",
      "Releasing sets `status` to `released`, stamps `released_at`, and inserts a `lab_result` notification for the patient.",
    ],
  },
};
