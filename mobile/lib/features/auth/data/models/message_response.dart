import 'package:freezed_annotation/freezed_annotation.dart';

part 'message_response.freezed.dart';
part 'message_response.g.dart';

@freezed
@JsonSerializable()
class const MessageResponse({required final String message})
    with _$MessageResponse {
  factory fromJson(Map<String, Object?> json) =>
      _$MessageResponseFromJson(json);

  Map<String, Object?> toJson() => _$MessageResponseToJson(this);
}
