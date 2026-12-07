import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/storage/token_store.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('the profile shows the contact details and emergency contact', (
    tester,
  ) async {
    final store = seededMockStore();

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: signedInTokenFor(store),
    );

    expect(find.text('Mariam Adel'), findsOneWidget);
    expect(find.text(seededPatientEmail), findsOneWidget);
    expect(find.text('+20 100 000 0001'), findsOneWidget);
    expect(find.text('12 Nile Street, Cairo'), findsOneWidget);
    expect(find.text('Youssef Adel'), findsOneWidget);
    expect(find.text('Brother'), findsOneWidget);
    expect(find.text('+20 100 000 0002'), findsOneWidget);
  });

  testWidgets('a token the backend does not know sends the patient to login', (
    tester,
  ) async {
    await pumpHmsApp(tester, storedToken: 'token-the-backend-never-issued');

    expect(find.byType(LoginPage), findsOneWidget);
  });

  testWidgets('logging out returns to login and forgets the token', (
    tester,
  ) async {
    final store = seededMockStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: signedInTokenFor(store),
    );

    await tester.tap(find.byTooltip('Log out'));
    await tester.pumpAndSettle();

    expect(find.byType(LoginPage), findsOneWidget);
    expect(await TokenStore().read(), isNull);
  });
}
