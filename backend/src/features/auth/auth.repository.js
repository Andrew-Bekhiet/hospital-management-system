import { USER_CONTEXT_SQL } from "../../middleware/authenticate.js";

const USER_BY_EMAIL_SQL = `
  SELECT id, firebase_uid, email, full_name, is_active
  FROM users
  WHERE email = $1
`;

export function createAuthRepository(db) {
  return {
    async findUserByEmail(email, client = db) {
      const result = await client.query(USER_BY_EMAIL_SQL, [email]);
      return result.rows[0] ?? null;
    },

    async findContextByUid(firebaseUid, client = db) {
      const result = await client.query(USER_CONTEXT_SQL, [firebaseUid]);
      return result.rows[0] ?? null;
    },
  };
}
