import 'dart:typed_data';

import 'package:dio/dio.dart';

/// Fails the first `failures` requests to [path], or to any path when it is
/// null, as if the server were unreachable, then hands every request to the
/// inner adapter.
class FlakyAdapter implements HttpClientAdapter {
  new(this._inner, {int failures = 1, this.path}) : _failuresLeft = failures;

  final HttpClientAdapter _inner;
  final String? path;
  int _failuresLeft;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) {
    final isTarget = path == null || options.path == path;
    if (isTarget && _failuresLeft > 0) {
      _failuresLeft--;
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
