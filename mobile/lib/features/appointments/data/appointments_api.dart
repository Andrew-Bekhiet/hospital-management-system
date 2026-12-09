import 'package:dio/dio.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';
import 'package:retrofit/retrofit.dart';

part 'appointments_api.g.dart';

@RestApi()
abstract class AppointmentsApi {
  factory(Dio dio) = _AppointmentsApi;

  @GET('/patients/me/queue-ticket')
  Future<QueueTicket?> fetchQueueTicket();

  @GET('/patients/me/appointments/upcoming')
  Future<List<Appointment>> fetchUpcomingAppointments();

  @DELETE('/appointments/{id}')
  Future<void> cancelAppointment(@Path() int id);
}
