import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/health_records/data/health_records_api.dart';
import 'package:hms_mobile/features/health_records/data/models/encounter.dart';
import 'package:hms_mobile/features/health_records/data/models/lab_order.dart';
import 'package:hms_mobile/features/health_records/data/models/prescription.dart';

class HealthRecordsRepository {
  const new(this._api);

  final HealthRecordsApi _api;

  Future<List<Encounter>> fetchEncounters() =>
      guardApiCall(_api.fetchEncounters);

  Future<List<int>> downloadEncounterRecord(int encounterId) =>
      guardApiCall(() => _api.downloadEncounterRecord(encounterId));

  Future<List<Prescription>> fetchPrescriptions() =>
      guardApiCall(_api.fetchPrescriptions);

  Future<List<LabOrder>> fetchLabOrders() => guardApiCall(_api.fetchLabOrders);

  Future<List<int>> downloadLabResult(int labOrderId) =>
      guardApiCall(() => _api.downloadLabResult(labOrderId));
}
