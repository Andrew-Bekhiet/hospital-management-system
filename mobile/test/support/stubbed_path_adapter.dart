import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';

/// Answers requests to [path] with one canned JSON response, as the server
/// would, and hands every other request to the inner adapter.
class StubbedPathAdapter implements HttpClientAdapter {
  new(this._inner, {required this.path, required this.statusCode, this.body});

  final HttpClientAdapter _inner;
  final String path;
  final int statusCode;
  final Object? body;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) {
    if (options.path != path) {
      return _inner.fetch(options, requestStream, cancelFuture);
    }
    return Future.value(
      ResponseBody.fromString(
        jsonEncode(body),
        statusCode,
        headers: {
          Headers.contentTypeHeader: [Headers.jsonContentType],
        },
      ),
    );
  }

  @override
  void close({bool force = false}) => _inner.close(force: force);
}
