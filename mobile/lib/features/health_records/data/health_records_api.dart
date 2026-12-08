import 'package:dio/dio.dart';
import 'package:hms_mobile/features/health_records/data/models/encounter.dart';
import 'package:hms_mobile/features/health_records/data/models/lab_order.dart';
import 'package:hms_mobile/features/health_records/data/models/prescription.dart';
import 'package:retrofit/retrofit.dart';

part 'health_records_api.g.dart';

@RestApi()
abstract class HealthRecordsApi {
  factory(Dio dio) = _HealthRecordsApi;

  @GET('/patients/me/encounters')
  Future<List<Encounter>> fetchEncounters();

  @GET('/encounters/{id}/record')
  @DioResponseType(ResponseType.bytes)
  Future<List<int>> downloadEncounterRecord(@Path() int id);

  @GET('/patients/me/prescriptions')
  Future<List<Prescription>> fetchPrescriptions();

  @GET('/patients/me/lab-orders')
  Future<List<LabOrder>> fetchLabOrders();

  @GET('/lab-orders/{id}/result')
  @DioResponseType(ResponseType.bytes)
  Future<List<int>> downloadLabResult(@Path() int id);
}
