import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/features/profile/data/models/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/state/profile_state.dart';

/// The logged-in patient's profile, shared by the view and edit pages so
/// they never fetch twice or drift apart.
class ProfileNotifier extends ChangeNotifier {
  new(this._repository);

  final ProfileRepository _repository;

  ProfileState _state = const ProfileLoading();
  bool _isDisposed = false;

  ProfileState get state => _state;

  Future<void> loadProfile() async {
    _state = const ProfileLoading();
    _notify();
    try {
      _state = ProfileLoaded(await _repository.fetchProfile());
    } on ApiException catch (error) {
      _state = ProfileLoadFailed(error.message);
    }
    _notify();
  }

  void showSaved(PatientProfile profile) {
    _state = ProfileLoaded(profile);
    _notify();
  }

  // A request can finish after logout or a 401 has already torn the page down.
  void _notify() {
    if (!_isDisposed) notifyListeners();
  }

  @override
  void dispose() {
    _isDisposed = true;
    super.dispose();
  }
}
