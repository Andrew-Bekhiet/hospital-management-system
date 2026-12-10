import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/networking/api_dio.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

import '../support/scripted_adapter.dart';

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('a request with no mock is answered by the real server', () async {
    final server = ScriptedAdapter(200, {'name': 'From the server'});
    final dio = createApiDio(
      baseUrl: 'https://api.test/api/v1',
      tokenStore: TokenStore(),
      adapter: mockUnreadyEndpoints(server: server, latency: Duration.zero),
      onUnauthorized: () {},
    );

    final response = await dio.get<Map<String, Object?>>('/patients/me');

    expect(response.data, {'name': 'From the server'});
  });

  test('mocked records accept the token the real server issued', () async {
    await TokenStore().save('dev:demo-patient-mariam');
    var wasLoggedOut = false;
    final dio = createApiDio(
      baseUrl: 'https://api.test/api/v1',
      tokenStore: TokenStore(),
      adapter: mockUnreadyEndpoints(
        server: UnreachableAdapter(),
        latency: Duration.zero,
      ),
      onUnauthorized: () => wasLoggedOut = true,
    );

    final response = await dio.get<List<Object?>>('/patients/me/encounters');

    expect(response.data, isNotEmpty);
    expect(wasLoggedOut, isFalse);
  });
}
