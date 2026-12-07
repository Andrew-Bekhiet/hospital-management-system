import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/features/auth/ui/register_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';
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

Future<void> register(WidgetTester tester, {required String email}) async {
  await tester.enterText(field('Full name'), 'Nour Hassan');
  await tester.enterText(field('Email'), email);
  await tester.enterText(field('Phone'), '+20 100 000 0042');
  await tester.enterText(field('Password'), 'secret-pass-1');
  await tester.tap(createAccountButton);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('a new patient registers and lands on the profile', (
    tester,
  ) async {
    final store = seededMockStore();
    await pumpHmsApp(tester, store: store);
    await openRegistration(tester);

    await register(tester, email: 'nour@example.com');

    expect(find.byType(ProfilePage), findsOneWidget);
    final account = store.accountByEmail('nour@example.com');
    expect(account?.password, 'secret-pass-1');
    expect(account?.profile['name'], 'Nour Hassan');
    expect(account?.profile['phone'], '+20 100 000 0042');
  });

  testWidgets('registering a taken email shows the error under the email', (
    tester,
  ) async {
    await pumpHmsApp(tester);
    await openRegistration(tester);

    await register(tester, email: seededPatientEmail);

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
    final store = seededMockStore();
    await pumpHmsApp(tester, store: store);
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
