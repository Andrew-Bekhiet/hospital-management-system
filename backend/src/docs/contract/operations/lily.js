const lilyResponse = {
  reply:
    "For a skin concern, Dermatology can help. Would you like help finding an appointment?",
  department: "Dermatology",
  needs_clarification: false,
  is_emergency: false,
};

export const lilyOperations = {
  "POST /lily/chat": {
    status: "implemented",
    operationId: "chatWithLily",
    auth: "permission",
    mode: "any",
    permissions: ["assistant.use"],
    scope: "Authenticated patient or doctor; no patient records are loaded",
    request: {
      message: "I have had an itchy rash for two days.",
      history: [
        { role: "user", text: "I have a skin problem." },
        {
          role: "lily",
          text: "Where is the problem?",
          clarifying: true,
        },
      ],
    },
    response: { status: 200, body: lilyResponse },
    errors: [400],
    notes: [
      "The caller supplies optional conversation history, oldest first; the API does not persist it. At most 12 prior turns and 1,000 characters per message are accepted.",
      "Lily uses the static hospital knowledge base and Gemini. It does not diagnose, recommend medication, or load clinical records. Messages not matched by local emergency phrase detection are sent to Gemini; do not send names, identifiers, or clinical-record details.",
      "Emergency replies include the hospital ER and ambulance phone numbers; when Gemini is unavailable, Lily returns reception and emergency contact guidance.",
    ],
  },
};
