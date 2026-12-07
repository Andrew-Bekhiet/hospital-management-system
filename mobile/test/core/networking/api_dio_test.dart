import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/api_dio.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

import '../../support/scripted_adapter.dart';

Dio dioWith(HttpClientAdapter adapter, {void Function()? onUnauthorized}) =>
    createApiDio(
      baseUrl: 'https://api.test/api/v1',
      tokenStore: TokenStore(),
      adapter: adapter,
      onUnauthorized: onUnauthorized ?? () {},
    );

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('the stored token is sent as a bearer token', () async {
    await TokenStore().save('token-123');
    final adapter = ScriptedAdapter(200, {'status': 'ok'});

    await dioWith(adapter).get<Object?>('/patients/me');

    expect(
      adapter.requests.single.headers['Authorization'],
      'Bearer token-123',
    );
  });

  test('no token means no Authorization header', () async {
    final adapter = ScriptedAdapter(200, {'status': 'ok'});

    await dioWith(adapter).get<Object?>('/health');

    expect(adapter.requests.single.headers, isNot(contains('Authorization')));
  });

  test('an error response surfaces the API message and field errors', () async {
    final adapter = ScriptedAdapter(400, {
      'message': 'Email already registered',
      'errors': {
        'email': ['This email is taken'],
      },
    });

    await expectLater(
      dioWith(adapter).post<Object?>('/auth/register', data: {}),
      throwsA(
        isA<ApiException>()
            .having((e) => e.message, 'message', 'Email already registered')
            .having((e) => e.statusCode, 'statusCode', 400)
            .having((e) => e.fieldErrors, 'fieldErrors', {
              'email': ['This email is taken'],
            }),
      ),
    );
  });

  test('an unreachable server becomes a readable ApiException', () async {
    await expectLater(
      dioWith(UnreachableAdapter()).get<Object?>('/health'),
      throwsA(
        isA<ApiException>()
            .having((e) => e.statusCode, 'statusCode', isNull)
            .having((e) => e.message, 'message', isNotEmpty),
      ),
    );
  });

  test('a 401 tells the app the session is over', () async {
    var unauthorizedCalls = 0;
    final adapter = ScriptedAdapter(401, {'message': 'Token expired'});

    await expectLater(
      dioWith(
        adapter,
        onUnauthorized: () => unauthorizedCalls++,
      ).get<Object?>('/patients/me'),
      throwsA(isA<ApiException>()),
    );

    expect(unauthorizedCalls, 1);
  });
}
