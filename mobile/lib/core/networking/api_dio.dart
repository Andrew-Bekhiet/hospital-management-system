import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/auth_interceptor.dart';
import 'package:hms_mobile/core/networking/error_interceptor.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

// dio waits forever by default, and a stalled save would keep the edit
// page's back button blocked.
const _connectTimeout = Duration(seconds: 10);
const _receiveTimeout = Duration(seconds: 20);

Dio createApiDio({
  required String baseUrl,
  required TokenStore tokenStore,
  required void Function() onUnauthorized,
  HttpClientAdapter? adapter,
}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: baseUrl,
      contentType: Headers.jsonContentType,
      connectTimeout: _connectTimeout,
      receiveTimeout: _receiveTimeout,
    ),
  );
  if (adapter != null) dio.httpClientAdapter = adapter;
  dio.interceptors.addAll([
    AuthInterceptor(tokenStore, onUnauthorized: onUnauthorized),
    ErrorInterceptor(),
  ]);
  return dio;
}
