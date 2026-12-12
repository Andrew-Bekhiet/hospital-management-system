import 'package:freezed_annotation/freezed_annotation.dart';

part 'lily_chat_response.freezed.dart';
part 'lily_chat_response.g.dart';

/// Reply returned by `POST /lily/chat`.
@freezed
@JsonSerializable()
class const LilyChatResponse({
  required final String reply,
  required final bool needsClarification,
  required final bool isEmergency,
  final String? department,
  final String? erPhone,
  final String? ambulancePhone,
}) with _$LilyChatResponse {
  factory fromJson(Map<String, Object?> json) =>
      _$LilyChatResponseFromJson(json);

  Map<String, Object?> toJson() => _$LilyChatResponseToJson(this);
}
