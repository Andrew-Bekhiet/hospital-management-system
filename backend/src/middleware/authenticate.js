import { AppError } from "./error_handler.js";

export const USER_CONTEXT_SQL = `
  SELECT
    u.id,
    u.firebase_uid,
    u.email,
    u.full_name,
    u.phone,
    u.gender,
    u.is_active,
    r.code AS role,
    p.id AS patient_id,
    d.id AS doctor_id,
    COALESCE(
      array_agg(perm.code) FILTER (WHERE perm.code IS NOT NULL),
      '{}'
    ) AS permissions
  FROM users u
  JOIN roles r ON r.id = u.role_id
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
  LEFT JOIN permissions perm ON perm.id = rp.permission_id
  LEFT JOIN patients p ON p.user_id = u.id
  LEFT JOIN staff s ON s.user_id = u.id
  LEFT JOIN doctors d ON d.staff_id = s.id
  WHERE u.firebase_uid = $1
  GROUP BY u.id, r.code, p.id, d.id
`;

export function createDevTokenVerifier() {
  return async (token) => {
    if (!token.startsWith("dev:")) {
      throw new AppError(401, "Invalid authentication token.");
    }
    const uid = token.slice(4).trim();
    if (!uid) {
      throw new AppError(401, "Invalid authentication token.");
    }
    return { uid };
  };
}

export function extractBearerToken(header) {
  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError(401, "Authentication is required.");
  }
  const token = header.slice(7).trim();
  if (!token) {
    throw new AppError(401, "Authentication is required.");
  }
  return token;
}

export function createAuthenticateTokenOnly({ verifyToken }) {
  return async (req, _res, next) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      req.authClaims = await verifyToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function createAuthenticateMiddleware({ db, verifyToken }) {
  return async (req, _res, next) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      const claims = await verifyToken(token);
      const result = await db.query(USER_CONTEXT_SQL, [claims.uid]);
      const user = result.rows[0];
      if (!user) {
        throw new AppError(403, "User profile is not registered.");
      }
      if (!user.is_active) {
        throw new AppError(403, "User account is deactivated.");
      }
      req.user = {
        id: Number(user.id),
        firebaseUid: user.firebase_uid,
        email: user.email,
        name: user.full_name,
        phone: user.phone,
        gender: user.gender,
        role: user.role,
        patientId: user.patient_id ? Number(user.patient_id) : null,
        doctorId: user.doctor_id ? Number(user.doctor_id) : null,
        permissions: new Set(user.permissions),
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
