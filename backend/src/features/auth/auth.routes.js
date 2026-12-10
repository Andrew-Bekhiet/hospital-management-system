import { Router } from "express";

export function createAuthRouter({ authenticate, controller }) {
  const router = Router();

  router.post("/auth/register", controller.register);
  router.post("/auth/login", controller.login);
  router.post("/auth/password-reset", controller.requestPasswordReset);
  router.post("/auth/logout", authenticate, controller.logout);
  router.get("/auth/me", authenticate, controller.me);

  return router;
}
