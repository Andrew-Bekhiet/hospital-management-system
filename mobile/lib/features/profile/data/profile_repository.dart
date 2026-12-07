import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/profile/data/models/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/models/profile_update.dart';
import 'package:hms_mobile/features/profile/data/profile_api.dart';

class ProfileRepository {
  const new(this._api);

  final ProfileApi _api;

  Future<PatientProfile> fetchProfile() => guardApiCall(_api.fetchProfile);

  Future<PatientProfile> updateProfile(ProfileUpdate update) =>
      guardApiCall(() => _api.updateProfile(update));
}
