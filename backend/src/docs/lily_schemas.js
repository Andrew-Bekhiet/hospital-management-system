export const lilySchemas = {
  LilyChatMessage: {
    type: "object",
    required: ["role", "text"],
    properties: {
      role: { type: "string", enum: ["user", "lily"] },
      text: { type: "string", minLength: 1, maxLength: 1000 },
      clarifying: {
        type: "boolean",
        description:
          "Set on Lily messages that ask a clarifying question; not valid on user messages.",
      },
    },
  },
  LilyChatRequest: {
    type: "object",
    required: ["message"],
    properties: {
      message: { type: "string", minLength: 1, maxLength: 1000 },
      history: {
        type: "array",
        maxItems: 12,
        items: { $ref: "#/components/schemas/LilyChatMessage" },
        description:
          "Optional preceding turns, oldest first. This history is supplied by the client and is not stored by the API.",
      },
    },
  },
  LilyChatResponse: {
    type: "object",
    required: ["reply", "department", "needs_clarification", "is_emergency"],
    properties: {
      reply: { type: "string" },
      department: {
        type: "string",
        enum: [
          "Dermatology",
          "Cardiology",
          "Orthopedics",
          "Pediatrics",
          "Ophthalmology",
          "Internal Medicine",
        ],
        nullable: true,
      },
      needs_clarification: { type: "boolean" },
      is_emergency: { type: "boolean" },
      er_phone: { type: "string" },
      ambulance_phone: { type: "string" },
    },
  },
};
