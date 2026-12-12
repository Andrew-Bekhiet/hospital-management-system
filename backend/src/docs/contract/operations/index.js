import { appointmentOperations } from "./appointments.js";
import { authOperations } from "./auth.js";
import { departmentOperations } from "./departments.js";
import { doctorOperations } from "./doctors.js";
import { employeeOperations } from "./employees.js";
import { laboratoryOperations } from "./laboratory.js";
import { lilyOperations } from "./lily.js";
import { notificationOperations } from "./notifications.js";
import { patientOperations } from "./patients.js";
import { queueOperations } from "./queue.js";
import { recordOperations } from "./records.js";
import { statisticsOperations } from "./statistics.js";
import { systemOperations } from "./system.js";

export const OPERATIONS = {
  ...systemOperations,
  ...authOperations,
  ...employeeOperations,
  ...patientOperations,
  ...departmentOperations,
  ...doctorOperations,
  ...appointmentOperations,
  ...queueOperations,
  ...notificationOperations,
  ...laboratoryOperations,
  ...recordOperations,
  ...lilyOperations,
  ...statisticsOperations,
};

export const IN_REVIEW_OPERATIONS = Object.entries(OPERATIONS)
  .filter(([, operation]) => operation.status === "in-review")
  .map(([key]) => key);

export const API_TAGS = [
  { name: "System", description: "Service liveness." },
  {
    name: "Auth",
    description: "Firebase sign-in, session, and password reset.",
  },
  { name: "Employees", description: "Administrator employee accounts." },
  {
    name: "Patients",
    description:
      "Patient profiles, search, walk-in registration, the medical summary, and visit record downloads.",
  },
  { name: "Departments", description: "Department directory." },
  { name: "Doctors", description: "Doctor directory and recurring schedules." },
  {
    name: "Appointments",
    description: "Slots, booking, reschedule, status, and cancellation.",
  },
  { name: "Queue", description: "Check-in and the daily queue board." },
  { name: "Notifications", description: "The caller's in-app notifications." },
  {
    name: "Laboratory",
    description: "Lab result release and result downloads.",
  },
  { name: "Statistics", description: "Administrator dashboard counts." },
  {
    name: "Lily",
    description:
      "Authenticated hospital-assistant chat and emergency guidance.",
  },
];
