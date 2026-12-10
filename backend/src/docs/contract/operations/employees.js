import { employee } from "../examples.js";

const review = { status: "in-review", reviewPr: 13 };

const createdEmployee = {
  ...employee,
  id: 7,
  name: "Dr. Nada Kamal",
  email: "nada.kamal@demo.hms",
  phone: "+20 100 000 0021",
  staff: {
    ...employee.staff,
    id: 7,
    staff_number: "D-1007",
    hired_on: "2026-12-10",
  },
  doctor: {
    id: 7,
    specialty: "Cardiology",
    license_number: "EG-2001",
  },
};

export const employeeOperations = {
  "GET /admin/employees": {
    ...review,
    operationId: "listEmployees",
    auth: "permission",
    mode: "any",
    permissions: ["users.manage"],
    scope: "Any employee account",
    request: null,
    response: { status: 200, body: { employees: [employee] } },
    errors: [400],
    notes: [
      "Filters combine: `role`, `is_active` (`true` or `false`), and `q` (name or email search).",
    ],
  },
  "POST /admin/employees": {
    ...review,
    operationId: "createEmployee",
    auth: "permission",
    mode: "all",
    permissions: ["users.manage", "staff.manage"],
    scope: "Any employee account",
    request: {
      name: "Dr. Nada Kamal",
      email: "nada.kamal@demo.hms",
      phone: "+20 100 000 0021",
      password: "correct-horse-battery-staple",
      role_code: "doctor",
      gender: "female",
      department_id: 1,
      job_title: "Cardiologist",
      hired_on: "2026-12-10",
      specialty: "Cardiology",
      license_number: "EG-2001",
    },
    response: { status: 201, body: createdEmployee },
    errors: [400, 409, 502],
    notes: [
      'Creates the Firebase account, the user, the staff profile, and, for `role_code: "doctor"`, the doctor profile.',
      "`specialty` is required for doctors; `department_id` must reference an active department.",
    ],
  },
  "PATCH /admin/employees/{id}": {
    ...review,
    operationId: "updateEmployee",
    auth: "permission",
    mode: "all",
    permissions: ["users.manage", "staff.manage"],
    scope: "Any employee account except the caller's own destructive changes",
    request: { is_active: false },
    response: { status: 200, body: { ...employee, is_active: false } },
    errors: [400, 404, 409, 502],
    notes: [
      "Provide `is_active`, `role_code`, or both. Deactivation blocks login immediately and revokes Firebase tokens.",
      "An administrator cannot deactivate their own account or change their own role.",
    ],
  },
};
