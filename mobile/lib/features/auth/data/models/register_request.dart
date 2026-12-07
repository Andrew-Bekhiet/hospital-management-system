import 'package:freezed_annotation/freezed_annotation.dart';

part 'register_request.freezed.dart';
part 'register_request.g.dart';

@freezed
abstract class RegisterRequest with _$RegisterRequest {
  const factory({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) = _RegisterRequest;

  factory fromJson(Map<String, Object?> json) =>
      _$RegisterRequestFromJson(json);
}
