import 'package:freezed_annotation/freezed_annotation.dart';

part 'message_response.freezed.dart';
part 'message_response.g.dart';

@freezed
abstract class MessageResponse with _$MessageResponse {
  const factory({required String message}) = _MessageResponse;

  factory fromJson(Map<String, Object?> json) =>
      _$MessageResponseFromJson(json);
}
