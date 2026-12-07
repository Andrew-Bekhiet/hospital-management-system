import 'package:hms_mobile/features/profile/data/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/profile_api.dart';
import 'package:hms_mobile/features/profile/data/profile_update.dart';

class ProfileRepository {
  const new(this._api);

  final ProfileApi _api;

  Future<PatientProfile> fetchProfile() => _api.fetchProfile();

  Future<PatientProfile> updateProfile(ProfileUpdate update) =>
      _api.updateProfile(update);
}
