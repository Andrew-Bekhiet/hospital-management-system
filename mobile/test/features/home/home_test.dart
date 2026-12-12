import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/flaky_adapter.dart';
import '../../support/test_app.dart';

const unreachableMessage =
    'Could not reach the server. Check your connection and try again.';

void main() {
  testWidgets("the home screen shows the patient's name, queue and visit", (
    tester,
  ) async {
    final store = storeWithHome(
      queueTicket: queueTicketRow(),
      appointment: appointmentRow(),
    );
    await pumpHome(tester, store);

    expect(find.text('Hello, Mariam 👋'), findsOneWidget);
    expect(
      find.bySemanticsLabel('Need help? Chat with our chatbot Lily'),
      findsOneWidget,
    );
    expect(find.text('#024'), findsOneWidget);
    expect(find.text('Waiting'), findsOneWidget);
    expect(find.text('~5 min'), findsOneWidget);
    expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);
    expect(find.text('Cardiologist'), findsOneWidget);
    expect(find.text('Confirmed'), findsOneWidget);
    expect(find.text('Dec 10, 2026'), findsOneWidget);
    expect(find.text('10:30 AM'), findsOneWidget);
  });

  testWidgets('the queue card follows the queue without a pull to refresh', (
    tester,
  ) async {
    final store = storeWithHome(queueTicket: queueTicketRow());
    await pumpHome(tester, store);
    expect(find.text('2nd'), findsOneWidget);

    store.accountByEmail(seededPatientEmail)!.rowsOf('queue_tickets').first
      ..['position'] = 1
      ..['estimated_wait_minutes'] = 0;
    await tester.pump(const Duration(seconds: 15));
    await tester.pumpAndSettle();

    expect(find.text('Next'), findsOneWidget);
  });

  testWidgets('a patient with no queue ticket or visit is told so', (
    tester,
  ) async {
    final store = storeWithHome();
    await pumpHome(tester, store);

    expect(find.text("You're not in the queue"), findsOneWidget);
    expect(find.text('No upcoming appointments'), findsOneWidget);
  });

  for (final (status, label) in [
    ('checked_in', 'Checked in'),
    ('in_progress', 'In progress'),
  ]) {
    testWidgets('a visit that is $status still shows on home', (tester) async {
      final store = storeWithHome(appointment: appointmentRow(status: status));
      await pumpHome(tester, store);

      expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);
      expect(find.text(label), findsOneWidget);
    });
  }

  testWidgets('a visit the backend refuses to cancel stays on home', (
    tester,
  ) async {
    final store = storeWithHome(
      appointment: appointmentRow(status: 'in_progress'),
    );
    await pumpHome(tester, store);

    await tester.tap(find.widgetWithText(FilledButton, 'Cancel'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Cancel appointment'));
    await tester.pumpAndSettle();

    expect(
      find.text('Cannot cancel an appointment that is already in progress.'),
      findsOneWidget,
    );
    expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);
  });

  testWidgets('rescheduling the upcoming visit shows its new time on home', (
    tester,
  ) async {
    final store = storeWithHome(appointment: appointmentRow());
    await pumpHome(tester, store);

    await tester.tap(find.widgetWithText(OutlinedButton, 'Reschedule'));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(ChoiceChip).first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirm new time'));
    await tester.pumpAndSettle();

    final movedTo = DateTime.parse(
      store
              .accountByEmail(seededPatientEmail)!
              .rowById('appointments', '7')!['starts_at']!
          as String,
    ).toLocal();
    const localizations = DefaultMaterialLocalizations();
    expect(find.text('Hello, Mariam 👋'), findsOneWidget);
    expect(find.text('10:30 AM'), findsNothing);
    expect(
      find.text(localizations.formatTimeOfDay(TimeOfDay.fromDateTime(movedTo))),
      findsOneWidget,
    );
    expect(find.text(localizations.formatShortDate(movedTo)), findsOneWidget);
  });

  testWidgets('a home that fails to load can be tried again', (tester) async {
    final store = storeWithHome(
      queueTicket: queueTicketRow(),
      appointment: appointmentRow(),
    );
    await pumpHome(
      tester,
      store,
      adapter: FlakyAdapter(
        fakeBackendFor(store),
        onlyPath: '/patients/me/queue-ticket',
      ),
    );

    expect(find.text(unreachableMessage), findsOneWidget);
    expect(find.text('#024'), findsNothing);

    await tester.tap(find.widgetWithText(FilledButton, 'Try again'));
    await tester.pumpAndSettle();

    expect(find.text('#024'), findsOneWidget);
  });

  testWidgets('a home that failed to load waits for Try again', (tester) async {
    final store = storeWithHome(queueTicket: queueTicketRow());
    await pumpHome(
      tester,
      store,
      adapter: FlakyAdapter(
        fakeBackendFor(store),
        onlyPath: '/patients/me/queue-ticket',
      ),
    );

    await tester.pump(const Duration(seconds: 15));
    await tester.pumpAndSettle();

    expect(find.text(unreachableMessage), findsOneWidget);
  });

  testWidgets('a failed refresh keeps the queue and visit on screen', (
    tester,
  ) async {
    final store = storeWithHome(
      queueTicket: queueTicketRow(),
      appointment: appointmentRow(),
    );
    final backend = FlakyAdapter(
      fakeBackendFor(store),
      failures: 0,
      onlyPath: '/patients/me/queue-ticket',
    );
    await pumpHome(tester, store, adapter: backend);

    backend.failuresLeft = 1;
    await tester.fling(
      find.text('Hello, Mariam 👋'),
      const Offset(0, 400),
      1000,
    );
    await tester.pumpAndSettle();

    expect(find.text('#024'), findsOneWidget);
    expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);
    expect(find.text(unreachableMessage), findsOneWidget);
  });

  testWidgets('cancelling the upcoming visit removes it from home', (
    tester,
  ) async {
    final store = storeWithHome(appointment: appointmentRow());
    await pumpHome(tester, store);

    expect(find.text('Dr. Ahmed Hassan'), findsOneWidget);

    await tester.tap(find.widgetWithText(FilledButton, 'Cancel'));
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
}

Future<void> pumpHome(
  WidgetTester tester,
  MockStore store, {
  HttpClientAdapter? adapter,
}) async {
  // The home screen is longer than the default test view, and a list only
  // builds the cards on screen.
  tester.view.physicalSize = const Size(800, 1600);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
    adapter: adapter,
  );
}

MockStore storeWithHome({
  Map<String, Object?>? queueTicket,
  Map<String, Object?>? appointment,
}) => MockStore()
  ..addAccount(
    email: seededPatientEmail,
    password: seededPatientPassword,
    profile: {'name': 'Mariam Adel', 'phone': '+20 100 000 0001'},
    rows: {
      if (queueTicket != null) 'queue_tickets': [queueTicket],
      if (appointment != null) 'appointments': [appointment],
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

Map<String, Object?> appointmentRow({String status = 'confirmed'}) => {
  'id': 7,
  'doctor': {'id': 3, 'name': 'Dr. Ahmed Hassan', 'specialty': 'Cardiologist'},
  // The backend sends UTC. Built from a local time so the expected text is the
  // same in every timezone the tests run in.
  'starts_at': DateTime(2026, 12, 10, 10, 30).toUtc().toIso8601String(),
  'status': status,
};
