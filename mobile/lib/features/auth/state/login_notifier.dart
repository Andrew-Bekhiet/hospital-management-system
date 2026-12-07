import 'package:hms_mobile/core/state/form_submission.dart';
import 'package:hms_mobile/features/auth/data/auth_repository.dart';
import 'package:hms_mobile/features/auth/data/models/login_request.dart';

class LoginNotifier extends FormSubmission {
  new(this._auth);

  final AuthRepository _auth;

  Future<void> logIn(LoginRequest request) =>
      submit(() => _auth.logIn(request));
}
