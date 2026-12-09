import { AppError } from "./error_handler.js";

export function requireAnyPermission(...allowedPermissions) {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError(401, "Authentication is required."));
      return;
    }
    const hasPermission = allowedPermissions.some((code) =>
      req.user.permissions.has(code),
    );
    if (!hasPermission) {
      next(
        new AppError(403, "You do not have permission to perform this action."),
      );
      return;
    }
    next();
  };
}
