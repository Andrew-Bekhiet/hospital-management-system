import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('requested tests are listed with their progress', (tester) async {
    final store = storeWithLabOrders();
    await pumpLabTests(tester, store);

    expect(find.text('Complete blood count'), findsOneWidget);
    expect(
      find.text('Requested Nov 20, 2026 by Dr. Hana Mostafa'),
      findsOneWidget,
    );
    expect(find.text('In the lab'), findsOneWidget);
    expect(find.text('Lipid profile'), findsOneWidget);
    expect(find.text('Result released Nov 25, 2026'), findsOneWidget);
  });

  testWidgets('a result stays hidden until the doctor releases it', (
    tester,
  ) async {
    final store = storeWithLabOrders();
    await pumpLabTests(tester, store);

    expect(find.text('Result released Nov 28, 2026'), findsNothing);

    final bloodCount = store
        .accountByEmail(seededPatientEmail)!
        .rowById('lab_orders', '1')!;
    bloodCount['status'] = 'released';
    await tester.fling(
      find.text('Complete blood count'),
      const Offset(0, 400),
      1000,
    );
    await tester.pumpAndSettle();

    expect(find.text('In the lab'), findsNothing);
    expect(find.text('Result released Nov 28, 2026'), findsOneWidget);
  });

  testWidgets('tapping a released result opens its PDF', (tester) async {
    final store = storeWithLabOrders();
    final opened = OpenedDocuments();
    await pumpLabTests(tester, store, documentOpener: opened);

    await tester.tap(find.text('Lipid profile'));
    await tester.pumpAndSettle();

    final document = opened.documents.single;
    expect(document.fileName, 'lab-result-2.pdf');
    expect(latin1.decode(document.bytes), startsWith('%PDF'));
  });

  testWidgets('tapping a test without a result opens nothing', (tester) async {
    final store = storeWithLabOrders();
    final opened = OpenedDocuments();
    await pumpLabTests(tester, store, documentOpener: opened);

    await tester.tap(find.text('Complete blood count'));
    await tester.pumpAndSettle();

    expect(opened.documents, isEmpty);
  });
}

Future<void> pumpLabTests(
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
  await tester.tap(find.widgetWithText(Tab, 'Lab tests'));
  await tester.pumpAndSettle();
}

MockStore storeWithLabOrders() => MockStore()
  ..addAccount(
    email: seededPatientEmail,
    password: seededPatientPassword,
    profile: {'name': 'Salma Fathy', 'phone': '+20 111 222 3301'},
    rows: {
      'lab_orders': [
        {
          'id': 1,
          'test_name': 'Complete blood count',
          'ordered_on': '2026-11-20',
          'doctor': {'id': 7, 'name': 'Dr. Hana Mostafa'},
          'status': 'in_progress',
          'result': {'released_on': '2026-11-28'},
        },
        {
          'id': 2,
          'test_name': 'Lipid profile',
          'ordered_on': '2026-11-18',
          'doctor': {'id': 8, 'name': 'Dr. Omar Saleh'},
          'status': 'released',
          'result': {'released_on': '2026-11-25'},
        },
      ],
    },
  );
