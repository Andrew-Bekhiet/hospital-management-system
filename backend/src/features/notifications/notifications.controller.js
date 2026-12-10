import { asyncHandler } from "../../middleware/error_handler.js";
import { parsePositiveInt } from "../../utils/validation.js";

export function createNotificationsController(service) {
  return {
    list: asyncHandler(async (req, res) => {
      res.json(await service.list(req.user));
    }),

    markRead: asyncHandler(async (req, res) => {
      const notificationId = parsePositiveInt(req.params.id, "id");
      res.json(await service.markRead(req.user, notificationId));
    }),
  };
}
