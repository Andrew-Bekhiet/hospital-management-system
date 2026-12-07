import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/auth_interceptor.dart';
import 'package:hms_mobile/core/networking/error_interceptor.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

Dio createApiDio({
  required String baseUrl,
  required TokenStore tokenStore,
  required void Function() onUnauthorized,
  HttpClientAdapter? adapter,
}) {
  final dio = Dio(
    BaseOptions(baseUrl: baseUrl, contentType: Headers.jsonContentType),
  );
  if (adapter != null) dio.httpClientAdapter = adapter;
  dio.interceptors.addAll([
    AuthInterceptor(tokenStore, onUnauthorized: onUnauthorized),
    ErrorInterceptor(),
  ]);
  return dio;
}
