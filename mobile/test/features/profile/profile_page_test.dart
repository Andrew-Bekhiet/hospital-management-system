import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/core/storage/token_store.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/flaky_adapter.dart';
import '../../support/test_app.dart';

void main() {
  testWidgets('the profile shows the contact details and emergency contact', (
    tester,
  ) async {
    final store = storeWithPatient();

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openFromMore(tester, 'Profile');

    expect(find.text('Salma Fathy'), findsOneWidget);
    expect(find.text(seededPatientEmail), findsOneWidget);
    expect(find.text('+20 111 222 3301'), findsOneWidget);
    expect(find.text('7 Corniche Road, Alexandria'), findsOneWidget);
    expect(find.text('Karim Fathy'), findsOneWidget);
    expect(find.text('Husband'), findsOneWidget);
    expect(find.text('+20 111 222 3302'), findsOneWidget);
  });

  testWidgets("the profile shows the patient's gender", (tester) async {
    final store = storeWithPatient();

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openFromMore(tester, 'Profile');

    expect(find.widgetWithText(ListTile, 'Gender'), findsOneWidget);
    expect(
      find.descendant(
        of: find.widgetWithText(ListTile, 'Gender'),
        matching: find.text('Female'),
      ),
      findsOneWidget,
    );
  });

  testWidgets('the profile has no title and a back button to More', (
    tester,
  ) async {
    final store = storeWithPatient();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openFromMore(tester, 'Profile');

    expect(find.text('My profile'), findsNothing);
    expect(find.byType(BackButton), findsOneWidget);

    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();

    expect(find.text('Day/night mode'), findsOneWidget);
    expect(find.byType(ProfilePage), findsNothing);
  });

  testWidgets('a profile that fails to load can be tried again', (
    tester,
  ) async {
    final store = storeWithPatient();
    final backend = FlakyAdapter(
      fakeBackendFor(store),
      failures: 0,
      onlyPath: '/patients/me',
    );

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      adapter: backend,
    );
    backend.failuresLeft = 1;
    await openFromMore(tester, 'Profile');

    expect(
      find.text(
        'Could not reach the server. Check your connection and try again.',
      ),
      findsOneWidget,
    );
    expect(find.text('Try again'), findsOneWidget);
    expect(find.text('Salma Fathy'), findsNothing);

    await tester.tap(find.widgetWithText(FilledButton, 'Try again'));
    await tester.pumpAndSettle();

    expect(find.text('Try again'), findsNothing);
    expect(find.text('Salma Fathy'), findsOneWidget);
  });

  testWidgets('a token the backend does not know sends the patient to login', (
    tester,
  ) async {
    await pumpHmsApp(
      tester,
      store: storeWithPatient(),
      storedToken: 'token-the-backend-never-issued',
    );

    expect(find.byType(LoginPage), findsOneWidget);
  });

  testWidgets('logging out returns to login and forgets the token', (
    tester,
  ) async {
    final store = storeWithPatient();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openFromMore(tester, 'Profile');

    await tester.tap(find.byTooltip('Log out'));
    await tester.pumpAndSettle();

    expect(find.byType(LoginPage), findsOneWidget);
    expect(await TokenStore().read(), isNull);
  });
}

MockStore storeWithPatient() => MockStore()
  ..addAccount(
    email: seededPatientEmail,
    password: seededPatientPassword,
    profile: {
      'name': 'Salma Fathy',
      'phone': '+20 111 222 3301',
      'gender': 'female',
      'address': '7 Corniche Road, Alexandria',
      'emergency_contact': {
        'name': 'Karim Fathy',
        'relationship': 'Husband',
        'phone': '+20 111 222 3302',
      },
    },
  );
