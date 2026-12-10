import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/browse/ui/book_appointment_page.dart';
import 'package:hms_mobile/features/browse/ui/doctor_detail_page.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

Future<void> openDoctorDetail(WidgetTester tester) async {
  final store = seededStore();
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
  );
  await openTab(tester, 'Browse');
  await tester.tap(find.text('Doctors'));
  await tester.pumpAndSettle();
  await tester.tap(find.text('Dr. Hana Mostafa'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('the doctor page shows the specialty concerns and About', (
    tester,
  ) async {
    await openDoctorDetail(tester);

    expect(find.byType(DoctorDetailPage), findsOneWidget);
    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(find.text('Areas of concern'), findsOneWidget);
    expect(find.text('Heart'), findsOneWidget);
    expect(find.text('Chest'), findsOneWidget);

    await tester.scrollUntilVisible(find.text('About'), 200);

    expect(find.text('About'), findsOneWidget);
    expect(
      find.textContaining('is a cardiology specialist in the'),
      findsOneWidget,
    );
    expect(find.textContaining('Heart and blood vessel care.'), findsOneWidget);
    expect(find.text('Book Appointment'), findsOneWidget);
  });

  testWidgets('Book Appointment opens the calendar', (tester) async {
    tester.view.physicalSize = const Size(1000, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await openDoctorDetail(tester);

    await tester.tap(find.text('Book Appointment'));
    await tester.pumpAndSettle();

    expect(find.byType(BookAppointmentPage), findsOneWidget);
    expect(find.text('Choose a date'), findsOneWidget);
    expect(find.byType(CalendarDatePicker), findsOneWidget);
    expect(find.text('Available times'), findsOneWidget);
    expect(find.byType(ChoiceChip), findsNWidgets(2));
  });

  testWidgets('choosing a slot books it and returns to the doctor page', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1000, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await openDoctorDetail(tester);

    await tester.tap(find.text('Book Appointment'));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(ChoiceChip).first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirm appointment'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Appointment booked for'), findsOneWidget);
    expect(find.byType(DoctorDetailPage), findsOneWidget);
  });
}
