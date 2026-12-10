import { department } from "../examples.js";

const departmentReadPermissions = [
  "doctors.read",
  "departments.manage",
  "patients.read",
];

export const departmentOperations = {
  "GET /departments": {
    operationId: "listDepartments",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: departmentReadPermissions,
    scope: "All departments",
    request: null,
    response: { status: 200, body: { departments: [department] } },
    errors: [],
    notes: [
      "Without `include_inactive=true`, only active departments are returned.",
      "All five roles can read the directory: patients and doctors through `doctors.read`, receptionists and administrators through either read, laboratory technicians through `patients.read`.",
    ],
  },
  "GET /departments/{id}": {
    operationId: "getDepartmentById",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: departmentReadPermissions,
    scope: "All departments",
    request: null,
    response: { status: 200, body: department },
    errors: [404],
  },
  "POST /departments": {
    operationId: "createDepartment",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["departments.manage"],
    scope: "All departments",
    request: {
      code: "NEURO",
      name: "Neurology",
      description: "Brain and nerve care",
      phone: "+20 2 0000 1003",
    },
    response: {
      status: 201,
      body: {
        id: 3,
        code: "NEURO",
        name: "Neurology",
        description: "Brain and nerve care",
        phone: "+20 2 0000 1003",
        is_active: true,
      },
    },
    errors: [400, 409],
    notes: ["`code` is stored upper-case and must be unique."],
  },
  "PATCH /departments/{id}": {
    operationId: "updateDepartment",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["departments.manage"],
    scope: "All departments",
    request: {
      name: "Neurology and Stroke",
      description: "Brain, nerve, and stroke care",
      phone: "+20 2 0000 1003",
      is_active: true,
    },
    response: {
      status: 200,
      body: {
        ...department,
        id: 3,
        code: "NEURO",
        name: "Neurology and Stroke",
        description: "Brain, nerve, and stroke care",
        phone: "+20 2 0000 1003",
      },
    },
    errors: [400, 404, 409],
    notes: ["Only the supplied fields change; `code` cannot be changed."],
  },
};
