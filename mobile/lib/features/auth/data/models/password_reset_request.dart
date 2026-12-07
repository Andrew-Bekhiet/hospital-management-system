import 'package:freezed_annotation/freezed_annotation.dart';

part 'password_reset_request.freezed.dart';
part 'password_reset_request.g.dart';

@freezed
@JsonSerializable()
class const PasswordResetRequest({required final String email})
    with _$PasswordResetRequest {
  factory fromJson(Map<String, Object?> json) =>
      _$PasswordResetRequestFromJson(json);

  Map<String, Object?> toJson() => _$PasswordResetRequestToJson(this);
}
