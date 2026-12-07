import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/auth/data/models/auth_user.dart';

part 'auth_response.freezed.dart';
part 'auth_response.g.dart';

@freezed
@JsonSerializable()
class const AuthResponse({
  required final String accessToken,
  required final AuthUser user,
}) with _$AuthResponse {
  factory fromJson(Map<String, Object?> json) => _$AuthResponseFromJson(json);

  Map<String, Object?> toJson() => _$AuthResponseToJson(this);
}
