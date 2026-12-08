import 'dart:async';
import 'dart:typed_data';

import 'package:dio/dio.dart';

/// Holds every request to [path] until [release], so a test can act while
/// it is in flight without waiting on a clock.
class HeldPathAdapter implements HttpClientAdapter {
  new(this._inner, {required this.path});

  final HttpClientAdapter _inner;
  final String path;
  final _gate = Completer<void>();

  void release() => _gate.complete();

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.path == path) await _gate.future;
    return await _inner.fetch(options, requestStream, cancelFuture);
  }

  @override
  void close({bool force = false}) => _inner.close(force: force);
}
