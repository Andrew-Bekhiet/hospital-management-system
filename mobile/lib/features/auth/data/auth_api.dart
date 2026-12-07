import 'package:dio/dio.dart';
import 'package:hms_mobile/features/auth/data/models/auth_response.dart';
import 'package:hms_mobile/features/auth/data/models/login_request.dart';
import 'package:hms_mobile/features/auth/data/models/message_response.dart';
import 'package:hms_mobile/features/auth/data/models/password_reset_request.dart';
import 'package:hms_mobile/features/auth/data/models/register_request.dart';
import 'package:retrofit/retrofit.dart';

part 'auth_api.g.dart';

@RestApi()
abstract class AuthApi {
  factory(Dio dio) = _AuthApi;

  @POST('/auth/register')
  Future<AuthResponse> register(@Body() RegisterRequest request);

  @POST('/auth/login')
  Future<AuthResponse> logIn(@Body() LoginRequest request);

  @POST('/auth/password-reset')
  Future<MessageResponse> requestPasswordReset(
    @Body() PasswordResetRequest request,
  );
}
