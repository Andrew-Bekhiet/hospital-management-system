import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/browse/ui/browse_page.dart';
import 'package:hms_mobile/features/browse/ui/departments_page.dart';
import 'package:hms_mobile/features/browse/ui/widgets/browse_category_card.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('the browse tab shows the departments and doctors cards', (
    tester,
  ) async {
    final store = seededStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openTab(tester, 'Browse');

    expect(find.byType(BrowsePage), findsOneWidget);
    expect(find.text('Browse by'), findsOneWidget);
    expect(
      find.widgetWithText(BrowseCategoryCard, 'Departments'),
      findsOneWidget,
    );
    expect(find.widgetWithText(BrowseCategoryCard, 'Doctors'), findsOneWidget);

    final departments = tester.getTopLeft(
      find.widgetWithText(BrowseCategoryCard, 'Departments'),
    );
    final doctors = tester.getTopLeft(
      find.widgetWithText(BrowseCategoryCard, 'Doctors'),
    );
    expect(doctors.dx, departments.dx);
    expect(doctors.dy, greaterThan(departments.dy));
  });

  testWidgets('the two cards fit a narrow phone without overflowing', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final store = seededStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openTab(tester, 'Browse');

    expect(find.text('Departments'), findsOneWidget);
    expect(find.text('Doctors'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('the departments card opens the department grid', (tester) async {
    final store = seededStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openTab(tester, 'Browse');

    await tester.tap(find.text('Departments'));
    await tester.pumpAndSettle();

    expect(find.byType(DepartmentsPage), findsOneWidget);
    expect(find.text('Cardiology'), findsOneWidget);
    expect(find.text('Dermatology'), findsOneWidget);
  });
}
