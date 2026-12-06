import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/api_client.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

ApiClient clientReturning(int status, Object body) => ApiClient(
  baseUrl: 'https://api.test',
  httpClient: MockClient((_) async => http.Response(jsonEncode(body), status)),
);

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('error response surfaces the API message and field errors', () async {
    final client = clientReturning(400, {
      'message': 'Slot already booked',
      'errors': {
        'appointment_time': ['This slot is taken'],
      },
    });

    await expectLater(
      client.post('/appointments/', {}),
      throwsA(
        isA<ApiException>()
            .having((e) => e.message, 'message', 'Slot already booked')
            .having((e) => e.statusCode, 'statusCode', 400)
            .having((e) => e.fieldErrors, 'fieldErrors', {
              'appointment_time': ['This slot is taken'],
            }),
      ),
    );
  });

  test('success response returns the decoded body', () async {
    final client = clientReturning(200, {'status': 'ok'});

    expect(await client.get('/health'), {'status': 'ok'});
  });
}
