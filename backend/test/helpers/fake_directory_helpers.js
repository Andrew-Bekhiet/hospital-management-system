export function hydrateDoctor(state, doctor) {
  const staff = state.staff.find((item) => item.id === doctor.staff_id);
  const user = state.users.find((item) => item.id === staff.user_id);
  const department = state.departments.find(
    (item) => item.id === staff.department_id,
  );
  return {
    id: doctor.id,
    specialty: doctor.specialty,
    license_number: doctor.license_number,
    name: user.full_name,
    email: user.email,
    phone: user.phone,
    gender: user.gender,
    is_active: user.is_active,
    department_id: department ? department.id : null,
    department_code: department ? department.code : null,
    department_name: department ? department.name : null,
  };
}

export function uniqueConflict(constraint) {
  const error = new Error(`unique_violation: ${constraint}`);
  error.code = "23505";
  error.constraint = constraint;
  return error;
}
