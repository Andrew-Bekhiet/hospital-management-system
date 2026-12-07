import 'package:hms_mobile/core/state/form_submission.dart';
import 'package:hms_mobile/features/auth/data/auth_repository.dart';

class ResetPasswordNotifier extends FormSubmission {
  new(this._auth);

  final AuthRepository _auth;
  String? _confirmation;

  /// The API's reply once the reset link has been requested.
  String? get confirmation => _confirmation;

  Future<void> requestReset(String email) => submit(() async {
    _confirmation = await _auth.requestPasswordReset(email);
  });
}
