import 'dart:convert';
import 'dart:developer';

import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/api_error_response.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:json_annotation/json_annotation.dart';

class ErrorInterceptor extends Interceptor {
  static const _unreachableMessage =
      'Could not reach the server. Check your connection and try again.';
  static const _fallbackMessage = 'Request failed';

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    log(
      '${err.requestOptions.method} ${err.requestOptions.path} failed',
      error: err.error ?? err.response?.data,
      stackTrace: err.stackTrace,
    );
    handler.next(_toApiException(err));
  }

  ApiException _toApiException(DioException err) {
    final response = err.response;
    if (response == null) {
      return ApiException(
        requestOptions: err.requestOptions,
        message: _unreachableMessage,
        type: err.type,
        error: err.error,
        stackTrace: err.stackTrace,
      );
    }
    final error = _errorBodyOf(response.data);
    return ApiException(
      requestOptions: err.requestOptions,
      message: error.message ?? response.statusMessage ?? _fallbackMessage,
      fieldErrors: error.errors,
      response: response,
      type: err.type,
      error: err.error,
      stackTrace: err.stackTrace,
    );
  }

  ApiErrorResponse _errorBodyOf(Object? data) {
    final body = data is List<int> ? _decodeJson(data) : data;
    if (body is! Map<String, Object?>) return const ApiErrorResponse();
    try {
      return ApiErrorResponse.fromJson(body);
    } on CheckedFromJsonException {
      return const ApiErrorResponse();
    }
  }

  // A file download asks for bytes, so dio leaves its JSON error unparsed.
  Object? _decodeJson(List<int> bytes) {
    try {
      return jsonDecode(utf8.decode(bytes));
    } on FormatException {
      return null;
    }
  }
}
