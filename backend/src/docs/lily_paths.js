const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const lilyPaths = {
  "/lily/chat": {
    post: {
      tags: ["Lily"],
      summary: "Send a message to Lily, the hospital assistant",
      description:
        "Uses the static hospital knowledge base and Gemini to answer reception questions, suggest a department, or give emergency contact instructions. It does not diagnose, recommend medication, load clinical records, or persist chat history. Messages not matched by local emergency phrase detection are sent to Gemini. Do not send names, identifiers, or clinical-record details.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/LilyChatRequest" },
          },
        },
      },
      responses: {
        200: {
          description: "Lily's reply",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LilyChatResponse" },
            },
          },
        },
        400: jsonError,
        401: jsonError,
        403: jsonError,
      },
    },
  },
};
