import 'dart:developer';

import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:json_annotation/json_annotation.dart';

/// Runs a retrofit call so that a body the app cannot decode also surfaces
/// as [ApiException]: retrofit decodes after dio's interceptors have run.
Future<T> guardApiCall<T>(Future<T> Function() call) async {
  try {
    return await call();
  } on CheckedFromJsonException catch (error, stackTrace) {
    log('Unreadable API response', error: error, stackTrace: stackTrace);
    throw ApiException(
      requestOptions: RequestOptions(),
      message: 'The server sent a response the app cannot read.',
    );
  }
}
