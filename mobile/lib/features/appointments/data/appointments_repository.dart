import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/appointments/data/appointments_api.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/doctor_slots.dart';
import 'package:hms_mobile/features/appointments/data/models/new_appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';

class AppointmentsRepository {
  const new(this._api);

  final AppointmentsApi _api;

  Future<QueueTicket?> fetchQueueTicket() =>
      guardApiCall(_api.fetchQueueTicket);

  Future<List<Appointment>> fetchUpcomingAppointments() =>
      guardApiCall(_api.fetchUpcomingAppointments);

  Future<void> cancelAppointment(int id) =>
      guardApiCall(() => _api.cancelAppointment(id));

  Future<DoctorSlots> fetchDoctorSlots({
    required int doctorId,
    required String date,
  }) => guardApiCall(() => _api.fetchDoctorSlots(doctorId, date));

  Future<Appointment> bookAppointment(NewAppointment appointment) =>
      guardApiCall(() => _api.bookAppointment(appointment));
}
