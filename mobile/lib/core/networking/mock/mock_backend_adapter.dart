import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

/// Answers requests that match a [MockRoute] and sends the rest to [server],
/// or answers them 404 without one. It sits below dio's interceptors, so the
/// token header and error mapping run exactly as they will against the real
/// backend.
class MockBackendAdapter implements HttpClientAdapter {
  new({
    required this.routes,
    required this.store,
    this.latency = Duration.zero,
    this.server,
  });

  final List<MockRoute> routes;
  final MockStore store;
  final Duration latency;
  final HttpClientAdapter? server;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final mocked = _handle(options);
    final server = this.server;
    if (mocked == null && server != null) {
      return await server.fetch(options, requestStream, cancelFuture);
    }
    await Future<void>.delayed(latency);
    final response =
        mocked ??
        MockResponse(404, {
          'message': 'No mock for ${options.method} ${options.path}',
        });
    final body = response.body;
    if (body is Uint8List) {
      return ResponseBody.fromBytes(
        body,
        response.statusCode,
        headers: {
          Headers.contentTypeHeader: ['application/pdf'],
        },
      );
    }
    if (body == null) return ResponseBody.fromString('', response.statusCode);
    return ResponseBody.fromString(
      jsonEncode(body),
      response.statusCode,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  MockResponse? _handle(RequestOptions options) {
    for (final route in routes.where((r) => r.method == options.method)) {
      final pathParameters = route.match(options.path);
      if (pathParameters == null) continue;
      return route.handle(
        MockRequest(
          body: _bodyOf(options),
          bearerToken: _bearerTokenOf(options),
          pathParameters: pathParameters,
          queryParameters: options.queryParameters,
        ),
        store,
      );
    }
    return null;
  }

  Map<String, Object?> _bodyOf(RequestOptions options) {
    final data = options.data;
    if (data is Map<String, Object?>) return data;
    if (data is String && data.isNotEmpty) {
      return jsonDecode(data) as Map<String, Object?>;
    }
    return const {};
  }

  String? _bearerTokenOf(RequestOptions options) {
    final header = options.headers['Authorization'];
    if (header is! String || !header.startsWith('Bearer ')) return null;
    return header.substring('Bearer '.length);
  }

  @override
  void close({bool force = false}) => server?.close(force: force);
}
