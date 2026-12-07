import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/api_error_response.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';

class ErrorInterceptor extends Interceptor {
  static const _unreachableMessage =
      'Could not reach the server. Check your connection and try again.';

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    handler.next(_toApiException(err));
  }

  ApiException _toApiException(DioException err) {
    final response = err.response;
    if (response == null) {
      return ApiException(
        requestOptions: err.requestOptions,
        message: _unreachableMessage,
        type: err.type,
      );
    }
    final body = response.data;
    final error = body is Map<String, Object?>
        ? ApiErrorResponse.fromJson(body)
        : const ApiErrorResponse();
    return ApiException(
      requestOptions: err.requestOptions,
      message: error.message ?? response.statusMessage ?? 'Request failed',
      statusCode: response.statusCode,
      fieldErrors: error.errors,
      response: response,
      type: err.type,
    );
  }
}
