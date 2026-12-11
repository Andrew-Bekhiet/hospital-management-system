import 'package:dio/dio.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/doctor_slots.dart';
import 'package:hms_mobile/features/appointments/data/models/new_appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';
import 'package:hms_mobile/features/appointments/data/models/reschedule_request.dart';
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

  @PATCH('/appointments/{id}/reschedule')
  Future<Appointment> rescheduleAppointment(
    @Path() int id,
    @Body() RescheduleRequest request,
  );

  @GET('/doctors/{doctorId}/slots')
  Future<DoctorSlots> fetchDoctorSlots(
    @Path() int doctorId,
    @Query('date') String date,
  );

  @POST('/appointments')
  Future<Appointment> bookAppointment(@Body() NewAppointment appointment);
}
