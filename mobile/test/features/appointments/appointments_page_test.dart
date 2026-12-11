import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('upcoming visits show their status, doctor and queue place', (
    tester,
  ) async {
    final store = storeWithAppointments(
      queueTicket: queueTicketRow(),
      appointments: [appointmentRow(status: 'checked_in')],
    );
    await pumpAppointments(tester, store);

    expect(find.text('My Appointments'), findsOneWidget);
    expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);
    expect(find.text('Cardiologist'), findsOneWidget);
    expect(find.text('Checked in'), findsOneWidget);
    expect(find.text('#024'), findsOneWidget);
    expect(find.text('Position'), findsOneWidget);
    expect(find.text('2nd'), findsOneWidget);
  });

  testWidgets('cancelling an upcoming visit removes it from the list', (
    tester,
  ) async {
    final store = storeWithAppointments(appointments: [appointmentRow()]);
    await pumpAppointments(tester, store);

    await tester.tap(find.widgetWithText(OutlinedButton, 'Cancel'));
    await tester.pumpAndSettle();
    expect(find.text('Cancel this appointment?'), findsOneWidget);

    await tester.tap(find.widgetWithText(FilledButton, 'Cancel appointment'));
    await tester.pumpAndSettle();

    expect(find.text('No upcoming appointments'), findsOneWidget);
    expect(find.text('Dr. Ahmed Hassan'), findsNothing);
    expect(
      store
          .accountByEmail(seededPatientEmail)!
          .rowById('appointments', '7')!['status'],
      'cancelled',
    );
  });

  testWidgets('a visit the backend refuses to cancel keeps its card', (
    tester,
  ) async {
    final store = storeWithAppointments(
      appointments: [appointmentRow(status: 'in_progress')],
    );
    await pumpAppointments(tester, store);

    await tester.tap(find.widgetWithText(OutlinedButton, 'Cancel'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Cancel appointment'));
    await tester.pumpAndSettle();

    expect(
      find.text('Cannot cancel an appointment that is already in progress.'),
      findsOneWidget,
    );
    expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);
  });

  testWidgets('rescheduling moves the visit to the chosen slot', (
    tester,
  ) async {
    final store = storeWithAppointments(appointments: [appointmentRow()]);
    await pumpAppointments(tester, store);
    final appointment = store
        .accountByEmail(seededPatientEmail)!
        .rowById('appointments', '7')!;
    final originalStart = appointment['starts_at'];

    await tester.tap(find.widgetWithText(OutlinedButton, 'Reschedule'));
    await tester.pumpAndSettle();
    expect(find.text('Reschedule Appointment'), findsOneWidget);

    await tester.tap(find.byType(ChoiceChip).first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirm new time'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Appointment moved to'), findsOneWidget);
    expect(find.text('My Appointments'), findsOneWidget);
    expect(appointment['starts_at'], isNot(originalStart));
    expect(appointment['starts_at'], endsWith('T07:00:00.000Z'));
  });

  testWidgets('a patient with no visits is invited to browse doctors', (
    tester,
  ) async {
    final store = storeWithAppointments();
    await pumpAppointments(tester, store);

    expect(find.text('No upcoming appointments'), findsOneWidget);
    expect(find.text('Find a doctor'), findsOneWidget);
  });

  testWidgets('coming back to the tab shows a visit booked elsewhere', (
    tester,
  ) async {
    final store = storeWithAppointments(appointments: [appointmentRow()]);
    await pumpAppointments(tester, store);
    store
        .accountByEmail(seededPatientEmail)!
        .rows['appointments']!
        .add(
          appointmentRow(
            id: 9,
            name: 'Dr. Hana Mostafa',
            specialty: 'Cardiology',
          ),
        );

    await openTab(tester, 'Browse');
    await openTab(tester, 'Appointments');

    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);
  });

  testWidgets('a check-in at reception shows the queue when the tab opens', (
    tester,
  ) async {
    final store = storeWithAppointments(appointments: [appointmentRow()]);
    await pumpAppointments(tester, store);
    expect(find.text('#024'), findsNothing);
    store.accountByEmail(seededPatientEmail)!.rows['queue_tickets'] = [
      queueTicketRow(),
    ];

    await openTab(tester, 'Browse');
    await openTab(tester, 'Appointments');

    expect(find.text('#024'), findsOneWidget);
    expect(find.text('2nd'), findsOneWidget);
  });
}

Future<void> pumpAppointments(WidgetTester tester, MockStore store) async {
  tester.view.physicalSize = const Size(1000, 1800);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
  );
  await openTab(tester, 'Appointments');
}

MockStore storeWithAppointments({
  List<Map<String, Object?>> appointments = const [],
  Map<String, Object?>? queueTicket,
}) => MockStore()
  ..addAccount(
    email: seededPatientEmail,
    password: seededPatientPassword,
    profile: {'name': 'Mariam Adel', 'phone': '+20 100 000 0001'},
    rows: {
      if (appointments.isNotEmpty) 'appointments': appointments,
      if (queueTicket != null) 'queue_tickets': [queueTicket],
    },
  );

Map<String, Object?> queueTicketRow() => {
  'id': 1,
  'queue_number': 24,
  'status': 'waiting',
  'position': 2,
  'estimated_wait_minutes': 5,
  'doctor_name': 'Dr. Ahmed Hassan',
};

Map<String, Object?> appointmentRow({
  int id = 7,
  String status = 'confirmed',
  String name = 'Dr. Ahmed Hassan',
  String specialty = 'Cardiologist',
}) => {
  'id': id,
  'doctor': {'id': 3, 'name': name, 'specialty': specialty},
  // Built from a local time so the status and queue assertions stay the same
  // in every timezone the tests run in.
  'starts_at': DateTime(2026, 12, 10, 10, 30).toUtc().toIso8601String(),
  'status': status,
};
