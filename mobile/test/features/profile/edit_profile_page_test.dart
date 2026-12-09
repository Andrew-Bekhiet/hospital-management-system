import 'dart:async';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

const contactNameRequired = 'Emergency contact name is required.';
const contactPhoneRequired = 'Emergency contact phone is required.';

void main() {
  testWidgets('saving a new phone and emergency contact shows and keeps them', (
    tester,
  ) async {
    final store = storeWithPatient(
      emergencyContact: {
        'name': 'Youssef Adel',
        'relationship': 'Brother',
        'phone': '+20 100 000 0002',
      },
    );
    await pumpProfile(tester, store);

    await openEdit(tester);
    await enterField(tester, 'Phone', '+20 100 000 0009');
    await enterField(tester, 'Emergency contact name', 'Nour Adel');
    await enterField(tester, 'Relationship', 'Sister');
    await enterField(tester, 'Emergency contact phone', '+20 100 000 0008');
    await tapSave(tester);

    expect(find.text('+20 100 000 0009'), findsOneWidget);
    expect(find.text('12 Nile Street, Cairo'), findsOneWidget);
    expect(find.text('Nour Adel'), findsOneWidget);
    expect(find.text('Sister'), findsOneWidget);
    final saved = store.accountByEmail(seededPatientEmail)!.profile;
    expect(saved['phone'], '+20 100 000 0009');
    expect(saved['address'], '12 Nile Street, Cairo');
    expect(saved['emergency_contact'], {
      'name': 'Nour Adel',
      'relationship': 'Sister',
      'phone': '+20 100 000 0008',
    });
  });

  testWidgets('a patient without an emergency contact can add one', (
    tester,
  ) async {
    final store = storeWithPatient();
    await pumpProfile(tester, store);

    expect(find.text('No emergency contact yet'), findsOneWidget);

    final addContact = find.text('Add emergency contact');
    await tester.ensureVisible(addContact);
    await tester.pump();
    await tester.tap(addContact);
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

  testWidgets('clearing all emergency contact fields removes the contact', (
    tester,
  ) async {
    final store = storeWithPatient(
      emergencyContact: {
        'name': 'Youssef Adel',
        'relationship': 'Brother',
        'phone': '+20 100 000 0002',
      },
    );
    await pumpProfile(tester, store);

    await openEdit(tester);
    await enterField(tester, 'Emergency contact name', '');
    await enterField(tester, 'Relationship', '');
    await enterField(tester, 'Emergency contact phone', '');
    await tapSave(tester);

    expect(find.text('No emergency contact yet'), findsOneWidget);
    expect(find.text('Youssef Adel'), findsNothing);
    expect(
      store.accountByEmail(seededPatientEmail)!.profile['emergency_contact'],
      isNull,
    );
  });

  testWidgets('API validation errors appear once, under their fields', (
    tester,
  ) async {
    final store = storeWithPatient();
    await pumpProfile(tester, store);

    await openEdit(tester);
    await enterField(tester, 'Relationship', 'Father');
    await tapSave(tester);

    expect(find.text(contactNameRequired), findsOneWidget);
    expect(find.text(contactPhoneRequired), findsOneWidget);
    expect(
      find.descendant(
        of: textFieldLabelled('Emergency contact name'),
        matching: find.text(contactNameRequired),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: textFieldLabelled('Emergency contact phone'),
        matching: find.text(contactPhoneRequired),
      ),
      findsOneWidget,
    );
    expect(
      store.accountByEmail(seededPatientEmail)!.profile['emergency_contact'],
      isNull,
    );
  });

  testWidgets("a failed save's errors are gone when the patient opens Edit "
      'again', (tester) async {
    final store = storeWithPatient();
    await pumpProfile(tester, store);

    await openEdit(tester);
    await enterField(tester, 'Relationship', 'Father');
    await tapSave(tester);
    expect(find.text(contactNameRequired), findsOneWidget);

    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    await openEdit(tester);

    expect(find.text('Please correct the highlighted fields.'), findsNothing);
    expect(find.text(contactNameRequired), findsNothing);
    expect(find.text(contactPhoneRequired), findsNothing);
  });

  testWidgets('back is blocked while a save is in flight', (tester) async {
    final store = storeWithPatient();
    final backend = HeldPatchAdapter(mockBackendFor(store));
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      adapter: backend,
    );
    await openFromMore(tester, 'Profile');

    await openEdit(tester);
    await enterField(tester, 'Phone', '+20 100 000 0009');
    final save = find.widgetWithText(FilledButton, 'Save');
    await tester.pumpAndSettle();
    await tester.ensureVisible(save);
    await tester.tap(save);
    await tester.pump();
    await tester.tap(find.byType(BackButton));
    await tester.pump();

    expect(find.byType(EditProfilePage), findsOneWidget);

    backend.release();
    await tester.pumpAndSettle();

    expect(find.byType(EditProfilePage), findsNothing);
    expect(find.byType(ProfilePage), findsOneWidget);
    expect(find.text('+20 100 000 0009'), findsOneWidget);
  });
}

MockStore storeWithPatient({Map<String, Object?>? emergencyContact}) =>
    MockStore()..addAccount(
      email: seededPatientEmail,
      password: seededPatientPassword,
      profile: {
        'name': 'Mariam Adel',
        'phone': '+20 100 000 0001',
        'address': '12 Nile Street, Cairo',
        'emergency_contact': emergencyContact,
      },
    );

Future<void> pumpProfile(WidgetTester tester, MockStore store) async {
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
  );
  await openFromMore(tester, 'Profile');
}

Future<void> openEdit(WidgetTester tester) async {
  await tester.tap(find.byTooltip('Edit'));
  await tester.pumpAndSettle();
}

Finder textFieldLabelled(String label) =>
    find.ancestor(of: find.text(label), matching: find.byType(TextField));

Future<void> enterField(WidgetTester tester, String label, String text) async {
  final field = find.widgetWithText(TextFormField, label);
  await tester.ensureVisible(field);
  await tester.enterText(field, text);
}

Future<void> tapSave(WidgetTester tester) async {
  final save = find.widgetWithText(FilledButton, 'Save');
  // Entering text scrolls the focused field into view a frame later, which
  // would undo ensureVisible.
  await tester.pumpAndSettle();
  await tester.ensureVisible(save);
  await tester.tap(save);
  await tester.pumpAndSettle();
}

/// Holds every PATCH until [release], so a test can act while a save is in
/// flight without waiting on a clock.
class HeldPatchAdapter implements HttpClientAdapter {
  new(this._inner);

  final HttpClientAdapter _inner;
  final _gate = Completer<void>();

  void release() => _gate.complete();

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.method == 'PATCH') await _gate.future;
    return await _inner.fetch(options, requestStream, cancelFuture);
  }

  @override
  void close({bool force = false}) => _inner.close(force: force);
}
