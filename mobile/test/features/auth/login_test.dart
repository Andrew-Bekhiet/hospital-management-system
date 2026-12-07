import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/storage/token_store.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

Finder field(String label) => find.widgetWithText(TextFormField, label);

Future<void> logIn(
  WidgetTester tester, {
  required String email,
  required String password,
}) async {
  await tester.enterText(field('Email'), email);
  await tester.enterText(field('Password'), password);
  await tester.tap(find.widgetWithText(FilledButton, 'Log in'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('the seeded patient logs in and lands on the profile', (
    tester,
  ) async {
    await pumpHmsApp(tester, store: seededMockStore());

    await logIn(
      tester,
      email: seededPatientEmail,
      password: seededPatientPassword,
    );

    expect(find.byType(ProfilePage), findsOneWidget);
    expect(find.text('Mariam Adel'), findsOneWidget);
    expect(await TokenStore().read(), isNotNull);
  });

  testWidgets('a wrong password shows the API message and stays on login', (
    tester,
  ) async {
    await pumpHmsApp(tester, store: seededMockStore());

    await logIn(tester, email: seededPatientEmail, password: 'not-my-password');

    expect(find.text('Email or password is incorrect.'), findsOneWidget);
    expect(find.byType(LoginPage), findsOneWidget);
    expect(await TokenStore().read(), isNull);
  });

  testWidgets('an empty login form is not sent', (tester) async {
    await pumpHmsApp(tester, store: seededMockStore());

    await tester.tap(find.widgetWithText(FilledButton, 'Log in'));
    await tester.pumpAndSettle();

    expect(find.text('Enter your email.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
    expect(find.text('Email or password is incorrect.'), findsNothing);
    expect(find.byType(LoginPage), findsOneWidget);
  });

  testWidgets('an email without an @ is rejected before sending', (
    tester,
  ) async {
    await pumpHmsApp(tester, store: seededMockStore());

    await logIn(tester, email: 'mariam.example.com', password: 'password123');

    expect(find.text('Enter a valid email address.'), findsOneWidget);
    expect(find.text('Email or password is incorrect.'), findsNothing);
  });
}
