import 'package:freezed_annotation/freezed_annotation.dart';

part 'lily_chat_message.freezed.dart';
part 'lily_chat_message.g.dart';

/// Who sent a turn in the `/lily/chat` conversation history.
@JsonEnum(fieldRename: FieldRename.snake)
enum ChatSenderRole { user, lily }

/// A prior turn sent to `/lily/chat`. `clarifying` is only valid on Lily
/// turns, so null values are omitted from JSON.
@freezed
@JsonSerializable(includeIfNull: false)
class const LilyChatMessage({
  required final ChatSenderRole role,
  required final String text,
  final bool? clarifying,
}) with _$LilyChatMessage {
  factory fromJson(Map<String, Object?> json) =>
      _$LilyChatMessageFromJson(json);

  Map<String, Object?> toJson() => _$LilyChatMessageToJson(this);
}
