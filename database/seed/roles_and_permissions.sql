-- Hospital Management System — HOS-9 reference data
--
-- Seeds the five built-in roles and the 40 ratified permission codes, then
-- grants the permissions exactly as recorded in the role matrix in
-- documentation/database/erd.md section 6.4.
--
-- Run after database/schema.sql:
--   psql -v ON_ERROR_STOP=1 -d hms -f database/seed/roles_and_permissions.sql
--
-- Idempotent: existing codes are left untouched, so re-running does not
-- overwrite local edits. Roles are marked is_system = true and cannot be
-- removed through the API.

BEGIN;

INSERT INTO roles (code, name, description, is_system) VALUES
    ('patient', 'Patient',
     'Own profile, appointments, clinical records, notifications, and the Lily assistant; browses doctors and schedules to book.',
     true),
    ('doctor', 'Doctor',
     'Own appointments and schedule view; clinical records, prescriptions, lab orders, and result release.',
     true),
    ('receptionist', 'Receptionist',
     'Patient registration, booking, rescheduling, cancellation, check-in, and queue management.',
     true),
    ('administrator', 'Administrator',
     'Users, roles, staff, doctors, departments, schedules, and statistics.',
     true),
    ('lab_technician', 'Lab Technician',
     'Lab order queue, status updates, and result uploads; cannot release results.',
     true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, module, description) VALUES
    ('users.manage', 'users',
     'Create, update, deactivate, and inspect user accounts.'),
    ('roles.manage', 'roles',
     'Create and edit roles and their permission grants.'),
    ('staff.manage', 'staff',
     'Create and update staff employment profiles.'),
    ('departments.manage', 'departments',
     'Create and update departments.'),
    ('doctors.read', 'doctors',
     'Read doctor listings, specialties, and schedules.'),
    ('doctors.manage', 'doctors',
     'Create and update doctor profiles.'),
    ('schedules.read', 'schedules',
     'Read recurring doctor availability.'),
    ('schedules.manage', 'schedules',
     'Create, update, and retire doctor schedules.'),
    ('patients.read_own', 'patients',
     'Read the authenticated patient''s own profile.'),
    ('patients.update_own', 'patients',
     'Update the authenticated patient''s own profile.'),
    ('patients.read', 'patients',
     'Read patient profiles.'),
    ('patients.manage', 'patients',
     'Register and update patient profiles.'),
    ('appointments.read_own', 'appointments',
     'Read the authenticated user''s own appointments.'),
    ('appointments.read_all', 'appointments',
     'Read all appointments.'),
    ('appointments.create', 'appointments',
     'Book an appointment.'),
    ('appointments.reschedule_own', 'appointments',
     'Reschedule the authenticated patient''s own appointment.'),
    ('appointments.reschedule_any', 'appointments',
     'Reschedule any appointment.'),
    ('appointments.update_status_own', 'appointments',
     'Set the clinical outcome of the doctor''s own appointment.'),
    ('appointments.update_status_any', 'appointments',
     'Set the status of any appointment.'),
    ('appointments.cancel_own', 'appointments',
     'Cancel the authenticated patient''s own appointment.'),
    ('appointments.cancel_any', 'appointments',
     'Cancel any appointment.'),
    ('queue.read_own', 'queue',
     'Read the authenticated user''s own queue ticket.'),
    ('queue.manage', 'queue',
     'Check in patients and manage the queue board.'),
    ('encounters.read_own', 'encounters',
     'Read the authenticated patient''s own visit records.'),
    ('encounters.read', 'encounters',
     'Read clinical visit records.'),
    ('encounters.create', 'encounters',
     'Create a clinical visit record.'),
    ('prescriptions.read_own', 'prescriptions',
     'Read the authenticated patient''s own prescriptions.'),
    ('prescriptions.read', 'prescriptions',
     'Read prescriptions.'),
    ('prescriptions.create', 'prescriptions',
     'Create prescriptions for a visit.'),
    ('lab_orders.read_own', 'lab_orders',
     'Read the authenticated patient''s own lab orders.'),
    ('lab_orders.read', 'lab_orders',
     'Read lab orders.'),
    ('lab_orders.create', 'lab_orders',
     'Order lab tests for a visit.'),
    ('lab_orders.update_status', 'lab_orders',
     'Move lab orders through pending, in progress, and ready for review.'),
    ('lab_results.read_own', 'lab_results',
     'Read the authenticated patient''s own released lab results.'),
    ('lab_results.read', 'lab_results',
     'Read lab results.'),
    ('lab_results.upload', 'lab_results',
     'Upload a lab result file.'),
    ('lab_results.release', 'lab_results',
     'Release a lab result to the patient.'),
    ('notifications.read_own', 'notifications',
     'Read the authenticated user''s own notifications.'),
    ('statistics.read', 'statistics',
     'Read operational statistics.'),
    ('assistant.use', 'assistant',
     'Use the Lily assistant within the caller''s existing permissions.')
