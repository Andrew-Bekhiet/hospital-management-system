import 'package:dio/dio.dart';

// Extends DioException so dio rethrows it unchanged from the error
// interceptor; callers catch ApiException and never see dio's types.
class ApiException extends DioException {
  new({
    required super.requestOptions,
    required String message,
    this.statusCode,
    this.fieldErrors = const {},
    super.response,
    super.type,
  }) : super(message: message);

  final int? statusCode;
  final Map<String, List<String>> fieldErrors;

  @override
  String get message => super.message!;

  @override
  String toString() => 'ApiException($statusCode): $message';
}
