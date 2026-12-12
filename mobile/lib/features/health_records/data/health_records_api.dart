import 'package:dio/dio.dart';
import 'package:hms_mobile/features/health_records/data/models/medical_summary.dart';
import 'package:retrofit/retrofit.dart';

part 'health_records_api.g.dart';

@RestApi()
abstract class HealthRecordsApi {
  factory(Dio dio) = _HealthRecordsApi;

  @GET('/patients/{patientId}/medical')
  Future<MedicalSummary> fetchMedicalSummary(@Path() int patientId);

  @GET('/encounters/{id}/record')
  @DioResponseType(ResponseType.bytes)
  Future<List<int>> downloadEncounterRecord(@Path() int id);

  @GET('/lab-orders/{id}/result')
  @DioResponseType(ResponseType.bytes)
  Future<List<int>> downloadLabResult(@Path() int id);
}
