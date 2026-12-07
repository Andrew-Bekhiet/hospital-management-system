import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/auth/data/auth_api.dart';
import 'package:hms_mobile/features/auth/data/models/login_request.dart';
import 'package:hms_mobile/features/auth/data/models/password_reset_request.dart';
import 'package:hms_mobile/features/auth/data/models/register_request.dart';

class AuthRepository {
  const new(this._api, this._session);

  final AuthApi _api;
  final Session _session;

  Future<void> register(RegisterRequest request) async {
    final response = await guardApiCall(() => _api.register(request));
    await _session.signIn(response.accessToken);
  }

  Future<void> logIn(LoginRequest request) async {
    final response = await guardApiCall(() => _api.logIn(request));
    await _session.signIn(response.accessToken);
  }

  /// Returns the API's confirmation, which is the same whether or not an
  /// account exists for [email].
  Future<String> requestPasswordReset(String email) async {
    final response = await guardApiCall(
      () => _api.requestPasswordReset(PasswordResetRequest(email: email)),
    );
    return response.message;
  }
}
