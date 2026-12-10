import { withTransaction } from "../../db/pool.js";
import { AppError } from "../../middleware/error_handler.js";
import { labResultNotification } from "../notifications/notifications.messages.js";
import { toLabOrderDto } from "./lab.helpers.js";

export function createLabService({ db, repo, notificationsRepo }) {
  return {
    async releaseResult({ user, labOrderId }) {
      const order = await repo.findOrderById(labOrderId);
      if (!order) throw new AppError(404, "Lab order not found.");
      if (!user.doctorId || Number(order.doctor_id) !== user.doctorId) {
        throw new AppError(
          403,
          "You can only release results for your own patients.",
        );
      }
      if (order.status === "released" || order.released_at) {
        throw new AppError(409, "Lab result has already been released.");
      }
      if (!order.result_id) {
        throw new AppError(409, "Lab result has not been uploaded yet.");
      }

      const updated = await withTransaction(db, async (client) => {
        const released = await repo.releaseResult(
          {
            labOrderId,
            doctorId: user.doctorId,
            releasedAt: new Date(),
          },
          client,
        );
        if (!released) {
          throw new AppError(409, "Lab result has already been released.");
        }
        await notificationsRepo.insertNotification(
          labResultNotification(order),
          client,
        );
        return repo.findOrderById(labOrderId, client);
      });

      return toLabOrderDto(updated);
    },
  };
}
