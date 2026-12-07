import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/auth/data/models/auth_user.dart';

part 'auth_response.freezed.dart';
part 'auth_response.g.dart';

@freezed
abstract class AuthResponse with _$AuthResponse {
  const factory({required String accessToken, required AuthUser user}) =
      _AuthResponse;

  factory fromJson(Map<String, Object?> json) => _$AuthResponseFromJson(json);
}
