import 'package:freezed_annotation/freezed_annotation.dart';

part 'auth_user.freezed.dart';
part 'auth_user.g.dart';

@freezed
abstract class AuthUser with _$AuthUser {
  const factory({required int id, required String name, required String role}) =
      _AuthUser;

  factory fromJson(Map<String, Object?> json) => _$AuthUserFromJson(json);
}
