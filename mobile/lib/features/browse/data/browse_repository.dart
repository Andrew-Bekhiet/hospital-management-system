import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/browse/data/browse_api.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';

class BrowseRepository {
  const new(this._api);

  final BrowseApi _api;

  Future<List<Department>> fetchDepartments() async =>
      (await guardApiCall(_api.fetchDepartments)).departments;

  Future<Department> fetchDepartment(int id) =>
      guardApiCall(() => _api.fetchDepartment(id));

  Future<List<Doctor>> fetchDoctors({int? departmentId}) async {
    final result = await guardApiCall(
      () => _api.fetchDoctors(departmentId: departmentId),
    );
    return result.doctors;
  }

  Future<Doctor> fetchDoctor(int id) =>
      guardApiCall(() => _api.fetchDoctor(id));
}
