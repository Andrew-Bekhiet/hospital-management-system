import 'package:json_annotation/json_annotation.dart';

part 'api_error_response.g.dart';

@JsonSerializable(createToJson: false)
class ApiErrorResponse {
  const new({this.message, this.errors = const {}});

  factory fromJson(Map<String, Object?> json) =>
      _$ApiErrorResponseFromJson(json);

  final String? message;

  /// Field name to its validation messages.
  final Map<String, List<String>> errors;
}
