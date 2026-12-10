import { asyncHandler } from "../../middleware/error_handler.js";

export function createAuthController(service) {
  return {
    register: asyncHandler(async (req, res) => {
      const session = await service.register(req.body ?? {});
      res.status(201).json(session);
    }),

    login: asyncHandler(async (req, res) => {
      res.json(await service.login(req.body ?? {}));
    }),

    logout: asyncHandler(async (req, res) => {
      res.json(await service.logout(req.user));
    }),

    me: asyncHandler(async (req, res) => {
      res.json(await service.me(req.user));
    }),

    requestPasswordReset: asyncHandler(async (req, res) => {
      res.json(await service.requestPasswordReset(req.body ?? {}));
    }),
  };
}
