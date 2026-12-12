import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_message.dart';

part 'lily_chat_request.freezed.dart';
part 'lily_chat_request.g.dart';

/// Request body for `POST /lily/chat`.
@freezed
@JsonSerializable(includeIfNull: false)
class const LilyChatRequest({
  required final String message,
  final List<LilyChatMessage>? history,
}) with _$LilyChatRequest {
  factory fromJson(Map<String, Object?> json) =>
      _$LilyChatRequestFromJson(json);

  Map<String, Object?> toJson() => _$LilyChatRequestToJson(this);
}
