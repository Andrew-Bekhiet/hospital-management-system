import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

const queueTicketsTable = 'queue_tickets';
const appointmentsTable = 'appointments';

final appointmentsMockRoutes = <MockRoute>[
  MockRoute('GET', '/patients/me/queue-ticket', requirePatient(_currentTicket)),
  MockRoute(
    'GET',
    '/patients/me/appointments/upcoming',
    requirePatient(_upcomingAppointments),
  ),
  MockRoute('DELETE', '/appointments/{id}', requirePatient(_cancelAppointment)),
];

MockResponse _currentTicket(MockRequest request, MockAccount patient) {
  final ticket = patient.rowsOf(queueTicketsTable).firstOrNull;
  return ticket == null ? const MockResponse(204) : MockResponse(200, ticket);
}

MockResponse _upcomingAppointments(MockRequest request, MockAccount patient) {
  return MockResponse(200, [
    for (final appointment in patient.rowsOf(appointmentsTable))
      if (appointment['status'] == 'confirmed') appointment,
  ]);
}

MockResponse _cancelAppointment(MockRequest request, MockAccount patient) {
  final appointment = patient.rowById(
    appointmentsTable,
    request.pathParameters['id'],
  );
  if (appointment == null) return notFound('Appointment');
  if (appointment['status'] != 'confirmed') {
    return const MockResponse(409, {
      'message': 'This appointment can no longer be cancelled.',
    });
  }
  appointment['status'] = 'cancelled';
  return const MockResponse(204);
}
