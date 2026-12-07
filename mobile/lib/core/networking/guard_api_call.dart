import 'dart:developer';

import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:json_annotation/json_annotation.dart';

const _unreadableMessage = 'The server sent a response the app cannot read.';

/// Runs a retrofit call so that a body the app cannot decode also surfaces
/// as [ApiException]: dio checks the body type, and retrofit decodes it,
/// only after the interceptors have run.
Future<T> guardApiCall<T>(Future<T> Function() call) async {
  try {
    return await call();
  } on ApiException {
    rethrow;
  } on DioException catch (error, stackTrace) {
    log('Unreadable API response', error: error, stackTrace: stackTrace);
    throw ApiException(
      requestOptions: error.requestOptions,
      message: _unreadableMessage,
      response: error.response,
      error: error.error,
      stackTrace: stackTrace,
    );
  } on CheckedFromJsonException catch (error, stackTrace) {
    log('Unreadable API response', error: error, stackTrace: stackTrace);
    throw ApiException(
      requestOptions: RequestOptions(),
      message: _unreadableMessage,
    );
  }
}
