import 'package:dio/dio.dart';

// Extends DioException so dio rethrows it unchanged from the error
// interceptor; callers catch ApiException and never see dio's types.
class ApiException extends DioException {
  new({
    required super.requestOptions,
    required String message,
    this.fieldErrors = const {},
    super.response,
    super.type,
    super.error,
    super.stackTrace,
  }) : super(message: message);

  final Map<String, List<String>> fieldErrors;

  int? get statusCode => response?.statusCode;

  @override
  String get message => super.message!;

  @override
  String toString() => 'ApiException($statusCode): $message';
}
