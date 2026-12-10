// Canonical request/response examples built from the HOS-11 demo dataset.
// Both documentation/api-contract.md and Swagger render these objects, so an
// example only ever exists in one place.

import { permissionsForRole } from "./roles.js";

export const patientProfile = {
  id: 1,
  patient_number: "P-1001",
  name: "Mariam Adel",
  email: "mariam@example.com",
  phone: "+20 100 000 0001",
  gender: "female",
  date_of_birth: "1995-05-12",
  address: "12 Nile St, Cairo",
  emergency_contact: {
    name: "Youssef Adel",
    relationship: "Brother",
    phone: "+20 100 000 0099",
  },
};

export const department = {
  id: 1,
  code: "CARD",
  name: "Cardiology",
  description: "Heart care",
  phone: "+20 2 0000 1001",
  is_active: true,
};

export const schedule = {
  id: 1,
  day_of_week: 1,
  day_name: "Monday",
  start_time: "09:00",
  end_time: "11:00",
  slot_minutes: 30,
  valid_from: "2026-01-01",
  valid_to: null,
  is_active: true,
};

export const doctor = {
  id: 1,
  name: "Dr. Hana Mostafa",
  email: "hana.mostafa@demo.hms",
  phone: "+20 100 000 0011",
  gender: "female",
  specialty: "Cardiology",
  license_number: "EG-1001",
  department: { id: 1, code: "CARD", name: "Cardiology" },
  working_days: [1, 3],
  schedules: [schedule],
};

export const doctorSchedule = {
  doctor_id: 1,
  doctor_name: "Dr. Hana Mostafa",
  specialty: "Cardiology",
  department: { id: 1, code: "CARD", name: "Cardiology" },
  timezone: "Africa/Cairo",
  working_days: [1, 3],
  schedules: [schedule],
};

export const slots = {
  doctor_id: 1,
  date: "2026-12-14",
  timezone: "Africa/Cairo",
  slots: [
    {
      starts_at: "2026-12-14T07:00:00.000Z",
      ends_at: "2026-12-14T07:30:00.000Z",
      slot_minutes: 30,
    },
    {
      starts_at: "2026-12-14T07:30:00.000Z",
      ends_at: "2026-12-14T08:00:00.000Z",
      slot_minutes: 30,
    },
  ],
};

export const medicalSummary = {
  patient_id: 1,
  patient_number: "P-1001",
  encounters: [
    {
      id: 1,
      visit_date: "2026-12-07",
      doctor: { id: 1, name: "Dr. Hana Mostafa" },
      record_file_name: "visit-2026-12-07.pdf",
    },
  ],
  prescriptions: [
    {
      id: 1,
      prescribed_on: "2026-12-07",
      doctor: { id: 1, name: "Dr. Hana Mostafa" },
      items: [
        {
          medication: "Amoxicillin",
          dosage: "500 mg",
          instructions: "Every 8 hours",
        },
      ],
    },
  ],
  lab_orders: [
    {
      id: 1,
      test_name: "Complete Blood Count",
      ordered_on: "2026-12-07",
      status: "released",
      doctor: { id: 1, name: "Dr. Hana Mostafa" },
      result: { released_on: "2026-12-09", file_name: "cbc.pdf" },
    },
  ],
};

export const appointment = {
  id: 1,
  patient_id: 1,
  doctor: {
    id: 1,
    name: "Dr. Hana Mostafa",
    specialty: "Cardiology",
    department: "Cardiology",
  },
  patient: { id: 1, name: "Mariam Adel", patient_number: "P-1001" },
  starts_at: "2026-12-14T07:00:00.000Z",
  ends_at: "2026-12-14T07:30:00.000Z",
  status: "confirmed",
  reason: "Follow-up",
  queue_number: null,
  queue_status: null,
};

export const appointmentSchedule = {
  view: "daily",
  start_date: "2026-12-14",
  end_date: "2026-12-14",
  timezone: "Africa/Cairo",
  appointments: [appointment],
};

export const queueEntry = {
  id: 1,
  appointment_id: 1,
  queue_date: "2026-12-14",
  queue_number: 1,
  status: "waiting",
  position: 1,
  ahead_count: 0,
  estimated_wait_minutes: 0,
  doctor: {
    id: 1,
    name: "Dr. Hana Mostafa",
    specialty: "Cardiology",
  },
  patient: { id: 1, name: "Mariam Adel", patient_number: "P-1001" },
  checked_in_at: "2026-12-10T14:12:35.743Z",
  called_at: null,
  completed_at: null,
};

export const queueTicket = {
  id: 1,
  queue_number: 1,
  status: "waiting",
  position: 1,
  estimated_wait_minutes: 0,
  doctor_name: "Dr. Hana Mostafa",
};

export const notification = {
  id: 1,
  type: "booking",
  title: "Appointment booked",
  body: "Your appointment with Dr. Hana Mostafa is booked.",
  is_read: false,
  read_at: null,
  created_at: "2026-12-09T08:00:00.000Z",
};

export const labOrder = {
  id: 2,
  status: "released",
  ordered_at: "2026-12-08T09:00:00.000Z",
  released_at: "2026-12-10T14:12:35.748Z",
  lab_test: { code: "LFT", name: "Liver Function Test" },
  patient: { id: 2, name: "Salma Fathy" },
};

export const statistics = {
  range: {
    from: "2026-12-07",
    to: "2026-12-10",
    timezone: "Africa/Cairo",
  },
  appointments_per_day: [
    { date: "2026-12-07", count: 2 },
    { date: "2026-12-08", count: 1 },
    { date: "2026-12-09", count: 1 },
    { date: "2026-12-10", count: 0 },
  ],
  appointments_per_department: [
    {
      department_id: 1,
      department_code: "CARD",
      department_name: "Cardiology",
      count: 3,
    },
    {
      department_id: 2,
      department_code: "DERM",
      department_name: "Dermatology",
      count: 1,
    },
  ],
  no_shows: 0,
  patient_count: 2,
};

export const employee = {
  id: 1,
  name: "Dr. Hana Mostafa",
  email: "hana.mostafa@demo.hms",
  phone: "+20 100 000 0011",
  gender: "female",
  role: "doctor",
  is_active: true,
  staff: {
    id: 1,
    staff_number: "D-1001",
    job_title: "Cardiologist",
    hired_on: "2024-09-01",
    department: { id: 1, code: "CARD", name: "Cardiology" },
  },
  doctor: {
    id: 1,
    specialty: "Cardiology",
    license_number: "EG-1001",
  },
};

export const authSession = {
  access_token: "eyJhbGciOiJSUzI1NiIsImtpZCI6ImRlbW8ifQ.example.signature",
  token_type: "Bearer",
  expires_in: 3600,
  user: {
    id: 1,
    name: "Mariam Adel",
    email: "mariam@example.com",
    role: "patient",
    permissions: permissionsForRole("patient"),
  },
};

export const currentUser = {
  id: 1,
  name: "Mariam Adel",
  email: "mariam@example.com",
  phone: "+20 100 000 0001",
  gender: "female",
  role: "patient",
  is_active: true,
  permissions: permissionsForRole("patient"),
  patient_id: 1,
  doctor_id: null,
};
