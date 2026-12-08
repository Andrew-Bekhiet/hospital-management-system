import 'dart:typed_data';

import 'package:dio/dio.dart';

/// Fails the first `failures` requests to [onlyPath], or to any path when it is
/// null, as if the server were unreachable, then hands every request to the
/// inner adapter.
class FlakyAdapter implements HttpClientAdapter {
  new(this._inner, {int failures = 1, this.onlyPath}) : failuresLeft = failures;

  final HttpClientAdapter _inner;
  final String? onlyPath;

  /// How many more matching requests fail; raise it to fail a later
  /// request, e.g. a pull to refresh.
  int failuresLeft;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) {
    final isTarget = onlyPath == null || options.path == onlyPath;
    if (isTarget && failuresLeft > 0) {
      failuresLeft--;
      throw DioException.connectionError(
        requestOptions: options,
        reason: 'Connection refused',
      );
    }
    return _inner.fetch(options, requestStream, cancelFuture);
  }

  @override
  void close({bool force = false}) => _inner.close(force: force);
}
