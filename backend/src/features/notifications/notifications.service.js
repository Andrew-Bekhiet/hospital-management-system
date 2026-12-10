import { AppError } from "../../middleware/error_handler.js";
import { toNotificationDto } from "./notifications.helpers.js";

export function createNotificationsService({ repo }) {
  return {
    async list(user) {
      const rows = await repo.listForUser(user.id);
      return rows.map(toNotificationDto);
    },

    async markRead(user, notificationId) {
      const row = await repo.markRead(user.id, notificationId);
      if (!row) throw new AppError(404, "Notification not found.");
      return toNotificationDto(row);
    },
  };
}
