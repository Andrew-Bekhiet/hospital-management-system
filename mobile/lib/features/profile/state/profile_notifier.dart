import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/profile/data/models/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/state/profile_state.dart';

/// The logged-in patient's profile, shared by the view and edit pages so
/// they never fetch twice or drift apart.
class ProfileNotifier extends SafeChangeNotifier {
  new(this._repository);

  final ProfileRepository _repository;

  ProfileState _state = const ProfileLoading();

  ProfileState get state => _state;

  Future<void> loadProfile() async {
    _state = const ProfileLoading();
    notifyListeners();
    try {
      _state = ProfileLoaded(await _repository.fetchProfile());
    } on ApiException catch (error) {
      _state = ProfileLoadFailed(error.message);
    }
    notifyListeners();
  }

  void showSaved(PatientProfile profile) {
    _state = ProfileLoaded(profile);
    notifyListeners();
  }
}
