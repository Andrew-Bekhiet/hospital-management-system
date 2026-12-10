import 'package:dio/dio.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/browse/data/models/department_list.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';
import 'package:hms_mobile/features/browse/data/models/doctor_list.dart';
import 'package:retrofit/retrofit.dart';

part 'browse_api.g.dart';

/// The directory endpoints the browse screens read. The endpoints exist, so
/// the app calls them directly rather than mocking them.
@RestApi()
abstract class BrowseApi {
  factory(Dio dio) = _BrowseApi;

  @GET('/departments')
  Future<DepartmentList> fetchDepartments();

  @GET('/departments/{id}')
  Future<Department> fetchDepartment(@Path() int id);

  @GET('/doctors')
  Future<DoctorList> fetchDoctors({@Query('department_id') int? departmentId});

  @GET('/doctors/{id}')
  Future<Doctor> fetchDoctor(@Path() int id);
}
