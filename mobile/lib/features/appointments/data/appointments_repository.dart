import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/appointments/data/appointments_api.dart';
import 'package:hms_mobile/features/appointments/data/appointments_overview.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/doctor_slots.dart';
import 'package:hms_mobile/features/appointments/data/models/new_appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';
import 'package:hms_mobile/features/appointments/data/models/reschedule_request.dart';

class AppointmentsRepository {
  const new(this._api);

  final AppointmentsApi _api;

  Future<QueueTicket?> fetchQueueTicket() =>
      guardApiCall(_api.fetchQueueTicket);

  Future<List<Appointment>> fetchUpcomingAppointments() =>
      guardApiCall(_api.fetchUpcomingAppointments);

  /// The upcoming visits and today's queue ticket in one round trip, so the
  /// appointments screen waits for one call instead of two.
  Future<AppointmentsOverview> fetchOverview() async {
    // `Future.wait` reports the first failure as itself, so the screen shows
    // the API's message instead of a wrapper error.
    final results = await Future.wait<Object?>([
      fetchUpcomingAppointments(),
      fetchQueueTicket(),
    ]);
    return (
      upcoming: results[0]! as List<Appointment>,
      queueTicket: results[1] as QueueTicket?,
    );
  }

  Future<void> cancelAppointment(int id) =>
      guardApiCall(() => _api.cancelAppointment(id));

  Future<Appointment> rescheduleAppointment({
    required int id,
    required DateTime startsAt,
  }) => guardApiCall(
    () => _api.rescheduleAppointment(id, RescheduleRequest(startsAt: startsAt)),
  );

  Future<DoctorSlots> fetchDoctorSlots({
    required int doctorId,
    required String date,
  }) => guardApiCall(() => _api.fetchDoctorSlots(doctorId, date));

  Future<Appointment> bookAppointment(NewAppointment appointment) =>
      guardApiCall(() => _api.bookAppointment(appointment));
}
