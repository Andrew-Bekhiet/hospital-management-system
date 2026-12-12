import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/browse/ui/departments_page.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

Future<void> openDepartments(WidgetTester tester) async {
  final store = seededStore();
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
  );
  await openTab(tester, 'Browse');
  await tester.tap(find.text('Departments'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('the grid shows each department and its doctor count', (
    tester,
  ) async {
    await openDepartments(tester);

    expect(find.byType(DepartmentsPage), findsOneWidget);
    expect(find.text('Cardiology'), findsOneWidget);
    expect(find.text('2 doctors'), findsOneWidget);
    expect(find.text('Dermatology'), findsOneWidget);
    expect(find.text('1 doctor'), findsOneWidget);
    expect(find.text('Administration'), findsNothing);
    expect(find.text('Laboratory'), findsNothing);
  });

  testWidgets('a phone fits three compact department cards in a row', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 780);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await openDepartments(tester);

    final cardiology = tester.getRect(
      find.ancestor(of: find.text('Cardiology'), matching: find.byType(Card)),
    );
    final dermatology = tester.getRect(
      find.ancestor(of: find.text('Dermatology'), matching: find.byType(Card)),
    );
    expect(dermatology.top, cardiology.top);
    expect(cardiology.width, lessThan(360 / 3));
  });

  testWidgets('search narrows the grid while the patient types', (
    tester,
  ) async {
    await openDepartments(tester);

    await tester.enterText(find.byType(TextField), 'derm');
    await tester.pumpAndSettle();

    expect(find.text('Dermatology'), findsOneWidget);
    expect(find.text('Cardiology'), findsNothing);

    await tester.enterText(find.byType(TextField), 'nothing');
    await tester.pumpAndSettle();

    expect(find.text('No departments match your search.'), findsOneWidget);
  });

  testWidgets('a department card opens its doctors', (tester) async {
    await openDepartments(tester);

    await tester.tap(find.text('Cardiology'));
    await tester.pumpAndSettle();

    expect(find.text('Heart and blood vessel care.'), findsOneWidget);
    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(find.text('Dr. Yasmine Khaled'), findsOneWidget);
    expect(find.text('Dr. Omar Saleh'), findsNothing);
  });
}
