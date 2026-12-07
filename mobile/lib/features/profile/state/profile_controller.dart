import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/data/profile_update.dart';
import 'package:hms_mobile/features/profile/state/profile_load.dart';

/// The signed-in patient's profile, shared by the view and edit pages so
/// they never fetch twice or drift apart.
class ProfileController extends ChangeNotifier {
  new(this._repository);

  final ProfileRepository _repository;

  ProfileLoad _load = const ProfileLoading();
  bool _isSaving = false;
  String? _saveError;
  Map<String, List<String>> _fieldErrors = const {};
  bool _isDisposed = false;

  ProfileLoad get load => _load;
  bool get isSaving => _isSaving;
  String? get saveError => _saveError;

  /// API validation messages keyed by snake_case field, e.g.
  /// `emergency_contact.phone`.
  Map<String, List<String>> get fieldErrors => _fieldErrors;

  Future<void> loadProfile() async {
    _load = const ProfileLoading();
    _notify();
    try {
      _load = ProfileLoaded(await _repository.fetchProfile());
    } on ApiException catch (error) {
      _load = ProfileLoadFailed(error.message);
    }
    _notify();
  }

  /// Resolves to whether the backend accepted [update].
  Future<bool> saveProfile(ProfileUpdate update) async {
    _isSaving = true;
    _clearSaveErrors();
    _notify();
    try {
      _load = ProfileLoaded(await _repository.updateProfile(update));
      return true;
    } on ApiException catch (error) {
      _saveError = error.message;
      _fieldErrors = error.fieldErrors;
      return false;
    } finally {
      _isSaving = false;
      _notify();
    }
  }

  /// The controller outlives the edit page, so a failed save's errors must
  /// not greet the patient the next time they open it.
  void discardSaveErrors() {
    _clearSaveErrors();
    _notify();
  }

  void _clearSaveErrors() {
    _saveError = null;
    _fieldErrors = const {};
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
