import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/api_dio.dart';
import 'package:hms_mobile/core/networking/api_error_response.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/networking/guard_api_call.dart';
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

  test('a rejected token tells the app the session is over', () async {
    await TokenStore().save('expired-token');
    var isSessionOver = false;

    await expectLater(
      dioWith(
        ScriptedAdapter(401, {'message': 'Token expired'}),
        onUnauthorized: () => isSessionOver = true,
      ).get<Object?>('/patients/me'),
      throwsA(isA<ApiException>()),
    );

    expect(isSessionOver, isTrue);
  });

  test(
    'a 401 without a token, like a wrong password, keeps the session',
    () async {
      var isSessionOver = false;

      await expectLater(
        dioWith(
          ScriptedAdapter(401, {'message': 'Email or password is incorrect.'}),
          onUnauthorized: () => isSessionOver = true,
        ).post<Object?>('/auth/login', data: {}),
        throwsA(isA<ApiException>()),
      );

      expect(isSessionOver, isFalse);
    },
  );

  test(
    'an error body of an unexpected shape still becomes ApiException',
    () async {
      final adapter = ScriptedAdapter(400, {'errors': 'not a map'});

      await expectLater(
        dioWith(adapter).post<Object?>('/auth/register', data: {}),
        throwsA(
          isA<ApiException>().having((e) => e.statusCode, 'statusCode', 400),
        ),
      );
    },
  );

  test('a response the app cannot read becomes ApiException', () async {
    await expectLater(
      guardApiCall(
        () async => ApiErrorResponse.fromJson({'errors': 'not a map'}),
      ),
      throwsA(
        isA<ApiException>().having((e) => e.message, 'message', isNotEmpty),
      ),
    );
  });

  test('a body that is not a JSON object becomes ApiException', () async {
    final dio = dioWith(ScriptedAdapter(200, [1, 2, 3]));

    await expectLater(
      guardApiCall(() => dio.get<Map<String, Object?>>('/patients/me')),
      throwsA(isA<ApiException>()),
    );
  });
}
