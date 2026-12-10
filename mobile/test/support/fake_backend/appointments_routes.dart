import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

const queueTicketsTable = 'queue_tickets';
const appointmentsTable = 'appointments';

final appointmentsRoutes = <MockRoute>[
  MockRoute('GET', '/patients/me/queue-ticket', requirePatient(_currentTicket)),
  MockRoute(
    'GET',
    '/patients/me/appointments/upcoming',
    requirePatient(_upcomingAppointments),
  ),
  MockRoute('DELETE', '/appointments/{id}', requirePatient(_cancelAppointment)),
];

const _upcomingStatuses = {'confirmed', 'checked_in', 'in_progress'};

MockResponse _currentTicket(MockRequest request, MockAccount patient) {
  final ticket = patient.rowsOf(queueTicketsTable).firstOrNull;
  return ticket == null ? const MockResponse(204) : MockResponse(200, ticket);
}

MockResponse _upcomingAppointments(MockRequest request, MockAccount patient) =>
    MockResponse(200, [
      for (final appointment in patient.rowsOf(appointmentsTable))
        if (_upcomingStatuses.contains(appointment['status'])) appointment,
    ]);

MockResponse _cancelAppointment(MockRequest request, MockAccount patient) {
  final appointment = patient.rowById(
    appointmentsTable,
    request.pathParameters['id'],
  );
  if (appointment == null) return notFound('Appointment');
  if (appointment['status'] == 'in_progress') {
    return const MockResponse(409, {
      'message': 'Cannot cancel an appointment that is already in progress.',
    });
  }
  appointment['status'] = 'cancelled';
  return const MockResponse(204);
}
