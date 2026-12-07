import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('saving a new phone and emergency contact shows and keeps them', (
    tester,
  ) async {
    final store = seededMockStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: signedInTokenFor(store),
    );

    await tester.tap(find.byTooltip('Edit'));
    await tester.pumpAndSettle();
    await enterField(tester, 'Phone', '+20 100 000 0009');
    await enterField(tester, 'Emergency contact name', 'Nour Adel');
    await enterField(tester, 'Relationship', 'Sister');
    await enterField(tester, 'Emergency contact phone', '+20 100 000 0008');
    await tapSave(tester);

    expect(find.text('+20 100 000 0009'), findsOneWidget);
    expect(find.text('Nour Adel'), findsOneWidget);
    expect(find.text('Sister'), findsOneWidget);
    final saved = store.accountByEmail(seededPatientEmail)!.profile;
    expect(saved['phone'], '+20 100 000 0009');
    expect(saved['emergency_contact'], {
      'name': 'Nour Adel',
      'relationship': 'Sister',
      'phone': '+20 100 000 0008',
    });
  });

  testWidgets('a patient without an emergency contact can add one', (
    tester,
  ) async {
    final store = storeWithoutEmergencyContact();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: signedInTokenFor(store),
    );

    expect(find.text('No emergency contact yet'), findsOneWidget);

    await tester.tap(find.text('Add emergency contact'));
    await tester.pumpAndSettle();
    await enterField(tester, 'Emergency contact name', 'Hany Adel');
    await enterField(tester, 'Relationship', 'Father');
    await enterField(tester, 'Emergency contact phone', '+20 100 000 0003');
    await tapSave(tester);

    expect(find.text('No emergency contact yet'), findsNothing);
    expect(find.text('Hany Adel'), findsOneWidget);
    expect(
      store.accountByEmail(seededPatientEmail)!.profile['emergency_contact'],
      isNotNull,
    );
  });

  testWidgets('an API validation error appears under its field', (
    tester,
  ) async {
    final store = storeWithoutEmergencyContact();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: signedInTokenFor(store),
    );

    await tester.tap(find.byTooltip('Edit'));
    await tester.pumpAndSettle();
    await enterField(tester, 'Relationship', 'Father');
    await tapSave(tester);

    final nameField = find.ancestor(
      of: find.text('Emergency contact name'),
      matching: find.byType(TextField),
    );
    expect(
      find.descendant(
        of: nameField,
        matching: find.text('Emergency contact name is required.'),
      ),
      findsOneWidget,
    );
    expect(
      store.accountByEmail(seededPatientEmail)!.profile['emergency_contact'],
      isNull,
    );
  });
}

/// The seeded patient, registered without an emergency contact, still under
/// [seededPatientEmail] so [signedInTokenFor] finds the account.
MockStore storeWithoutEmergencyContact() => MockStore()
  ..addAccount(
    email: seededPatientEmail,
    password: seededPatientPassword,
    profile: {
      'name': 'Mariam Adel',
      'phone': '+20 100 000 0001',
      'address': null,
      'emergency_contact': null,
    },
  );

Future<void> enterField(WidgetTester tester, String label, String text) async {
  final field = find.widgetWithText(TextFormField, label);
  await tester.ensureVisible(field);
  await tester.enterText(field, text);
}

Future<void> tapSave(WidgetTester tester) async {
  final save = find.widgetWithText(FilledButton, 'Save');
  await tester.ensureVisible(save);
  await tester.tap(save);
  await tester.pumpAndSettle();
}
