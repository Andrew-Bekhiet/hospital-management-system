import { AppError } from "./error_handler.js";

function denyUnless(condition) {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError(401, "Authentication is required."));
      return;
    }
    if (!condition(req.user)) {
      next(
        new AppError(403, "You do not have permission to perform this action."),
      );
      return;
    }
    next();
  };
}

export function requireAnyPermission(...allowedPermissions) {
  return denyUnless((user) =>
    allowedPermissions.some((code) => user.permissions.has(code)),
  );
}

export function requireAllPermissions(...requiredPermissions) {
  return denyUnless((user) =>
    requiredPermissions.every((code) => user.permissions.has(code)),
  );
}
