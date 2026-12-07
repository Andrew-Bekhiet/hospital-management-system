import 'package:hms_mobile/core/state/form_submission.dart';
import 'package:hms_mobile/features/auth/data/auth_repository.dart';
import 'package:hms_mobile/features/auth/data/models/register_request.dart';

class RegisterNotifier extends FormSubmission {
  new(this._auth);

  final AuthRepository _auth;

  Future<void> register(RegisterRequest request) =>
      submit(() => _auth.register(request));
}
