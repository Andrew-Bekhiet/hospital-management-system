import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/auth/ui/reset_password_page.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

const resetConfirmation =
    'If an account exists for that email, we have sent a reset link.';

final Finder sendLinkButton = find.widgetWithText(
  FilledButton,
  'Send reset link',
);

Future<void> openResetPassword(WidgetTester tester) async {
  await tester.tap(find.widgetWithText(TextButton, 'Forgot password?'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('forgot password opens the reset screen and confirms', (
    tester,
  ) async {
    await pumpHmsApp(tester);

    await openResetPassword(tester);
    expect(find.byType(ResetPasswordPage), findsOneWidget);

    await tester.enterText(
      find.widgetWithText(TextFormField, 'Email'),
      seededPatientEmail,
    );
    await tester.tap(sendLinkButton);
    await tester.pumpAndSettle();

    expect(find.text(resetConfirmation), findsOneWidget);
  });

  testWidgets('an unknown email gets the same confirmation', (tester) async {
    await pumpHmsApp(tester);
    await openResetPassword(tester);

    await tester.enterText(
      find.widgetWithText(TextFormField, 'Email'),
      'nobody@example.com',
    );
    await tester.tap(sendLinkButton);
    await tester.pumpAndSettle();

    expect(find.text(resetConfirmation), findsOneWidget);
  });

  testWidgets('an empty reset form is not sent', (tester) async {
    await pumpHmsApp(tester);
    await openResetPassword(tester);

    await tester.tap(sendLinkButton);
    await tester.pumpAndSettle();

    expect(find.text('Enter your email.'), findsOneWidget);
    expect(find.text(resetConfirmation), findsNothing);
  });

  testWidgets('back to log in returns to the login screen', (tester) async {
    await pumpHmsApp(tester);
    await openResetPassword(tester);

    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();

    expect(find.byType(LoginPage), findsOneWidget);
  });
}
