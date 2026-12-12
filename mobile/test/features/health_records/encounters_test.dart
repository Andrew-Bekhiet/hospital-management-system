import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/flaky_adapter.dart';
import '../../support/held_path_adapter.dart';
import '../../support/stubbed_path_adapter.dart';
import '../../support/test_app.dart';

void main() {
  testWidgets('each past visit shows its own date and doctor', (tester) async {
    final store = storeWithEncounters([
      encounterRow(id: 1, date: '2026-11-20', doctor: 'Dr. Hana Mostafa'),
      encounterRow(id: 2, date: '2026-09-03', doctor: 'Dr. Omar Saleh'),
    ]);

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openFromMore(tester, 'Health records');

    expect(rowOf('Dr. Hana Mostafa', showing: 'Nov 20, 2026'), findsOneWidget);
    expect(rowOf('Dr. Omar Saleh', showing: 'Sep 3, 2026'), findsOneWidget);
  });

  testWidgets("tapping a visit opens that visit's record PDF", (tester) async {
    final store = storeWithEncounters([
      encounterRow(id: 1, date: '2026-11-20', doctor: 'Dr. Hana Mostafa'),
      encounterRow(id: 2, date: '2026-09-03', doctor: 'Dr. Omar Saleh'),
    ]);
    final opened = OpenedDocuments();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      documentOpener: opened,
    );
    await openFromMore(tester, 'Health records');

    await tester.tap(find.text('Dr. Omar Saleh'));
    await tester.pumpAndSettle();

    final document = opened.documents.single;
    expect(document.fileName, 'visit-record-2.pdf');
    expect(latin1.decode(document.bytes), contains('Doctor: Dr. Omar Saleh'));
  });

  testWidgets('a record the server cannot serve shows the server message', (
    tester,
  ) async {
    final store = storeWithEncounters([
      encounterRow(id: 1, date: '2026-11-20', doctor: 'Dr. Hana Mostafa'),
    ]);
    final opened = OpenedDocuments();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      documentOpener: opened,
      adapter: StubbedPathAdapter(
        fakeBackendFor(store),
        path: '/encounters/1/record',
        statusCode: 404,
        body: {'message': 'This record was withdrawn.'},
      ),
    );
    await openFromMore(tester, 'Health records');

    await tester.tap(find.text('Dr. Hana Mostafa'));
    await tester.pumpAndSettle();

    expect(opened.documents, isEmpty);
    expect(find.text('This record was withdrawn.'), findsOneWidget);
  });

  testWidgets('a record still downloading at logout never opens', (
    tester,
  ) async {
    final store = storeWithEncounters([
      encounterRow(id: 1, date: '2026-11-20', doctor: 'Dr. Hana Mostafa'),
    ]);
    final backend = HeldPathAdapter(
      fakeBackendFor(store),
      path: '/encounters/1/record',
    );
    final opened = OpenedDocuments();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      documentOpener: opened,
      adapter: backend,
    );
    await openFromMore(tester, 'Health records');

    await tester.tap(find.text('Dr. Hana Mostafa'));
    await tester.pump();
    await tester.pageBack();
    await tester.pumpAndSettle();
    await openFromMore(tester, 'Profile');
    await tester.tap(find.byTooltip('Log out'));
    await tester.pumpAndSettle();
    backend.release();
    await tester.pumpAndSettle();

    expect(opened.documents, isEmpty);
  });

  testWidgets('a visit without a record file offers nothing to open', (
    tester,
  ) async {
    final store = storeWithEncounters([
      encounterRow(
        id: 1,
        date: '2026-11-20',
        doctor: 'Dr. Hana Mostafa',
        recordFileName: null,
      ),
    ]);
    final opened = OpenedDocuments();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      documentOpener: opened,
    );
    await openFromMore(tester, 'Health records');

    await tester.tap(find.text('Dr. Hana Mostafa'));
    await tester.pumpAndSettle();

    expect(find.text('No record file yet'), findsOneWidget);
    expect(find.byIcon(Icons.open_in_new), findsNothing);
    expect(opened.documents, isEmpty);
  });

  testWidgets('visits that fail to load can be tried again', (tester) async {
    final store = storeWithEncounters([
      encounterRow(id: 1, date: '2026-11-20', doctor: 'Dr. Hana Mostafa'),
    ]);
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      adapter: FlakyAdapter(
        fakeBackendFor(store),
        onlyPath: medicalSummaryPathOf(store),
      ),
    );
    await openFromMore(tester, 'Health records');

    expect(find.text(unreachableMessage), findsOneWidget);

    await tester.tap(find.widgetWithText(FilledButton, 'Try again'));
    await tester.pumpAndSettle();

    expect(find.text(unreachableMessage), findsNothing);
    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
  });

  testWidgets('a failed pull to refresh keeps the visits on screen', (
    tester,
  ) async {
    final store = storeWithEncounters([
      encounterRow(id: 1, date: '2026-11-20', doctor: 'Dr. Hana Mostafa'),
    ]);
    final backend = FlakyAdapter(
      fakeBackendFor(store),
      failures: 0,
      onlyPath: medicalSummaryPathOf(store),
    );
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      adapter: backend,
    );
    await openFromMore(tester, 'Health records');

    backend.failuresLeft = 1;
    await tester.fling(
      find.text('Dr. Hana Mostafa'),
      const Offset(0, 400),
      1000,
    );
    await tester.pumpAndSettle();

    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(
      find.descendant(
        of: find.byType(SnackBar),
        matching: find.text(unreachableMessage),
      ),
      findsOneWidget,
    );
  });

  testWidgets('a patient with no visits is told so', (tester) async {
    final store = storeWithEncounters([]);

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openFromMore(tester, 'Health records');

    expect(find.text('No visits yet'), findsOneWidget);
  });
}

const unreachableMessage =
    'Could not reach the server. Check your connection and try again.';

Finder rowOf(String doctor, {required String showing}) => find.descendant(
  of: find.ancestor(of: find.text(doctor), matching: find.byType(ListTile)),
  matching: find.text(showing),
);

Map<String, Object?> encounterRow({
  required int id,
  required String date,
  required String doctor,
  String? recordFileName = 'visit-record.pdf',
}) => {
  'id': id,
  'visit_date': date,
  'doctor': {'id': id + 100, 'name': doctor},
  'record_file_name': recordFileName,
};

MockStore storeWithEncounters(List<Map<String, Object?>> encounters) =>
    MockStore()..addAccount(
      email: seededPatientEmail,
      password: seededPatientPassword,
      profile: {'name': 'Salma Fathy', 'phone': '+20 111 222 3301'},
      rows: {'encounters': encounters},
    );
