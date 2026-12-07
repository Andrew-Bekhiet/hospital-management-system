import 'package:freezed_annotation/freezed_annotation.dart';

part 'register_request.freezed.dart';
part 'register_request.g.dart';

@freezed
@JsonSerializable()
class const RegisterRequest({
  required final String name,
  required final String email,
  required final String phone,
  required final String password,
}) with _$RegisterRequest {
  factory fromJson(Map<String, Object?> json) =>
      _$RegisterRequestFromJson(json);

  Map<String, Object?> toJson() => _$RegisterRequestToJson(this);
}
