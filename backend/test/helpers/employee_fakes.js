export function createEmployeeRow(overrides = {}) {
  return {
    id: 101,
    firebase_uid: "uid-101",
    email: "nour@example.com",
    full_name: "Nour Employee",
    phone: "+20 100 000 0050",
    gender: "female",
    is_active: true,
    role: "receptionist",
    staff_id: 55,
    staff_number: "R-1007",
    job_title: "Receptionist",
    hired_on: "2026-01-05",
    department_id: 2,
    department_code: "ADMIN",
    department_name: "Administration",
    doctor_id: null,
    specialty: null,
    license_number: null,
    ...overrides,
  };
}

export function createFakeEmployeesRepo(state = {}) {
  const calls = {
    user: null,
    staff: null,
    doctor: null,
    active: null,
    role: null,
    filters: null,
  };
  let current = state.employee ?? createEmployeeRow();

  return {
    calls,
    repo: {
      async findUserByEmail(email) {
        return state.emails?.[email] ?? null;
      },
      async findRoleByCode(code) {
        return state.missingRole ? null : { id: 3, code };
      },
      async findDepartmentById(departmentId) {
        if (state.missingDepartment) return null;
        return { id: departmentId, is_active: !state.inactiveDepartment };
      },
      async insertUser(user) {
        calls.user = user;
        if (state.insertUserError) throw state.insertUserError;
        return 101;
      },
      async getNextStaffSequence() {
        return 1007;
      },
      async tryInsertStaff(staff) {
        calls.staff = staff;
        return 55;
      },
      async insertDoctor(doctor) {
        calls.doctor = doctor;
        current = {
          ...current,
          role: "doctor",
          doctor_id: 77,
          specialty: doctor.specialty,
          license_number: doctor.licenseNumber,
        };
        return 77;
      },
      async findEmployeeById() {
        return state.notFound ? null : current;
      },
      async setUserActive(id, isActive) {
        calls.active = { id, isActive };
        current = { ...current, is_active: isActive };
      },
      async setUserRole(id, roleId) {
        calls.role = { id, roleId };
        if (state.roleAfterUpdate) {
          current = { ...current, role: state.roleAfterUpdate };
        }
      },
      async listEmployees(filters) {
        calls.filters = filters;
        return [current];
      },
    },
  };
}
