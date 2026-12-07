import 'package:hms_mobile/features/auth/data/auth_repository.dart';
import 'package:hms_mobile/features/auth/data/models/register_request.dart';
import 'package:hms_mobile/features/auth/state/form_submission.dart';

class RegisterNotifier extends FormSubmission {
  new(this._auth);

  final AuthRepository _auth;

  Future<void> register(RegisterRequest request) =>
      submit(() => _auth.register(request));
}
