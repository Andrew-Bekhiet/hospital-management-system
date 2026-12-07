import 'package:freezed_annotation/freezed_annotation.dart';

part 'login_request.freezed.dart';
part 'login_request.g.dart';

@freezed
@JsonSerializable()
class const LoginRequest({
  required final String email,
  required final String password,
}) with _$LoginRequest {
  factory fromJson(Map<String, Object?> json) => _$LoginRequestFromJson(json);

  Map<String, Object?> toJson() => _$LoginRequestToJson(this);
}