ON CONFLICT (code) DO NOTHING;

-- Role grants, transcribed from erd.md section 6.4. A missing pair is denied.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM (VALUES
    -- Administrator: administration and oversight, no clinical reads.
    ('administrator', 'users.manage'),
    ('administrator', 'roles.manage'),
    ('administrator', 'staff.manage'),
    ('administrator', 'departments.manage'),
    ('administrator', 'doctors.manage'),
    ('administrator', 'schedules.manage'),
    ('administrator', 'patients.manage'),
    ('administrator', 'appointments.read_all'),
    ('administrator', 'statistics.read'),

    -- Shared reads.
    ('patient', 'doctors.read'),
    ('doctor', 'doctors.read'),
    ('receptionist', 'doctors.read'),
    ('administrator', 'doctors.read'),
    ('patient', 'schedules.read'),
    ('doctor', 'schedules.read'),
    ('receptionist', 'schedules.read'),
    ('administrator', 'schedules.read'),
    ('doctor', 'patients.read'),
    ('receptionist', 'patients.read'),
    ('administrator', 'patients.read'),
    ('lab_technician', 'patients.read'),
    ('patient', 'notifications.read_own'),
    ('doctor', 'notifications.read_own'),
    ('receptionist', 'notifications.read_own'),
    ('administrator', 'notifications.read_own'),
    ('lab_technician', 'notifications.read_own'),

    -- Patient: own data and self-service booking.
    ('patient', 'patients.read_own'),
    ('patient', 'patients.update_own'),
    ('patient', 'appointments.read_own'),
    ('patient', 'appointments.create'),
    ('patient', 'appointments.reschedule_own'),
    ('patient', 'appointments.cancel_own'),
    ('patient', 'queue.read_own'),
    ('patient', 'encounters.read_own'),
    ('patient', 'prescriptions.read_own'),
    ('patient', 'lab_orders.read_own'),
    ('patient', 'lab_results.read_own'),
    ('patient', 'assistant.use'),

    -- Doctor: own clinical work, no administration.
    ('doctor', 'appointments.read_own'),
    ('doctor', 'appointments.update_status_own'),
    ('doctor', 'queue.read_own'),
    ('doctor', 'encounters.read'),
    ('doctor', 'encounters.create'),
    ('doctor', 'prescriptions.read'),
    ('doctor', 'prescriptions.create'),
    ('doctor', 'lab_orders.read'),
    ('doctor', 'lab_orders.create'),
    ('doctor', 'lab_results.read'),
    ('doctor', 'lab_results.release'),
    ('doctor', 'assistant.use'),

    -- Receptionist: the booking desk and queue.
    ('receptionist', 'patients.manage'),
    ('receptionist', 'appointments.read_all'),
    ('receptionist', 'appointments.create'),
    ('receptionist', 'appointments.reschedule_any'),
    ('receptionist', 'appointments.update_status_any'),
    ('receptionist', 'appointments.cancel_any'),
    ('receptionist', 'queue.manage'),

    -- Laboratory: process orders and upload results; never release them.
    ('lab_technician', 'lab_orders.read'),
    ('lab_technician', 'lab_orders.update_status'),
    ('lab_technician', 'lab_results.read'),
    ('lab_technician', 'lab_results.upload')
) AS grants(role_code, permission_code)
JOIN roles r ON r.code = grants.role_code
JOIN permissions p ON p.code = grants.permission_code
ON CONFLICT DO NOTHING;

COMMIT;
