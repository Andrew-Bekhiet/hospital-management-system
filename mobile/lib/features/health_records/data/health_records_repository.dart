import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/health_records/data/health_records_api.dart';
import 'package:hms_mobile/features/health_records/data/models/medical_summary.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';

class HealthRecordsRepository {
  const new(this._api, this._profiles);

  final HealthRecordsApi _api;
  final ProfileRepository _profiles;

  /// The backend serves records per patient id, which the app learns from
  /// the patient's own profile.
  Future<MedicalSummary> fetchMedicalSummary() async {
    final profile = await _profiles.fetchProfile();
    return await guardApiCall(() => _api.fetchMedicalSummary(profile.id));
  }

  Future<List<int>> downloadEncounterRecord(int encounterId) =>
      guardApiCall(() => _api.downloadEncounterRecord(encounterId));

  Future<List<int>> downloadLabResult(int labOrderId) =>
      guardApiCall(() => _api.downloadLabResult(labOrderId));
}
