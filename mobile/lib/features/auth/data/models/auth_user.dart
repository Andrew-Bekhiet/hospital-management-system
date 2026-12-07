import 'package:freezed_annotation/freezed_annotation.dart';

part 'auth_user.freezed.dart';
part 'auth_user.g.dart';

@freezed
@JsonSerializable()
class const AuthUser({
  required final int id,
  required final String name,
  required final String role,
}) with _$AuthUser {
  factory fromJson(Map<String, Object?> json) => _$AuthUserFromJson(json);

  Map<String, Object?> toJson() => _$AuthUserToJson(this);
}
