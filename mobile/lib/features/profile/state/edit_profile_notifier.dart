import 'package:hms_mobile/core/state/form_submission.dart';
import 'package:hms_mobile/features/profile/data/models/profile_update.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/state/profile_notifier.dart';

class EditProfileNotifier extends FormSubmission {
  new(this._repository, this._profile);

  final ProfileRepository _repository;
  final ProfileNotifier _profile;
  bool _hasSaved = false;

  bool get hasSaved => _hasSaved;

  Future<void> save(ProfileUpdate update) => submit(() async {
    final saved = await _repository.updateProfile(update);
    _profile.showSaved(saved);
    _hasSaved = true;
  });
}
