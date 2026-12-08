import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/api_dio.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

final echoRoute = MockRoute(
  'POST',
  '/echo',
  (request, _) =>
      MockResponse(200, {'body': request.body, 'token': request.bearerToken}),
);

Dio dioOverMock(List<MockRoute> routes) => createApiDio(
  baseUrl: 'https://api.test/api/v1',
  tokenStore: TokenStore(),
  adapter: MockBackendAdapter(routes: routes, store: MockStore()),
  onUnauthorized: () {},
);

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('a mock route sees the request body and the bearer token', () async {
    await TokenStore().save('token-123');

    final response = await dioOverMock([echoRoute])
        .post<Map<String, Object?>>('/echo', data: {'email': 'a@example.com'});

    expect(response.data, {
      'body': {'email': 'a@example.com'},
      'token': 'token-123',
    });
  });

  test('a route path parameter reaches the handler', () async {
    final route = MockRoute(
      'GET',
      '/encounters/{id}/record',
      (request, _) => MockResponse(200, {'id': request.pathParameters['id']}),
    );

    final response = await dioOverMock([route])
        .get<Map<String, Object?>>('/encounters/42/record');

    expect(response.data, {'id': '42'});
  });

  test('a path that differs from the route in a fixed segment or length '
      'has no mock', () async {
    final dio = dioOverMock([
      MockRoute(
        'GET',
        '/encounters/{id}/record',
        (_, _) => const MockResponse(200),
      ),
    ]);

    for (final path in ['/encounters/42/other', '/encounters/42']) {
      await expectLater(
        dio.get<Object?>(path),
        throwsA(isA<ApiException>().having((e) => e.statusCode, 'status', 404)),
      );
    }
  });

  test('a route can answer with the bytes of a file', () async {
    final pdf = Uint8List.fromList(utf8.encode('%PDF-1.4 fictional'));
    final route = MockRoute('GET', '/file', (_, _) => MockResponse(200, pdf));

    final response = await dioOverMock([route]).get<List<int>>(
      '/file',
      options: Options(responseType: ResponseType.bytes),
    );

    expect(response.data, pdf);
    expect(
      response.headers.value(Headers.contentTypeHeader),
      'application/pdf',
    );
  });

  test('a request with no mock fails like a missing endpoint', () async {
    await expectLater(
      dioOverMock([]).get<Object?>('/nowhere'),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'status', 404)),
    );
  });
}
