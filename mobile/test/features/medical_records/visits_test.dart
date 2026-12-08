import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('each past visit shows its date and doctor', (tester) async {
    final store = storeWithVisits();

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );

    expect(find.text('Visits'), findsOneWidget);
    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(find.text('Nov 20, 2026'), findsOneWidget);
    expect(find.text('Dr. Omar Saleh'), findsOneWidget);
    expect(find.text('Sep 3, 2026'), findsOneWidget);
  });

  testWidgets('tapping a visit opens its record PDF', (tester) async {
    final store = storeWithVisits();
    final opened = OpenedDocuments();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      documentOpener: opened,
    );

    await tester.tap(find.text('Dr. Hana Mostafa'));
    await tester.pumpAndSettle();

    final document = opened.documents.single;
    expect(document.fileName, 'visit-record-1.pdf');
    expect(latin1.decode(document.bytes), startsWith('%PDF'));
  });

  testWidgets('a record the server cannot find shows its message', (
    tester,
  ) async {
    final store = storeWithVisits();
    final opened = OpenedDocuments();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      documentOpener: opened,
    );
    store
        .accountByEmail(seededPatientEmail)!
        .rowsOf('encounters')
        .removeWhere((visit) => visit['id'] == 1);

    await tester.tap(find.text('Dr. Hana Mostafa'));
    await tester.pumpAndSettle();

    expect(opened.documents, isEmpty);
    expect(find.text('Visit record not found.'), findsOneWidget);
  });

  testWidgets('a patient with no visits is told so', (tester) async {
    final store = MockStore()
      ..addAccount(
        email: seededPatientEmail,
        password: seededPatientPassword,
        profile: patientProfile,
      );

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );

    expect(find.text('No visits yet'), findsOneWidget);
    expect(find.byType(CircularProgressIndicator), findsNothing);
  });
}

const patientProfile = {'name': 'Salma Fathy', 'phone': '+20 111 222 3301'};

MockStore storeWithVisits() => MockStore()
  ..addAccount(
    email: seededPatientEmail,
    password: seededPatientPassword,
    profile: patientProfile,
    rows: {
      'encounters': [
        {
          'id': 1,
          'visit_date': '2026-11-20',
          'doctor': {'id': 7, 'name': 'Dr. Hana Mostafa'},
        },
        {
          'id': 2,
          'visit_date': '2026-09-03',
          'doctor': {'id': 8, 'name': 'Dr. Omar Saleh'},
        },
      ],
    },
  );
