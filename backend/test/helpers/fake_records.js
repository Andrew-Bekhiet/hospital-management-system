export function hydrateDoctor(state, d) {
  const st = state.staff.find((s) => s.id === d.staff_id);
  const u = state.users.find((item) => item.id === st.user_id);
  const dept = state.departments.find((dp) => dp.id === st.department_id);
  return {
    id: d.id,
    specialty: d.specialty,
    license_number: d.license_number,
    name: u.full_name,
    email: u.email,
    phone: u.phone,
    gender: u.gender,
    is_active: u.is_active,
    department_id: dept ? dept.id : null,
    department_code: dept ? dept.code : null,
    department_name: dept ? dept.name : null,
  };
}

export function uniqueConflict(constraint) {
  const err = new Error(`unique_violation: ${constraint}`);
  err.code = "23505";
  err.constraint = constraint;
  return err;
}
