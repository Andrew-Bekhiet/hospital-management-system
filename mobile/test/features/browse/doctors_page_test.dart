import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

Future<void> openDoctors(WidgetTester tester) async {
  final store = seededStore();
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
  );
  await openTab(tester, 'Browse');
  await tester.tap(find.text('Doctors'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('every doctor is listed with name, specialty and availability', (
    tester,
  ) async {
    await openDoctors(tester);

    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(find.text('Dr. Omar Saleh'), findsOneWidget);
    expect(find.text('Dr. Yasmine Khaled'), findsOneWidget);
    expect(find.text('Dermatology'), findsOneWidget);
    expect(find.textContaining('Available'), findsWidgets);
    expect(find.textContaining('review'), findsNothing);
  });

  testWidgets('search narrows the list by name', (tester) async {
    await openDoctors(tester);

    await tester.enterText(find.byType(TextField), 'yasmine');
    await tester.pumpAndSettle();

    expect(find.text('Dr. Yasmine Khaled'), findsOneWidget);
    expect(find.text('Dr. Hana Mostafa'), findsNothing);
  });

  testWidgets('the gender filter hides the other doctors', (tester) async {
    await openDoctors(tester);

    await tester.tap(find.byIcon(Icons.tune));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Female'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Show doctors'));
    await tester.pumpAndSettle();

    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(find.text('Dr. Yasmine Khaled'), findsOneWidget);
    expect(find.text('Dr. Omar Saleh'), findsNothing);
  });
}
