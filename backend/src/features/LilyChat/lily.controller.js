import { AppError, asyncHandler } from "../../middleware/error_handler.js";

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_LENGTH = 12;
const MAX_HISTORY_MESSAGE_LENGTH = 1000;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function addFieldError(errors, field, message) {
  errors[field] = [message];
}

function validateClarifying(item, role, field, errors) {
  if (item.clarifying === undefined) return;
  if (typeof item.clarifying !== "boolean") {
    addFieldError(
      errors,
      `${field}.clarifying`,
      "Clarifying must be a boolean.",
    );
    return;
  }
  if (role !== "lily") {
    addFieldError(
      errors,
      `${field}.clarifying`,
      "Clarifying is only valid on Lily messages.",
    );
  }
}

function parseHistoryMessage(item, index, errors) {
  const field = `history.${index}`;
  if (!isRecord(item)) {
    addFieldError(errors, field, "History message must be an object.");
    return null;
  }

  const role = item.role;
  const text = typeof item.text === "string" ? item.text.trim() : "";
  if (role !== "user" && role !== "lily") {
    addFieldError(errors, `${field}.role`, "Role must be user or lily.");
  }
  if (!text) {
    addFieldError(errors, `${field}.text`, "Text is required.");
  } else if (text.length > MAX_HISTORY_MESSAGE_LENGTH) {
    addFieldError(
      errors,
      `${field}.text`,
      `Text must be at most ${MAX_HISTORY_MESSAGE_LENGTH} characters.`,
    );
  }
  validateClarifying(item, role, field, errors);
  return {
    role,
    text,
    ...(item.clarifying === undefined ? {} : { clarifying: item.clarifying }),
  };
}

function parseHistory(history, errors) {
  if (history === undefined) return [];
  if (!Array.isArray(history)) {
    addFieldError(errors, "history", "History must be an array.");
    return [];
  }
  if (history.length > MAX_HISTORY_LENGTH) {
    addFieldError(
      errors,
      "history",
      `History must contain at most ${MAX_HISTORY_LENGTH} messages.`,
    );
    return [];
  }
  return history.map((item, index) => parseHistoryMessage(item, index, errors));
}

function parseChatRequest(body) {
  const errors = {};
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) {
    addFieldError(errors, "message", "Message is required.");
  } else if (message.length > MAX_MESSAGE_LENGTH) {
    addFieldError(
      errors,
      "message",
      `Message must be at most ${MAX_MESSAGE_LENGTH} characters.`,
    );
  }
  const history = parseHistory(body?.history, errors);
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, "Request validation failed.", errors);
  }
  return { message, history };
}

export function createLilyController(service) {
  return {
    chat: asyncHandler(async (req, res) => {
      const { message, history } = parseChatRequest(req.body);
      res.json(await service.answerPatient(message, history));
    }),
  };
}
