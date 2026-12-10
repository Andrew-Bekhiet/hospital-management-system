// Single source of truth for the five roles and the 40 ratified permissions.
// Mirrors database/seed/roles_and_permissions.sql and erd.md section 6.4;
// backend/test/api_contract.test.js fails if the three drift apart.

export const ROLES = [
  {
    code: "patient",
    label: "Patient",
    description:
      "Own profile, appointments, clinical records, notifications, and the Lily assistant; browses doctors and schedules to book.",
  },
  {
    code: "doctor",
    label: "Doctor",
    description:
      "Own appointments and schedule view; clinical records, prescriptions, lab orders, and result release.",
  },
  {
    code: "receptionist",
    label: "Receptionist",
    description:
      "Patient registration, booking, rescheduling, cancellation, check-in, and queue management.",
  },
  {
    code: "administrator",
    label: "Administrator",
    description:
      "Users, roles, staff, doctors, departments, schedules, and statistics.",
  },
  {
    code: "lab_technician",
    label: "Lab Technician",
    description:
      "Lab order queue, status updates, and result uploads; cannot release results.",
  },
];

export const ROLE_CODES = ROLES.map((role) => role.code);

export const MODULE_LABELS = {
  users: "Users and roles",
  roles: "Users and roles",
  staff: "Users and roles",
  departments: "Directory",
  doctors: "Directory",
  schedules: "Directory",
  patients: "Patients",
  appointments: "Appointments",
  queue: "Queue",
  encounters: "Clinical records",
  prescriptions: "Clinical records",
  lab_orders: "Laboratory",
  lab_results: "Laboratory",
  notifications: "Cross-cutting",
  statistics: "Cross-cutting",
  assistant: "Cross-cutting",
};

export const PERMISSIONS = [
  { code: "users.manage", module: "users", roles: ["administrator"] },
  { code: "roles.manage", module: "roles", roles: ["administrator"] },
  { code: "staff.manage", module: "staff", roles: ["administrator"] },
  {
    code: "departments.manage",
    module: "departments",
    roles: ["administrator"],
  },
  {
    code: "doctors.read",
    module: "doctors",
    roles: ["patient", "doctor", "receptionist", "administrator"],
  },
  { code: "doctors.manage", module: "doctors", roles: ["administrator"] },
  {
    code: "schedules.read",
    module: "schedules",
    roles: ["patient", "doctor", "receptionist", "administrator"],
  },
  { code: "schedules.manage", module: "schedules", roles: ["administrator"] },
  { code: "patients.read_own", module: "patients", roles: ["patient"] },
  { code: "patients.update_own", module: "patients", roles: ["patient"] },
  {
    code: "patients.read",
    module: "patients",
    roles: ["doctor", "receptionist", "administrator", "lab_technician"],
  },
  {
    code: "patients.manage",
    module: "patients",
    roles: ["receptionist", "administrator"],
  },
  {
    code: "appointments.read_own",
    module: "appointments",
    roles: ["patient", "doctor"],
  },
  {
    code: "appointments.read_all",
    module: "appointments",
    roles: ["receptionist", "administrator"],
  },
  {
    code: "appointments.create",
    module: "appointments",
    roles: ["patient", "receptionist"],
  },
  {
    code: "appointments.reschedule_own",
    module: "appointments",
    roles: ["patient"],
  },
  {
    code: "appointments.reschedule_any",
    module: "appointments",
    roles: ["receptionist"],
  },
  {
    code: "appointments.update_status_own",
    module: "appointments",
    roles: ["doctor"],
  },
  {
    code: "appointments.update_status_any",
    module: "appointments",
    roles: ["receptionist"],
  },
  {
    code: "appointments.cancel_own",
    module: "appointments",
    roles: ["patient"],
  },
  {
    code: "appointments.cancel_any",
    module: "appointments",
    roles: ["receptionist"],
  },
  { code: "queue.read_own", module: "queue", roles: ["patient", "doctor"] },
  { code: "queue.manage", module: "queue", roles: ["receptionist"] },
  {
    code: "encounters.read_own",
    module: "encounters",
    roles: ["patient"],
  },
  { code: "encounters.read", module: "encounters", roles: ["doctor"] },
  { code: "encounters.create", module: "encounters", roles: ["doctor"] },
  {
    code: "prescriptions.read_own",
    module: "prescriptions",
    roles: ["patient"],
  },
  { code: "prescriptions.read", module: "prescriptions", roles: ["doctor"] },
  { code: "prescriptions.create", module: "prescriptions", roles: ["doctor"] },
  {
    code: "lab_orders.read_own",
    module: "lab_orders",
    roles: ["patient"],
  },
  {
    code: "lab_orders.read",
    module: "lab_orders",
    roles: ["doctor", "lab_technician"],
  },
  { code: "lab_orders.create", module: "lab_orders", roles: ["doctor"] },
  {
    code: "lab_orders.update_status",
    module: "lab_orders",
    roles: ["lab_technician"],
  },
  {
    code: "lab_results.read_own",
    module: "lab_results",
    roles: ["patient"],
  },
  {
    code: "lab_results.read",
    module: "lab_results",
    roles: ["doctor", "lab_technician"],
  },
  {
    code: "lab_results.upload",
    module: "lab_results",
    roles: ["lab_technician"],
  },
  { code: "lab_results.release", module: "lab_results", roles: ["doctor"] },
  {
    code: "notifications.read_own",
    module: "notifications",
    roles: ROLE_CODES,
  },
  { code: "statistics.read", module: "statistics", roles: ["administrator"] },
  { code: "assistant.use", module: "assistant", roles: ["patient", "doctor"] },
];

const grantsByCode = new Map(
  PERMISSIONS.map((permission) => [permission.code, new Set(permission.roles)]),
);

export function rolesWithPermission(code) {
  return ROLES.filter((role) => grantsByCode.get(code)?.has(role.code)).map(
    (role) => role.code,
  );
}

export function rolesForPermissions(permissions = [], mode = "any") {
  if (permissions.length === 0) return [];
  return ROLES.filter((role) => {
    const checks = permissions.map((code) =>
      grantsByCode.get(code)?.has(role.code),
    );
    return mode === "all" ? checks.every(Boolean) : checks.some(Boolean);
  }).map((role) => role.code);
}

export function permissionsForRole(roleCode) {
  return PERMISSIONS.filter((permission) => permission.roles.includes(roleCode))
    .map((permission) => permission.code)
    .sort();
}

export function roleLabel(code) {
  return ROLES.find((role) => role.code === code)?.label ?? code;
}

export function moduleLabel(code) {
  return MODULE_LABELS[code] ?? code;
}

export function permissionModules() {
  const order = [];
  const groups = new Map();
  for (const permission of PERMISSIONS) {
    const label = moduleLabel(permission.module);
    if (!groups.has(label)) {
      groups.set(label, []);
      order.push(label);
    }
    groups.get(label).push(permission);
  }
  return order.map((label) => ({ label, permissions: groups.get(label) }));
}
