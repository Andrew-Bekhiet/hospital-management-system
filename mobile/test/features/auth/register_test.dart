import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/features/auth/ui/register_page.dart';
import 'package:hms_mobile/features/health_records/ui/health_records_page.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

Finder field(String label) => find.widgetWithText(TextFormField, label);

final Finder createAccountButton = find.widgetWithText(
  FilledButton,
  'Create account',
);

Future<void> openRegistration(WidgetTester tester) async {
  await tester.tap(find.widgetWithText(TextButton, 'Create account'));
  await tester.pumpAndSettle();
}

Future<void> register(
  WidgetTester tester, {
  required String name,
  required String email,
  required String phone,
  required String password,
}) async {
  await tester.enterText(field('Full name'), name);
  await tester.enterText(field('Email'), email);
  await tester.enterText(field('Phone'), phone);
  await tester.enterText(field('Password'), password);
  await tester.tap(createAccountButton);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('a new patient registers and lands on their health records', (
    tester,
  ) async {
    final store = seededMockStore();
    await pumpHmsApp(tester, store: store);
    await openRegistration(tester);

    await register(
      tester,
      name: 'Nour Hassan',
      email: 'nour@example.com',
      phone: '+20 100 000 0042',
      password: 'secret-pass-1',
    );

    expect(find.byType(HealthRecordsPage), findsOneWidget);
    final account = store.accountByEmail('nour@example.com');
    expect(account, isNotNull);
    expect(account?.profile['name'], 'Nour Hassan');
    expect(account?.profile['phone'], '+20 100 000 0042');
  });

  testWidgets('registering a taken email shows the error under the email', (
    tester,
  ) async {
    await pumpHmsApp(tester, store: seededMockStore());
    await openRegistration(tester);

    await register(
      tester,
      name: 'Nour Hassan',
      email: seededPatientEmail,
      phone: '+20 100 000 0042',
      password: 'secret-pass-1',
    );

    expect(
      find.descendant(
        of: field('Email'),
        matching: find.text('An account with this email already exists.'),
      ),
      findsOneWidget,
    );
    expect(find.byType(RegisterPage), findsOneWidget);
  });

  testWidgets('an empty registration form is not sent', (tester) async {
    await pumpHmsApp(tester, store: seededMockStore());
    await openRegistration(tester);

    await tester.tap(createAccountButton);
    await tester.pumpAndSettle();

    expect(find.text('Enter your full name.'), findsOneWidget);
    expect(find.text('Enter your email.'), findsOneWidget);
    expect(find.text('Enter your phone number.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
    expect(find.text('Name is required.'), findsNothing);
    expect(find.byType(RegisterPage), findsOneWidget);
  });
}
