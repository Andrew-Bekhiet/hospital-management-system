import 'package:dio/dio.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

class AuthInterceptor extends Interceptor {
  new(this._tokens, {required this._onUnauthorized});

  final TokenStore _tokens;
  final void Function() _onUnauthorized;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await _tokens.read();
    if (token != null) options.headers['Authorization'] = 'Bearer $token';
    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    final wasTokenRejected =
        err.response?.statusCode == 401 &&
        err.requestOptions.headers.containsKey('Authorization');
    if (wasTokenRejected) _onUnauthorized();
    handler.next(err);
  }
}
