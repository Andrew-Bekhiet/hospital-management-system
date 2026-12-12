const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

const idParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "integer" },
};

function pdfResponse(description) {
  return {
    description,
    headers: {
      "Content-Disposition": {
        description: 'inline; filename="<stored file name>"',
        schema: { type: "string" },
      },
    },
    content: {
      "application/pdf": {
        schema: { type: "string", format: "binary" },
      },
    },
  };
}

export const recordPaths = {
  "/encounters/{id}/record": {
    get: {
      tags: ["Patients"],
      summary: "Download the visit record PDF of an encounter",
      parameters: [idParameter],
      responses: {
        200: pdfResponse("Visit record PDF"),
        401: jsonError,
        403: jsonError,
        404: jsonError,
      },
    },
  },
  "/lab-orders/{id}/result": {
    get: {
      tags: ["Laboratory"],
      summary: "Download the result PDF of a lab order",
      parameters: [idParameter],
      responses: {
        200: pdfResponse("Lab result PDF"),
        401: jsonError,
        403: jsonError,
        404: jsonError,
      },
    },
  },
};
