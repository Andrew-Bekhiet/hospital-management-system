import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createLilyRouter({ authenticate, controller }) {
  const router = Router();
  const useAssistant = requireAnyPermission("assistant.use");

  router.post("/lily/chat", authenticate, useAssistant, controller.chat);

  return router;
}
