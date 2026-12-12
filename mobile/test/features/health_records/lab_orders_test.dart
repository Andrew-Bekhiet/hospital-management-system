import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('requested tests are listed with their progress', (tester) async {
    final store = storeWithLabOrders([
      labOrderRow(id: 1, test: 'Complete blood count', status: 'pending'),
      labOrderRow(id: 2, test: 'Lipid profile', status: 'in_progress'),
      labOrderRow(id: 3, test: 'HbA1c', status: 'ready_for_review'),
      labOrderRow(
        id: 4,
        test: 'Thyroid panel',
        status: 'released',
        releasedOn: '2026-11-25',
      ),
    ]);

    await pumpLabOrdersTab(tester, store);

    expect(
      find.text('Requested Nov 20, 2026 by Dr. Hana Mostafa'),
      findsNWidgets(3),
    );
    expect(chipOf('Complete blood count', 'Requested'), findsOneWidget);
    expect(chipOf('Lipid profile', 'In the lab'), findsOneWidget);
    expect(chipOf('HbA1c', 'Doctor reviewing'), findsOneWidget);
    expect(find.text('Result released Nov 25, 2026'), findsOneWidget);
  });

  testWidgets('pulling to refresh shows a result the doctor just released', (
    tester,
  ) async {
    final store = storeWithLabOrders([
      labOrderRow(
        id: 1,
        test: 'Complete blood count',
        status: 'in_progress',
        releasedOn: '2026-11-28',
      ),
    ]);
    await pumpLabOrdersTab(tester, store);

    expect(find.text('In the lab'), findsOneWidget);
    expect(find.text('Result released Nov 28, 2026'), findsNothing);

    final patient = store.accountByEmail(seededPatientEmail)!;
    patient.rowById('lab_orders', '1')!['status'] = 'released';
    await tester.fling(
      find.text('Complete blood count'),
      const Offset(0, 400),
      1000,
    );
    await tester.pumpAndSettle();

    expect(find.text('In the lab'), findsNothing);
    expect(find.text('Result released Nov 28, 2026'), findsOneWidget);
  });

  testWidgets("tapping a released result opens that test's PDF", (
    tester,
  ) async {
    final store = storeWithLabOrders([
      labOrderRow(
        id: 1,
        test: 'Complete blood count',
        status: 'released',
        releasedOn: '2026-11-25',
      ),
      labOrderRow(
        id: 2,
        test: 'Lipid profile',
        status: 'released',
        releasedOn: '2026-11-26',
      ),
    ]);
    final opened = OpenedDocuments();
    await pumpLabOrdersTab(tester, store, documentOpener: opened);

    await tester.tap(find.text('Lipid profile'));
    await tester.pumpAndSettle();

    final document = opened.documents.single;
    expect(document.fileName, 'lab-result-2.pdf');
    expect(latin1.decode(document.bytes), contains('Test: Lipid profile'));
  });
}

Finder chipOf(String test, String label) => find.descendant(
  of: find.ancestor(of: find.text(test), matching: find.byType(ListTile)),
  matching: find.widgetWithText(Chip, label),
);

Future<void> pumpLabOrdersTab(
  WidgetTester tester,
  MockStore store, {
  OpenedDocuments? documentOpener,
}) async {
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
    documentOpener: documentOpener,
  );
  await openFromMore(tester, 'Health records');
  await tester.tap(find.widgetWithText(Tab, 'Lab tests'));
  await tester.pumpAndSettle();
}

/// A lab order as the backend stores it; [releasedOn] fills in the result,
/// which the API sends only once [status] is released.
Map<String, Object?> labOrderRow({
  required int id,
  required String test,
  required String status,
  String? releasedOn,
}) => {
  'id': id,
  'test_name': test,
  'ordered_on': '2026-11-20',
  'doctor': {'id': 7, 'name': 'Dr. Hana Mostafa'},
  'status': status,
  'result': releasedOn == null
      ? null
      : {'released_on': releasedOn, 'file_name': 'result-$id.pdf'},
};

MockStore storeWithLabOrders(List<Map<String, Object?>> orders) =>
    MockStore()..addAccount(
      email: seededPatientEmail,
      password: seededPatientPassword,
      profile: {'name': 'Salma Fathy', 'phone': '+20 111 222 3301'},
      rows: {'lab_orders': orders},
    );
