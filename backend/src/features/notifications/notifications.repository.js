const NOTIFICATION_COLUMNS = `
  id, type, title, body, read_at, created_at
`;

export function createNotificationsRepository(db) {
  return {
    async listForUser(userId, client = db) {
      const result = await client.query(
        `SELECT ${NOTIFICATION_COLUMNS}
         FROM notifications
         WHERE user_id = $1
         ORDER BY created_at DESC, id DESC`,
        [userId],
      );
      return result.rows;
    },

    async markRead(userId, notificationId, client = db) {
      const result = await client.query(
        `UPDATE notifications
         SET read_at = COALESCE(read_at, now()), updated_at = now()
         WHERE id = $1 AND user_id = $2
         RETURNING ${NOTIFICATION_COLUMNS}`,
        [notificationId, userId],
      );
      return result.rows[0] ?? null;
    },

    async insertNotification(notification, client = db) {
      const result = await client.query(
        `INSERT INTO notifications (user_id, type, title, body)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          notification.userId,
          notification.type,
          notification.title,
          notification.body,
        ],
      );
      return Number(result.rows[0].id);
    },
  };
}
