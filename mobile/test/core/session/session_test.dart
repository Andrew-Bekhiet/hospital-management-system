import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('logging in keeps the token in secure storage', () async {
    final session = Session(TokenStore());

    await session.logIn('token-123');

    expect(session.isLoggedIn, isTrue);
    expect(await TokenStore().read(), 'token-123');
  });

  test('a stored token restores the session on the next launch', () async {
    await TokenStore().save('token-123');
    final session = Session(TokenStore());

    await session.restore();

    expect(session.isLoggedIn, isTrue);
  });

  test('logging out forgets the token', () async {
    final session = Session(TokenStore());
    await session.logIn('token-123');

    await session.logOut();

    expect(session.isLoggedIn, isFalse);
    expect(await TokenStore().read(), isNull);
  });
}
